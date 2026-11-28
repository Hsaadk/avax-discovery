import { NextRequest, NextResponse } from "next/server";
import { getRecentBlocks } from "@/lib/providers/avalanche/client";
import {
  DEFAULT_CHAIN_ID,
  isSupportedAvalancheChain,
  type AvalancheChainId,
} from "@/networks/avalanche";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const chainParam = Number(searchParams.get("chainId"));
  const count = Math.min(15, Math.max(1, Number(searchParams.get("count") || 10)));
  const chainId: AvalancheChainId = isSupportedAvalancheChain(chainParam)
    ? chainParam
    : DEFAULT_CHAIN_ID;

  const result = await getRecentBlocks(chainId, count);
  return NextResponse.json({
    data: result.blocks,
    meta: {
      chainId,
      updatedAt: result.updatedAt,
      error: result.error ?? null,
    },
  });
}
