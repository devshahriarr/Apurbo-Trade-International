import { NextResponse } from "next/server";
import { DocumentType, Prisma, UserRole } from "@prisma/client";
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

/**
 * Generates an editable INVOICE draft from an existing DELIVERY_CHALLAN.
 * Carries over party, project, items (filling default product rate where available),
 * and links the source challan number in referenceNumber.
 */
export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const user = await getAdminUser();
  if (!user) return apiUnauthorized();

  const source = await prisma.document.findFirst({
    where: { id },
    include: {
      items: {
        orderBy: { sortOrder: "asc" },
        include: { product: { select: { defaultRate: true } } },
      },
    },
  });

  if (!source) return apiNotFound("Document not found");

  const membership = await canAccessBusiness(user.id, source.businessId);
  if (!membership) return apiNotFound("Document not found");
  if (!hasMinimumRole(membership.role, UserRole.OPERATOR)) {
    return apiForbidden(
      "Converting a challan to an invoice requires Operator role or higher"
    );
  }

  if (source.documentType !== DocumentType.DELIVERY_CHALLAN) {
    return apiError(
      "Only Delivery Challans can be converted into an Invoice",
      400
    );
  }

  const mappedInputItems = source.items.map((item) => ({
    productId: item.productId,
    description: item.description,
    quantity: item.quantity,
    unit: item.unit,
    rate: item.rate ?? item.product?.defaultRate ?? new Prisma.Decimal(0),
    remarks: item.remarks,
  }));

  const calc = calculateDocumentTotals({
    documentType: DocumentType.INVOICE,
    items: mappedInputItems,
  });

  if (!calc.ok) return apiError(calc.error, 400);

  const defaultInvoiceTemplate = await prisma.documentTemplate.findFirst({
    where: {
      businessId: source.businessId,
      documentType: DocumentType.INVOICE,
      isDefault: true,
      isActive: true,
    },
  });

  const reference = source.documentNumber
    ? `Challan #${source.documentNumber}`
    : source.referenceNumber;

  const invoice = await prisma.document.create({
    data: {
      businessId: source.businessId,
      createdById: user.id,
      documentType: DocumentType.INVOICE,
      documentDate: new Date(),
      referenceNumber: reference,
      subject: source.subject || "Invoice from Delivery Challan",
      partyRole: "CUSTOMER",
      partyId: source.partyId,
      projectId: source.projectId,
      templateId: defaultInvoiceTemplate?.id ?? null,
      businessSnapshot: JSON.parse(
        JSON.stringify(source.businessSnapshot)
      ) as Prisma.InputJsonValue,
      partySnapshot:
        source.partySnapshot == null
          ? Prisma.JsonNull
          : (JSON.parse(
              JSON.stringify(source.partySnapshot)
            ) as Prisma.InputJsonValue),
      subtotal: calc.subtotal,
      discountAmount: calc.discountAmount,
      taxAmount: calc.taxAmount,
      totalAmount: calc.totalAmount,
      amountInWords: calc.amountInWords,
      notes: source.notes,
      terms: source.terms,
      customFields: {
        sourceChallanId: source.id,
        sourceChallanNumber: source.documentNumber ?? null,
      },
      items: { create: calc.items },
      auditLogs: {
        create: {
          userId: user.id,
          action: "INVOICE_FROM_CHALLAN",
          details: {
            sourceChallanId: source.id,
            sourceChallanNumber: source.documentNumber,
          },
        },
      },
    },
    include: { items: true },
  });

  return NextResponse.json(invoice, { status: 201 });
}

