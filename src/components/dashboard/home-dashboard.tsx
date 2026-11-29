"use client";

import React, { useEffect, useState, useCallback, useRef } from "react";
import Link from "next/link";
import { motion, useScroll, useTransform } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  RefreshCw,
  Compass,
  Coins,
  Image as ImageIcon,
  Activity,
  Wallet,
  BadgeCheck,
} from "lucide-react";
import { HeroBackdrop, HeroOrbit, RotatingWord, Spotlight } from "@/components/home/hero-visuals";
import { useSelectedNetwork, useWalletModal } from "@/components/providers/app-providers";
import { GlobalSearch } from "@/components/navigation/global-search";
import { Button, Skeleton, ErrorState } from "@/components/ui/primitives";
import { ProjectCard, FeaturedProjectCard } from "@/components/shared/project-card";
import { SilkHero } from "@/components/three/silk-hero";
import {
  CountUp,
  EASE,
  LineReveal,
  Magnetic,
  Reveal,
  SectionHeading,
  Stagger,
  StaggerItem,
} from "@/components/motion/effects";
import type { ProjectDTO, TokenDTO } from "@/types";
import type { NetworkTelemetry } from "@/lib/providers/avalanche/client";
import type { TokenMarketQuote } from "@/lib/providers/market-data/coingecko";
import {
  cn,
  formatCompactCurrency,
  formatCurrency,
  formatNumber,
  formatRelativeTime,
} from "@/lib/utils";

const HOME_CATEGORIES = [
  { slug: "defi", name: "Decentralised finance", short: "DeFi" },
  { slug: "gaming", name: "Gaming", short: "Gaming" },
  { slug: "nfts", name: "Collectibles", short: "NFTs" },
  { slug: "socialfi", name: "Social", short: "SocialFi" },
  { slug: "ai", name: "Artificial intelligence", short: "AI" },
  { slug: "infrastructure", name: "Infrastructure", short: "Infra" },
  { slug: "developer-tools", name: "Developer tools", short: "Dev" },
  { slug: "payments", name: "Payments", short: "Pay" },
  { slug: "rwa", name: "Real-world assets", short: "RWA" },
];

const BENTO = [
  { href: "/explore", title: "Explore", body: "Every application on C-Chain, organised by discipline and ranked by what people actually use.", icon: Compass, span: "sm:col-span-2 lg:row-span-2", big: true },
  { href: "/tokens", title: "Markets", body: "Live prices, 24h moves, market caps and volume for the tokens that move the chain.", icon: Coins, span: "sm:col-span-2" },
  { href: "/analytics", title: "Analytics", body: "Blocks, gas and TVL — straight from the RPC.", icon: Activity, span: "" },
  { href: "/wallet", title: "Wallet", body: "Balances and history, non-custodial.", icon: Wallet, span: "" },
  { href: "/nfts", title: "Collectibles", body: "Collections, floors and what's in your wallet.", icon: ImageIcon, span: "sm:col-span-2" },
  { href: "/projects", title: "Passports", body: "Verified links, contracts and socials, reviewed by hand.", icon: BadgeCheck, span: "sm:col-span-2" },
];

const BENTO_LOGOS = ["avalanche.png", "aave.png", "benqi.jpg", "lfj.jpg", "gmx.png", "core.png", "usdc.png"];

const fmtPrice = (n: number) => formatCurrency(n);
const fmtBlock = (n: number) => formatNumber(Math.round(n));
const fmtGas = (n: number) => n.toFixed(2);
const fmtInt = (n: number) => String(Math.round(n));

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

  const heroRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ["start start", "end start"] });
  const contentY = useTransform(scrollYProgress, [0, 1], [0, -120]);
  const contentOpacity = useTransform(scrollYProgress, [0, 0.7], [1, 0]);
  const silkScale = useTransform(scrollYProgress, [0, 1], [1, 1.12]);
  const silkY = useTransform(scrollYProgress, [0, 1], [0, 180]);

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
  const change = avaxMarket?.change24hPct ?? null;

  return (
    <div className="w-full">
      {/* ============================== HERO ============================== */}
      <section ref={heroRef} className="relative w-full min-h-[100svh] overflow-hidden">
        <motion.div className="absolute inset-0" style={{ scale: silkScale, y: silkY }}>
          <SilkHero className="absolute inset-0" />
        </motion.div>
        <HeroBackdrop />

        <motion.div
          style={{ y: contentY, opacity: contentOpacity }}
          className="relative z-10 mx-auto flex min-h-[100svh] max-w-[1440px] flex-col justify-center px-5 sm:px-10 lg:px-14 pt-28 sm:pt-32 pb-10"
        >
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <motion.div
                className="inline-flex items-center gap-3 rounded-full border border-border-strong bg-[var(--surface)] py-1.5 pl-1.5 pr-4 backdrop-blur-xl"
                initial={{ opacity: 0, y: 16, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 1, delay: 0.4, ease: EASE }}
              >
                <span className="inline-flex items-center gap-1.5 rounded-full bg-brand px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-white">
                  <span
                    className={cn(
                      "h-1.5 w-1.5 rounded-full bg-white",
                      telemetry?.connected !== false && "live-dot"
                    )}
                  />
                  Live
                </span>
                <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-text-primary">
                  Avalanche C-Chain
                </span>
                {telemetry?.blockNumber && (
                  <span className="hidden sm:inline font-mono text-[11px] text-text-tertiary">
                    #{formatNumber(Number(telemetry.blockNumber))}
                  </span>
                )}
              </motion.div>

              <h1 className="hero-title mt-8 font-serif font-normal text-text-primary leading-[0.95] tracking-[-0.03em] text-[14vw] sm:text-[10.5vw] lg:text-[6.8vw] xl:text-[108px]">
                <LineReveal
                  delay={0.5}
                  stagger={0.12}
                  lines={[
                    <>The best of</>,
                    <RotatingWord
                      key="rw"
                      words={["DeFi", "Gaming", "NFTs", "AI", "Payments", "RWAs"]}
                      className="text-shine italic"
                    />,
                    <>
                      on Avalanche<span className="text-brand">.</span>
                    </>,
                  ]}
                />
              </h1>

              <motion.p
                className="mt-8 max-w-lg text-base sm:text-lg leading-relaxed text-text-secondary"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 1.2, delay: 1.0, ease: EASE }}
              >
                Applications, markets, collectibles and your wallet — an independent, carefully kept
                index of everything worth knowing on C-Chain.
              </motion.p>

              <motion.div
                className="mt-10 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 1.2, delay: 1.15, ease: EASE }}
              >
                <Magnetic>
                  <Link href="/explore">
                    <Button variant="primary" size="lg" className="shadow-[0_10px_40px_-10px_var(--brand-red)]">
                      Explore the index
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                </Magnetic>
                <Magnetic>
                  <Button variant="secondary" size="lg" onClick={() => openWalletModal(true)}>
                    <Wallet className="h-4 w-4" />
                    Connect wallet
                  </Button>
                </Magnetic>
                <div className="w-full sm:w-64">
                  <GlobalSearch placeholder="Search apps, tokens, 0x…" />
                </div>
              </motion.div>
            </div>

            <motion.div
              className="hidden lg:flex lg:col-span-5 justify-center"
              initial={{ opacity: 0, scale: 0.8, rotate: -12 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              transition={{ duration: 1.8, delay: 0.55, ease: EASE }}
            >
              <HeroOrbit
                price={avaxMarket?.priceUsd != null ? formatCurrency(avaxMarket.priceUsd) : null}
                change={change}
                block={telemetry?.blockNumber ? formatNumber(Number(telemetry.blockNumber)) : null}
                live={telemetry?.connected !== false}
              />
            </motion.div>
          </div>

          {/* Stat cards */}
          <motion.div
            className="mt-14 sm:mt-20 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1.3, delay: 1.3, ease: EASE }}
          >
            <HeroStat
              label="AVAX price"
              loading={telemetryLoading && !avaxMarket}
              value={avaxMarket?.priceUsd != null ? <CountUp value={avaxMarket.priceUsd} format={fmtPrice} /> : "—"}
            />
            <HeroStat
              label="24 hours"
              loading={telemetryLoading && !avaxMarket}
              value={
                change != null ? (
                  <span className={change >= 0 ? "text-success" : "text-danger"}>
                    {change >= 0 ? "+" : ""}
                    {change.toFixed(2)}%
                  </span>
                ) : (
                  "—"
                )
              }
            />
            <HeroStat
              label="Gas · nAVAX"
              loading={telemetryLoading && !telemetry}
              value={telemetry?.gasPriceGwei ? <CountUp value={Number(telemetry.gasPriceGwei)} format={fmtGas} /> : "—"}
            />
            <HeroStat
              label="Tokens indexed"
              loading={dataLoading}
              value={<CountUp value={tokens.length} format={fmtInt} />}
            />
          </motion.div>

          <motion.div
            className="mt-8 hidden sm:flex justify-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 2, duration: 1 }}
          >
            <span className="eyebrow flex flex-col items-center gap-2">
              Scroll
              <span className="relative h-10 w-px overflow-hidden bg-border-strong">
                <motion.span
                  className="absolute inset-x-0 top-0 h-1/2 bg-brand"
                  animate={{ y: ["-100%", "200%"] }}
                  transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
                />
              </span>
            </span>
          </motion.div>
        </motion.div>
      </section>

      {/* ============================ MARQUEE ============================= */}
      {tokens.length > 0 && (
        <div className="relative z-10 overflow-hidden border-y border-border py-7 mask-fade-x">
          <div className="animate-marquee items-baseline gap-14 pr-14">
            {[...tokens, ...tokens].map((t, idx) => (
              <Link
                key={`${t.id}-${idx}`}
                href={`/tokens/${t.address}?chainId=43114`}
                className="group flex items-center gap-4 shrink-0"
              >
                {t.logoUrl && (
                   
                  <img src={t.logoUrl} alt="" className="h-9 w-9 rounded-full object-cover transition-transform duration-700 group-hover:rotate-[360deg]" />
                )}
                <span className="font-serif text-4xl sm:text-5xl text-text-primary transition-colors duration-500 group-hover:text-brand">
                  {t.symbol}
                </span>
                <span className="font-mono text-sm text-text-secondary">
                  {t.priceStatus === "available" ? formatCurrency(t.priceUsd) : "—"}
                </span>
                {t.change24hPct !== null && (
                  <span className={cn("font-mono text-xs", t.change24hPct >= 0 ? "text-success" : "text-danger")}>
                    {t.change24hPct >= 0 ? "+" : ""}
                    {t.change24hPct.toFixed(2)}%
                  </span>
                )}
                <span className="ml-6 font-serif text-3xl text-text-tertiary">·</span>
              </Link>
            ))}
          </div>
        </div>
      )}

      <div className="relative z-10 mx-auto w-full max-w-[1440px] px-5 sm:px-10 lg:px-14 py-28 sm:py-40 space-y-36 sm:space-y-48">
        {/* ========================== 01 INSIDE ========================= */}
        <section className="space-y-14">
          <SectionHeading
            index="01"
            eyebrow="Inside the index"
            title={[<>One lens,</>, <span key="i" className="text-text-secondary">the whole ecosystem.</span>]}
          />
          <Stagger className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:auto-rows-[230px]">
            {BENTO.map((item) => {
              const Icon = item.icon;
              return (
                <StaggerItem key={item.href} className={item.span}>
                  <Link href={item.href} className="block h-full">
                    <Spotlight className="group flex h-full min-h-[220px] flex-col justify-between overflow-hidden rounded-3xl border border-border bg-[var(--surface)] p-7 backdrop-blur-xl transition-transform duration-700 ease-[cubic-bezier(0.19,1,0.22,1)] hover:-translate-y-1">
                      <div className="flex items-start justify-between">
                        <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-border-strong bg-bg-elevated text-text-primary transition-colors duration-500 group-hover:border-brand group-hover:bg-brand group-hover:text-white">
                          <Icon className="h-5 w-5" />
                        </span>
                        <ArrowUpRight className="h-5 w-5 text-text-tertiary transition-all duration-700 ease-[cubic-bezier(0.19,1,0.22,1)] group-hover:rotate-45 group-hover:text-brand" />
                      </div>
                      {item.big && (
                        <div className="my-6 flex -space-x-3">
                          {BENTO_LOGOS.map((src, i) => (
                             
                            <img
                              key={src}
                              src={`/logos/${src}`}
                              alt=""
                              className="h-12 w-12 rounded-full border-2 border-bg-primary object-cover transition-transform duration-700 ease-[cubic-bezier(0.19,1,0.22,1)] group-hover:-translate-y-2"
                              style={{ transitionDelay: `${i * 40}ms` }}
                            />
                          ))}
                        </div>
                      )}
                      <div>
                        <p className={cn("font-serif leading-none text-text-primary", item.big ? "text-5xl sm:text-6xl" : "text-3xl sm:text-4xl")}>
                          {item.title}
                        </p>
                        <p className="mt-3 max-w-sm text-sm text-text-secondary">{item.body}</p>
                      </div>
                    </Spotlight>
                  </Link>
                </StaggerItem>
              );
            })}
          </Stagger>
        </section>

        {/* ========================= 02 NETWORK ========================= */}
        <section className="space-y-14">
          <SectionHeading
            index="02"
            eyebrow="The network"
            title={[<>Live from the chain,</>, <span key="i" className="text-text-secondary">every minute.</span>]}
            action={
              <button
                type="button"
                onClick={fetchTelemetry}
                disabled={telemetryLoading}
                className="eyebrow inline-flex items-center gap-2 hover:text-text-primary transition-colors cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={cn("h-3 w-3", telemetryLoading && "animate-spin")} />
                Refresh
              </button>
            }
          />
          <Stagger className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-l border-t border-border">
            <NetworkFigure
              label="AVAX price"
              loading={telemetryLoading && !avaxMarket}
              value={avaxMarket?.priceUsd != null ? <CountUp value={avaxMarket.priceUsd} format={fmtPrice} /> : null}
              note={`Updated ${formatRelativeTime(avaxMarket?.updatedAt)}`}
            />
            <NetworkFigure
              label="Latest block"
              loading={telemetryLoading && !telemetry}
              value={telemetry?.blockNumber ? <CountUp value={Number(telemetry.blockNumber)} format={fmtBlock} /> : null}
              note={`Seen ${formatRelativeTime(telemetry?.updatedAt)}`}
            />
            <NetworkFigure
              label="Base gas"
              loading={telemetryLoading && !telemetry}
              value={
                telemetry?.gasPriceGwei ? (
                  <>
                    <CountUp value={Number(telemetry.gasPriceGwei)} format={fmtGas} />
                    <span className="ml-2 font-sans text-sm text-text-secondary">nAVAX</span>
                  </>
                ) : null
              }
              note="Per unit of gas"
            />
            <NetworkFigure
              label="RPC status"
              loading={telemetryLoading && !telemetry}
              value={
                <span className="inline-flex items-center gap-3">
                  <span
                    className={cn(
                      "h-2.5 w-2.5 rounded-full",
                      telemetry?.connected ? "live-dot bg-success" : "bg-danger"
                    )}
                  />
                  <span>{telemetry?.connected ? "Live" : "Degraded"}</span>
                </span>
              }
              note="Avalanche public RPC"
            />
          </Stagger>
        </section>

        {/* ======================= 02 CATEGORIES ======================== */}
        <section className="space-y-14">
          <SectionHeading
            index="03"
            eyebrow="Categories"
            title={[<>Nine disciplines,</>, <span key="i" className="text-text-secondary">one chain.</span>]}
            action={<ArrowLink href="/dapps">All dApps</ArrowLink>}
          />
          <div className="grid grid-cols-1 lg:grid-cols-2 lg:gap-x-16">
            {HOME_CATEGORIES.map((cat, i) => (
              <Reveal key={cat.slug} delay={(i % 2) * 0.08} y={24}>
                <Link
                  href={`/dapps?category=${cat.slug}`}
                  className="group relative flex items-center justify-between gap-6 overflow-hidden border-b border-border py-6 sm:py-7"
                >
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-px origin-left scale-x-0 bg-brand transition-transform duration-[900ms] ease-[cubic-bezier(0.19,1,0.22,1)] group-hover:scale-x-100"
                  />
                  <span className="flex items-baseline gap-6">
                    <span className="font-mono text-[11px] text-text-tertiary">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="font-serif text-3xl sm:text-4xl text-text-primary transition-all duration-700 ease-[cubic-bezier(0.19,1,0.22,1)] group-hover:translate-x-3">
                      {cat.name}
                    </span>
                  </span>
                  <span className="flex items-center gap-4">
                    <span className="eyebrow hidden sm:inline opacity-0 -translate-x-3 transition-all duration-700 ease-[cubic-bezier(0.19,1,0.22,1)] group-hover:opacity-100 group-hover:translate-x-0">
                      {cat.short}
                    </span>
                    <ArrowUpRight className="h-5 w-5 text-text-tertiary transition-all duration-700 ease-[cubic-bezier(0.19,1,0.22,1)] group-hover:rotate-45 group-hover:text-brand" />
                  </span>
                </Link>
              </Reveal>
            ))}
          </div>
        </section>

        {dataError ? (
          <ErrorState description={dataError} onRetry={fetchDirectory} />
        ) : (
          <>
            {/* ======================== 03 dAPPS ======================== */}
            <section className="space-y-14">
              <SectionHeading
                index="04"
                eyebrow="Trending applications"
                title={[<>Where Avalanche</>, <span key="i" className="text-text-secondary">is spending its time.</span>]}
                action={<ArrowLink href="/dapps">View all</ArrowLink>}
              />
              {dataLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {Array.from({ length: 6 }).map((_, idx) => (
                    <Skeleton key={idx} className="h-56 w-full" />
                  ))}
                </div>
              ) : (
                <Stagger className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {trendingDapps.map((project) => (
                    <StaggerItem key={project.id}>
                      <ProjectCard project={project} detailBase="/dapps" />
                    </StaggerItem>
                  ))}
                </Stagger>
              )}
            </section>

            {/* ======================= 04 MARKETS ======================= */}
            <section className="space-y-14">
              <SectionHeading
                index="05"
                eyebrow="Markets"
                title={[<>The tokens</>, <span key="i" className="text-text-secondary">that move the chain.</span>]}
                action={<ArrowLink href="/tokens">All tokens</ArrowLink>}
              />
              <Reveal>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-border-strong">
                        {["", "Asset", "Price", "24h", "Market cap", "Volume", ""].map((h, i) => (
                          <th
                            key={i}
                            className={cn(
                              "eyebrow py-4 font-normal",
                              i === 0 ? "w-14" : "",
                              i >= 2 ? "text-right px-4" : "",
                              i === 4 ? "hidden sm:table-cell" : "",
                              i === 5 ? "hidden md:table-cell" : ""
                            )}
                          >
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {dataLoading
                        ? Array.from({ length: 5 }).map((_, i) => (
                            <tr key={i} className="border-b border-border">
                              <td colSpan={7} className="py-5">
                                <Skeleton className="h-8 w-full" />
                              </td>
                            </tr>
                          ))
                        : topTokens.map((token, i) => {
                            const up = (token.change24hPct ?? 0) >= 0;
                            return (
                              <motion.tr
                                key={token.id}
                                initial={{ opacity: 0, y: 16 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 1, delay: i * 0.07, ease: EASE }}
                                className="group border-b border-border transition-colors duration-500 hover:bg-bg-elevated"
                              >
                                <td className="py-5 pl-1 font-mono text-[11px] text-text-tertiary">
                                  {String(i + 1).padStart(2, "0")}
                                </td>
                                <td className="py-5">
                                  <Link
                                    href={`/tokens/${token.address}?chainId=43114`}
                                    className="flex items-center gap-4"
                                  >
                                    {token.logoUrl ? (
                                      <img
                                        src={token.logoUrl}
                                        alt={token.name}
                                        className="h-9 w-9 rounded-full object-cover grayscale transition-all duration-700 group-hover:grayscale-0"
                                      />
                                    ) : (
                                      <div className="flex h-9 w-9 items-center justify-center rounded-full border border-border text-[10px]">
                                        {token.symbol.slice(0, 3)}
                                      </div>
                                    )}
                                    <span>
                                      <span className="block font-serif text-2xl leading-none text-text-primary transition-all duration-500">
                                        {token.name}
                                      </span>
                                      <span className="mt-1 block font-mono text-[11px] text-text-secondary">
                                        {token.symbol}
                                      </span>
                                    </span>
                                  </Link>
                                </td>
                                <td className="py-5 px-4 text-right font-mono text-text-primary">
                                  {token.priceStatus === "available" ? formatCurrency(token.priceUsd) : "—"}
                                </td>
                                <td className={cn("py-5 px-4 text-right font-mono", token.change24hPct === null ? "text-text-secondary" : up ? "text-success" : "text-danger")}>
                                  {token.change24hPct !== null ? `${up ? "+" : ""}${token.change24hPct.toFixed(2)}%` : "—"}
                                </td>
                                <td className="py-5 px-4 text-right font-mono text-text-secondary hidden sm:table-cell">
                                  {token.marketCapUsd ? formatCompactCurrency(token.marketCapUsd) : "—"}
                                </td>
                                <td className="py-5 px-4 text-right font-mono text-text-secondary hidden md:table-cell">
                                  {token.volume24hUsd ? formatCompactCurrency(token.volume24hUsd) : "—"}
                                </td>
                                <td className="py-5 pr-1 text-right">
                                  <Link
                                    href={`/tokens/${token.address}?chainId=43114`}
                                    aria-label={`${token.name} details`}
                                    className="inline-flex text-text-tertiary transition-all duration-700 ease-[cubic-bezier(0.19,1,0.22,1)] group-hover:rotate-45 group-hover:text-brand"
                                  >
                                    <ArrowUpRight className="h-4 w-4" />
                                  </Link>
                                </td>
                              </motion.tr>
                            );
                          })}
                    </tbody>
                  </table>
                </div>
              </Reveal>
            </section>

            {/* ======================= 05 FEATURED ====================== */}
            {(dataLoading || featuredProjects.length > 0) && (
              <section className="space-y-14">
                <SectionHeading
                  index="06"
                  eyebrow="Featured passports"
                  title={[<>Verified projects,</>, <span key="i" className="text-text-secondary">in the spotlight.</span>]}
                  action={<ArrowLink href="/projects">All projects</ArrowLink>}
                />
                {dataLoading ? (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                    <Skeleton className="h-60 w-full" />
                    <Skeleton className="h-60 w-full" />
                  </div>
                ) : (
                  <Stagger className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                    {featuredProjects.map((project) => (
                      <StaggerItem key={project.id}>
                        <FeaturedProjectCard project={project} />
                      </StaggerItem>
                    ))}
                  </Stagger>
                )}
              </section>
            )}

            {/* ======================== 06 RECENT ======================= */}
            {recentProjects.length > 0 && (
              <section className="space-y-14">
                <SectionHeading
                  index="07"
                  eyebrow="Recently added"
                  title={[<>New to the index.</>]}
                />
                <Stagger className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
                  {recentProjects.map((project) => (
                    <StaggerItem key={project.id}>
                      <ProjectCard project={project} detailBase="/projects" />
                    </StaggerItem>
                  ))}
                </Stagger>
              </section>
            )}
          </>
        )}

        {/* ============================= CTA ============================ */}
        <section className="relative overflow-hidden rounded-[2.5rem] border border-border px-6 py-24 sm:py-32 text-center">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-0">
            <div className="hero-grid absolute inset-0 opacity-70" />
            <div className="glow-breathe absolute left-1/2 top-full h-[520px] w-[900px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand/30 blur-[120px]" />
          </div>
          <div className="relative">
          <p className="eyebrow">(08) For builders</p>
          <h2 className="mx-auto mt-8 max-w-5xl font-serif font-normal leading-[0.95] tracking-[-0.03em] text-5xl sm:text-7xl lg:text-8xl">
            <LineReveal
              inView
              lines={[
                <>Building on Avalanche?</>,
                <span key="i" className="text-brand">Be discovered.</span>,
              ]}
            />
          </h2>
          <Reveal delay={0.3}>
            <p className="mx-auto mt-8 max-w-md text-text-secondary">
              Submit a Project Passport — verified links, contracts and socials, reviewed by hand
              and presented to every visitor.
            </p>
            <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
              <Magnetic>
                <Link href="/submit-project">
                  <Button variant="primary" size="lg">
                    Submit your project
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </Magnetic>
              <Magnetic>
                <Link href="/projects">
                  <Button variant="secondary" size="lg">
                    Browse passports
                  </Button>
                </Link>
              </Magnetic>
            </div>
          </Reveal>
          </div>
        </section>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------- */

function HeroStat({ label, value, loading }: { label: string; value: React.ReactNode; loading?: boolean }) {
  return (
    <Spotlight className="rounded-2xl border border-border bg-[var(--surface)] p-5 sm:p-6 backdrop-blur-xl">
      <p className="eyebrow">{label}</p>
      {loading ? (
        <Skeleton className="mt-3 h-8 w-24" />
      ) : (
        <p className="mt-3 font-serif text-3xl sm:text-4xl leading-none text-text-primary">{value}</p>
      )}
    </Spotlight>
  );
}

function NetworkFigure({
  label,
  value,
  note,
  loading,
}: {
  label: string;
  value: React.ReactNode | null;
  note: string;
  loading?: boolean;
}) {
  return (
    <StaggerItem className="group border-r border-b border-border p-7 sm:p-8 flex min-h-[240px] flex-col justify-between transition-colors duration-700 hover:bg-bg-elevated">
      <p className="eyebrow">{label}</p>
      <div>
        {loading ? (
          <Skeleton className="h-14 w-40" />
        ) : value ? (
          <p className="font-serif text-5xl sm:text-6xl leading-none tracking-[-0.02em] text-text-primary">{value}</p>
        ) : (
          <p className="font-serif text-3xl text-text-secondary">Unavailable</p>
        )}
        <p className="mt-4 text-xs text-text-tertiary">{note}</p>
      </div>
    </StaggerItem>
  );
}

function ArrowLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="group eyebrow inline-flex items-center gap-2 hover:text-text-primary transition-colors">
      <span className="link-underline">{children}</span>
      <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-700 ease-[cubic-bezier(0.19,1,0.22,1)] group-hover:rotate-45" />
    </Link>
  );
}
