import { NextResponse } from "next/server";
import { z } from "zod";
import { UserRole } from "@prisma/client";
import { canAccessBusiness, getAdminUser, hasMinimumRole } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { apiError, apiForbidden, apiNotFound, apiUnauthorized } from "@/lib/api-response";

const logoSchema = z
  .string()
  .trim()
  .refine(
    (val) => val === "" || val.startsWith("/") || /^https?:\/\//i.test(val),
    "Logo must be a valid URL or a local path starting with /"
  )
  .nullable()
  .optional();

const businessPatch = z.object({ name: z.string().trim().min(2).optional(), nameBn: z.string().nullable().optional(), logo: logoSchema, address: z.string().nullable().optional(), phone: z.string().nullable().optional(), email: z.string().email().nullable().or(z.literal("")).optional(), website: z.string().url().nullable().or(z.literal("")).optional(), footerText: z.string().nullable().optional(), currency: z.string().trim().length(3).optional(), isActive: z.boolean().optional() }).strict();

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const user = await getAdminUser();
  if (!user) return apiUnauthorized();
  const membership = await canAccessBusiness(user.id, id);
  if (!membership) return apiNotFound("Business not found");
  if (!hasMinimumRole(membership.role, UserRole.ADMIN)) return apiForbidden("Editing business profiles requires Admin or Owner role");
  const parsed = businessPatch.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiError("Invalid business profile", 400, parsed.error.flatten());
  const row = await prisma.business.update({ where: { id }, data: { ...parsed.data, logo: parsed.data.logo || null, email: parsed.data.email || null, website: parsed.data.website || null } });
  return NextResponse.json(row);
}
