import { NextRequest, NextResponse } from "next/server";
import { ensureDatabaseReady } from "@/lib/db";
import { getMarketQuotesByIds } from "@/lib/providers/market-data/coingecko";
import { getDexScreenerAvalancheMetrics } from "@/lib/providers/market-data/dexscreener";
import type { TokenDTO } from "@/types";

export async function GET(req: NextRequest) {
  try {
    const prisma = await ensureDatabaseReady();
    const { searchParams } = new URL(req.url);

    const q = searchParams.get("q")?.trim();
    const sort = searchParams.get("sort") || "market_cap";
    const featured = searchParams.get("featured");

    const where: Record<string, unknown> = {
      network: { chainId: 43114 },
    };
    if (featured === "true") {
      where.isFeatured = true;
    }
    if (q) {
      where.OR = [
        { name: { contains: q, mode: "insensitive" } },
        { symbol: { contains: q, mode: "insensitive" } },
        { address: { contains: q, mode: "insensitive" } },
      ];
    }

    const tokens = await prisma.tokenCache.findMany({
      where,
      include: { network: true },
      orderBy: [{ isFeatured: "desc" }, { symbol: "asc" }],
    });

    const coingeckoIds = tokens
      .map((t) => t.coingeckoId)
      .filter((id): id is string => Boolean(id));
    const addresses = tokens.map((t) => t.address);

    const [quotes, dexMetrics] = await Promise.all([
      getMarketQuotesByIds(coingeckoIds),
      getDexScreenerAvalancheMetrics(addresses),
    ]);

    const nowIso = new Date().toISOString();

    const enriched: TokenDTO[] = tokens.map((t) => {
      const quote = t.coingeckoId ? quotes[t.coingeckoId] : undefined;
      const dex = dexMetrics[t.address.toLowerCase()];

      const priceUsd = quote?.priceUsd ?? dex?.priceUsd ?? null;
      const change24hPct = quote?.change24hPct ?? dex?.change24hPct ?? null;
      const marketCapUsd = quote?.marketCapUsd ?? dex?.marketCapUsd ?? null;
      const volume24hUsd = quote?.volume24hUsd ?? dex?.volume24hUsd ?? null;

      return {
        id: t.id,
        address: t.address,
        name: t.name,
        symbol: t.symbol,
        decimals: t.decimals,
        logoUrl: t.logoUrl ?? quote?.imageUrl ?? null,
        coingeckoId: t.coingeckoId,
        website: t.website,
        isFeatured: t.isFeatured,
        network: t.network,
        priceUsd,
        change24hPct,
        marketCapUsd,
        volume24hUsd,
        priceStatus:
          priceUsd !== null
            ? "available"
            : !t.coingeckoId
              ? "not_indexed"
              : "unavailable",
        priceSource: quote?.priceUsd
          ? quote.source + (dex?.volume24hUsd ? " + DexScreener" : "")
          : dex?.priceUsd
            ? "DexScreener Free API"
            : "On-chain ERC-20",
        priceUpdatedAt: quote?.updatedAt ?? nowIso,
      };
    });

    enriched.sort((a, b) => {
      if (sort === "price") {
        return (b.priceUsd ?? -1) - (a.priceUsd ?? -1);
      }
      if (sort === "volume") {
        return (b.volume24hUsd ?? -1) - (a.volume24hUsd ?? -1);
      }
      if (sort === "name") {
        return a.name.localeCompare(b.name);
      }
      return (b.marketCapUsd ?? -1) - (a.marketCapUsd ?? -1);
    });

    return NextResponse.json({
      data: enriched,
      meta: {
        total: enriched.length,
        updatedAt: nowIso,
      },
    });
  } catch (err) {
    console.error("GET /api/tokens error:", err);
    return NextResponse.json({ error: "Failed to load tokens." }, { status: 500 });
  }
}
