import { NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { requireBusinessAccess } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const auth = await requireBusinessAccess(request, UserRole.VIEWER);
  if ("response" in auth) return auth.response;
  const { businessId } = auth;

  const [
    documents,
    invoices,
    challans,
    projects,
    draftCount,
    issuedCount,
    cancelledCount,
    issuedInvoiceAgg,
    recent,
    recentAudit,
  ] = await Promise.all([
    prisma.document.count({ where: { businessId } }),
    prisma.document.count({ where: { businessId, documentType: "INVOICE" } }),
    prisma.document.count({
      where: { businessId, documentType: "DELIVERY_CHALLAN" },
    }),
    prisma.project.count({ where: { businessId } }),
    prisma.document.count({ where: { businessId, status: "DRAFT" } }),
    prisma.document.count({ where: { businessId, status: "ISSUED" } }),
    prisma.document.count({ where: { businessId, status: "CANCELLED" } }),
    prisma.document.aggregate({
      where: {
        businessId,
        documentType: "INVOICE",
        status: "ISSUED",
      },
      _sum: { totalAmount: true },
    }),
    prisma.document.findMany({
      where: { businessId },
      include: {
        party: { select: { name: true } },
        project: { select: { name: true } },
      },
      orderBy: { updatedAt: "desc" },
      take: 6,
    }),
    prisma.auditLog.findMany({
      where: { document: { businessId } },
      include: {
        user: { select: { name: true } },
        document: { select: { documentNumber: true, documentType: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 8,
    }),
  ]);

  return NextResponse.json({
    documents,
    invoices,
    challans,
    projects,
    statusCounts: {
      draft: draftCount,
      issued: issuedCount,
      cancelled: cancelledCount,
    },
    issuedInvoiceTotal: issuedInvoiceAgg._sum.totalAmount?.toString() ?? "0",
    recent,
    recentAudit,
  });
}
