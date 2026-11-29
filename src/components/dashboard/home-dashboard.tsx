"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Wallet,
  Compass,
  Coins,
  Gamepad2,
  Sparkles,
  Users,
  Cpu,
  Server,
  Code2,
  CreditCard,
  Building2,
  Activity,
  Fuel,
  Blocks,
  RefreshCw,
  TrendingUp,
  TrendingDown,
  PlusCircle,
} from "lucide-react";
import { useSelectedNetwork, useWalletModal } from "@/components/providers/app-providers";
import { GlobalSearch } from "@/components/navigation/global-search";
import {
  Button,
  Card,
  Skeleton,
  ErrorState,
} from "@/components/ui/primitives";
import { ProjectCard, FeaturedProjectCard } from "@/components/shared/project-card";
import { AvalancheHeroScene } from "@/components/three/avalanche-hero-scene";
import type { ProjectDTO, TokenDTO } from "@/types";
import type { NetworkTelemetry } from "@/lib/providers/avalanche/client";
import type { TokenMarketQuote } from "@/lib/providers/market-data/coingecko";
import {
  formatCompactCurrency,
  formatCurrency,
  formatNumber,
  formatRelativeTime,
} from "@/lib/utils";

const HOME_CATEGORIES = [
  { slug: "defi", name: "DeFi", icon: Coins },
  { slug: "gaming", name: "Gaming", icon: Gamepad2 },
  { slug: "nfts", name: "NFTs", icon: Sparkles },
  { slug: "socialfi", name: "SocialFi", icon: Users },
  { slug: "ai", name: "AI", icon: Cpu },
  { slug: "infrastructure", name: "Infra", icon: Server },
  { slug: "developer-tools", name: "Dev Tools", icon: Code2 },
  { slug: "payments", name: "Payments", icon: CreditCard },
  { slug: "rwa", name: "RWA", icon: Building2 },
];

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

export function HomeDashboard() {
  const { chainId } = useSelectedNetwork();
  const { setOpen: openWalletModal } = useWalletModal();

  const [telemetry, setTelemetry] = useState<NetworkTelemetry | null>(null);
  const [avaxMarket, setAvaxMarket] = useState<TokenMarketQuote | null>(null);
  const [telemetryLoading, setTelemetryLoading] = useState(true);

  const [projects, setProjects] = useState<ProjectDTO[]>([]);
  const [recentProjects, setRecentProjects] = useState<ProjectDTO[]>([]);
  const [tokens, setTokens] = useState<TokenDTO[]>([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [dataError, setDataError] = useState<string | null>(null);

  const fetchTelemetry = useCallback(async () => {
    setTelemetryLoading(true);
    try {
      const res = await fetch(`/api/analytics/network?chainId=${chainId}`);
      if (res.ok) {
        const json = await res.json();
        setTelemetry(json.data.telemetry);
        setAvaxMarket(json.data.avaxMarket);
      }
    } catch {
      // handled in UI
    } finally {
      setTelemetryLoading(false);
    }
  }, [chainId]);

  const fetchDirectory = useCallback(async () => {
    setDataLoading(true);
    setDataError(null);
    try {
      const [projRes, recentRes, tokRes] = await Promise.all([
        fetch("/api/projects?limit=12&sort=featured"),
        fetch("/api/projects?limit=4&sort=recent"),
        fetch("/api/tokens"),
      ]);

      if (!projRes.ok || !tokRes.ok) {
        throw new Error("Unable to load Avalanche directory.");
      }

      const [projJson, recentJson, tokJson] = await Promise.all([
        projRes.json(),
        recentRes.json(),
        tokRes.json(),
      ]);

      setProjects(projJson.data ?? []);
      setRecentProjects(recentJson.data ?? []);
      setTokens(tokJson.data ?? []);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : "Failed to load data.");
    } finally {
      setDataLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTelemetry();
    const interval = setInterval(fetchTelemetry, 60_000);
    return () => clearInterval(interval);
  }, [fetchTelemetry]);

  useEffect(() => {
    fetchDirectory();
  }, [fetchDirectory]);

  const featuredProjects = projects.filter((p) => p.featured).slice(0, 4);
  const trendingDapps = projects.slice(0, 6);
  const topTokens = tokens.slice(0, 6);

  return (
    <div className="w-full">
      {/* 1. True Full-Screen Edge-to-Edge Borderless WebGL Hero */}
      <section className="relative w-full min-h-[calc(100vh-118px)] flex items-center overflow-hidden">
        {/* Full-Viewport Custom GLSL Silk Shader + Liquid-Glass 3D Sculpture */}
        <div className="absolute inset-0 z-0">
          <AvalancheHeroScene />
        </div>

        {/* Hero Editorial Content — Full-Width Edge Alignment, Zero Box/Border */}
        <div className="relative z-10 w-full px-6 sm:px-10 lg:px-16 py-16">
          <div className="max-w-2xl space-y-7">
            <motion.h1
              initial={{ opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              className="text-5xl sm:text-6xl lg:text-[74px] font-semibold tracking-[-0.035em] text-text-primary leading-[1.01]"
            >
              Avalanche,
              <br />
              <span className="text-text-secondary/90">in focus.</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
              className="text-base sm:text-xl text-text-secondary max-w-lg leading-relaxed font-normal"
            >
              Apps, live markets, collectibles, and your wallet — unified.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
              className="max-w-md"
            >
              <GlobalSearch placeholder="Search apps, tokens, NFTs, or 0x..." />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-wrap items-center gap-3.5 pt-1"
            >
              <Link href="/explore">
                <Button variant="primary" size="lg" className="h-12 px-7 text-sm rounded-full">
                  <Compass className="h-4 w-4" />
                  Explore Ecosystem
                </Button>
              </Link>
              <Button
                variant="secondary"
                size="lg"
                className="h-12 px-7 text-sm rounded-full"
                onClick={() => openWalletModal(true)}
              >
                <Wallet className="h-4 w-4" />
                Connect Wallet
              </Button>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 2. Edge-to-Edge Live Token Ticker (Hairline Top & Bottom, No Box) */}
      {tokens.length > 0 && (
        <div className="relative w-full overflow-hidden border-y border-border bg-bg-secondary/40 backdrop-blur-xl py-3.5">
          <div className="animate-marquee gap-8 px-6">
            {[...tokens, ...tokens].map((t, idx) => (
              <Link
                key={`${t.id}-${idx}`}
                href={`/tokens/${t.address}?chainId=43114`}
                className="flex items-center gap-2.5 hover:opacity-80 transition-opacity shrink-0"
              >
                {t.logoUrl && (
                  <img
                    src={t.logoUrl}
                    alt={t.symbol}
                    className="h-5 w-5 rounded-full object-cover"
                  />
                )}
                <span className="text-xs font-semibold text-text-primary">{t.symbol}</span>
                <span className="text-xs font-mono text-text-primary">
                  {t.priceStatus === "available" ? formatCurrency(t.priceUsd) : "—"}
                </span>
                {t.change24hPct !== null && (
                  <span
                    className={`text-xs font-mono ${
                      t.change24hPct >= 0 ? "text-success" : "text-danger"
                    }`}
                  >
                    {t.change24hPct >= 0 ? "+" : ""}
                    {t.change24hPct.toFixed(2)}%
                  </span>
                )}
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Full-Width Content Sections Below */}
      <div className="w-full px-6 sm:px-10 lg:px-14 py-14 space-y-16">
        {/* 3. Live Network Strip */}
        <motion.section
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.45 }}
          className="space-y-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold tracking-tight text-text-primary">
              Live Network
            </h2>
            <Button variant="ghost" size="sm" onClick={fetchTelemetry} disabled={telemetryLoading}>
              <RefreshCw className={`h-3.5 w-3.5 ${telemetryLoading ? "animate-spin" : ""}`} />
              Refresh
            </Button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="p-5 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs text-text-secondary">AVAX Price</span>
                <Coins className="h-4 w-4 text-brand" />
              </div>
              {telemetryLoading ? (
                <Skeleton className="h-7 w-28" />
              ) : avaxMarket?.priceUsd !== null && avaxMarket?.priceUsd !== undefined ? (
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-bold font-mono text-text-primary">
                    {formatCurrency(avaxMarket.priceUsd)}
                  </span>
                  {avaxMarket.change24hPct !== null && (
                    <span
                      className={`inline-flex items-center text-xs font-medium ${
                        avaxMarket.change24hPct >= 0 ? "text-success" : "text-danger"
                      }`}
                    >
                      {avaxMarket.change24hPct >= 0 ? (
                        <TrendingUp className="h-3 w-3 mr-0.5" />
                      ) : (
                        <TrendingDown className="h-3 w-3 mr-0.5" />
                      )}
                      {avaxMarket.change24hPct.toFixed(2)}%
                    </span>
                  )}
                </div>
              ) : (
                <span className="text-sm text-text-secondary">Unavailable</span>
              )}
              <p className="text-[11px] text-text-secondary">
                {formatRelativeTime(avaxMarket?.updatedAt)}
              </p>
            </Card>

            <Card className="p-5 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs text-text-secondary">Latest Block</span>
                <Blocks className="h-4 w-4 text-text-secondary" />
              </div>
              {telemetryLoading ? (
                <Skeleton className="h-7 w-32" />
              ) : telemetry?.blockNumber ? (
                <p className="text-2xl font-bold font-mono text-text-primary">
                  #{formatNumber(Number(telemetry.blockNumber))}
                </p>
              ) : (
                <p className="text-sm text-warning">Unavailable</p>
              )}
              <p className="text-[11px] text-text-secondary">
                {formatRelativeTime(telemetry?.updatedAt)}
              </p>
            </Card>

            <Card className="p-5 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs text-text-secondary">Gas Fee</span>
                <Fuel className="h-4 w-4 text-text-secondary" />
              </div>
              {telemetryLoading ? (
                <Skeleton className="h-7 w-24" />
              ) : telemetry?.gasPriceGwei ? (
                <p className="text-2xl font-bold font-mono text-text-primary">
                  {telemetry.gasPriceGwei}{" "}
                  <span className="text-sm font-normal text-text-secondary">nAVAX</span>
                </p>
              ) : (
                <p className="text-sm text-warning">Unavailable</p>
              )}
              <p className="text-[11px] text-text-secondary">
                {formatRelativeTime(telemetry?.updatedAt)}
              </p>
            </Card>

            <Card className="p-5 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs text-text-secondary">Status</span>
                <Activity className="h-4 w-4 text-success" />
              </div>
              {telemetryLoading ? (
                <Skeleton className="h-7 w-24" />
              ) : (
                <div className="flex items-center gap-2">
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${
                      telemetry?.connected ? "bg-success animate-pulse" : "bg-danger"
                    }`}
                  />
                  <span className="text-xl font-semibold text-text-primary">
                    {telemetry?.connected ? "Live" : "Degraded"}
                  </span>
                </div>
              )}
              <p className="text-[11px] text-text-secondary">Avalanche</p>
            </Card>
          </div>
        </motion.section>

        {/* 4. Categories */}
        <motion.section
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.45 }}
          className="space-y-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold tracking-tight text-text-primary">Categories</h2>
            <Link
              href="/dapps"
              className="text-xs font-medium text-brand hover:underline inline-flex items-center gap-1"
            >
              All <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-3">
            {HOME_CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              return (
                <Link
                  key={cat.slug}
                  href={`/dapps?category=${cat.slug}`}
                  className="group rounded-2xl glass-panel-interactive p-4 flex flex-col items-center justify-center gap-2.5 text-center"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand/10 text-brand group-hover:bg-brand group-hover:text-white transition-colors">
                    <Icon className="h-4 w-4" />
                  </div>
                  <span className="text-xs font-medium text-text-primary">{cat.name}</span>
                </Link>
              );
            })}
          </div>
        </motion.section>

        {dataError ? (
          <ErrorState description={dataError} onRetry={fetchDirectory} />
        ) : (
          <>
            {/* 5. dApps Grid */}
            <motion.section
              variants={fadeUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.45 }}
              className="space-y-5"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold tracking-tight text-text-primary">dApps</h2>
                <Link
                  href="/dapps"
                  className="text-xs font-medium text-brand hover:underline inline-flex items-center gap-1"
                >
                  View all <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {dataLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {Array.from({ length: 6 }).map((_, idx) => (
                    <Skeleton key={idx} className="h-44 w-full rounded-2xl" />
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {trendingDapps.map((project) => (
                    <ProjectCard key={project.id} project={project} detailBase="/dapps" />
                  ))}
                </div>
              )}
            </motion.section>

            {/* 6. Live Tokens Table */}
            <motion.section
              variants={fadeUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.45 }}
              className="space-y-5"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold tracking-tight text-text-primary">Tokens</h2>
                <Link
                  href="/tokens"
                  className="text-xs font-medium text-brand hover:underline inline-flex items-center gap-1"
                >
                  View all <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <Card className="overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-border bg-bg-primary/30 text-xs text-text-secondary">
                      <tr>
                        <th className="px-5 py-3.5 font-medium">Token</th>
                        <th className="px-5 py-3.5 font-medium text-right">Price</th>
                        <th className="px-5 py-3.5 font-medium text-right">24h</th>
                        <th className="px-5 py-3.5 font-medium text-right hidden sm:table-cell">
                          Market Cap
                        </th>
                        <th className="px-5 py-3.5 font-medium text-right hidden md:table-cell">
                          24h Volume
                        </th>
                        <th className="px-5 py-3.5 font-medium text-right" />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {dataLoading
                        ? Array.from({ length: 5 }).map((_, i) => (
                            <tr key={i}>
                              <td colSpan={6} className="px-5 py-3.5">
                                <Skeleton className="h-6 w-full" />
                              </td>
                            </tr>
                          ))
                        : topTokens.map((token) => (
                            <tr
                              key={token.id}
                              className="hover:bg-bg-elevated/35 transition-colors"
                            >
                              <td className="px-5 py-3.5">
                                <Link
                                  href={`/tokens/${token.address}?chainId=43114`}
                                  className="flex items-center gap-3 font-medium text-text-primary hover:text-brand transition-colors"
                                >
                                  {token.logoUrl ? (
                                    <img
                                      src={token.logoUrl}
                                      alt={token.name}
                                      className="h-8 w-8 rounded-full border border-border object-cover shrink-0"
                                    />
                                  ) : (
                                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-bg-elevated text-xs font-bold">
                                      {token.symbol.slice(0, 3)}
                                    </div>
                                  )}
                                  <div>
                                    <span className="block leading-tight">{token.name}</span>
                                    <span className="text-xs font-mono text-text-secondary">
                                      {token.symbol}
                                    </span>
                                  </div>
                                </Link>
                              </td>
                              <td className="px-5 py-3.5 text-right font-mono text-text-primary">
                                {token.priceStatus === "available"
                                  ? formatCurrency(token.priceUsd)
                                  : "—"}
                              </td>
                              <td className="px-5 py-3.5 text-right font-mono">
                                {token.change24hPct !== null ? (
                                  <span
                                    className={
                                      token.change24hPct >= 0 ? "text-success" : "text-danger"
                                    }
                                  >
                                    {token.change24hPct >= 0 ? "+" : ""}
                                    {token.change24hPct.toFixed(2)}%
                                  </span>
                                ) : (
                                  <span className="text-text-secondary">—</span>
                                )}
                              </td>
                              <td className="px-5 py-3.5 text-right font-mono text-text-secondary hidden sm:table-cell">
                                {token.marketCapUsd
                                  ? formatCompactCurrency(token.marketCapUsd)
                                  : "—"}
                              </td>
                              <td className="px-5 py-3.5 text-right font-mono text-text-secondary hidden md:table-cell">
                                {token.volume24hUsd
                                  ? formatCompactCurrency(token.volume24hUsd)
                                  : "—"}
                              </td>
                              <td className="px-5 py-3.5 text-right">
                                <Link
                                  href={`/tokens/${token.address}?chainId=43114`}
                                  className="text-xs font-medium text-brand hover:underline"
                                >
                                  Details
                                </Link>
                              </td>
                            </tr>
                          ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            </motion.section>

            {/* 7. Featured Projects */}
            <motion.section
              variants={fadeUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.45 }}
              className="space-y-5"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold tracking-tight text-text-primary">Featured</h2>
                <Link
                  href="/projects"
                  className="text-xs font-medium text-brand hover:underline inline-flex items-center gap-1"
                >
                  All projects <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {dataLoading ? (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <Skeleton className="h-48 w-full rounded-2xl" />
                  <Skeleton className="h-48 w-full rounded-2xl" />
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {featuredProjects.map((project) => (
                    <FeaturedProjectCard key={project.id} project={project} />
                  ))}
                </div>
              )}
            </motion.section>

            {/* 8. Recently Added */}
            <motion.section
              variants={fadeUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.45 }}
              className="space-y-5"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold tracking-tight text-text-primary">
                  Recently Added
                </h2>
                <Link href="/submit-project">
                  <Button variant="outline" size="sm">
                    <PlusCircle className="h-3.5 w-3.5" />
                    Submit
                  </Button>
                </Link>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {recentProjects.map((project) => (
                  <ProjectCard key={project.id} project={project} detailBase="/projects" />
                ))}
              </div>
            </motion.section>
          </>
        )}
      </div>
    </div>
  );
}
