import { NextRequest, NextResponse } from "next/server";
import { ensureDatabaseReady } from "@/lib/db";
import { projectSubmissionSchema } from "@/lib/validation/schemas";
import { checkRateLimit } from "@/lib/security/auth";

export async function POST(req: NextRequest) {
  try {
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "local";

    const rate = checkRateLimit(`submit:${ip}`, 5, 60_000);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: `Too many submissions. Please wait ${rate.retryAfterSec}s before trying again.`,
        },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = projectSubmissionSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Validation failed. Please check your submission fields.",
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const prisma = await ensureDatabaseReady();

    // Verify category and network exist
    const [category, network] = await Promise.all([
      prisma.category.findUnique({ where: { id: data.categoryId } }),
      prisma.network.findUnique({ where: { id: data.networkId } }),
    ]);

    if (!category) {
      return NextResponse.json({ error: "Selected category does not exist." }, { status: 400 });
    }
    if (!network) {
      return NextResponse.json({ error: "Selected network does not exist." }, { status: 400 });
    }

    const submission = await prisma.projectSubmission.create({
      data: {
        projectName: data.projectName,
        logoUrl: data.logoUrl ?? null,
        tagline: data.tagline,
        description: data.description,
        website: data.website,
        documentationUrl: data.documentationUrl ?? null,
        twitterUrl: data.twitterUrl ?? null,
        discordUrl: data.discordUrl ?? null,
        telegramUrl: data.telegramUrl ?? null,
        githubUrl: data.githubUrl ?? null,
        contactEmail: data.contactEmail,
        categoryId: data.categoryId,
        networkId: data.networkId,
        contractAddresses:
          data.contractAddresses.length > 0 ? JSON.stringify(data.contractAddresses) : null,
        auditLinks: data.auditLinks.length > 0 ? JSON.stringify(data.auditLinks) : null,
        submissionStatus: "PENDING",
      },
    });

    return NextResponse.json(
      {
        data: {
          id: submission.id,
          projectName: submission.projectName,
          submissionStatus: submission.submissionStatus,
          submittedAt: submission.submittedAt.toISOString(),
        },
        message:
          "Project submitted for moderation. Approved listings will appear in the public directory as Listed until reviewed.",
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/projects/submit error:", err);
    return NextResponse.json(
      { error: "Unable to process project submission." },
      { status: 500 }
    );
  }
}
