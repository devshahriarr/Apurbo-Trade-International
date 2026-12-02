import { NextResponse } from "next/server";
import { z } from "zod";
import { UserRole } from "@prisma/client";
import { canAccessBusiness, getAdminUser, hasMinimumRole } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { apiError, apiForbidden, apiNotFound, apiUnauthorized } from "@/lib/api-response";

export async function GET(request: Request) {
  const user = await getAdminUser();
  if (!user) return apiUnauthorized();
  const businessId = new URL(request.url).searchParams.get("businessId");
  if (!businessId || !(await canAccessBusiness(user.id, businessId))) return apiNotFound("Business not found");
  return NextResponse.json(await prisma.documentTemplate.findMany({ where: { businessId }, orderBy: [{ documentType: "asc" }, { name: "asc" }] }));
}

export async function POST(request: Request) {
  const user = await getAdminUser();
  if (!user) return apiUnauthorized();
  const parsed = z.object({ businessId: z.string().uuid(), documentType: z.enum(["INVOICE", "DELIVERY_CHALLAN", "CASH_MEMO", "MONEY_RECEIPT", "QUOTATION", "PURCHASE_ORDER", "WORK_ORDER", "OTHER"]), name: z.string().trim().min(2), designVariant: z.enum(["ORIGINAL", "MODERN"]), pageSize: z.enum(["A4", "A5", "LETTER", "CUSTOM"]).default("A4"), isDefault: z.boolean().default(false) }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiError("Invalid template details", 400, parsed.error.flatten());
  const membership = await canAccessBusiness(user.id, parsed.data.businessId);
  if (!membership) return apiNotFound("Business not found");
  if (!hasMinimumRole(membership.role, UserRole.ADMIN)) return apiForbidden("Configuring templates requires Admin role or higher");
  const row = await prisma.documentTemplate.create({ data: { ...parsed.data, config: { showLogo: true, showHeader: true, copiesPerPage: 1 } } });
  return NextResponse.json(row, { status: 201 });
}
