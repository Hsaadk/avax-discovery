"use client";

import React, { useEffect, useState, useCallback, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Search, SlidersHorizontal, PlusCircle, X } from "lucide-react";
import {
  Button,
  Card,
  Skeleton,
  EmptyState,
  ErrorState,
} from "@/components/ui/primitives";
import { ProjectCard } from "@/components/shared/project-card";
import type { CategoryDTO, NetworkDTO, ProjectDTO } from "@/types";

function DappsExplorerInner() {
  const searchParams = useSearchParams();
  const initialCategory = searchParams.get("category") || "all";

  const [projects, setProjects] = useState<ProjectDTO[]>([]);
  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [networks, setNetworks] = useState<NetworkDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [category, setCategory] = useState(initialCategory);
  const [network, setNetwork] = useState("all");
  const [verification, setVerification] = useState("all");
  const [status, setStatus] = useState("all");
  const [sort, setSort] = useState("featured");
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [q, setQ] = useState("");

  useEffect(() => {
    const paramCat = searchParams.get("category");
    if (paramCat) setCategory(paramCat);
  }, [searchParams]);

  const fetchDapps = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (category !== "all") params.set("category", category);
      if (network !== "all") params.set("network", network);
      if (verification !== "all") params.set("verification", verification);
      if (status !== "all") params.set("status", status);
      if (featuredOnly) params.set("featured", "true");
      if (q.trim()) params.set("q", q.trim());
      params.set("sort", sort);

      const res = await fetch(`/api/dapps?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to load Avalanche dApps.");
      const json = await res.json();
      setProjects(json.data ?? []);
      if (json.filters?.categories) setCategories(json.filters.categories);
      if (json.filters?.networks) setNetworks(json.filters.networks);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load dApps.");
    } finally {
      setLoading(false);
    }
  }, [category, network, verification, status, featuredOnly, q, sort]);

  useEffect(() => {
    const timer = setTimeout(fetchDapps, 150);
    return () => clearTimeout(timer);
  }, [fetchDapps]);

  const resetFilters = () => {
    setCategory("all");
    setNetwork("all");
    setVerification("all");
    setStatus("all");
    setFeaturedOnly(false);
    setQ("");
    setSort("featured");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">dApps</h1>
          <p className="text-sm text-text-secondary">
            Avalanche C-Chain applications.
          </p>
        </div>
        <Link href="/submit-project">
          <Button variant="primary" size="md">
            <PlusCircle className="h-4 w-4" />
            Submit dApp
          </Button>
        </Link>
      </div>

      {/* Filter Bar */}
      <Card className="p-4 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-4 relative">
            <Search className="h-4 w-4 text-text-secondary absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search dApps by name or keyword..."
              className="w-full h-9 rounded-lg border border-border bg-bg-secondary pl-9 pr-8 text-sm text-text-primary placeholder:text-text-secondary focus:outline-none focus:border-brand"
            />
            {q && (
              <button
                type="button"
                onClick={() => setQ("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="md:col-span-2">
            <select
              value={network}
              onChange={(e) => setNetwork(e.target.value)}
              aria-label="Filter by network"
              className="w-full h-9 rounded-lg border border-border bg-bg-secondary px-3 text-xs text-text-primary focus:outline-none focus:border-brand"
            >
              <option value="all">All Networks</option>
              {networks.map((n) => (
                <option key={n.id} value={n.chainId}>
                  {n.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={verification}
              onChange={(e) => setVerification(e.target.value)}
              aria-label="Filter by verification status"
              className="w-full h-9 rounded-lg border border-border bg-bg-secondary px-3 text-xs text-text-primary focus:outline-none focus:border-brand"
            >
              <option value="all">All Verification</option>
              <option value="CONTRACT_VERIFIED">Contract Verified</option>
              <option value="OFFICIAL_LINKS_CHECKED">Official Links Checked</option>
              <option value="LISTED">Listed</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              aria-label="Filter by project status"
              className="w-full h-9 rounded-lg border border-border bg-bg-secondary px-3 text-xs text-text-primary focus:outline-none focus:border-brand"
            >
              <option value="all">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="BETA">Beta</option>
              <option value="UPCOMING">Upcoming</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              aria-label="Sort applications"
              className="w-full h-9 rounded-lg border border-border bg-bg-secondary px-3 text-xs text-text-primary focus:outline-none focus:border-brand"
            >
              <option value="featured">Sort: Featured</option>
              <option value="alphabetical">Sort: A–Z</option>
              <option value="recent">Sort: Recently Added</option>
            </select>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="inline-flex items-center gap-1 text-xs text-text-secondary mr-1">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Category:
          </span>
          <button
            type="button"
            onClick={() => setCategory("all")}
            className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
              category === "all"
                ? "bg-brand text-white"
                : "bg-bg-elevated text-text-secondary hover:text-text-primary"
            }`}
          >
            All
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.slug)}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                category === cat.slug
                  ? "bg-brand text-white"
                  : "bg-bg-elevated text-text-secondary hover:text-text-primary"
              }`}
            >
              {cat.name}
            </button>
          ))}

          <label className="ml-auto inline-flex items-center gap-2 text-xs text-text-secondary cursor-pointer">
            <input
              type="checkbox"
              checked={featuredOnly}
              onChange={(e) => setFeaturedOnly(e.target.checked)}
              className="accent-brand"
            />
            Featured only
          </label>
        </div>
      </Card>

      {/* Results Grid */}
      {error ? (
        <ErrorState description={error} onRetry={fetchDapps} />
      ) : loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-48 w-full rounded-xl" />
          ))}
        </div>
      ) : projects.length === 0 ? (
        <EmptyState
          title="No matching dApps found"
          description="Try clearing your search or selecting a broader category or network."
          action={
            <Button variant="secondary" size="sm" onClick={resetFilters}>
              Reset Filters
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {projects.map((p) => (
            <ProjectCard key={p.id} project={p} detailBase="/dapps" />
          ))}
        </div>
      )}
    </div>
  );
}

export default function DappsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <DappsExplorerInner />
    </Suspense>
  );
}
