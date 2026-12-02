import { NextResponse } from "next/server";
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
import { DOCUMENT_TYPE_CONFIG } from "@/features/documents/document-config";

const shortBusiness = (name: string) =>
  name
    .replace(/[^a-zA-Z]/g, "")
    .toUpperCase()
    .slice(0, 3) || "BIZ";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const user = await getAdminUser();
  if (!user) return apiUnauthorized();

  const document = await prisma.document.findFirst({ where: { id } });
  if (!document) return apiNotFound("Document not found");

  const membership = await canAccessBusiness(user.id, document.businessId);
  if (!membership) return apiNotFound("Document not found");
  if (!hasMinimumRole(membership.role, UserRole.ADMIN)) {
    return apiForbidden("Issuing documents requires Admin role or higher");
  }
  if (document.status !== "DRAFT") {
    return apiError("Only drafts can be issued", 409);
  }

  const businessName =
    (document.businessSnapshot as { name?: string }).name ?? "Business";
  const year = "ALL";
  const sequenceKey = {
    businessId_documentType_fiscalYear: {
      businessId: document.businessId,
      documentType: document.documentType,
      fiscalYear: year,
    },
  };
  const typePrefix = DOCUMENT_TYPE_CONFIG[document.documentType].prefix;

  try {
    let issued;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        issued = await prisma.$transaction(
          async (tx) => {
            const sequence = await tx.documentSequence.upsert({
              where: sequenceKey,
              create: {
                businessId: document.businessId,
                documentType: document.documentType,
                fiscalYear: year,
                prefix: `${shortBusiness(businessName)}-${typePrefix}`,
                lastNumber: 1,
                padding: 4,
              },
              update: { lastNumber: { increment: 1 } },
            });
            const number = `${sequence.prefix}-${String(sequence.lastNumber).padStart(sequence.padding, "0")}`;
            const updated = await tx.document.updateMany({
              where: {
                id,
                businessId: document.businessId,
                status: "DRAFT",
                documentNumber: null,
              },
              data: {
                documentNumber: number,
                status: "ISSUED",
                issuedAt: new Date(),
              },
            });
            if (updated.count !== 1) {
              throw new Error("Document changed before issue");
            }
            await tx.auditLog.create({
              data: {
                userId: user.id,
                documentId: id,
                action: "DOCUMENT_ISSUED",
                details: { number },
              },
            });
            return tx.document.findUniqueOrThrow({
              where: { id },
              include: { items: true },
            });
          },
          { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
        );
        break;
      } catch (error) {
        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === "P2034" &&
          attempt < 2
        ) {
          continue;
        }
        throw error;
      }
    }
    return NextResponse.json(issued);
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      ["P2002", "P2034"].includes(error.code)
    ) {
      return apiError("Numbering conflict; please retry issuing", 409);
    }
    console.error("Document issue failed", error);
    return apiError("Unable to issue document", 409);
  }
}
