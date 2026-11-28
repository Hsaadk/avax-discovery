"use client";

import React, { useEffect, useState, use } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, ExternalLink, Globe, ShieldCheck, AlertCircle } from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import {
  Button,
  Card,
  Badge,
  CopyButton,
  Skeleton,
  ErrorState,
} from "@/components/ui/primitives";
import { formatCompactCurrency, formatCurrency, formatRelativeTime } from "@/lib/utils";
import {
  getExplorerAddressUrl,
  getNetworkConfig,
  type AvalancheChainId,
} from "@/networks/avalanche";

interface TokenDetailData {
  address: string;
  chainId: AvalancheChainId;
  name: string;
  symbol: string;
  decimals: number | null;
  logoUrl: string | null;
  totalSupply: string | null;
  formattedTotalSupply: string | null;
  onChainVerified: boolean;
  website: string | null;
  coingeckoId: string | null;
  priceUsd: number | null;
  change24hPct: number | null;
  marketCapUsd: number | null;
  volume24hUsd: number | null;
  circulatingSupply: number | null;
  priceStatus: "available" | "unavailable" | "not_indexed";
  priceSource: string;
  updatedAt: string;
  chart: {
    points: Array<{ timestamp: number; price: number }>;
    available: boolean;
    source: string;
  };
}

export default function TokenDetailPage({
  params,
}: {
  params: Promise<{ address: string }>;
}) {
  const { address } = use(params);
  const searchParams = useSearchParams();
  const chainIdParam = searchParams.get("chainId");

  const [days, setDays] = useState<1 | 7 | 30>(7);
  const [data, setData] = useState<TokenDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const qs = new URLSearchParams({ days: String(days) });
        if (chainIdParam) qs.set("chainId", chainIdParam);
        const res = await fetch(`/api/tokens/${encodeURIComponent(address)}?${qs.toString()}`);
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Unable to inspect token.");
        if (active) setData(json.data);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "Failed to load token.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [address, chainIdParam, days]);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-36" />
        <Skeleton className="h-36 w-full rounded-2xl" />
        <Skeleton className="h-72 w-full rounded-2xl" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="space-y-4">
        <Link href="/tokens" className="inline-flex items-center gap-1.5 text-xs text-text-secondary">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Tokens
        </Link>
        <ErrorState description={error || "Token not found."} />
      </div>
    );
  }

  const net = getNetworkConfig();

  return (
    <div className="space-y-6">
      <Link
        href="/tokens"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-text-secondary hover:text-text-primary"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Token Explorer
      </Link>

      <Card className="p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {data.logoUrl ? (
              <img
                src={data.logoUrl}
                alt={`${data.name} logo`}
                className="h-12 w-12 rounded-full border border-border bg-bg-elevated object-cover shrink-0"
              />
            ) : (
              <div className="flex h-12 w-12 items-center justify-center rounded-full border border-border bg-bg-elevated font-bold text-sm">
                {data.symbol.slice(0, 4)}
              </div>
            )}
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-2xl font-bold text-text-primary">{data.name}</h1>
                <span className="font-mono text-sm text-text-secondary">{data.symbol}</span>
                <Badge variant={net.isTestnet ? "warning" : "brand"}>{net.shortName}</Badge>
                {data.onChainVerified && (
                  <Badge variant="success">
                    <ShieldCheck className="h-3 w-3" /> On-Chain ERC-20 Read
                  </Badge>
                )}
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs text-text-secondary break-all">
                  {data.address}
                </span>
                <CopyButton value={data.address} label="Copy" />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {data.website && (
              <a href={data.website} target="_blank" rel="noopener noreferrer">
                <Button variant="secondary" size="sm">
                  <Globe className="h-3.5 w-3.5" />
                  Website
                </Button>
              </a>
            )}
            <a
              href={getExplorerAddressUrl(data.chainId, data.address)}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Button variant="outline" size="sm">
                Snowtrace
                <ExternalLink className="h-3.5 w-3.5" />
              </Button>
            </a>
          </div>
        </div>
      </Card>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 space-y-1">
          <p className="text-xs text-text-secondary">Market Price (USD)</p>
          <p className="text-xl font-bold font-mono text-text-primary">
            {data.priceStatus === "available"
              ? formatCurrency(data.priceUsd)
              : data.priceStatus === "not_indexed"
                ? "Not Indexed"
                : "Unavailable"}
          </p>
          <p className="text-[11px] text-text-secondary">
            {data.priceSource} · {formatRelativeTime(data.updatedAt)}
          </p>
        </Card>

        <Card className="p-4 space-y-1">
          <p className="text-xs text-text-secondary">Market Cap</p>
          <p className="text-xl font-bold font-mono text-text-primary">
            {data.marketCapUsd ? formatCompactCurrency(data.marketCapUsd) : "Unavailable"}
          </p>
          <p className="text-[11px] text-text-secondary">
            24h Vol: {data.volume24hUsd ? formatCompactCurrency(data.volume24hUsd) : "—"}
          </p>
        </Card>

        <Card className="p-4 space-y-1">
          <p className="text-xs text-text-secondary">On-Chain Total Supply</p>
          <p className="text-xl font-bold font-mono text-text-primary truncate">
            {data.formattedTotalSupply ?? "Unavailable"}
          </p>
          <p className="text-[11px] text-text-secondary">
            Read via <code className="font-mono">totalSupply()</code>
          </p>
        </Card>

        <Card className="p-4 space-y-1">
          <p className="text-xs text-text-secondary">Token Decimals</p>
          <p className="text-xl font-bold font-mono text-text-primary">
            {data.decimals !== null ? data.decimals : "Unavailable"}
          </p>
          <p className="text-[11px] text-text-secondary">
            Chain ID {data.chainId} ({net.shortName})
          </p>
        </Card>
      </div>

      {/* Historical Price Chart */}
      <Card className="p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-text-primary">Historical Price</h2>
            <p className="text-xs text-text-secondary">Source: {data.chart.source}</p>
          </div>
          <div className="flex items-center gap-1 rounded-lg bg-bg-secondary p-1 border border-border">
            {([1, 7, 30] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDays(d)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer ${
                  days === d
                    ? "bg-brand text-white"
                    : "text-text-secondary hover:text-text-primary"
                }`}
              >
                {d === 1 ? "24H" : `${d}D`}
              </button>
            ))}
          </div>
        </div>

        {data.chart.available && data.chart.points.length > 0 ? (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.chart.points}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27303D" />
                <XAxis
                  dataKey="timestamp"
                  tickFormatter={(ts) =>
                    new Date(ts).toLocaleDateString(undefined, { month: "short", day: "numeric" })
                  }
                  stroke="#9AA4B2"
                  fontSize={11}
                />
                <YAxis
                  domain={["auto", "auto"]}
                  tickFormatter={(v) => `$${Number(v).toFixed(2)}`}
                  stroke="#9AA4B2"
                  fontSize={11}
                  width={65}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#151A23",
                    borderColor: "#27303D",
                    borderRadius: "10px",
                    fontSize: "12px",
                  }}
                  labelFormatter={(ts) => new Date(Number(ts)).toLocaleString()}
                  formatter={(v) => [formatCurrency(Number(v)), "Price"]}
                />
                <Area
                  type="monotone"
                  dataKey="price"
                  stroke="#E84142"
                  fill="#E84142"
                  fillOpacity={0.14}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-border p-8 text-center space-y-1.5">
            <AlertCircle className="h-5 w-5 text-text-secondary mx-auto" />
            <p className="text-sm font-medium text-text-primary">
              Historical price chart unavailable
            </p>
            <p className="text-xs text-text-secondary max-w-md mx-auto">
              {data.priceStatus === "not_indexed"
                ? "This contract is not indexed on CoinGecko (common for Fuji testnet or newly deployed ERC-20 contracts). On-chain contract metadata above is live."
                : "Market chart data could not be retrieved from the market provider at this time."}
            </p>
          </div>
        )}
      </Card>
    </div>
  );
}
