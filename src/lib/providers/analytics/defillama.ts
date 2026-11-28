export interface AvalancheTvlPoint {
  date: number; // ms timestamp
  tvlUsd: number;
}

export interface AvalancheProtocolTvl {
  name: string;
  slug: string;
  category: string;
  tvlAvaxUsd: number;
  change1dPct: number | null;
  url: string | null;
}

export interface AvalancheEcosystemTvlData {
  currentTvlUsd: number | null;
  change24hPct: number | null;
  history: AvalancheTvlPoint[];
  topProtocols: AvalancheProtocolTvl[];
  source: string;
  updatedAt: string;
}

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

let tvlCache: CacheEntry<AvalancheEcosystemTvlData> | null = null;
const TVL_TTL_MS = 5 * 60_000; // 5 minutes

export async function getAvalancheEcosystemTvl(
  days: 7 | 30 | 90 = 30
): Promise<AvalancheEcosystemTvlData> {
  const nowIso = new Date().toISOString();

  if (tvlCache && tvlCache.expiresAt > Date.now()) {
    return {
      ...tvlCache.data,
      history: tvlCache.data.history.slice(-days),
    };
  }

  try {
    const [histRes, protoRes] = await Promise.all([
      fetch("https://api.llama.fi/v2/historicalChainTvl/Avalanche", {
        signal: AbortSignal.timeout(9_000),
        cache: "no-store",
      }),
      fetch("https://api.llama.fi/protocols", {
        signal: AbortSignal.timeout(9_000),
        cache: "no-store",
      }).catch(() => null),
    ]);

    let history: AvalancheTvlPoint[] = [];
    let currentTvlUsd: number | null = null;
    let change24hPct: number | null = null;

    if (histRes.ok) {
      const raw = (await histRes.json()) as Array<{ date: number; tvl: number }>;
      if (Array.isArray(raw) && raw.length > 0) {
        const last90 = raw.slice(-90);
        history = last90.map((pt) => ({
          date: pt.date * 1000,
          tvlUsd: pt.tvl,
        }));
        const latest = raw[raw.length - 1];
        const prev = raw[raw.length - 2];
        currentTvlUsd = latest?.tvl ?? null;
        if (latest?.tvl && prev?.tvl && prev.tvl > 0) {
          change24hPct = ((latest.tvl - prev.tvl) / prev.tvl) * 100;
        }
      }
    }

    let topProtocols: AvalancheProtocolTvl[] = [];
    if (protoRes?.ok) {
      const protocols = (await protoRes.json()) as Array<{
        name: string;
        slug: string;
        category?: string;
        url?: string;
        change_1d?: number | null;
        chainTvls?: Record<string, number>;
      }>;

      if (Array.isArray(protocols)) {
        topProtocols = protocols
          .filter((p) => typeof p.chainTvls?.Avalanche === "number" && p.chainTvls.Avalanche > 1_000_000)
          .sort((a, b) => (b.chainTvls?.Avalanche ?? 0) - (a.chainTvls?.Avalanche ?? 0))
          .slice(0, 8)
          .map((p) => ({
            name: p.name,
            slug: p.slug,
            category: p.category || "DeFi",
            tvlAvaxUsd: p.chainTvls?.Avalanche ?? 0,
            change1dPct: typeof p.change_1d === "number" ? p.change_1d : null,
            url: p.url ?? null,
          }));
      }
    }

    const fullData: AvalancheEcosystemTvlData = {
      currentTvlUsd,
      change24hPct,
      history,
      topProtocols,
      source: "DeFiLlama Public API",
      updatedAt: nowIso,
    };

    tvlCache = { data: fullData, expiresAt: Date.now() + TVL_TTL_MS };
    return {
      ...fullData,
      history: history.slice(-days),
    };
  } catch {
    return {
      currentTvlUsd: null,
      change24hPct: null,
      history: [],
      topProtocols: [],
      source: "DeFiLlama Public API",
      updatedAt: nowIso,
    };
  }
}
