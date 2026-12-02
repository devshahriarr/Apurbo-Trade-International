import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminUser } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { apiError, apiForbidden, apiUnauthorized } from "@/lib/api-response";

export async function GET() {
  const user = await getAdminUser();
  if (!user) return apiUnauthorized();

  const businesses = await prisma.business.findMany({
    where: { members: { some: { userId: user.id } } },
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      nameBn: true,
      logo: true,
      address: true,
      phone: true,
      email: true,
      website: true,
      footerText: true,
      currency: true,
      isActive: true,
    },
  });
  return NextResponse.json(businesses);
}

export async function POST(request: Request) {
  const user = await getAdminUser();
  if (!user) return apiUnauthorized();

  const adminMembership = await prisma.businessMember.findFirst({
    where: { userId: user.id, role: { in: ["OWNER", "ADMIN"] } },
  });
  if (!adminMembership) {
    return apiForbidden("Only an owner or admin can add a business");
  }

  const parsed = z
    .object({
      name: z.string().trim().min(2),
      nameBn: z.string().optional(),
      logo: z.string().optional(),
      address: z.string().optional(),
      phone: z.string().optional(),
      email: z.string().email().optional().or(z.literal("")),
      website: z.string().url().optional().or(z.literal("")),
      footerText: z.string().optional(),
      currency: z.string().trim().length(3).default("BDT"),
    })
    .safeParse(await request.json().catch(() => null));

  if (!parsed.success) {
    return apiError("Invalid business details", 400, parsed.error.flatten());
  }

  const row = await prisma.$transaction(async (tx) => {
    const business = await tx.business.create({
      data: {
        ...parsed.data,
        logo: parsed.data.logo || null,
        email: parsed.data.email || null,
        website: parsed.data.website || null,
      },
    });
    await tx.businessMember.create({
      data: { userId: user.id, businessId: business.id, role: "OWNER" },
    });
    return business;
  });

  return NextResponse.json(row, { status: 201 });
}
