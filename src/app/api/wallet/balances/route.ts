import { NextRequest, NextResponse } from "next/server";
import type { Address } from "viem";
import { ensureDatabaseReady } from "@/lib/db";
import { getErc20Balance, getNativeBalance } from "@/lib/providers/avalanche/client";
import { isValidEvmAddress } from "@/lib/utils";
import {
  DEFAULT_CHAIN_ID,
  isSupportedAvalancheChain,
  type AvalancheChainId,
} from "@/networks/avalanche";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const address = searchParams.get("address")?.trim() || "";
    const chainParam = Number(searchParams.get("chainId"));
    const chainId: AvalancheChainId = isSupportedAvalancheChain(chainParam)
      ? chainParam
      : DEFAULT_CHAIN_ID;

    if (!isValidEvmAddress(address)) {
      return NextResponse.json({ error: "Valid EVM address is required." }, { status: 400 });
    }

    const prisma = await ensureDatabaseReady();
    const tokens = await prisma.tokenCache.findMany({
      where: { network: { chainId } },
      orderBy: [{ isFeatured: "desc" }, { symbol: "asc" }],
    });

    const [native, erc20Results] = await Promise.all([
      getNativeBalance(chainId, address as Address).catch(() => null),
      Promise.all(
        tokens.map(async (token) => {
          const bal = await getErc20Balance(
            chainId,
            token.address as Address,
            address as Address,
            token.decimals
          );
          return {
            address: token.address,
            name: token.name,
            symbol: token.symbol,
            decimals: token.decimals,
            balanceFormatted: bal?.formatted ?? null,
            balanceRaw: bal?.raw ?? null,
            status: bal ? "available" : "unavailable",
          };
        })
      ),
    ]);

    return NextResponse.json({
      data: {
        address,
        chainId,
        nativeAvax: native,
        tokens: erc20Results,
        updatedAt: new Date().toISOString(),
      },
    });
  } catch (err) {
    console.error("GET /api/wallet/balances error:", err);
    return NextResponse.json({ error: "Failed to fetch wallet balances." }, { status: 500 });
  }
}
