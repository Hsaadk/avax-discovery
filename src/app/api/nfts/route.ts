import { NextRequest, NextResponse } from "next/server";
import { ensureDatabaseReady } from "@/lib/db";
import { nftProvider } from "@/lib/providers/nft";

export async function GET(req: NextRequest) {
  try {
    const prisma = await ensureDatabaseReady();
    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q")?.trim();
    const category = searchParams.get("category")?.trim();
    const network = searchParams.get("network")?.trim();

    const where: Record<string, unknown> = {};
    if (category && category !== "all") {
      where.category = category;
    }
    if (network && network !== "all") {
      const cid = Number(network);
      where.network = Number.isFinite(cid) ? { chainId: cid } : { slug: network };
    }
    if (q) {
      where.OR = [
        { name: { contains: q, mode: "insensitive" } },
        { description: { contains: q, mode: "insensitive" } },
        { contractAddress: { contains: q, mode: "insensitive" } },
      ];
    }

    const collections = await prisma.nftCollection.findMany({
      where,
      include: { network: true },
      orderBy: { name: "asc" },
    });

    return NextResponse.json({
      data: collections.map((c) => ({
        ...c,
        lastReviewedAt: c.lastReviewedAt ? c.lastReviewedAt.toISOString() : null,
      })),
      meta: {
        total: collections.length,
        nftIndexerConfigured: nftProvider.isConfigured(),
        updatedAt: new Date().toISOString(),
      },
    });
  } catch (err) {
    console.error("GET /api/nfts error:", err);
    return NextResponse.json({ error: "Failed to load NFT collections." }, { status: 500 });
  }
}
