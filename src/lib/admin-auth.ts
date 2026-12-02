import { getServerSession } from "next-auth";
import { UserRole } from "@prisma/client";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { apiError, apiForbidden, apiUnauthorized } from "@/lib/api-response";

const uuidSchema = z.string().uuid();

const ROLE_RANKS: Record<UserRole, number> = {
  OWNER: 4,
  ADMIN: 3,
  OPERATOR: 2,
  VIEWER: 1,
};

export function hasMinimumRole(userRole: UserRole, requiredRole: UserRole): boolean {
  return (ROLE_RANKS[userRole] ?? 0) >= (ROLE_RANKS[requiredRole] ?? 0);
}

export async function getAdminUser() {
  const session = await getServerSession(authOptions);
  const userId = session?.user?.id;
  if (!userId) return null;
  return prisma.user.findFirst({
    where: { id: userId, isActive: true },
  });
}

export async function canAccessBusiness(userId: string, businessId: string) {
  if (!uuidSchema.safeParse(businessId).success) return null;
  const membership = await prisma.businessMember.findUnique({
    where: { userId_businessId: { userId, businessId } },
    select: { role: true, business: true },
  });
  return membership;
}

export async function requireBusinessAccess(
  request: Request,
  requiredRole: UserRole = UserRole.VIEWER,
  explicitBusinessId?: string | null
) {
  const user = await getAdminUser();
  if (!user) {
    return { response: apiUnauthorized("Authentication required") };
  }

  const url = new URL(request.url);
  const businessId = explicitBusinessId ?? url.searchParams.get("businessId");

  if (!businessId) {
    return { response: apiError("businessId is required", 400) };
  }

  if (!uuidSchema.safeParse(businessId).success) {
    return { response: apiError("businessId must be a valid UUID", 400) };
  }

  const membership = await canAccessBusiness(user.id, businessId);
  if (!membership) {
    return { response: apiError("Business not found or access denied", 404) };
  }

  if (!hasMinimumRole(membership.role, requiredRole)) {
    return {
      response: apiForbidden(
        `Action requires ${requiredRole} role; your current role is ${membership.role}`
      ),
    };
  }

  return {
    user,
    businessId,
    role: membership.role,
    business: membership.business,
  };
}
