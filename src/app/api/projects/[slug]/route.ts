import { NextRequest, NextResponse } from "next/server";
import { ensureDatabaseReady } from "@/lib/db";
import { PROJECT_INCLUDE, serializeProject } from "@/lib/serializers";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const prisma = await ensureDatabaseReady();

    const project = await prisma.project.findUnique({
      where: { slug },
      include: PROJECT_INCLUDE,
    });

    if (!project) {
      return NextResponse.json({ error: "Project not found." }, { status: 404 });
    }

    const similar = await prisma.project.findMany({
      where: {
        categoryId: project.categoryId,
        id: { not: project.id },
      },
      include: PROJECT_INCLUDE,
      take: 3,
      orderBy: { featured: "desc" },
    });

    return NextResponse.json({
      data: serializeProject(project),
      similar: similar.map(serializeProject),
    });
  } catch (err) {
    console.error("GET /api/projects/[slug] error:", err);
    return NextResponse.json(
      { error: "Failed to load project details." },
      { status: 500 }
    );
  }
}
