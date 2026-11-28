import { NextRequest, NextResponse } from "next/server";
import { getRecentTransactions } from "@/lib/providers/avalanche/client";
import {
  DEFAULT_CHAIN_ID,
  isSupportedAvalancheChain,
  type AvalancheChainId,
} from "@/networks/avalanche";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const chainParam = Number(searchParams.get("chainId"));
  const limit = Math.min(25, Math.max(1, Number(searchParams.get("limit") || 15)));
  const chainId: AvalancheChainId = isSupportedAvalancheChain(chainParam)
    ? chainParam
    : DEFAULT_CHAIN_ID;

  const result = await getRecentTransactions(chainId, limit);
  return NextResponse.json({
    data: result.transactions,
    meta: {
      chainId,
      updatedAt: result.updatedAt,
      error: result.error ?? null,
    },
  });
}
