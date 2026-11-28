"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, ExternalLink, Coins, ArrowRight } from "lucide-react";
import {
  Card,
  Badge,
  CopyButton,
  Skeleton,
  EmptyState,
  ErrorState,
  Button,
} from "@/components/ui/primitives";
import type { TokenDTO } from "@/types";
import {
  formatCompactCurrency,
  formatCurrency,
  isValidEvmAddress,
  shortenAddress,
} from "@/lib/utils";
import { getExplorerAddressUrl, type AvalancheChainId } from "@/networks/avalanche";

export default function TokensPage() {
  const router = useRouter();
  const [tokens, setTokens] = useState<TokenDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [q, setQ] = useState("");
  const [sort, setSort] = useState("market_cap");

  const fetchTokens = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      params.set("network", "43114");
      if (q.trim()) params.set("q", q.trim());
      params.set("sort", sort);

      const res = await fetch(`/api/tokens?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to load token directory.");
      const json = await res.json();
      setTokens(json.data ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load tokens.");
    } finally {
      setLoading(false);
    }
  }, [q, sort]);

  useEffect(() => {
    const t = setTimeout(fetchTokens, 150);
    return () => clearTimeout(t);
  }, [fetchTokens]);

  const trimmedQ = q.trim();
  const isDirectAddress = isValidEvmAddress(trimmedQ);

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <div className="inline-flex items-center gap-1.5 text-xs font-medium text-brand">
          <Coins className="h-4 w-4" />
          ERC-20 &amp; Market Explorer
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Tokens</h1>
        <p className="text-sm text-text-secondary">
          Live Avalanche C-Chain ERC-20 markets &amp; on-chain contracts.
        </p>
      </div>

      <Card className="p-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-text-secondary absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by token name, symbol, or paste any 0x ERC-20 address..."
            className="w-full h-9 rounded-lg border border-border bg-bg-secondary pl-9 pr-3 text-sm text-text-primary placeholder:text-text-secondary focus:outline-none focus:border-brand"
          />
        </div>

        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          aria-label="Sort tokens"
          className="h-9 rounded-lg border border-border bg-bg-secondary px-3 text-xs text-text-primary focus:outline-none focus:border-brand"
        >
          <option value="market_cap">Sort: Market Cap</option>
          <option value="price">Sort: Price</option>
          <option value="volume">Sort: 24h Volume</option>
          <option value="name">Sort: Name (A–Z)</option>
        </select>
      </Card>

      {isDirectAddress && (
        <Card className="p-4 border-brand/50 bg-brand/5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-text-primary">
              Inspect arbitrary ERC-20 contract on-chain
            </p>
            <p className="text-xs font-mono text-text-secondary break-all">{trimmedQ}</p>
          </div>
          <Button
            variant="primary"
            size="sm"
            onClick={() => router.push(`/tokens/${trimmedQ}`)}
          >
            Inspect Contract <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </Card>
      )}

      {error ? (
        <ErrorState description={error} onRetry={fetchTokens} />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-bg-secondary/60 text-xs text-text-secondary">
                <tr>
                  <th className="px-4 py-3 font-medium">Token</th>
                  <th className="px-4 py-3 font-medium text-right">Price</th>
                  <th className="px-4 py-3 font-medium text-right">24h Change</th>
                  <th className="px-4 py-3 font-medium text-right hidden md:table-cell">
                    Market Cap
                  </th>
                  <th className="px-4 py-3 font-medium text-right hidden lg:table-cell">
                    24h Volume
                  </th>
                  <th className="px-4 py-3 font-medium hidden sm:table-cell">Contract</th>
                  <th className="px-4 py-3 font-medium">Network</th>
                  <th className="px-4 py-3 font-medium text-right">Explorer</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {loading ? (
                  Array.from({ length: 6 }).map((_, i) => (
                    <tr key={i}>
                      <td colSpan={8} className="px-4 py-3.5">
                        <Skeleton className="h-6 w-full" />
                      </td>
                    </tr>
                  ))
                ) : tokens.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-6">
                      <EmptyState
                        title="No matching tokens"
                        description="Try another symbol or paste an Avalanche ERC-20 contract address to inspect it directly on-chain."
                      />
                    </td>
                  </tr>
                ) : (
                  tokens.map((t) => {
                    const cid = 43114 as AvalancheChainId;
                    return (
                      <tr key={t.id} className="hover:bg-bg-elevated/40 transition-colors">
                        <td className="px-4 py-3.5">
                          <Link
                            href={`/tokens/${t.address}?chainId=${cid}`}
                            className="flex items-center gap-3 group"
                          >
                            {t.logoUrl ? (
                              <img
                                src={t.logoUrl}
                                alt={`${t.name} logo`}
                                className="h-8 w-8 shrink-0 rounded-full border border-border bg-bg-elevated object-cover"
                              />
                            ) : (
                              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border bg-bg-elevated text-xs font-bold text-text-primary">
                                {t.symbol.slice(0, 3)}
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="font-medium text-text-primary group-hover:text-brand truncate">
                                {t.name}
                              </p>
                              <p className="text-xs font-mono text-text-secondary">{t.symbol}</p>
                            </div>
                          </Link>
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono">
                          {t.priceStatus === "available" ? (
                            <span className="text-text-primary">
                              {formatCurrency(t.priceUsd)}
                            </span>
                          ) : t.priceStatus === "not_indexed" ? (
                            <Badge variant="outline">Not indexed</Badge>
                          ) : (
                            <Badge variant="default">Unavailable</Badge>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono">
                          {t.change24hPct !== null ? (
                            <span
                              className={
                                t.change24hPct >= 0 ? "text-success" : "text-danger"
                              }
                            >
                              {t.change24hPct >= 0 ? "+" : ""}
                              {t.change24hPct.toFixed(2)}%
                            </span>
                          ) : (
                            <span className="text-text-secondary">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono text-text-secondary hidden md:table-cell">
                          {t.marketCapUsd ? formatCompactCurrency(t.marketCapUsd) : "—"}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono text-text-secondary hidden lg:table-cell">
                          {t.volume24hUsd ? formatCompactCurrency(t.volume24hUsd) : "—"}
                        </td>
                        <td className="px-4 py-3.5 hidden sm:table-cell">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-xs text-text-secondary">
                              {shortenAddress(t.address, 4)}
                            </span>
                            <CopyButton value={t.address} />
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <Badge variant={t.network.isTestnet ? "warning" : "brand"}>
                            {t.network.isTestnet ? "Fuji" : "C-Chain"}
                          </Badge>
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <a
                            href={getExplorerAddressUrl(cid, t.address)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs text-brand hover:underline"
                          >
                            Snowtrace <ExternalLink className="h-3 w-3" />
                          </a>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
