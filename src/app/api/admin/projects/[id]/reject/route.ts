import { NextRequest, NextResponse } from "next/server";
import { ensureDatabaseReady } from "@/lib/db";
import { getAdminSession } from "@/lib/security/auth";
import { adminRejectSchema } from "@/lib/validation/schemas";

export async function POST(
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
    const parsed = adminRejectSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please provide a valid rejection reason." },
        { status: 400 }
      );
    }

    const prisma = await ensureDatabaseReady();
    const submission = await prisma.projectSubmission.findUnique({ where: { id } });
    if (!submission) {
      return NextResponse.json({ error: "Submission not found." }, { status: 404 });
    }

    await prisma.projectSubmission.update({
      where: { id },
      data: {
        submissionStatus: "REJECTED",
        reviewNotes: parsed.data.reviewNotes,
        reviewedAt: new Date(),
      },
    });

    const adminUser = await prisma.user.findUnique({ where: { email: session.email } });
    if (adminUser) {
      await prisma.adminAuditLog.create({
        data: {
          adminUserId: adminUser.id,
          action: "REJECT_SUBMISSION",
          entityType: "ProjectSubmission",
          entityId: id,
          details: `Rejected "${submission.projectName}": ${parsed.data.reviewNotes}`,
        },
      });
    }

    return NextResponse.json({ message: "Submission rejected." });
  } catch (err) {
    console.error("POST /api/admin/projects/[id]/reject error:", err);
    return NextResponse.json({ error: "Failed to reject submission." }, { status: 500 });
  }
}
