"use client";

import React, { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  X,
  Compass,
  Coins,
  Image as ImageIcon,
  Layers,
  ArrowRight,
  Loader2,
  Hash,
} from "lucide-react";
import { shortenAddress } from "@/lib/utils";

interface SearchResults {
  projects: Array<{
    id: string;
    name: string;
    slug: string;
    tagline: string;
    category: string;
    verificationStatus: string;
  }>;
  tokens: Array<{
    id: string;
    name: string;
    symbol: string;
    address: string;
    chainId: number;
    networkName: string;
  }>;
  nfts: Array<{
    id: string;
    name: string;
    slug: string;
    category: string;
    networkName: string;
  }>;
  categories: Array<{
    id: string;
    name: string;
    slug: string;
  }>;
  directAddress: string | null;
}

export function GlobalSearch({
  placeholder = "Search dApps, tokens, NFTs, or 0x contracts...",
  compact = false,
}: {
  placeholder?: string;
  compact?: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<SearchResults | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen(true);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults(null);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}`, {
          signal: controller.signal,
        });
        if (res.ok) {
          const json = await res.json();
          setResults(json.data);
        }
      } catch {
        // aborted or network error
      } finally {
        setLoading(false);
      }
    }, 220);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const navigateTo = (href: string) => {
    setOpen(false);
    setQuery("");
    router.push(href);
  };

  const hasResults =
    results &&
    (results.projects.length > 0 ||
      results.tokens.length > 0 ||
      results.nfts.length > 0 ||
      results.categories.length > 0 ||
      Boolean(results.directAddress));

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`flex items-center gap-2.5 rounded-full border border-border bg-bg-elevated backdrop-blur-md text-left text-sm text-text-secondary hover:border-border-strong hover:text-text-primary transition-colors duration-500 cursor-pointer ${
          compact ? "h-9 px-3 w-full max-w-xs" : "h-11 px-4 w-full"
        }`}
        aria-label="Open global search"
      >
        <Search className="h-4 w-4 shrink-0" />
        <span className="truncate flex-1">{placeholder}</span>
        <kbd className="hidden sm:inline-flex items-center rounded border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-[10px] text-text-secondary">
          Ctrl K
        </kbd>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 backdrop-blur-xs px-4 pt-[10vh]"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-2xl rounded-2xl border border-border bg-bg-card shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 border-b border-border px-4 py-3">
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin text-brand shrink-0" />
              ) : (
                <Search className="h-4 w-4 text-text-secondary shrink-0" />
              )}
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search Avalanche dApps, tokens, NFTs, categories, or 0x addresses..."
                className="w-full bg-transparent text-sm text-text-primary placeholder:text-text-secondary focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="text-text-secondary hover:text-text-primary cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded border border-border px-1.5 py-0.5 text-[11px] text-text-secondary hover:text-text-primary cursor-pointer"
              >
                ESC
              </button>
            </div>

            <div className="max-h-[60vh] overflow-y-auto p-3 space-y-4">
              {!query.trim() && (
                <div className="py-4 px-2 text-xs text-text-secondary space-y-2">
                  <p className="font-medium text-text-primary">Quick suggestions</p>
                  <div className="flex flex-wrap gap-2">
                    {["LFJ", "BENQI", "Aave", "WAVAX", "USDC", "DeFi", "Gaming"].map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => setQuery(term)}
                        className="rounded-lg border border-border bg-bg-elevated px-2.5 py-1 text-xs text-text-primary hover:border-brand/60 cursor-pointer"
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {query.trim() && !loading && !hasResults && (
                <div className="py-8 text-center text-sm text-text-secondary">
                  No verified directory matches for &ldquo;{query}&rdquo;.
                </div>
              )}

              {results?.directAddress && (
                <div>
                  <p className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-text-secondary">
                    Contract Lookup
                  </p>
                  <button
                    type="button"
                    onClick={() => navigateTo(`/tokens/${results.directAddress}`)}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left hover:bg-bg-elevated transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Hash className="h-4 w-4 text-brand shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-text-primary font-mono truncate">
                          {results.directAddress}
                        </p>
                        <p className="text-xs text-text-secondary">
                          Inspect ERC-20 contract on-chain
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-text-secondary shrink-0" />
                  </button>
                </div>
              )}

              {results && results.projects.length > 0 && (
                <div>
                  <p className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-text-secondary">
                    dApps & Ecosystem Projects
                  </p>
                  <div className="space-y-1">
                    {results.projects.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => navigateTo(`/dapps/${p.slug}`)}
                        className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left hover:bg-bg-elevated transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <Compass className="h-4 w-4 text-brand shrink-0" />
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-text-primary truncate">
                              {p.name}
                            </p>
                            <p className="text-xs text-text-secondary truncate">{p.tagline}</p>
                          </div>
                        </div>
                        <span className="ml-2 shrink-0 rounded bg-bg-elevated px-2 py-0.5 text-[11px] text-text-secondary">
                          {p.category}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {results && results.tokens.length > 0 && (
                <div>
                  <p className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-text-secondary">
                    Tokens
                  </p>
                  <div className="space-y-1">
                    {results.tokens.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => navigateTo(`/tokens/${t.address}?chainId=${t.chainId}`)}
                        className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left hover:bg-bg-elevated transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <Coins className="h-4 w-4 text-warning shrink-0" />
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-text-primary">
                              {t.name}{" "}
                              <span className="text-text-secondary font-mono text-xs">
                                {t.symbol}
                              </span>
                            </p>
                            <p className="text-xs text-text-secondary font-mono">
                              {shortenAddress(t.address, 6)} · {t.networkName}
                            </p>
                          </div>
                        </div>
                        <ArrowRight className="h-4 w-4 text-text-secondary shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {results && results.nfts.length > 0 && (
                <div>
                  <p className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-text-secondary">
                    NFT Collections
                  </p>
                  <div className="space-y-1">
                    {results.nfts.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => navigateTo(`/nfts/${n.slug}`)}
                        className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left hover:bg-bg-elevated transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <ImageIcon className="h-4 w-4 text-success shrink-0" />
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-text-primary">{n.name}</p>
                            <p className="text-xs text-text-secondary">
                              {n.category} · {n.networkName}
                            </p>
                          </div>
                        </div>
                        <ArrowRight className="h-4 w-4 text-text-secondary shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {results && results.categories.length > 0 && (
                <div>
                  <p className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-text-secondary">
                    Categories
                  </p>
                  <div className="flex flex-wrap gap-2 px-2">
                    {results.categories.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => navigateTo(`/dapps?category=${c.slug}`)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-bg-elevated px-3 py-1.5 text-xs text-text-primary hover:border-brand cursor-pointer"
                      >
                        <Layers className="h-3.5 w-3.5 text-brand" />
                        {c.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
