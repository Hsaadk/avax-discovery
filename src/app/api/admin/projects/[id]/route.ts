import { NextRequest, NextResponse } from "next/server";
import { ensureDatabaseReady } from "@/lib/db";
import { getAdminSession } from "@/lib/security/auth";
import { adminProjectPatchSchema } from "@/lib/validation/schemas";
import { PROJECT_INCLUDE, serializeProject } from "@/lib/serializers";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const body = await req.json();
    const parsed = adminProjectPatchSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid update payload.", issues: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const prisma = await ensureDatabaseReady();
    const updated = await prisma.project.update({
      where: { id },
      data: {
        ...parsed.data,
        lastReviewedAt: new Date(),
      },
      include: PROJECT_INCLUDE,
    });

    const adminUser = await prisma.user.findUnique({ where: { email: session.email } });
    if (adminUser) {
      await prisma.adminAuditLog.create({
        data: {
          adminUserId: adminUser.id,
          action: "UPDATE_PROJECT",
          entityType: "Project",
          entityId: id,
          details: `Updated ${updated.name}: ${JSON.stringify(parsed.data)}`,
        },
      });
    }

    return NextResponse.json({ data: serializeProject(updated) });
  } catch (err) {
    console.error("PATCH /api/admin/projects/[id] error:", err);
    return NextResponse.json({ error: "Failed to update project." }, { status: 500 });
  }
}
