import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";

export interface LogAuditOptions {
  userId: string;
  documentId?: string | null;
  action: string;
  details?: Record<string, unknown>;
}

export async function createAuditLog({
  userId,
  documentId = null,
  action,
  details = {},
}: LogAuditOptions) {
  try {
    return await prisma.auditLog.create({
      data: {
        userId,
        documentId,
        action,
        details: JSON.parse(JSON.stringify(details)) as Prisma.InputJsonObject,
      },
    });
  } catch (error) {
    console.error("Failed to write audit log:", error);
    return null;
  }
}

