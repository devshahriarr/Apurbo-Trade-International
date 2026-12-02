import { NextResponse } from "next/server";
import { z } from "zod";
import { Prisma, UserRole } from "@prisma/client";
import {
  canAccessBusiness,
  getAdminUser,
  hasMinimumRole,
} from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import {
  apiError,
  apiForbidden,
  apiNotFound,
  apiUnauthorized,
} from "@/lib/api-response";

const templateConfigSchema = z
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
  .partial();

const patchTemplateSchema = z
  .object({
    name: z.string().trim().min(2).optional(),
    designVariant: z.enum(["ORIGINAL", "MODERN"]).optional(),
    pageSize: z.enum(["A4", "A5", "LETTER", "CUSTOM"]).optional(),
    isDefault: z.boolean().optional(),
    isActive: z.boolean().optional(),
    config: templateConfigSchema.optional(),
  })
  .strict();

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const user = await getAdminUser();
  if (!user) return apiUnauthorized();

  const existing = await prisma.documentTemplate.findFirst({ where: { id } });
  if (!existing) return apiNotFound("Template not found");

  const membership = await canAccessBusiness(user.id, existing.businessId);
  if (!membership) return apiNotFound("Template not found");
  if (!hasMinimumRole(membership.role, UserRole.ADMIN)) {
    return apiForbidden("Updating templates requires Admin role or higher");
  }

  const parsed = patchTemplateSchema.safeParse(
    await request.json().catch(() => null)
  );
  if (!parsed.success) {
    return apiError("Invalid template settings", 400, parsed.error.flatten());
  }

  const data = parsed.data;
  const currentConfig =
    existing.config &&
    typeof existing.config === "object" &&
    !Array.isArray(existing.config)
      ? (existing.config as Record<string, unknown>)
      : {};
  const mergedConfig = data.config
    ? { ...currentConfig, ...data.config }
    : undefined;

  const updated = await prisma.$transaction(async (tx) => {
    if (data.isDefault) {
      await tx.documentTemplate.updateMany({
        where: {
          businessId: existing.businessId,
          documentType: existing.documentType,
          NOT: { id },
        },
        data: { isDefault: false },
      });
    }

    return tx.documentTemplate.update({
      where: { id },
      data: {
        name: data.name,
        designVariant: data.designVariant,
        pageSize: data.pageSize,
        isDefault: data.isDefault,
        isActive: data.isActive,
        ...(mergedConfig
          ? {
              config: JSON.parse(
                JSON.stringify(mergedConfig)
              ) as Prisma.InputJsonObject,
            }
          : {}),
      },
    });
  });

  return NextResponse.json(updated);
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const user = await getAdminUser();
  if (!user) return apiUnauthorized();

  const existing = await prisma.documentTemplate.findFirst({ where: { id } });
  if (!existing) return apiNotFound("Template not found");

  const membership = await canAccessBusiness(user.id, existing.businessId);
  if (!membership) return apiNotFound("Template not found");
  if (!hasMinimumRole(membership.role, UserRole.ADMIN)) {
    return apiForbidden("Deleting templates requires Admin role or higher");
  }

  const linkedDocs = await prisma.document.count({ where: { templateId: id } });
  if (linkedDocs > 0) {
    await prisma.documentTemplate.update({
      where: { id },
      data: { isActive: false, isDefault: false },
    });
  } else {
    await prisma.documentTemplate.delete({ where: { id } });
  }

  return new Response(null, { status: 204 });
}

