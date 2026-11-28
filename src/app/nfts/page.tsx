"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useAccount } from "wagmi";
import { Search, Image as ImageIcon, ExternalLink, Wallet, Info } from "lucide-react";
import {
  Card,
  Badge,
  Button,
  Skeleton,
  EmptyState,
  CopyButton,
} from "@/components/ui/primitives";
import { useSelectedNetwork, useWalletModal } from "@/components/providers/app-providers";
import type { NftCollectionDTO } from "@/types";
import type { WalletNftResponse } from "@/lib/providers/nft";
import { shortenAddress } from "@/lib/utils";
import { getExplorerAddressUrl, type AvalancheChainId } from "@/networks/avalanche";

export default function NftsPage() {
  const { address, isConnected } = useAccount();
  const { chainId } = useSelectedNetwork();
  const { setOpen: openWalletModal } = useWalletModal();

  const [collections, setCollections] = useState<NftCollectionDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");

  const [walletNfts, setWalletNfts] = useState<WalletNftResponse | null>(null);
  const [walletLoading, setWalletLoading] = useState(false);

  const fetchCollections = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set("q", q.trim());
      params.set("network", "43114");
      const res = await fetch(`/api/nfts?${params.toString()}`);
      const json = await res.json();
      setCollections(json.data ?? []);
    } finally {
      setLoading(false);
    }
  }, [q]);

  useEffect(() => {
    const t = setTimeout(fetchCollections, 150);
    return () => clearTimeout(t);
  }, [fetchCollections]);

  useEffect(() => {
    if (!isConnected || !address) {
      setWalletNfts(null);
      return;
    }
    setWalletLoading(true);
    fetch(`/api/nfts/wallet?address=${address}&chainId=${chainId}`)
      .then((r) => r.json())
      .then((json) => setWalletNfts(json.data ?? null))
      .catch(() => setWalletNfts(null))
      .finally(() => setWalletLoading(false));
  }, [isConnected, address, chainId]);

  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <div className="inline-flex items-center gap-1.5 text-xs font-medium text-brand">
          <ImageIcon className="h-4 w-4" />
          Avalanche Collectibles Directory
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">NFTs</h1>
        <p className="text-sm text-text-secondary">
          Avalanche collections &amp; wallet holdings.
        </p>
      </div>

      {/* Filters */}
      <Card className="p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-text-secondary absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search Avalanche C-Chain NFT collections by name or contract..."
            className="w-full h-9 rounded-lg border border-border bg-bg-secondary pl-9 pr-3 text-sm text-text-primary placeholder:text-text-secondary focus:outline-none focus:border-brand"
          />
        </div>
      </Card>

      {/* Collection Directory */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-56 rounded-xl" />
          ))}
        </div>
      ) : collections.length === 0 ? (
        <EmptyState
          title="No NFT collections matched"
          description="Try a different search query or network filter."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {collections.map((col) => {
            const cid = 43114 as AvalancheChainId;
            return (
              <Card key={col.id} className="overflow-hidden flex flex-col justify-between">
                <div>
                  <div className="h-24 bg-bg-elevated border-b border-border flex items-center justify-between px-5">
                    {col.logoUrl ? (
                      <img
                        src={col.logoUrl}
                        alt={`${col.name} logo`}
                        className="h-12 w-12 rounded-xl border border-border bg-bg-card object-cover"
                      />
                    ) : (
                      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-bg-card border border-border font-bold text-brand">
                        {col.name.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div className="flex items-center gap-1.5">
                      <Badge variant="outline">{col.category}</Badge>
                      <Badge variant={col.network.isTestnet ? "warning" : "brand"}>
                        {col.network.isTestnet ? "Fuji" : "C-Chain"}
                      </Badge>
                    </div>
                  </div>
                  <div className="p-5 space-y-2.5">
                    <Link
                      href={`/nfts/${col.slug}`}
                      className="text-base font-semibold text-text-primary hover:text-brand block"
                    >
                      {col.name}
                    </Link>
                    {col.creatorName && (
                      <p className="text-xs text-text-secondary">Creator: {col.creatorName}</p>
                    )}
                    <p className="text-xs text-text-secondary line-clamp-2 leading-relaxed">
                      {col.description}
                    </p>
                    <div className="flex items-center justify-between pt-2 text-xs">
                      <span className="font-mono text-text-secondary">
                        {shortenAddress(col.contractAddress, 5)}
                      </span>
                      <CopyButton value={col.contractAddress} />
                    </div>
                  </div>
                </div>

                <div className="px-5 py-3 border-t border-border bg-bg-secondary/40 flex items-center justify-between gap-2">
                  <Link href={`/nfts/${col.slug}`}>
                    <Button variant="secondary" size="sm">
                      Collection Details
                    </Button>
                  </Link>
                  <a
                    href={getExplorerAddressUrl(cid, col.contractAddress)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-brand hover:underline"
                  >
                    Contract <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Wallet NFTs Section */}
      <Card className="p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-text-primary">Your Wallet NFTs</h2>
            <p className="text-xs text-text-secondary">
              View indexed Avalanche NFTs belonging to your connected wallet.
            </p>
          </div>
          {!isConnected && (
            <Button variant="primary" size="sm" onClick={() => openWalletModal(true)}>
              <Wallet className="h-3.5 w-3.5" />
              Connect Wallet
            </Button>
          )}
        </div>

        {!isConnected ? (
          <div className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-text-secondary">
            Connect an Avalanche wallet to check supported NFT holdings.
          </div>
        ) : walletLoading ? (
          <Skeleton className="h-24 w-full" />
        ) : walletNfts && !walletNfts.configured ? (
          <div className="rounded-xl border border-warning/30 bg-warning/5 p-4 flex items-start gap-3 text-xs text-text-secondary">
            <Info className="h-4 w-4 text-warning shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-medium text-text-primary">
                NFT Indexing Provider Not Configured
              </p>
              <p>{walletNfts.message}</p>
            </div>
          </div>
        ) : walletNfts && walletNfts.items.length === 0 ? (
          <p className="text-xs text-text-secondary">
            {walletNfts.message || "No indexed NFTs found for this wallet."}
          </p>
        ) : walletNfts && walletNfts.items.length > 0 ? (
          <div className="space-y-3">
            <p className="text-xs text-text-secondary">
              Showing {walletNfts.items.length} indexed ERC-721 holdings via{" "}
              <span className="text-text-primary font-medium">{walletNfts.providerName}</span>
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {walletNfts.items.map((item) => (
                <div
                  key={`${item.contractAddress}-${item.tokenId}`}
                  className="rounded-xl border border-border bg-bg-elevated/40 p-3.5 space-y-2"
                >
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="h-32 w-full rounded-lg object-cover border border-border bg-bg-card"
                    />
                  ) : (
                    <div className="h-24 w-full rounded-lg border border-border bg-bg-card flex items-center justify-center text-xs font-mono text-text-secondary">
                      #{item.tokenId}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-text-primary truncate">{item.name}</p>
                    <p className="text-xs text-text-secondary truncate">{item.collectionName}</p>
                  </div>
                  {item.contractAddress && (
                    <a
                      href={getExplorerAddressUrl(43114, item.contractAddress)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-mono text-brand hover:underline"
                    >
                      {shortenAddress(item.contractAddress, 5)} <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </Card>
    </div>
  );
}
