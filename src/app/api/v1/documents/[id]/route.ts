import { NextResponse } from "next/server";
import { Prisma, UserRole } from "@prisma/client";
import { z } from "zod";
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
import { calculateDocumentTotals } from "@/features/documents/calculation";

const itemSchema = z.object({
  productId: z.string().uuid().optional().nullable(),
  description: z.string().trim().min(1),
  quantity: z.coerce.number().positive(),
  unit: z.string().optional().nullable(),
  rate: z.coerce.number().nonnegative().optional().nullable(),
  remarks: z.string().optional().nullable(),
});

const patchSchema = z.object({
  partyId: z.string().uuid().nullable().optional(),
  projectId: z.string().uuid().nullable().optional(),
  templateId: z.string().uuid().nullable().optional(),
  documentDate: z.coerce.date().optional(),
  validUntil: z.coerce.date().nullable().optional(),
  referenceNumber: z.string().nullable().optional(),
  subject: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
  terms: z.string().nullable().optional(),
  partyRole: z
    .enum(["CUSTOMER", "SUPPLIER", "CONTRACTOR", "RECEIVER", "OTHER"])
    .optional(),
  discountType: z.enum(["FIXED", "PERCENTAGE"]).nullable().optional(),
  discountValue: z.coerce.number().nonnegative().nullable().optional(),
  taxRate: z.coerce.number().nonnegative().nullable().optional(),
  items: z.array(itemSchema).optional(),
  customFields: z.record(z.string(), z.unknown()).optional(),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const user = await getAdminUser();
  if (!user) return apiUnauthorized();

  const row = await prisma.document.findFirst({
    where: { id },
    include: {
      party: true,
      project: true,
      template: true,
      items: { orderBy: { sortOrder: "asc" } },
      auditLogs: {
        orderBy: { createdAt: "desc" },
        include: { user: { select: { name: true, email: true } } },
      },
    },
  });

  if (!row) return apiNotFound("Document not found");
  const membership = await canAccessBusiness(user.id, row.businessId);
  if (!membership) return apiNotFound("Document not found");

  return NextResponse.json(row);
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const user = await getAdminUser();
  if (!user) return apiUnauthorized();

  const parsed = patchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return apiError("Invalid input", 400, parsed.error.flatten());
  }

  const document = await prisma.document.findFirst({
    where: { id },
    include: { items: { orderBy: { sortOrder: "asc" } } },
  });
  if (!document) return apiNotFound("Document not found");

  const membership = await canAccessBusiness(user.id, document.businessId);
  if (!membership) return apiNotFound("Document not found");
  if (!hasMinimumRole(membership.role, UserRole.OPERATOR)) {
    return apiForbidden("Editing drafts requires Operator role or higher");
  }
  if (document.status !== "DRAFT") {
    return apiError("Issued and cancelled documents cannot be edited", 409);
  }

  const data = parsed.data;

  for (const [model, value] of [
    ["party", data.partyId],
    ["project", data.projectId],
    ["template", data.templateId],
  ] as const) {
    if (!value) continue;
    const found =
      model === "party"
        ? await prisma.party.findFirst({
            where: { id: value, businessId: document.businessId },
          })
        : model === "project"
          ? await prisma.project.findFirst({
              where: { id: value, businessId: document.businessId },
            })
          : await prisma.documentTemplate.findFirst({
              where: { id: value, businessId: document.businessId },
            });
    if (!found) {
      return apiError(`Selected ${model} does not belong to this business`, 400);
    }
  }

  const partyId = data.partyId === undefined ? document.partyId : data.partyId;
  const party = partyId
    ? await prisma.party.findUnique({ where: { id: partyId } })
    : null;

  const effectiveItems =
    data.items ??
    document.items.map((item) => ({
      productId: item.productId,
      description: item.description,
      quantity: item.quantity,
      unit: item.unit,
      rate: item.rate,
      remarks: item.remarks,
    }));

  if (data.items) {
    const productIds = [
      ...new Set(
        data.items.flatMap((item) => (item.productId ? [item.productId] : []))
      ),
    ];
    if (
      productIds.length &&
      (await prisma.product.count({
        where: { businessId: document.businessId, id: { in: productIds } },
      })) !== productIds.length
    ) {
      return apiError(
        "Every selected product must belong to this business",
        400
      );
    }
  }

  const currentFields =
    document.customFields &&
    typeof document.customFields === "object" &&
    !Array.isArray(document.customFields)
      ? (document.customFields as Record<string, unknown>)
      : {};
  const customFields = { ...currentFields, ...data.customFields };

  const discountType =
    data.discountType === undefined ? document.discountType : data.discountType;
  const discountValue =
    data.discountValue === undefined
      ? document.discountValue
      : data.discountValue == null
        ? null
        : new Prisma.Decimal(data.discountValue);
  const taxRate =
    data.taxRate === undefined
      ? document.taxRate
      : data.taxRate == null
        ? null
        : new Prisma.Decimal(data.taxRate);

  const calc = calculateDocumentTotals({
    documentType: document.documentType,
    items: effectiveItems,
    discountType,
    discountValue,
    taxRate,
    customFields,
  });
  if (!calc.ok) return apiError(calc.error, 400);

  try {
    const updated = await prisma.$transaction(async (tx) => {
      const row = await tx.document.update({
        where: { id },
        data: {
          partyId: data.partyId,
          projectId: data.projectId,
          templateId: data.templateId,
          documentDate: data.documentDate,
          validUntil: data.validUntil,
          referenceNumber: data.referenceNumber,
          subject: data.subject,
          notes: data.notes,
          terms: data.terms,
          partyRole: data.partyRole,
          discountType,
          discountValue,
          subtotal: calc.subtotal,
          discountAmount: calc.discountAmount,
          taxRate,
          taxAmount: calc.taxAmount,
          totalAmount: calc.totalAmount,
          amountInWords: calc.amountInWords,
          ...(data.partyId !== undefined
            ? {
                partySnapshot: party
                  ? {
                      name: party.name,
                      companyName: party.companyName,
                      contactPerson: party.contactPerson,
                      address: party.address,
                      phone: party.phone,
                      email: party.email,
                      taxId: party.taxId,
                    }
                  : Prisma.JsonNull,
              }
            : {}),
          ...(data.items
            ? {
                items: {
                  deleteMany: {},
                  create: calc.items,
                },
              }
            : {}),
          ...(data.customFields
            ? {
                customFields: JSON.parse(
                  JSON.stringify(customFields)
                ) as Prisma.InputJsonObject,
              }
            : {}),
        },
        include: { items: { orderBy: { sortOrder: "asc" } } },
      });

      await tx.auditLog.create({
        data: {
          userId: user.id,
          documentId: id,
          action: "DRAFT_UPDATED",
          details: { changedFields: Object.keys(data) },
        },
      });
      return row;
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Draft update failed", error);
    return apiError("Unable to update this draft", 500);
  }
}
