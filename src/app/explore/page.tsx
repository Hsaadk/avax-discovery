"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { LayoutGrid, Coins, Image as ImageIcon, FolderKanban, ArrowRight } from "lucide-react";
import { Card, Skeleton, Button, Badge } from "@/components/ui/primitives";
import { ProjectCard } from "@/components/shared/project-card";
import { AvalancheHeroScene } from "@/components/three/avalanche-hero-scene";
import type { ProjectDTO, TokenDTO, NftCollectionDTO } from "@/types";
import { formatCurrency } from "@/lib/utils";

export default function ExplorePage() {
  const [projects, setProjects] = useState<ProjectDTO[]>([]);
  const [tokens, setTokens] = useState<TokenDTO[]>([]);
  const [nfts, setNfts] = useState<NftCollectionDTO[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [pRes, tRes, nRes] = await Promise.all([
          fetch("/api/projects?limit=6&sort=featured"),
          fetch("/api/tokens?featured=true"),
          fetch("/api/nfts"),
        ]);
        const [pJson, tJson, nJson] = await Promise.all([
          pRes.json(),
          tRes.json(),
          nRes.json(),
        ]);
        if (!active) return;
        setProjects(pJson.data ?? []);
        setTokens((tJson.data ?? []).slice(0, 6));
        setNfts((nJson.data ?? []).slice(0, 3));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const hubs = [
    {
      href: "/dapps",
      title: "dApp Explorer",
      desc: "Filter decentralized exchanges, lending, liquid staking, gaming, bridges, and RWA apps.",
      icon: LayoutGrid,
    },
    {
      href: "/tokens",
      title: "Token Explorer",
      desc: "Inspect Avalanche ERC-20 contracts on-chain alongside CoinGecko market feeds.",
      icon: Coins,
    },
    {
      href: "/nfts",
      title: "NFT Explorer",
      desc: "Browse Avalanche NFT collections and check wallet NFT indexing status.",
      icon: ImageIcon,
    },
    {
      href: "/projects",
      title: "Project Passports",
      desc: "Audit-ready transparency profiles and community project submissions.",
      icon: FolderKanban,
    },
  ];

  return (
    <div className="space-y-8">
      <div className="relative rounded-2xl overflow-hidden min-h-[200px] flex items-center">
        <div className="absolute inset-0 z-0">
          <AvalancheHeroScene compact />
        </div>
        <div className="relative z-10 p-6 sm:p-10 space-y-2 max-w-xl">
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight">Explore</h1>
          <p className="text-sm sm:text-base text-text-secondary">
            Apps, tokens, NFTs, and verified projects on Avalanche.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {hubs.map((hub) => {
          const Icon = hub.icon;
          return (
            <Link key={hub.href} href={hub.href}>
              <Card className="p-5 h-full hover:border-brand/50 transition-colors flex flex-col justify-between gap-4">
                <div className="space-y-2.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand/15 text-brand">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h2 className="text-base font-semibold text-text-primary">{hub.title}</h2>
                  <p className="text-xs text-text-secondary leading-relaxed">{hub.desc}</p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-brand">
                  Open module <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Card>
            </Link>
          );
        })}
      </div>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Featured dApps &amp; Protocols</h2>
          <Link href="/dapps" className="text-xs text-brand hover:underline">
            View all dApps →
          </Link>
        </div>
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-44 rounded-xl" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {projects.map((p) => (
              <ProjectCard key={p.id} project={p} />
            ))}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">Key Avalanche Tokens</h2>
            <Link href="/tokens" className="text-xs text-brand hover:underline">
              Explore all →
            </Link>
          </div>
          <div className="divide-y divide-border">
            {loading
              ? Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="py-2.5">
                    <Skeleton className="h-6 w-full" />
                  </div>
                ))
              : tokens.map((t) => (
                  <Link
                    key={t.id}
                    href={`/tokens/${t.address}?chainId=${t.network.chainId}`}
                    className="flex items-center justify-between py-2.5 hover:bg-bg-elevated/40 px-2 rounded-lg transition-colors"
                  >
                    <div>
                      <p className="text-sm font-medium text-text-primary">
                        {t.name}{" "}
                        <span className="font-mono text-xs text-text-secondary">{t.symbol}</span>
                      </p>
                      <p className="text-[11px] text-text-secondary">{t.network.name}</p>
                    </div>
                    <span className="font-mono text-sm text-text-primary">
                      {t.priceStatus === "available"
                        ? formatCurrency(t.priceUsd)
                        : "On-chain"}
                    </span>
                  </Link>
                ))}
          </div>
        </Card>

        <Card className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">NFT Collections</h2>
            <Link href="/nfts" className="text-xs text-brand hover:underline">
              Explore all →
            </Link>
          </div>
          <div className="space-y-3">
            {loading
              ? Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-16 w-full" />
                ))
              : nfts.map((col) => (
                  <Link
                    key={col.id}
                    href={`/nfts/${col.slug}`}
                    className="flex items-center justify-between rounded-xl border border-border bg-bg-elevated/40 p-3 hover:border-brand/50 transition-colors"
                  >
                    <div className="min-w-0 pr-3">
                      <p className="text-sm font-medium text-text-primary truncate">{col.name}</p>
                      <p className="text-xs text-text-secondary truncate">{col.description}</p>
                    </div>
                    <Badge variant="outline">{col.category}</Badge>
                  </Link>
                ))}
          </div>
          <div className="pt-2">
            <Link href="/submit-project">
              <Button variant="secondary" size="sm" className="w-full">
                Building on Avalanche? Submit your project
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
