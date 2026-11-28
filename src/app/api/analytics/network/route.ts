import { NextRequest, NextResponse } from "next/server";
import { getNetworkTelemetry } from "@/lib/providers/avalanche/client";
import { getAvaxPriceQuote } from "@/lib/providers/market-data/coingecko";
import {
  DEFAULT_CHAIN_ID,
  isSupportedAvalancheChain,
  type AvalancheChainId,
} from "@/networks/avalanche";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const chainParam = Number(searchParams.get("chainId"));
  const chainId: AvalancheChainId = isSupportedAvalancheChain(chainParam)
    ? chainParam
    : DEFAULT_CHAIN_ID;

  const [telemetry, avaxQuote] = await Promise.all([
    getNetworkTelemetry(chainId),
    getAvaxPriceQuote(),
  ]);

  return NextResponse.json({
    data: {
      telemetry,
      avaxMarket: avaxQuote,
    },
  });
}
