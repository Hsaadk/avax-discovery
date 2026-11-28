import { NextResponse } from "next/server";
import { ensureDatabaseReady } from "@/lib/db";
import { getAdminSession } from "@/lib/security/auth";
import { PROJECT_INCLUDE, serializeProject } from "@/lib/serializers";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const prisma = await ensureDatabaseReady();
    const [submissions, projects, auditLogs] = await Promise.all([
      prisma.projectSubmission.findMany({
        include: { category: true, network: true },
        orderBy: { submittedAt: "desc" },
      }),
      prisma.project.findMany({
        include: PROJECT_INCLUDE,
        orderBy: { updatedAt: "desc" },
      }),
      prisma.adminAuditLog.findMany({
        include: { adminUser: { select: { email: true, displayName: true } } },
        orderBy: { createdAt: "desc" },
        take: 30,
      }),
    ]);

    return NextResponse.json({
      data: {
        submissions,
        projects: projects.map(serializeProject),
        auditLogs,
      },
    });
  } catch (err) {
    console.error("GET /api/admin/submissions error:", err);
    return NextResponse.json({ error: "Failed to load admin dashboard data." }, { status: 500 });
  }
}
