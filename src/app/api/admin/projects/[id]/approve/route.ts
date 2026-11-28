import { NextRequest, NextResponse } from "next/server";
import { ensureDatabaseReady } from "@/lib/db";
import { getAdminSession } from "@/lib/security/auth";
import { safeJsonParse, slugify } from "@/lib/utils";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const prisma = await ensureDatabaseReady();

    const submission = await prisma.projectSubmission.findUnique({
      where: { id },
    });

    if (!submission) {
      return NextResponse.json({ error: "Submission not found." }, { status: 404 });
    }
    if (submission.submissionStatus === "APPROVED") {
      return NextResponse.json({ error: "Submission is already approved." }, { status: 409 });
    }

    const baseSlug = slugify(submission.projectName) || `project-${Date.now()}`;
    const existing = await prisma.project.findUnique({ where: { slug: baseSlug } });
    const finalSlug = existing ? `${baseSlug}-${Date.now().toString(36)}` : baseSlug;

    const auditUrls = safeJsonParse<string[]>(submission.auditLinks, []).map((url, idx) => ({
      label: `Submitted Audit Reference #${idx + 1}`,
      url,
    }));

    const project = await prisma.project.create({
      data: {
        name: submission.projectName,
        slug: finalSlug,
        tagline: submission.tagline,
        description: submission.description,
        logoUrl: submission.logoUrl,
        website: submission.website,
        documentationUrl: submission.documentationUrl,
        twitterUrl: submission.twitterUrl,
        discordUrl: submission.discordUrl,
        telegramUrl: submission.telegramUrl,
        githubUrl: submission.githubUrl,
        categoryId: submission.categoryId,
        projectType: "PROJECT",
        status: "ACTIVE",
        // Never automatically mark a submitted project as verified
        verificationStatus: "LISTED",
        auditLinks: auditUrls.length > 0 ? JSON.stringify(auditUrls) : null,
        contractSourceNote: "Community submitted — listed pending independent contract verification.",
        featured: false,
        lastReviewedAt: new Date(),
      },
    });

    await prisma.projectNetwork.create({
      data: { projectId: project.id, networkId: submission.networkId },
    });

    const addresses = safeJsonParse<string[]>(submission.contractAddresses, []);
    for (let i = 0; i < addresses.length; i++) {
      await prisma.contract
        .create({
          data: {
            projectId: project.id,
            networkId: submission.networkId,
            label: `Submitted Contract #${i + 1}`,
            address: addresses[i],
            contractType: "SMART_CONTRACT",
            verificationStatus: "LISTED",
          },
        })
        .catch(() => null);
    }

    await prisma.projectSubmission.update({
      where: { id },
      data: {
        submissionStatus: "APPROVED",
        reviewedAt: new Date(),
      },
    });

    const adminUser = await prisma.user.findUnique({ where: { email: session.email } });
    if (adminUser) {
      await prisma.adminAuditLog.create({
        data: {
          adminUserId: adminUser.id,
          action: "APPROVE_SUBMISSION",
          entityType: "ProjectSubmission",
          entityId: id,
          details: `Approved "${submission.projectName}" -> /projects/${finalSlug} (status: LISTED)`,
        },
      });
    }

    return NextResponse.json({
      data: { projectId: project.id, slug: project.slug },
      message: "Submission approved and published as Listed.",
    });
  } catch (err) {
    console.error("POST /api/admin/projects/[id]/approve error:", err);
    return NextResponse.json({ error: "Failed to approve submission." }, { status: 500 });
  }
}
