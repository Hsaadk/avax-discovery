export interface DexScreenerTokenMetrics {
  address: string;
  priceUsd: number | null;
  change24hPct: number | null;
  volume24hUsd: number | null;
  marketCapUsd: number | null;
  liquidityUsd: number | null;
  pairUrl: string | null;
  dexId: string | null;
}

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

const dexCache = new Map<string, CacheEntry<Record<string, DexScreenerTokenMetrics>>>();
const CACHE_TTL_MS = 45_000;

interface DexPairRaw {
  chainId?: string;
  dexId?: string;
  url?: string;
  baseToken?: { address?: string };
  priceUsd?: string;
  priceChange?: { h24?: number };
  volume?: { h24?: number };
  liquidity?: { usd?: number };
  fdv?: number;
  marketCap?: number;
}

export async function getDexScreenerAvalancheMetrics(
  addresses: string[]
): Promise<Record<string, DexScreenerTokenMetrics>> {
  const unique = Array.from(
    new Set(addresses.map((a) => a.toLowerCase()).filter(Boolean))
  ).sort();
  if (unique.length === 0) return {};

  const cacheKey = unique.join(",");
  const cached = dexCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  try {
    const url = `https://api.dexscreener.com/tokens/v1/avalanche/${unique.join(",")}`;
    const res = await fetch(url, {
      signal: AbortSignal.timeout(8_000),
      cache: "no-store",
    });

    if (!res.ok) return {};
    const pairs = (await res.json()) as DexPairRaw[];
    if (!Array.isArray(pairs)) return {};

    // Pick highest-liquidity Avalanche pair per token address
    const bestByAddress = new Map<string, DexPairRaw>();
    for (const pair of pairs) {
      if (pair.chainId !== "avalanche") continue;
      const addr = pair.baseToken?.address?.toLowerCase();
      if (!addr) continue;
      const existing = bestByAddress.get(addr);
      const liq = pair.liquidity?.usd ?? 0;
      const existingLiq = existing?.liquidity?.usd ?? -1;
      if (!existing || liq > existingLiq) {
        bestByAddress.set(addr, pair);
      }
    }

    const result: Record<string, DexScreenerTokenMetrics> = {};
    for (const [addr, pair] of bestByAddress.entries()) {
      const priceNum = pair.priceUsd ? Number(pair.priceUsd) : null;
      result[addr] = {
        address: addr,
        priceUsd: priceNum !== null && Number.isFinite(priceNum) ? priceNum : null,
        change24hPct:
          typeof pair.priceChange?.h24 === "number" ? pair.priceChange.h24 : null,
        volume24hUsd: typeof pair.volume?.h24 === "number" ? pair.volume.h24 : null,
        marketCapUsd:
          typeof pair.marketCap === "number"
            ? pair.marketCap
            : typeof pair.fdv === "number"
              ? pair.fdv
              : null,
        liquidityUsd: typeof pair.liquidity?.usd === "number" ? pair.liquidity.usd : null,
        pairUrl: pair.url ?? null,
        dexId: pair.dexId ?? null,
      };
    }

    dexCache.set(cacheKey, { data: result, expiresAt: Date.now() + CACHE_TTL_MS });
    return result;
  } catch {
    return {};
  }
}
