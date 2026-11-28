import { NextRequest, NextResponse } from "next/server";
import { ensureDatabaseReady } from "@/lib/db";
import { isValidEvmAddress } from "@/lib/utils";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q")?.trim() || "";

    if (q.length < 1) {
      return NextResponse.json({
        data: {
          projects: [],
          tokens: [],
          nfts: [],
          categories: [],
          directAddress: null,
        },
      });
    }

    const prisma = await ensureDatabaseReady();

    const [projects, tokens, nfts, categories] = await Promise.all([
      prisma.project.findMany({
        where: {
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { tagline: { contains: q, mode: "insensitive" } },
            { contracts: { some: { address: { contains: q, mode: "insensitive" } } } },
          ],
        },
        include: { category: true },
        take: 6,
        orderBy: { featured: "desc" },
      }),
      prisma.tokenCache.findMany({
        where: {
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { symbol: { contains: q, mode: "insensitive" } },
            { address: { contains: q, mode: "insensitive" } },
          ],
        },
        include: { network: true },
        take: 6,
      }),
      prisma.nftCollection.findMany({
        where: {
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { category: { contains: q, mode: "insensitive" } },
            { contractAddress: { contains: q, mode: "insensitive" } },
          ],
        },
        include: { network: true },
        take: 4,
      }),
      prisma.category.findMany({
        where: {
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { description: { contains: q, mode: "insensitive" } },
          ],
        },
        take: 4,
      }),
    ]);

    return NextResponse.json({
      data: {
        projects: projects.map((p) => ({
          id: p.id,
          name: p.name,
          slug: p.slug,
          tagline: p.tagline,
          category: p.category.name,
          verificationStatus: p.verificationStatus,
        })),
        tokens: tokens.map((t) => ({
          id: t.id,
          name: t.name,
          symbol: t.symbol,
          address: t.address,
          chainId: t.network.chainId,
          networkName: t.network.name,
        })),
        nfts: nfts.map((n) => ({
          id: n.id,
          name: n.name,
          slug: n.slug,
          category: n.category,
          networkName: n.network.name,
        })),
        categories: categories.map((c) => ({
          id: c.id,
          name: c.name,
          slug: c.slug,
        })),
        directAddress: isValidEvmAddress(q) ? q : null,
      },
    });
  } catch (err) {
    console.error("GET /api/search error:", err);
    return NextResponse.json({ error: "Search failed." }, { status: 500 });
  }
}
