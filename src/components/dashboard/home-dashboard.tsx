"use client";

import React, { useEffect, useState, useCallback, useRef } from "react";
import Link from "next/link";
import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowRight, ArrowUpRight, ArrowDown, RefreshCw } from "lucide-react";
import { useSelectedNetwork, useWalletModal } from "@/components/providers/app-providers";
import { GlobalSearch } from "@/components/navigation/global-search";
import { Button, Skeleton, ErrorState } from "@/components/ui/primitives";
import { ProjectCard, FeaturedProjectCard } from "@/components/shared/project-card";
import { SilkHero } from "@/components/three/silk-hero";
import {
  CountUp,
  DrawLine,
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
      <section ref={heroRef} className="relative w-full h-[100svh] min-h-[640px] overflow-hidden">
        <motion.div className="absolute inset-0" style={{ scale: silkScale, y: silkY }}>
          <SilkHero className="absolute inset-0" />
        </motion.div>

        <motion.div
          style={{ y: contentY, opacity: contentOpacity }}
          className="relative z-10 mx-auto flex h-full max-w-[1440px] flex-col justify-end px-5 sm:px-10 lg:px-14 pb-8 sm:pb-10"
        >
          <motion.p
            className="eyebrow flex items-center gap-3"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1.2, delay: 0.5 }}
          >
            <span
              className={cn(
                "h-1.5 w-1.5 rounded-full",
                telemetry?.connected === false ? "bg-danger" : "live-dot bg-success"
              )}
            />
            <span>Avalanche C-Chain</span>
            {telemetry?.blockNumber && (
              <span className="text-text-tertiary">— Block {formatNumber(Number(telemetry.blockNumber))}</span>
            )}
          </motion.p>

          <h1 className="hero-title mt-6 font-serif font-normal text-text-primary leading-[0.92] tracking-[-0.03em] text-[15vw] sm:text-[11vw] lg:text-[9.2vw] xl:text-[136px]">
            <LineReveal
              delay={0.45}
              stagger={0.12}
              lines={[
                <>The Avalanche</>,
                <>
                  <span>ecosystem,</span>{" "}
                  <span className="text-text-secondary">curated.</span>
                </>,
              ]}
            />
          </h1>

          <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
            <motion.p
              className="lg:col-span-5 max-w-md text-[15px] leading-relaxed text-text-secondary"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1.2, delay: 1.05, ease: EASE }}
            >
              Applications, markets, collectibles and your wallet — an independent, carefully kept
              index of everything worth knowing on C-Chain.
            </motion.p>
            <motion.div
              className="lg:col-span-7 flex flex-col gap-3 sm:flex-row sm:items-center lg:justify-end"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1.2, delay: 1.15, ease: EASE }}
            >
              <div className="w-full sm:w-72">
                <GlobalSearch placeholder="Search apps, tokens, 0x…" />
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Magnetic>
                  <Link href="/explore">
                    <Button variant="primary" size="lg">
                      Explore the index
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                </Magnetic>
                <Magnetic>
                  <Button variant="secondary" size="lg" onClick={() => openWalletModal(true)}>
                    Connect wallet
                  </Button>
                </Magnetic>
              </div>
            </motion.div>
          </div>

          {/* Stat rail */}
          <motion.div
            className="mt-12 sm:mt-16"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1.4, delay: 1.35 }}
          >
            <DrawLine delay={1.3} />
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-y-5 pt-5">
              <HeroStat
                label="AVAX"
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
              <div className="flex items-end justify-between">
                <HeroStat
                  label="Tokens indexed"
                  loading={dataLoading}
                  value={<CountUp value={tokens.length} format={fmtInt} />}
                />
                <span className="hidden sm:flex items-center gap-2 eyebrow">
                  Scroll
                  <motion.span
                    animate={{ y: [0, 5, 0] }}
                    transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </motion.span>
                </span>
              </div>
            </div>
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
                className="group flex items-baseline gap-4 shrink-0"
              >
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
        {/* ========================= 01 NETWORK ========================= */}
        <section className="space-y-14">
          <SectionHeading
            index="01"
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
            index="02"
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
                index="03"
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
                index="04"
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
                  index="05"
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
                  index="06"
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
        <section className="text-center">
          <p className="eyebrow">(07) For builders</p>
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
        </section>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------- */

function HeroStat({ label, value, loading }: { label: string; value: React.ReactNode; loading?: boolean }) {
  return (
    <div className="space-y-2">
      <p className="eyebrow">{label}</p>
      {loading ? (
        <Skeleton className="h-8 w-24" />
      ) : (
        <p className="font-serif text-3xl sm:text-4xl leading-none text-text-primary">{value}</p>
      )}
    </div>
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
