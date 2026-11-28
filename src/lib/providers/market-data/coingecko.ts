export interface TokenMarketQuote {
  coingeckoId: string;
  priceUsd: number | null;
  change24hPct: number | null;
  marketCapUsd: number | null;
  volume24hUsd: number | null;
  circulatingSupply: number | null;
  imageUrl?: string | null;
  status: "available" | "unavailable" | "not_indexed";
  source: string;
  updatedAt: string;
}

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

const CACHE_TTL_MS = 45_000; // 45s real-time cache
const quoteCache = new Map<string, CacheEntry<Record<string, TokenMarketQuote>>>();
const chartCache = new Map<string, CacheEntry<Array<{ timestamp: number; price: number }>>>();

function buildHeaders(): HeadersInit {
  const headers: Record<string, string> = {
    Accept: "application/json",
    "User-Agent": "AVAX-HUB/1.0",
  };
  if (process.env.COINGECKO_API_KEY) {
    headers["x-cg-demo-api-key"] = process.env.COINGECKO_API_KEY;
  }
  return headers;
}

async function fetchFromCoinGecko(
  uniqueIds: string[],
  nowIso: string
): Promise<Record<string, TokenMarketQuote> | null> {
  try {
    const url = `https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=${encodeURIComponent(
      uniqueIds.join(",")
    )}&order=market_cap_desc&per_page=50&page=1&sparkline=false&price_change_percentage=24h`;

    const res = await fetch(url, {
      headers: buildHeaders(),
      signal: AbortSignal.timeout(7_000),
      cache: "no-store",
    });

    if (!res.ok) return null;

    const rows = (await res.json()) as Array<{
      id: string;
      image?: string;
      current_price: number | null;
      price_change_percentage_24h: number | null;
      market_cap: number | null;
      total_volume: number | null;
      circulating_supply: number | null;
    }>;

    if (!Array.isArray(rows) || rows.length === 0) return null;

    const result: Record<string, TokenMarketQuote> = {};
    for (const row of rows) {
      result[row.id] = {
        coingeckoId: row.id,
        priceUsd: typeof row.current_price === "number" ? row.current_price : null,
        change24hPct:
          typeof row.price_change_percentage_24h === "number"
            ? row.price_change_percentage_24h
            : null,
        marketCapUsd: typeof row.market_cap === "number" ? row.market_cap : null,
        volume24hUsd: typeof row.total_volume === "number" ? row.total_volume : null,
        circulatingSupply:
          typeof row.circulating_supply === "number" ? row.circulating_supply : null,
        imageUrl: row.image ?? null,
        status: typeof row.current_price === "number" ? "available" : "unavailable",
        source: "CoinGecko API",
        updatedAt: nowIso,
      };
    }
    return result;
  } catch {
    return null;
  }
}

async function fetchFromDefiLlama(
  uniqueIds: string[],
  nowIso: string
): Promise<Record<string, TokenMarketQuote> | null> {
  try {
    const coinsParam = uniqueIds.map((id) => `coingecko:${id}`).join(",");
    const [priceRes, pctRes] = await Promise.all([
      fetch(`https://coins.llama.fi/prices/current/${encodeURIComponent(coinsParam)}`, {
        signal: AbortSignal.timeout(7_000),
        cache: "no-store",
      }),
      fetch(`https://coins.llama.fi/percentage/${encodeURIComponent(coinsParam)}`, {
        signal: AbortSignal.timeout(7_000),
        cache: "no-store",
      }).catch(() => null),
    ]);

    if (!priceRes.ok) return null;
    const priceJson = (await priceRes.json()) as {
      coins?: Record<string, { price?: number }>;
    };
    const pctJson = pctRes?.ok
      ? ((await pctRes.json()) as { coins?: Record<string, number> })
      : null;

    const coins = priceJson.coins ?? {};
    const result: Record<string, TokenMarketQuote> = {};
    let matched = 0;

    for (const id of uniqueIds) {
      const key = `coingecko:${id}`;
      const price = coins[key]?.price;
      const pct = pctJson?.coins?.[key];
      if (typeof price === "number") {
        matched++;
        result[id] = {
          coingeckoId: id,
          priceUsd: price,
          change24hPct: typeof pct === "number" ? pct : null,
          marketCapUsd: null,
          volume24hUsd: null,
          circulatingSupply: null,
          status: "available",
          source: "CoinGecko via DeFiLlama Feed",
          updatedAt: nowIso,
        };
      }
    }

    return matched > 0 ? result : null;
  } catch {
    return null;
  }
}

export async function getMarketQuotesByIds(
  coingeckoIds: string[]
): Promise<Record<string, TokenMarketQuote>> {
  const uniqueIds = Array.from(new Set(coingeckoIds.filter(Boolean))).sort();
  if (uniqueIds.length === 0) return {};

  const cacheKey = uniqueIds.join(",");
  const cached = quoteCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const nowIso = new Date().toISOString();
  const fallback: Record<string, TokenMarketQuote> = {};
  for (const id of uniqueIds) {
    fallback[id] = {
      coingeckoId: id,
      priceUsd: null,
      change24hPct: null,
      marketCapUsd: null,
      volume24hUsd: null,
      circulatingSupply: null,
      status: "unavailable",
      source: "CoinGecko API",
      updatedAt: nowIso,
    };
  }

  const live =
    (await fetchFromCoinGecko(uniqueIds, nowIso)) ??
    (await fetchFromDefiLlama(uniqueIds, nowIso));

  if (!live) {
    return fallback;
  }

  const merged: Record<string, TokenMarketQuote> = { ...fallback, ...live };
  quoteCache.set(cacheKey, { data: merged, expiresAt: Date.now() + CACHE_TTL_MS });
  return merged;
}

export async function getAvaxPriceQuote(): Promise<TokenMarketQuote> {
  const quotes = await getMarketQuotesByIds(["avalanche-2"]);
  return (
    quotes["avalanche-2"] ?? {
      coingeckoId: "avalanche-2",
      priceUsd: null,
      change24hPct: null,
      marketCapUsd: null,
      volume24hUsd: null,
      circulatingSupply: null,
      status: "unavailable",
      source: "CoinGecko API",
      updatedAt: new Date().toISOString(),
    }
  );
}

export async function getTokenHistoricalChart(
  coingeckoId: string,
  days: 1 | 7 | 30 = 7
): Promise<{
  points: Array<{ timestamp: number; price: number }>;
  available: boolean;
  source: string;
}> {
  const cacheKey = `${coingeckoId}:${days}`;
  const cached = chartCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return { points: cached.data, available: cached.data.length > 0, source: "CoinGecko API" };
  }

  // Primary: CoinGecko API
  try {
    const url = `https://api.coingecko.com/api/v3/coins/${encodeURIComponent(
      coingeckoId
    )}/market_chart?vs_currency=usd&days=${days}`;
    const res = await fetch(url, {
      headers: buildHeaders(),
      signal: AbortSignal.timeout(7_000),
      cache: "no-store",
    });

    if (res.ok) {
      const body = (await res.json()) as { prices?: [number, number][] };
      const points = (body.prices ?? []).map(([timestamp, price]) => ({ timestamp, price }));
      if (points.length > 0) {
        chartCache.set(cacheKey, { data: points, expiresAt: Date.now() + 300_000 });
        return { points, available: true, source: "CoinGecko API" };
      }
    }
  } catch {
    // fall through to DeFiLlama chart feed
  }

  // Secondary: CoinGecko-indexed DeFiLlama chart feed
  try {
    const span = days === 1 ? 24 : days === 7 ? 28 : 30;
    const period = days === 1 ? "1h" : days === 7 ? "6h" : "1d";
    const startSec = Math.floor(Date.now() / 1000) - days * 86_400;
    const url = `https://coins.llama.fi/chart/coingecko:${encodeURIComponent(
      coingeckoId
    )}?start=${startSec}&span=${span}&period=${period}`;

    const res = await fetch(url, { signal: AbortSignal.timeout(7_000), cache: "no-store" });
    if (res.ok) {
      const body = (await res.json()) as {
        coins?: Record<string, { prices?: Array<{ timestamp: number; price: number }> }>;
      };
      const raw = body.coins?.[`coingecko:${coingeckoId}`]?.prices ?? [];
      const points = raw.map((p) => ({ timestamp: p.timestamp * 1000, price: p.price }));
      if (points.length > 0) {
        chartCache.set(cacheKey, { data: points, expiresAt: Date.now() + 300_000 });
        return { points, available: true, source: "CoinGecko via DeFiLlama Feed" };
      }
    }
  } catch {
    // ignore
  }

  return { points: [], available: false, source: "CoinGecko API" };
}
