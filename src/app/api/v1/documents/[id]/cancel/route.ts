import { NextResponse } from "next/server";
import { z } from "zod";
import { UserRole } from "@prisma/client";
import { canAccessBusiness, getAdminUser, hasMinimumRole } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { apiError, apiForbidden, apiNotFound, apiUnauthorized } from "@/lib/api-response";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const user = await getAdminUser();
  if (!user) return apiUnauthorized();
  const parsed = z.object({ reason: z.string().trim().min(3).max(500) }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiError("A cancellation reason is required (minimum 3 characters)", 400);
  const document = await prisma.document.findFirst({ where: { id } });
  if (!document) return apiNotFound("Document not found");
  const membership = await canAccessBusiness(user.id, document.businessId);
  if (!membership) return apiNotFound("Document not found");
  if (!hasMinimumRole(membership.role, UserRole.ADMIN)) return apiForbidden("Cancelling issued documents requires Admin role or higher");
  if (document.status !== "ISSUED") return NextResponse.json({ error: "Only issued documents can be cancelled" }, { status: 409 });
  const [updated] = await prisma.$transaction([
    prisma.document.update({ where: { id }, data: { status: "CANCELLED", cancelledAt: new Date(), cancellationReason: parsed.data.reason } }),
    prisma.auditLog.create({ data: { userId: user.id, documentId: id, action: "DOCUMENT_CANCELLED", details: { reason: parsed.data.reason } } }),
  ]);
  return NextResponse.json(updated);
}
