import { NextRequest, NextResponse } from "next/server";
import { ensureDatabaseReady } from "@/lib/db";
import { getOpenSeaAvalancheCollectionData, nftProvider } from "@/lib/providers/nft";

function extractOpenSeaSlug(url: string | null | undefined): string | null {
  if (!url) return null;
  const match = url.match(/opensea\.io\/collection\/([^/?#]+)/i);
  return match?.[1] ?? null;
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const prisma = await ensureDatabaseReady();

    const collection = await prisma.nftCollection.findUnique({
      where: { slug },
      include: { network: true },
    });

    if (!collection) {
      return NextResponse.json({ error: "NFT collection not found." }, { status: 404 });
    }

    const osSlug = extractOpenSeaSlug(collection.marketplaceUrl);
    const openSea = await getOpenSeaAvalancheCollectionData(
      collection.contractAddress,
      osSlug
    );

    return NextResponse.json({
      data: {
        ...collection,
        lastReviewedAt: collection.lastReviewedAt
          ? collection.lastReviewedAt.toISOString()
          : null,
        openSea,
      },
      meta: {
        nftIndexerConfigured: nftProvider.isConfigured(),
        floorPriceAvailable: Boolean(openSea.stats?.floorPrice),
        floorPriceMessage: openSea.configured
          ? "Live NFT metadata powered by OpenSea v2 API."
          : "Live NFT floor prices and item galleries require a configured Avalanche NFT indexing provider (NFT_PROVIDER_API_KEY).",
      },
    });
  } catch (err) {
    console.error("GET /api/nfts/[slug] error:", err);
    return NextResponse.json(
      { error: "Failed to load NFT collection details." },
      { status: 500 }
    );
  }
}
