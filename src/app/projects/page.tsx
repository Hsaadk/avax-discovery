"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Search, PlusCircle, ShieldCheck } from "lucide-react";
import {
  Button,
  Card,
  Skeleton,
  EmptyState,
  ErrorState,
} from "@/components/ui/primitives";
import { ProjectCard } from "@/components/shared/project-card";
import type { CategoryDTO, NetworkDTO, ProjectDTO } from "@/types";

export default function ProjectsPage() {
  const [projects, setProjects] = useState<ProjectDTO[]>([]);
  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [networks, setNetworks] = useState<NetworkDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [tab, setTab] = useState<"all" | "featured" | "new">("all");
  const [category, setCategory] = useState("all");
  const [network, setNetwork] = useState("all");
  const [q, setQ] = useState("");

  const fetchProjects = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (category !== "all") params.set("category", category);
      if (network !== "all") params.set("network", network);
      if (tab === "featured") params.set("featured", "true");
      params.set("sort", tab === "new" ? "recent" : "featured");
      if (q.trim()) params.set("q", q.trim());

      const res = await fetch(`/api/projects?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to load Avalanche projects.");
      const json = await res.json();
      setProjects(json.data ?? []);
      if (json.filters?.categories) setCategories(json.filters.categories);
      if (json.filters?.networks) setNetworks(json.filters.networks);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load projects.");
    } finally {
      setLoading(false);
    }
  }, [category, network, tab, q]);

  useEffect(() => {
    const t = setTimeout(fetchProjects, 150);
    return () => clearTimeout(t);
  }, [fetchProjects]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-brand">
            <ShieldCheck className="h-4 w-4" />
            Project Discovery &amp; Passports
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Projects</h1>
          <p className="text-sm text-text-secondary">
            Verified Avalanche ecosystem Passports.
          </p>
        </div>
        <Link href="/submit-project">
          <Button variant="primary">
            <PlusCircle className="h-4 w-4" />
            Submit Project
          </Button>
        </Link>
      </div>

      <Card className="p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 rounded-lg bg-bg-secondary p-1 border border-border">
            {(
              [
                { id: "all", label: "All Approved" },
                { id: "featured", label: "Featured" },
                { id: "new", label: "Newest" },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  tab === item.id
                    ? "bg-brand text-white"
                    : "text-text-secondary hover:text-text-primary"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 flex-1 sm:flex-initial justify-end">
            <div className="relative min-w-[200px] flex-1 sm:flex-initial">
              <Search className="h-4 w-4 text-text-secondary absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search projects..."
                className="w-full h-9 rounded-lg border border-border bg-bg-secondary pl-9 pr-3 text-xs text-text-primary placeholder:text-text-secondary focus:outline-none focus:border-brand"
              />
            </div>

            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              aria-label="Filter projects by category"
              className="h-9 rounded-lg border border-border bg-bg-secondary px-3 text-xs text-text-primary focus:outline-none focus:border-brand"
            >
              <option value="all">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              value={network}
              onChange={(e) => setNetwork(e.target.value)}
              aria-label="Filter projects by network"
              className="h-9 rounded-lg border border-border bg-bg-secondary px-3 text-xs text-text-primary focus:outline-none focus:border-brand"
            >
              <option value="all">All Networks</option>
              {networks.map((n) => (
                <option key={n.id} value={n.chainId}>
                  {n.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </Card>

      {error ? (
        <ErrorState description={error} onRetry={fetchProjects} />
      ) : loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-48 w-full rounded-xl" />
          ))}
        </div>
      ) : projects.length === 0 ? (
        <EmptyState
          title="No projects matched your filters"
          description="Try adjusting your search query or category filter."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.map((p) => (
            <ProjectCard key={p.id} project={p} detailBase="/projects" />
          ))}
        </div>
      )}
    </div>
  );
}
