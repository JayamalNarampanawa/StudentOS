import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { handleApiError } from "@/lib/api-error";

export async function GET(req: NextRequest) {
  try {
    await requireAuth(req, ["ADMIN"]);
    const { searchParams } = req.nextUrl;
    const limitParam = Number(searchParams.get("limit") ?? "25");
    const limit = Math.min(
      100,
      Math.max(1, Number.isNaN(limitParam) ? 25 : limitParam)
    );
    const entityType = (searchParams.get("entityType") ?? "ALL").toUpperCase();
    const search = (searchParams.get("search") ?? "").trim();

    const where: Prisma.AuditLogWhereInput = {};
    if (
      entityType !== "ALL" &&
      ["AUTH", "STUDENT", "COURSE", "ENROLLMENT"].includes(entityType)
    ) {
      where.entityType = entityType;
    }
    if (search) {
      where.OR = [
        { summary: { contains: search, mode: "insensitive" } },
        { action: { contains: search, mode: "insensitive" } },
        { actorEmail: { contains: search, mode: "insensitive" } },
      ];
    }

    const logs = await prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: limit,
    });

    return NextResponse.json({
      data: logs.map((log) => ({
        id: log.id,
        actorEmail: log.actorEmail,
        action: log.action,
        entityType: log.entityType,
        entityId: log.entityId,
        summary: log.summary,
        createdAt: log.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
