import { NextResponse } from "next/server";
import { z } from "zod";
import { UserRole } from "@prisma/client";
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

const allowed = new Set(["parties", "projects", "products", "documents"]);

const patchSchema = z
  .object({
    name: z.string().trim().min(1).optional(),
    companyName: z.string().nullable().optional(),
    contactPerson: z.string().nullable().optional(),
    phone: z.string().nullable().optional(),
    email: z.string().email().nullable().or(z.literal("")).optional(),
    address: z.string().nullable().optional(),
    taxId: z.string().nullable().optional(),
    notes: z.string().nullable().optional(),
    description: z.string().nullable().optional(),
    unit: z.string().nullable().optional(),
    sku: z.string().nullable().optional(),
    defaultRate: z.coerce.number().nonnegative().nullable().optional(),
    isActive: z.boolean().optional(),
    partyType: z
      .enum(["CUSTOMER", "SUPPLIER", "CONTRACTOR", "BOTH", "OTHER"])
      .optional(),
    projectType: z.enum(["TENDER", "LOCAL"]).optional(),
    partyId: z.string().uuid().nullable().optional(),
    status: z.enum(["PLANNING", "ACTIVE", "COMPLETED", "CANCELLED"]).optional(),
    tenderNumber: z.string().nullable().optional(),
    tenderId: z.string().nullable().optional(),
    workOrderNumber: z.string().nullable().optional(),
    department: z.string().nullable().optional(),
    location: z.string().nullable().optional(),
    startDate: z.coerce.date().nullable().optional(),
    endDate: z.coerce.date().nullable().optional(),
    documentType: z
      .enum([
        "INVOICE",
        "DELIVERY_CHALLAN",
        "CASH_MEMO",
        "MONEY_RECEIPT",
        "QUOTATION",
        "PURCHASE_ORDER",
        "WORK_ORDER",
        "OTHER",
      ])
      .optional(),
    subject: z.string().nullable().optional(),
  })
  .strict();

export async function PATCH(
  request: Request,
  context: { params: Promise<{ resource: string; id: string }> }
) {
  const { resource, id } = await context.params;
  if (!allowed.has(resource)) return apiNotFound("Unknown resource");

  const user = await getAdminUser();
  if (!user) return apiUnauthorized();

  const body = await request.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return apiError("Invalid input", 400, parsed.error.flatten());
  }

  const record =
    resource === "parties"
      ? await prisma.party.findFirst({ where: { id } })
      : resource === "projects"
        ? await prisma.project.findFirst({ where: { id } })
        : resource === "products"
          ? await prisma.product.findFirst({ where: { id } })
          : await prisma.document.findFirst({ where: { id } });

  if (!record) return apiNotFound("Record not found");

  const membership = await canAccessBusiness(user.id, record.businessId);
  if (!membership) return apiNotFound("Record not found");
  if (!hasMinimumRole(membership.role, UserRole.OPERATOR)) {
    return apiForbidden("Editing records requires Operator role or higher");
  }
  if (resource === "documents") {
    return apiError(
      "Documents can only be edited while draft through the document editor",
      400
    );
  }

  const data = parsed.data;

  if (resource === "parties") {
    const {
      name,
      companyName,
      contactPerson,
      partyType,
      phone,
      email,
      address,
      taxId,
      notes,
      isActive,
    } = data;
    return NextResponse.json(
      await prisma.party.update({
        where: { id },
        data: {
          name,
          companyName,
          contactPerson,
          partyType,
          phone,
          email: email === "" ? null : email,
          address,
          taxId,
          notes,
          isActive,
        },
      })
    );
  }

  if (resource === "projects") {
    const {
      name,
      projectType,
      partyId,
      tenderNumber,
      tenderId,
      workOrderNumber,
      department,
      location,
      description,
      startDate,
      endDate,
      status,
    } = data;
    if (
      partyId &&
      !(await prisma.party.findFirst({
        where: { id: partyId, businessId: record.businessId },
      }))
    ) {
      return apiError("Selected party does not belong to this business", 400);
    }
    return NextResponse.json(
      await prisma.project.update({
        where: { id },
        data: {
          name,
          projectType,
          partyId,
          tenderNumber,
          tenderId,
          workOrderNumber,
          department,
          location,
          description,
          startDate,
          endDate,
          status,
        },
      })
    );
  }

  const { name, description, sku, unit, defaultRate, isActive } = data;
  return NextResponse.json(
    await prisma.product.update({
      where: { id },
      data: {
        name,
        description,
        sku: sku === "" ? null : sku,
        unit,
        defaultRate,
        isActive,
      },
    })
  );
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ resource: string; id: string }> }
) {
  const { resource, id } = await context.params;
  if (!["parties", "projects", "products"].includes(resource)) {
    return apiError("Deletion is not allowed for this resource", 405);
  }

  const user = await getAdminUser();
  if (!user) return apiUnauthorized();

  const record =
    resource === "parties"
      ? await prisma.party.findFirst({ where: { id } })
      : resource === "projects"
        ? await prisma.project.findFirst({ where: { id } })
        : await prisma.product.findFirst({ where: { id } });

  if (!record) return apiNotFound("Record not found");

  const membership = await canAccessBusiness(user.id, record.businessId);
  if (!membership) return apiNotFound("Record not found");
  if (!hasMinimumRole(membership.role, UserRole.ADMIN)) {
    return apiForbidden(
      "Deleting or deactivating records requires Admin role or higher"
    );
  }

  if (resource === "parties") {
    await prisma.party.update({ where: { id }, data: { isActive: false } });
  } else if (resource === "projects") {
    await prisma.project.update({
      where: { id },
      data: { status: "CANCELLED" },
    });
  } else {
    await prisma.product.update({ where: { id }, data: { isActive: false } });
  }

  return new Response(null, { status: 204 });
}
