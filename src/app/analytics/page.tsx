"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  Activity,
  Blocks,
  Fuel,
  RefreshCw,
  ExternalLink,
  Coins,
  TrendingUp,
  Layers,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { Card, Button, Badge, Skeleton } from "@/components/ui/primitives";
import { useSelectedNetwork } from "@/components/providers/app-providers";
import type {
  BlockSummary,
  NetworkTelemetry,
  RecentTransactionSummary,
} from "@/lib/providers/avalanche/client";
import type { TokenMarketQuote } from "@/lib/providers/market-data/coingecko";
import type { AvalancheEcosystemTvlData } from "@/lib/providers/analytics/defillama";
import {
  formatCompactCurrency,
  formatCurrency,
  formatNumber,
  formatRelativeTime,
  shortenAddress,
} from "@/lib/utils";
import { getExplorerBlockUrl, getExplorerTxUrl } from "@/networks/avalanche";

export default function AnalyticsPage() {
  const { chainId, network } = useSelectedNetwork();

  const [telemetry, setTelemetry] = useState<NetworkTelemetry | null>(null);
  const [avaxMarket, setAvaxMarket] = useState<TokenMarketQuote | null>(null);
  const [tvlData, setTvlData] = useState<AvalancheEcosystemTvlData | null>(null);
  const [tvlDays, setTvlDays] = useState<7 | 30 | 90>(30);
  const [blocks, setBlocks] = useState<BlockSummary[]>([]);
  const [txs, setTxs] = useState<RecentTransactionSummary[]>([]);
  const [loading, setLoading] = useState(true);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      const [netRes, blkRes, txRes, tvlRes] = await Promise.all([
        fetch(`/api/analytics/network?chainId=${chainId}`),
        fetch(`/api/analytics/blocks?chainId=${chainId}&count=12`),
        fetch(`/api/analytics/transactions?chainId=${chainId}&limit=12`),
        fetch(`/api/analytics/tvl?days=${tvlDays}`),
      ]);
      if (netRes.ok) {
        const j = await netRes.json();
        setTelemetry(j.data.telemetry);
        setAvaxMarket(j.data.avaxMarket);
      }
      if (blkRes.ok) {
        const j = await blkRes.json();
        setBlocks(j.data ?? []);
      }
      if (txRes.ok) {
        const j = await txRes.json();
        setTxs(j.data ?? []);
      }
      if (tvlRes.ok) {
        const j = await tvlRes.json();
        setTvlData(j.data ?? null);
      }
    } finally {
      setLoading(false);
    }
  }, [chainId, tvlDays]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const blockChartData = [...blocks].reverse().map((b) => ({
    block: `#${b.number.slice(-4)}`,
    txCount: b.transactionCount,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-brand">
            <Activity className="h-4 w-4" />
            Live Mainnet RPC &amp; DeFiLlama Telemetry
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Analytics</h1>
          <p className="text-sm text-text-secondary">
            Live C-Chain blocks, gas, and DeFiLlama TVL.
          </p>
        </div>

        <Button variant="secondary" size="sm" onClick={loadAnalytics} disabled={loading}>
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh Live Data
        </Button>
      </div>

      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-text-secondary">
            <span>Avalanche DeFi TVL</span>
            <TrendingUp className="h-4 w-4 text-success" />
          </div>
          {loading ? (
            <Skeleton className="h-7 w-28" />
          ) : (
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold font-mono text-text-primary">
                {tvlData?.currentTvlUsd
                  ? formatCompactCurrency(tvlData.currentTvlUsd)
                  : "Unavailable"}
              </span>
              {tvlData?.change24hPct !== null && tvlData?.change24hPct !== undefined && (
                <span
                  className={`text-xs font-mono ${
                    tvlData.change24hPct >= 0 ? "text-success" : "text-danger"
                  }`}
                >
                  {tvlData.change24hPct >= 0 ? "+" : ""}
                  {tvlData.change24hPct.toFixed(2)}%
                </span>
              )}
            </div>
          )}
          <p className="text-[11px] text-text-secondary">
            Source: {tvlData?.source || "DeFiLlama Public API"}
          </p>
        </Card>

        <Card className="p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-text-secondary">
            <span>Latest Block Height</span>
            <Blocks className="h-4 w-4 text-text-secondary" />
          </div>
          {loading ? (
            <Skeleton className="h-7 w-32" />
          ) : (
            <p className="text-2xl font-bold font-mono">
              {telemetry?.blockNumber
                ? `#${formatNumber(Number(telemetry.blockNumber))}`
                : "Unavailable"}
            </p>
          )}
          <p className="text-[11px] text-text-secondary">
            {network.shortName} · {formatRelativeTime(telemetry?.updatedAt)}
          </p>
        </Card>

        <Card className="p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-text-secondary">
            <span>Current Gas Price</span>
            <Fuel className="h-4 w-4 text-text-secondary" />
          </div>
          {loading ? (
            <Skeleton className="h-7 w-24" />
          ) : (
            <p className="text-2xl font-bold font-mono">
              {telemetry?.gasPriceGwei ? `${telemetry.gasPriceGwei} nAVAX` : "Unavailable"}
            </p>
          )}
          <p className="text-[11px] text-text-secondary">Live RPC eth_gasPrice</p>
        </Card>

        <Card className="p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-text-secondary">
            <span>AVAX Spot Price</span>
            <Coins className="h-4 w-4 text-brand" />
          </div>
          {loading ? (
            <Skeleton className="h-7 w-24" />
          ) : (
            <p className="text-2xl font-bold font-mono">
              {avaxMarket?.priceUsd ? formatCurrency(avaxMarket.priceUsd) : "Unavailable"}
            </p>
          )}
          <p className="text-[11px] text-text-secondary">
            Source: {avaxMarket?.source || "CoinGecko API"}
          </p>
        </Card>
      </div>

      {/* Live Avalanche TVL History Chart (DeFiLlama) */}
      <Card className="p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-text-primary">
              Avalanche Total Value Locked (USD)
            </h2>
            <p className="text-xs text-text-secondary">
              Source: DeFiLlama Public API · Updated {formatRelativeTime(tvlData?.updatedAt)}
            </p>
          </div>
          <div className="flex items-center gap-1 rounded-lg bg-bg-secondary p-1 border border-border">
            {([7, 30, 90] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setTvlDays(d)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer ${
                  tvlDays === d
                    ? "bg-brand text-white"
                    : "text-text-secondary hover:text-text-primary"
                }`}
              >
                {d}D
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <Skeleton className="h-64 w-full" />
        ) : tvlData && tvlData.history.length > 0 ? (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={tvlData.history}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27303D" />
                <XAxis
                  dataKey="date"
                  tickFormatter={(ts) =>
                    new Date(ts).toLocaleDateString(undefined, { month: "short", day: "numeric" })
                  }
                  stroke="#9AA4B2"
                  fontSize={11}
                />
                <YAxis
                  domain={["auto", "auto"]}
                  tickFormatter={(v) => formatCompactCurrency(Number(v))}
                  stroke="#9AA4B2"
                  fontSize={11}
                  width={72}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#151A23",
                    borderColor: "#27303D",
                    borderRadius: "10px",
                    fontSize: "12px",
                  }}
                  labelFormatter={(ts) => new Date(Number(ts)).toLocaleDateString()}
                  formatter={(v) => [formatCompactCurrency(Number(v)), "Avalanche TVL"]}
                />
                <Area
                  type="monotone"
                  dataKey="tvlUsd"
                  stroke="#E84142"
                  fill="#E84142"
                  fillOpacity={0.14}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="text-xs text-text-secondary py-8 text-center">
            TVL history temporarily unavailable from DeFiLlama.
          </p>
        )}
      </Card>

      {/* Top Avalanche Protocols by TVL + Live Block Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-text-primary">
                Top Avalanche Protocols by TVL
              </h2>
              <p className="text-xs text-text-secondary">Live ranking via DeFiLlama</p>
            </div>
            <Layers className="h-4 w-4 text-brand" />
          </div>

          <div className="divide-y divide-border">
            {loading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="py-2.5">
                  <Skeleton className="h-7 w-full" />
                </div>
              ))
            ) : tvlData && tvlData.topProtocols.length > 0 ? (
              tvlData.topProtocols.map((proto, idx) => (
                <div
                  key={proto.slug}
                  className="py-2.5 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="font-mono text-text-secondary w-4">{idx + 1}.</span>
                    <div className="min-w-0">
                      <p className="font-medium text-text-primary truncate">{proto.name}</p>
                      <p className="text-[11px] text-text-secondary">{proto.category}</p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono font-semibold text-text-primary">
                      {formatCompactCurrency(proto.tvlAvaxUsd)}
                    </p>
                    {proto.change1dPct !== null && (
                      <p
                        className={`text-[11px] font-mono ${
                          proto.change1dPct >= 0 ? "text-success" : "text-danger"
                        }`}
                      >
                        {proto.change1dPct >= 0 ? "+" : ""}
                        {proto.change1dPct.toFixed(2)}% (24h)
                      </p>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <p className="text-xs text-text-secondary py-4">Protocol TVL feed unavailable.</p>
            )}
          </div>
        </Card>

        <Card className="p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-text-primary">
                Transactions per Recent Block
              </h2>
              <p className="text-xs text-text-secondary">
                Live Avalanche C-Chain RPC ({blocks.length} latest blocks)
              </p>
            </div>
            <Badge variant="outline">Live RPC</Badge>
          </div>

          {loading ? (
            <Skeleton className="h-64 w-full" />
          ) : blockChartData.length > 0 ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={blockChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#27303D" />
                  <XAxis dataKey="block" stroke="#9AA4B2" fontSize={11} />
                  <YAxis allowDecimals={false} stroke="#9AA4B2" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#151A23",
                      borderColor: "#27303D",
                      borderRadius: "10px",
                      fontSize: "12px",
                    }}
                  />
                  <Bar dataKey="txCount" name="Transactions" fill="#E84142" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-xs text-text-secondary py-8 text-center">
              No live block data available from RPC right now.
            </p>
          )}
        </Card>
      </div>

      {/* Recent Blocks & Recent Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-5 space-y-4">
          <h2 className="text-base font-semibold text-text-primary">Recent Blocks</h2>
          <div className="divide-y divide-border">
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="py-2.5">
                  <Skeleton className="h-8 w-full" />
                </div>
              ))
            ) : blocks.length === 0 ? (
              <p className="text-xs text-text-secondary py-4">RPC block feed unavailable.</p>
            ) : (
              blocks.slice(0, 8).map((b) => (
                <div
                  key={b.hash}
                  className="py-2.5 flex items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <a
                      href={getExplorerBlockUrl(chainId, b.number)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono font-semibold text-brand hover:underline inline-flex items-center gap-1"
                    >
                      #{formatNumber(Number(b.number))}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                    <p className="text-text-secondary">{formatRelativeTime(b.timestamp)}</p>
                  </div>
                  <div className="text-right">
                    <Badge variant="default">{b.transactionCount} txs</Badge>
                    {b.baseFeeGwei && (
                      <p className="text-[11px] font-mono text-text-secondary mt-0.5">
                        Base fee: {b.baseFeeGwei} nAVAX
                      </p>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card className="p-5 space-y-4">
          <h2 className="text-base font-semibold text-text-primary">Recent Transactions</h2>
          <div className="divide-y divide-border">
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="py-2.5">
                  <Skeleton className="h-8 w-full" />
                </div>
              ))
            ) : txs.length === 0 ? (
              <p className="text-xs text-text-secondary py-4">
                No transactions in the latest scanned blocks.
              </p>
            ) : (
              txs.slice(0, 8).map((tx) => (
                <div
                  key={tx.hash}
                  className="py-2.5 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <a
                      href={getExplorerTxUrl(chainId, tx.hash)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono text-brand hover:underline inline-flex items-center gap-1"
                    >
                      {shortenAddress(tx.hash, 6)}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                    <p className="text-text-secondary font-mono truncate">
                      {shortenAddress(tx.from, 4)} → {tx.to ? shortenAddress(tx.to, 4) : "Contract"}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono font-medium text-text-primary">{tx.valueAvax} AVAX</p>
                    <p className="text-[11px] text-text-secondary">Block #{tx.blockNumber}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
