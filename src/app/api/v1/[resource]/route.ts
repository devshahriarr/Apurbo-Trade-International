import { NextResponse } from "next/server";
import { z } from "zod";
import {
  Prisma,
  DocumentType,
  PartyType,
  ProjectType,
  ProjectStatus,
  UserRole,
} from "@prisma/client";
import { requireBusinessAccess } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { apiError, apiNotFound } from "@/lib/api-response";
import { calculateDocumentTotals } from "@/features/documents/calculation";
import { DOCUMENT_TYPE_CONFIG } from "@/features/documents/document-config";

const resourceSchema = z.enum(["parties", "projects", "products", "documents"]);
const base = z.object({ businessId: z.string().uuid() });
const itemSchema = z.object({
  productId: z.string().uuid().optional().nullable(),
  description: z.string().trim().min(1),
  quantity: z.coerce.number().positive(),
  unit: z.string().optional().nullable(),
  rate: z.coerce.number().nonnegative().optional().nullable(),
  remarks: z.string().optional().nullable(),
});

const recordSchema = z.discriminatedUnion("resource", [
  z.object({
    resource: z.literal("parties"),
    ...base.shape,
    name: z.string().trim().min(1),
    companyName: z.string().optional().nullable(),
    partyType: z.nativeEnum(PartyType).default(PartyType.CUSTOMER),
    contactPerson: z.string().optional().nullable(),
    phone: z.string().optional().nullable(),
    email: z.string().email().optional().or(z.literal("")),
    address: z.string().optional().nullable(),
    taxId: z.string().optional().nullable(),
    notes: z.string().optional().nullable(),
    isActive: z.boolean().optional(),
  }),
  z.object({
    resource: z.literal("projects"),
    ...base.shape,
    name: z.string().trim().min(1),
    projectType: z.nativeEnum(ProjectType),
    partyId: z.string().uuid().optional().nullable(),
    tenderNumber: z.string().optional().nullable(),
    tenderId: z.string().optional().nullable(),
    workOrderNumber: z.string().optional().nullable(),
    department: z.string().optional().nullable(),
    location: z.string().optional().nullable(),
    description: z.string().optional().nullable(),
    startDate: z.coerce.date().optional().nullable(),
    endDate: z.coerce.date().optional().nullable(),
    status: z.nativeEnum(ProjectStatus).optional(),
  }),
  z.object({
    resource: z.literal("products"),
    ...base.shape,
    name: z.string().trim().min(1),
    description: z.string().optional().nullable(),
    sku: z.string().optional().nullable(),
    unit: z.string().optional().nullable(),
    defaultRate: z.coerce.number().nonnegative().optional().nullable(),
    isActive: z.boolean().optional(),
  }),
  z.object({
    resource: z.literal("documents"),
    ...base.shape,
    documentType: z.nativeEnum(DocumentType),
    partyId: z.string().uuid().optional().nullable(),
    projectId: z.string().uuid().optional().nullable(),
    templateId: z.string().uuid().optional().nullable(),
    documentDate: z.coerce.date().optional(),
    validUntil: z.coerce.date().optional().nullable(),
    referenceNumber: z.string().optional().nullable(),
    subject: z.string().optional().nullable(),
    notes: z.string().optional().nullable(),
    terms: z.string().optional().nullable(),
    partyRole: z
      .enum(["CUSTOMER", "SUPPLIER", "CONTRACTOR", "RECEIVER", "OTHER"])
      .optional(),
    discountType: z.enum(["FIXED", "PERCENTAGE"]).optional().nullable(),
    discountValue: z.coerce.number().nonnegative().optional().nullable(),
    taxRate: z.coerce.number().nonnegative().optional().nullable(),
    items: z.array(itemSchema).default([]),
    customFields: z.record(z.string(), z.unknown()).default({}),
  }),
]);

export async function GET(
  request: Request,
  context: { params: Promise<{ resource: string }> }
) {
  const { resource } = await context.params;
  const parsedResource = resourceSchema.safeParse(resource);
  if (!parsedResource.success) return apiNotFound("Unknown resource");

  const auth = await requireBusinessAccess(request, UserRole.VIEWER);
  if ("response" in auth) return auth.response;

  const { businessId } = auth;
  const params = new URL(request.url).searchParams;
  const q = params.get("q")?.trim();

  if (resource === "parties") {
    return NextResponse.json(
      await prisma.party.findMany({
        where: {
          businessId,
          ...(q
            ? {
                OR: [
                  { name: { contains: q, mode: "insensitive" } },
                  { companyName: { contains: q, mode: "insensitive" } },
                  { phone: { contains: q, mode: "insensitive" } },
                ],
              }
            : {}),
        },
        orderBy: { name: "asc" },
      })
    );
  }

  if (resource === "projects") {
    return NextResponse.json(
      await prisma.project.findMany({
        where: {
          businessId,
          ...(q
            ? {
                OR: [
                  { name: { contains: q, mode: "insensitive" } },
                  { tenderNumber: { contains: q, mode: "insensitive" } },
                  { workOrderNumber: { contains: q, mode: "insensitive" } },
                  { location: { contains: q, mode: "insensitive" } },
                ],
              }
            : {}),
        },
        include: { party: { select: { id: true, name: true } } },
        orderBy: { updatedAt: "desc" },
      })
    );
  }

  if (resource === "products") {
    return NextResponse.json(
      await prisma.product.findMany({
        where: {
          businessId,
          ...(q
            ? {
                OR: [
                  { name: { contains: q, mode: "insensitive" } },
                  { sku: { contains: q, mode: "insensitive" } },
                ],
              }
            : {}),
        },
        orderBy: { name: "asc" },
      })
    );
  }

  const filters = z
    .object({
      type: z.nativeEnum(DocumentType).optional(),
      status: z.enum(["DRAFT", "ISSUED", "CANCELLED"]).optional(),
      partyId: z.string().uuid().optional(),
      projectId: z.string().uuid().optional(),
      from: z.coerce.date().optional(),
      to: z.coerce.date().optional(),
    })
    .safeParse({
      type: params.get("type") || undefined,
      status: params.get("status") || undefined,
      partyId: params.get("partyId") || undefined,
      projectId: params.get("projectId") || undefined,
      from: params.get("from") || undefined,
      to: params.get("to") || undefined,
    });

  if (!filters.success) return apiError("Invalid document filter", 400);

  const { type, status, partyId, projectId, from, to } = filters.data;
  return NextResponse.json(
    await prisma.document.findMany({
      where: {
        businessId,
        documentType: type,
        status,
        partyId,
        projectId,
        ...(from || to
          ? {
              documentDate: {
                ...(from ? { gte: from } : {}),
                ...(to ? { lte: to } : {}),
              },
            }
          : {}),
        ...(q
          ? {
              OR: [
                { documentNumber: { contains: q, mode: "insensitive" } },
                { subject: { contains: q, mode: "insensitive" } },
                { referenceNumber: { contains: q, mode: "insensitive" } },
                { party: { name: { contains: q, mode: "insensitive" } } },
              ],
            }
          : {}),
      },
      include: {
        party: { select: { name: true } },
        project: { select: { name: true } },
        _count: { select: { items: true } },
      },
      orderBy: { updatedAt: "desc" },
      take: 200,
    })
  );
}

export async function POST(
  request: Request,
  context: { params: Promise<{ resource: string }> }
) {
  const { resource } = await context.params;
  const parsedResource = resourceSchema.safeParse(resource);
  if (!parsedResource.success) return apiNotFound("Unknown resource");

  const body = (await request.json().catch(() => null)) as Record<
    string,
    unknown
  > | null;
  const bodyBusinessId =
    typeof body?.businessId === "string" ? body.businessId : undefined;

  const auth = await requireBusinessAccess(
    request,
    UserRole.OPERATOR,
    bodyBusinessId
  );
  if ("response" in auth) return auth.response;

  const parsed = recordSchema.safeParse({ ...body, resource });
  if (!parsed.success) {
    return apiError("Invalid input", 400, parsed.error.flatten());
  }
  if (parsed.data.businessId !== auth.businessId) {
    return apiError("Business mismatch", 400);
  }

  try {
    if (parsed.data.resource === "parties") {
      const { resource: _r, businessId, ...data } = parsed.data;
      void _r;
      const row = await prisma.party.create({
        data: { ...data, email: data.email || null, businessId },
      });
      return NextResponse.json(row, { status: 201 });
    }

    if (parsed.data.resource === "projects") {
      const { resource: _r, businessId, ...data } = parsed.data;
      void _r;
      if (
        data.partyId &&
        !(await prisma.party.findFirst({
          where: { id: data.partyId, businessId },
        }))
      ) {
        return apiError("Party not found in this business", 400);
      }
      return NextResponse.json(
        await prisma.project.create({ data: { ...data, businessId } }),
        { status: 201 }
      );
    }

    if (parsed.data.resource === "products") {
      const { resource: _r, businessId, ...data } = parsed.data;
      void _r;
      return NextResponse.json(
        await prisma.product.create({
          data: {
            ...data,
            sku: data.sku?.trim() || null,
            businessId,
            defaultRate:
              data.defaultRate == null
                ? null
                : new Prisma.Decimal(data.defaultRate),
          },
        }),
        { status: 201 }
      );
    }

    const data = parsed.data;
    const [business, party, project, template] = await Promise.all([
      prisma.business.findFirst({
        where: {
          id: data.businessId,
          members: { some: { userId: auth.user.id } },
        },
      }),
      data.partyId
        ? prisma.party.findFirst({
            where: { id: data.partyId, businessId: data.businessId },
          })
        : null,
      data.projectId
        ? prisma.project.findFirst({
            where: { id: data.projectId, businessId: data.businessId },
          })
        : null,
      data.templateId
        ? prisma.documentTemplate.findFirst({
            where: { id: data.templateId, businessId: data.businessId },
          })
        : null,
    ]);

    if (
      !business ||
      (data.partyId && !party) ||
      (data.projectId && !project) ||
      (data.templateId && !template)
    ) {
      return apiError("Related record not found in this business", 400);
    }

    const productIds = [
      ...new Set(
        data.items.flatMap((item) => (item.productId ? [item.productId] : []))
      ),
    ];
    if (
      productIds.length &&
      (await prisma.product.count({
        where: { businessId: data.businessId, id: { in: productIds } },
      })) !== productIds.length
    ) {
      return apiError("Every selected product must belong to this business", 400);
    }

    const calc = calculateDocumentTotals({
      documentType: data.documentType,
      items: data.items,
      discountType: data.discountType,
      discountValue: data.discountValue,
      taxRate: data.taxRate,
      customFields: data.customFields,
    });
    if (!calc.ok) return apiError(calc.error, 400);

    const typeConfig = DOCUMENT_TYPE_CONFIG[data.documentType];

    const row = await prisma.document.create({
      data: {
        businessId: data.businessId,
        createdById: auth.user.id,
        documentType: data.documentType,
        partyId: data.partyId,
        projectId: data.projectId,
        templateId: data.templateId,
        documentDate: data.documentDate,
        validUntil: data.validUntil,
        referenceNumber: data.referenceNumber,
        subject: data.subject,
        notes: data.notes,
        terms: data.terms,
        partyRole: data.partyRole ?? typeConfig.defaultPartyRole,
        discountType: data.discountType,
        discountValue:
          data.discountValue == null
            ? null
            : new Prisma.Decimal(data.discountValue),
        discountAmount: calc.discountAmount,
        subtotal: calc.subtotal,
        taxRate:
          data.taxRate == null ? null : new Prisma.Decimal(data.taxRate),
        taxAmount: calc.taxAmount,
        totalAmount: calc.totalAmount,
        amountInWords: calc.amountInWords,
        businessSnapshot: {
          name: business.name,
          nameBn: business.nameBn,
          logo: business.logo,
          address: business.address,
          phone: business.phone,
          email: business.email,
          website: business.website,
          footerText: business.footerText,
          currency: business.currency,
        },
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
        customFields: JSON.parse(
          JSON.stringify(data.customFields)
        ) as Prisma.InputJsonObject,
        items: {
          create: calc.items,
        },
        auditLogs: {
          create: {
            userId: auth.user.id,
            action: "DOCUMENT_CREATED",
            details: { status: "DRAFT", documentType: data.documentType },
          },
        },
      },
      include: { items: true },
    });

    return NextResponse.json(row, { status: 201 });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return apiError("A record with this unique value already exists", 409);
    }
    console.error("Admin resource create failed", error);
    return apiError("Unable to save this record", 500);
  }
}
