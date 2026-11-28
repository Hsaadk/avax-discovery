import { NextRequest, NextResponse } from "next/server";
import { getWalletTransactionHistory } from "@/lib/providers/wallet/indexer";
import { isValidEvmAddress } from "@/lib/utils";
import { DEFAULT_CHAIN_ID, isSupportedAvalancheChain } from "@/networks/avalanche";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const address = searchParams.get("address")?.trim() || "";
  const chainParam = Number(searchParams.get("chainId"));
  const chainId = isSupportedAvalancheChain(chainParam) ? chainParam : DEFAULT_CHAIN_ID;

  if (!isValidEvmAddress(address)) {
    return NextResponse.json({ error: "Valid EVM address is required." }, { status: 400 });
  }

  const data = await getWalletTransactionHistory(address, chainId);
  return NextResponse.json({ data });
}
