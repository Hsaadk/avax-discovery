import { NextRequest, NextResponse } from "next/server";
import { ensureDatabaseReady } from "@/lib/db";
import { PROJECT_INCLUDE, serializeProject } from "@/lib/serializers";

export async function GET(req: NextRequest) {
  try {
    const prisma = await ensureDatabaseReady();
    const { searchParams } = new URL(req.url);

    const category = searchParams.get("category")?.trim();
    const network = searchParams.get("network")?.trim();
    const status = searchParams.get("status")?.trim();
    const verification = searchParams.get("verification")?.trim();
    const featured = searchParams.get("featured");
    const projectType = searchParams.get("type")?.trim();
    const q = searchParams.get("q")?.trim();
    const sort = searchParams.get("sort") || "featured";
    const page = Math.max(1, Number(searchParams.get("page") || 1));
    const limit = Math.min(50, Math.max(1, Number(searchParams.get("limit") || 24)));

    const where: Record<string, unknown> = {};

    if (category && category !== "all") {
      where.category = { slug: category };
    }
    if (network && network !== "all") {
      const chainId = Number(network);
      where.networks = {
        some: {
          network: Number.isFinite(chainId) ? { chainId } : { slug: network },
        },
      };
    }
    if (status && status !== "all") {
      where.status = status.toUpperCase();
    }
    if (verification && verification !== "all") {
      where.verificationStatus = verification.toUpperCase();
    }
    if (featured === "true") {
      where.featured = true;
    }
    if (projectType && projectType !== "all") {
      where.projectType = projectType.toUpperCase();
    }
    if (q) {
      where.OR = [
        { name: { contains: q, mode: "insensitive" } },
        { tagline: { contains: q, mode: "insensitive" } },
        { description: { contains: q, mode: "insensitive" } },
      ];
    }

    const orderBy =
      sort === "alphabetical"
        ? [{ name: "asc" as const }]
        : sort === "recent"
          ? [{ createdAt: "desc" as const }]
          : [{ featured: "desc" as const }, { name: "asc" as const }];

    const [total, rows, categories, networks] = await Promise.all([
      prisma.project.count({ where }),
      prisma.project.findMany({
        where,
        include: PROJECT_INCLUDE,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.category.findMany({ orderBy: { sortOrder: "asc" } }),
      prisma.network.findMany({ orderBy: { chainId: "desc" } }),
    ]);

    return NextResponse.json({
      data: rows.map(serializeProject),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
      filters: {
        categories,
        networks,
      },
    });
  } catch (err) {
    console.error("GET /api/projects error:", err);
    return NextResponse.json(
      { error: "Failed to load projects directory." },
      { status: 500 }
    );
  }
}
