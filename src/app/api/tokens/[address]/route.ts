import { NextRequest, NextResponse } from "next/server";
import type { Address } from "viem";
import { ensureDatabaseReady } from "@/lib/db";
import { getOnChainTokenMetadata } from "@/lib/providers/avalanche/client";
import {
  getMarketQuotesByIds,
  getTokenHistoricalChart,
} from "@/lib/providers/market-data/coingecko";
import { getDexScreenerAvalancheMetrics } from "@/lib/providers/market-data/dexscreener";
import { isValidEvmAddress } from "@/lib/utils";
import type { AvalancheChainId } from "@/networks/avalanche";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ address: string }> }
) {
  try {
    const { address } = await context.params;
    if (!isValidEvmAddress(address)) {
      return NextResponse.json(
        { error: "Invalid EVM token contract address." },
        { status: 400 }
      );
    }

    const { searchParams } = new URL(req.url);
    const daysParam = Number(searchParams.get("days") || 7);
    const days: 1 | 7 | 30 = daysParam === 1 ? 1 : daysParam === 30 ? 30 : 7;
    const chainId: AvalancheChainId = 43114;

    const prisma = await ensureDatabaseReady();

    const cachedToken = await prisma.tokenCache.findFirst({
      where: {
        address: { equals: address, mode: "insensitive" },
        network: { chainId: 43114 },
      },
      include: { network: true },
    });

    const [onChain, quotes, dexMetrics, chart] = await Promise.all([
      getOnChainTokenMetadata(chainId, address as Address),
      cachedToken?.coingeckoId
        ? getMarketQuotesByIds([cachedToken.coingeckoId])
        : Promise.resolve({} as Record<string, never>),
      getDexScreenerAvalancheMetrics([address]),
      cachedToken?.coingeckoId
        ? getTokenHistoricalChart(cachedToken.coingeckoId, days)
        : Promise.resolve({ points: [], available: false, source: "Not indexed" }),
    ]);

    const quote = cachedToken?.coingeckoId ? quotes[cachedToken.coingeckoId] : undefined;
    const dex = dexMetrics[address.toLowerCase()];

    const priceUsd = quote?.priceUsd ?? dex?.priceUsd ?? null;
    const change24hPct = quote?.change24hPct ?? dex?.change24hPct ?? null;
    const marketCapUsd = quote?.marketCapUsd ?? dex?.marketCapUsd ?? null;
    const volume24hUsd = quote?.volume24hUsd ?? dex?.volume24hUsd ?? null;

    return NextResponse.json({
      data: {
        address,
        chainId,
        name: onChain.name ?? cachedToken?.name ?? "Unknown ERC-20 Contract",
        symbol: onChain.symbol ?? cachedToken?.symbol ?? "UNKNOWN",
        decimals: onChain.decimals ?? cachedToken?.decimals ?? null,
        logoUrl: cachedToken?.logoUrl ?? quote?.imageUrl ?? null,
        totalSupply: onChain.totalSupply,
        formattedTotalSupply: onChain.formattedTotalSupply,
        onChainVerified: onChain.onChainVerified,
        website: cachedToken?.website ?? null,
        coingeckoId: cachedToken?.coingeckoId ?? null,
        priceUsd,
        change24hPct,
        marketCapUsd,
        volume24hUsd,
        circulatingSupply: quote?.circulatingSupply ?? null,
        priceStatus:
          priceUsd !== null
            ? "available"
            : !cachedToken?.coingeckoId
              ? "not_indexed"
              : "unavailable",
        priceSource: quote?.priceUsd
          ? quote.source + (dex?.volume24hUsd ? " + DexScreener" : "")
          : dex?.priceUsd
            ? "DexScreener Free API"
            : "On-chain ERC-20",
        updatedAt: new Date().toISOString(),
        chart,
      },
    });
  } catch (err) {
    console.error("GET /api/tokens/[address] error:", err);
    return NextResponse.json(
      { error: "Failed to load token details." },
      { status: 500 }
    );
  }
}
