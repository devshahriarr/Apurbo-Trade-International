import { NextResponse } from "next/server";
import { DocumentType, UserRole } from "@prisma/client";
import { z } from "zod";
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
import { DOCUMENT_TYPE_CONFIG } from "@/features/documents/document-config";

const shortBusiness = (name: string) =>
  name
    .replace(/[^a-zA-Z]/g, "")
    .toUpperCase()
    .slice(0, 3) || "BIZ";

export async function GET(request: Request) {
  const auth = await requireBusinessAccess(request, UserRole.VIEWER);
  if ("response" in auth) return auth.response;

  const existing = await prisma.documentSequence.findMany({
    where: { businessId: auth.businessId },
    orderBy: { documentType: "asc" },
  });

  const byType = new Map(existing.map((seq) => [seq.documentType, seq]));
  const bizPrefix = shortBusiness(auth.business.name);

  const list = Object.values(DocumentType).map((docType) => {
    const found = byType.get(docType);
    if (found) return found;
    return {
      id: null,
      businessId: auth.businessId,
      documentType: docType,
      fiscalYear: "ALL",
      prefix: `${bizPrefix}-${DOCUMENT_TYPE_CONFIG[docType].prefix}`,
      lastNumber: 0,
      padding: 4,
    };
  });

  return NextResponse.json(list);
}

const upsertSequenceSchema = z.object({
  businessId: z.string().uuid(),
  documentType: z.nativeEnum(DocumentType),
  fiscalYear: z.string().trim().min(1).max(16).default("ALL"),
  prefix: z.string().trim().min(1).max(20),
  lastNumber: z.coerce.number().int().min(0).max(9999999),
  padding: z.coerce.number().int().min(1).max(8).default(4),
});

export async function PUT(request: Request) {
  const user = await getAdminUser();
  if (!user) return apiUnauthorized();

  const parsed = upsertSequenceSchema.safeParse(
    await request.json().catch(() => null)
  );
  if (!parsed.success) {
    return apiError("Invalid sequence configuration", 400, parsed.error.flatten());
  }

  const membership = await canAccessBusiness(user.id, parsed.data.businessId);
  if (!membership) return apiNotFound("Business not found");
  if (!hasMinimumRole(membership.role, UserRole.ADMIN)) {
    return apiForbidden("Configuring numbering sequences requires Admin role");
  }

  const { businessId, documentType, fiscalYear, prefix, lastNumber, padding } =
    parsed.data;

  const sequence = await prisma.documentSequence.upsert({
    where: {
      businessId_documentType_fiscalYear: {
        businessId,
        documentType,
        fiscalYear,
      },
    },
    create: {
      businessId,
      documentType,
      fiscalYear,
      prefix,
      lastNumber,
      padding,
    },
    update: {
      prefix,
      lastNumber,
      padding,
    },
  });

  return NextResponse.json(sequence);
}

