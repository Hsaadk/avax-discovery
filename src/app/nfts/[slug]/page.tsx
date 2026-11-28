"use client";

import React, { useEffect, useState, use } from "react";
import Link from "next/link";
import { ArrowLeft, ExternalLink, Globe, Info } from "lucide-react";
import {
  Card,
  Badge,
  Button,
  CopyButton,
  Skeleton,
  ErrorState,
  VerificationBadge,
} from "@/components/ui/primitives";
import type { NftCollectionDTO } from "@/types";
import { getExplorerAddressUrl, type AvalancheChainId } from "@/networks/avalanche";

interface NftDetailWithOpenSea extends NftCollectionDTO {
  openSea?: {
    configured: boolean;
    stats: {
      floorPrice: number | null;
      floorPriceSymbol: string | null;
      totalVolume: number | null;
      numOwners: number | null;
      totalSales: number | null;
    } | null;
    gallery: Array<{
      identifier: string;
      name: string;
      imageUrl: string | null;
      openseaUrl: string | null;
      contract: string;
    }>;
    source: string;
  };
}

export default function NftDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const [collection, setCollection] = useState<NftDetailWithOpenSea | null>(null);
  const [meta, setMeta] = useState<{ floorPriceMessage?: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/nfts/${encodeURIComponent(slug)}`)
      .then(async (r) => {
        const json = await r.json();
        if (!r.ok) throw new Error(json.error || "Collection not found.");
        setCollection(json.data);
        setMeta(json.meta);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load collection."))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) return <Skeleton className="h-80 w-full rounded-2xl" />;
  if (error || !collection) {
    return (
      <div className="space-y-4">
        <Link href="/nfts" className="inline-flex items-center gap-1.5 text-xs text-text-secondary">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to NFTs
        </Link>
        <ErrorState description={error || "Collection not found."} />
      </div>
    );
  }

  const cid = 43114 as AvalancheChainId;

  return (
    <div className="space-y-6">
      <Link
        href="/nfts"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-text-secondary hover:text-text-primary"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to NFT Explorer
      </Link>

      <Card className="overflow-hidden">
        <div className="h-32 bg-bg-elevated border-b border-border px-6 flex items-end pb-4">
          {collection.logoUrl ? (
            <img
              src={collection.logoUrl}
              alt={`${collection.name} logo`}
              className="h-16 w-16 rounded-2xl border border-border bg-bg-card object-cover"
            />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-bg-card border border-border font-bold text-xl text-brand">
              {collection.name.slice(0, 2).toUpperCase()}
            </div>
          )}
        </div>
        <div className="p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold text-text-primary">{collection.name}</h1>
                <Badge variant="outline">{collection.category}</Badge>
                <Badge variant={collection.network.isTestnet ? "warning" : "brand"}>
                  {collection.network.name}
                </Badge>
                <VerificationBadge status={collection.verificationStatus} />
              </div>
              {collection.creatorName && (
                <p className="text-xs text-text-secondary">Creator: {collection.creatorName}</p>
              )}
              <p className="text-sm text-text-secondary max-w-2xl leading-relaxed">
                {collection.description}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {collection.website && (
                <a href={collection.website} target="_blank" rel="noopener noreferrer">
                  <Button variant="secondary" size="sm">
                    <Globe className="h-3.5 w-3.5" /> Website
                  </Button>
                </a>
              )}
              {collection.marketplaceUrl && (
                <a href={collection.marketplaceUrl} target="_blank" rel="noopener noreferrer">
                  <Button variant="primary" size="sm">
                    Marketplace <ExternalLink className="h-3.5 w-3.5" />
                  </Button>
                </a>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-border">
            <div>
              <p className="text-xs text-text-secondary">Contract Address</p>
              <div className="mt-1 flex items-center gap-2">
                <span className="font-mono text-xs text-text-primary truncate">
                  {collection.contractAddress}
                </span>
                <CopyButton value={collection.contractAddress} />
              </div>
            </div>
            <div>
              <p className="text-xs text-text-secondary">Total Supply</p>
              <p className="mt-1 font-mono text-sm text-text-primary">
                {collection.totalSupply ? collection.totalSupply.toLocaleString() : "Not indexed"}
              </p>
            </div>
            <div>
              <p className="text-xs text-text-secondary">Block Explorer</p>
              <a
                href={getExplorerAddressUrl(cid, collection.contractAddress)}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 inline-flex items-center gap-1 text-xs text-brand hover:underline"
              >
                Inspect on Snowtrace <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
        </div>
      </Card>

      <Card className="p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-text-primary">
              NFT Gallery &amp; Market Metrics
            </h2>
            {collection.openSea?.source && (
              <p className="text-xs text-text-secondary">Source: {collection.openSea.source}</p>
            )}
          </div>
          {collection.openSea?.stats && (
            <div className="flex flex-wrap items-center gap-2">
              {collection.openSea.stats.floorPrice !== null && (
                <Badge variant="brand">
                  Floor: {collection.openSea.stats.floorPrice}{" "}
                  {collection.openSea.stats.floorPriceSymbol || "AVAX"}
                </Badge>
              )}
              {collection.openSea.stats.numOwners !== null && (
                <Badge variant="outline">
                  Owners: {collection.openSea.stats.numOwners.toLocaleString()}
                </Badge>
              )}
            </div>
          )}
        </div>

        {collection.openSea?.gallery && collection.openSea.gallery.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {collection.openSea.gallery.map((item) => (
              <div
                key={item.identifier}
                className="rounded-xl border border-border bg-bg-elevated/40 overflow-hidden flex flex-col justify-between"
              >
                {item.imageUrl ? (
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    className="h-44 w-full object-cover bg-bg-card"
                  />
                ) : (
                  <div className="h-44 w-full bg-bg-card flex items-center justify-center font-mono text-xs text-text-secondary">
                    #{item.identifier}
                  </div>
                )}
                <div className="p-3 flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-text-primary truncate">
                    {item.name}
                  </span>
                  {item.openseaUrl && (
                    <a
                      href={item.openseaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-brand hover:underline shrink-0"
                      aria-label={`View ${item.name} on OpenSea`}
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-warning/30 bg-warning/5 p-4 flex items-start gap-3 text-xs text-text-secondary">
            <Info className="h-4 w-4 text-warning shrink-0 mt-0.5" />
            <p>
              {meta?.floorPriceMessage ||
                "No live gallery items returned for this collection right now."}
            </p>
          </div>
        )}
      </Card>
    </div>
  );
}
