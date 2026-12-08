import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ApiError, handleApiError, parseJsonBody } from "@/lib/api-error";
import { updateAnnouncementSchema } from "@/lib/validators";
import { recordAuditLog } from "@/lib/audit";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(req: NextRequest, context: RouteContext) {
  try {
    const auth = await requireAuth(req, ["ADMIN"]);
    const { id } = await context.params;
    const existing = await prisma.announcement.findUnique({ where: { id } });

    if (!existing) {
      throw new ApiError(404, "Announcement not found.", "NOT_FOUND");
    }

    const raw = await parseJsonBody(req);
    const data = updateAnnouncementSchema.parse(raw);

    const announcement = await prisma.announcement.update({
      where: { id },
      data,
    });

    await recordAuditLog({
      actorId: auth.sub,
      actorEmail: auth.email,
      action: "UPDATE_ANNOUNCEMENT",
      entityType: "ANNOUNCEMENT",
      entityId: announcement.id,
      summary: `Updated notice: ${announcement.title}`,
    });

    return NextResponse.json({ announcement });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(req: NextRequest, context: RouteContext) {
  try {
    const auth = await requireAuth(req, ["ADMIN"]);
    const { id } = await context.params;
    const existing = await prisma.announcement.findUnique({ where: { id } });

    if (!existing) {
      throw new ApiError(404, "Announcement not found.", "NOT_FOUND");
    }

    await prisma.announcement.delete({ where: { id } });

    await recordAuditLog({
      actorId: auth.sub,
      actorEmail: auth.email,
      action: "DELETE_ANNOUNCEMENT",
      entityType: "ANNOUNCEMENT",
      entityId: id,
      summary: `Deleted notice: ${existing.title}`,
    });

    return NextResponse.json({ deleted: true, id });
  } catch (error) {
    return handleApiError(error);
  }
}
