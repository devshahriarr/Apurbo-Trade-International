import { NextResponse } from "next/server";
import { z } from "zod";
import { Prisma, UserRole } from "@prisma/client";
import {
  canAccessBusiness,
  getAdminUser,
  hasMinimumRole,
  requireBusinessAccess,
} from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import {
  apiError,
  apiForbidden,
  apiNotFound,
  apiUnauthorized,
} from "@/lib/api-response";

const createTemplateSchema = z.object({
  businessId: z.string().uuid(),
  documentType: z.enum([
    "INVOICE",
    "DELIVERY_CHALLAN",
    "CASH_MEMO",
    "MONEY_RECEIPT",
    "QUOTATION",
    "PURCHASE_ORDER",
    "WORK_ORDER",
    "OTHER",
  ]),
  name: z.string().trim().min(2),
  designVariant: z.enum(["ORIGINAL", "MODERN"]),
  pageSize: z.enum(["A4", "A5", "LETTER", "CUSTOM"]).default("A4"),
  isDefault: z.boolean().default(false),
  config: z
    .object({
      showLogo: z.boolean().optional(),
      showHeader: z.boolean().optional(),
      showFooter: z.boolean().optional(),
      watermarkText: z.string().max(60).optional(),
      orientation: z.enum(["portrait", "landscape"]).optional(),
      copiesPerPage: z.coerce.number().int().min(1).max(2).optional(),
      primarySignatureLabel: z.string().max(60).optional(),
      secondarySignatureLabel: z.string().max(60).optional(),
      showRateColumns: z.boolean().optional(),
      showRemarksColumn: z.boolean().optional(),
    })
    .optional(),
});

export async function GET(request: Request) {
  const auth = await requireBusinessAccess(request, UserRole.VIEWER);
  if ("response" in auth) return auth.response;

  return NextResponse.json(
    await prisma.documentTemplate.findMany({
      where: { businessId: auth.businessId },
      orderBy: [{ documentType: "asc" }, { name: "asc" }],
    })
  );
}

export async function POST(request: Request) {
  const user = await getAdminUser();
  if (!user) return apiUnauthorized();

  const parsed = createTemplateSchema.safeParse(
    await request.json().catch(() => null)
  );
  if (!parsed.success) {
    return apiError("Invalid template details", 400, parsed.error.flatten());
  }

  const membership = await canAccessBusiness(user.id, parsed.data.businessId);
  if (!membership) return apiNotFound("Business not found");
  if (!hasMinimumRole(membership.role, UserRole.ADMIN)) {
    return apiForbidden("Configuring templates requires Admin role or higher");
  }

  const defaultConfig = {
    showLogo: true,
    showHeader: true,
    showFooter: true,
    copiesPerPage: parsed.data.designVariant === "ORIGINAL" ? 2 : 1,
    orientation: "portrait",
    ...parsed.data.config,
  };

  try {
    const row = await prisma.$transaction(async (tx) => {
      if (parsed.data.isDefault) {
        await tx.documentTemplate.updateMany({
          where: {
            businessId: parsed.data.businessId,
            documentType: parsed.data.documentType,
          },
          data: { isDefault: false },
        });
      }

      return tx.documentTemplate.create({
        data: {
          businessId: parsed.data.businessId,
          documentType: parsed.data.documentType,
          name: parsed.data.name,
          designVariant: parsed.data.designVariant,
          pageSize: parsed.data.pageSize,
          isDefault: parsed.data.isDefault,
          config: JSON.parse(
            JSON.stringify(defaultConfig)
          ) as Prisma.InputJsonObject,
        },
      });
    });

    return NextResponse.json(row, { status: 201 });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return apiError(
        "A template with this name already exists for this document type",
        409
      );
    }
    console.error("Create template failed", error);
    return apiError("Unable to create template", 500);
  }
}
