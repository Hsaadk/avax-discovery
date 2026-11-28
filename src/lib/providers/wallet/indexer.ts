import { formatEther } from "viem";

export interface WalletTransactionItem {
  hash: string;
  from: string;
  to: string | null;
  valueAvax: string;
  timestamp: number;
  status: "confirmed" | "failed" | "pending";
  blockNumber: string;
}

export interface WalletTransactionHistoryResponse {
  configured: boolean;
  providerName: string;
  transactions: WalletTransactionItem[];
  message?: string;
  updatedAt: string;
}

interface RoutescanTxRaw {
  hash: string;
  from: string;
  to: string;
  value: string;
  timeStamp: string;
  isError: string;
  blockNumber: string;
}

export async function getWalletTransactionHistory(
  address: string,
  _chainId: number
): Promise<WalletTransactionHistoryResponse> {
  void _chainId;
  const nowIso = new Date().toISOString();
  const apiKey = process.env.TX_INDEXER_API_KEY?.trim();

  try {
    const apiKeyParam = apiKey ? `&apikey=${encodeURIComponent(apiKey)}` : "";
    const headers: Record<string, string> = { Accept: "application/json" };
    if (apiKey) headers.apikey = apiKey;

    const url = `https://api.routescan.io/v2/network/mainnet/evm/43114/etherscan/api?module=account&action=txlist&address=${encodeURIComponent(
      address
    )}&startblock=0&endblock=99999999&page=1&offset=15&sort=desc${apiKeyParam}`;

    const res = await fetch(url, {
      headers,
      signal: AbortSignal.timeout(8_000),
      cache: "no-store",
    });

    if (!res.ok) {
      throw new Error(`Routescan HTTP ${res.status}`);
    }

    const body = (await res.json()) as {
      status?: string;
      message?: string;
      result?: RoutescanTxRaw[] | string;
    };

    if (!Array.isArray(body.result)) {
      return {
        configured: true,
        providerName: apiKey ? "Routescan v2 API (Authenticated)" : "Routescan / Snowtrace Free API",
        transactions: [],
        message: "No transactions found for this address on Avalanche C-Chain Mainnet.",
        updatedAt: nowIso,
      };
    }

    const transactions: WalletTransactionItem[] = body.result.map((tx) => ({
      hash: tx.hash,
      from: tx.from,
      to: tx.to || null,
      valueAvax: Number(formatEther(BigInt(tx.value || "0"))).toFixed(4),
      timestamp: Number(tx.timeStamp) * 1000,
      status: tx.isError === "1" ? "failed" : "confirmed",
      blockNumber: tx.blockNumber,
    }));

    return {
      configured: true,
      providerName: apiKey ? "Routescan v2 API (Authenticated)" : "Routescan / Snowtrace Free API",
      transactions,
      updatedAt: nowIso,
    };
  } catch {
    return {
      configured: false,
      providerName: "Routescan v2 API",
      transactions: [],
      message:
        "Unable to reach Routescan transaction indexer right now. You can inspect full address history directly on Snowtrace.",
      updatedAt: nowIso,
    };
  }
}
