"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ExternalLink,
  BookOpen,
  ShieldCheck,
  AlertTriangle,
  Wallet,
  Calendar,
  Globe,
  Code2,
  CheckCircle2,
} from "lucide-react";
import type { ProjectDTO } from "@/types";
import {
  Button,
  Card,
  Badge,
  VerificationBadge,
  ProjectAvatar,
  CopyButton,
  Skeleton,
  ErrorState,
  Modal,
} from "@/components/ui/primitives";
import { ProjectCard } from "@/components/shared/project-card";
import { useWalletModal } from "@/components/providers/app-providers";
import { extractDomain } from "@/lib/utils";
import { getExplorerAddressUrl, type AvalancheChainId } from "@/networks/avalanche";

export function ProjectPassportView({
  slug,
  backHref = "/dapps",
  backLabel = "Back to dApps",
}: {
  slug: string;
  backHref?: string;
  backLabel?: string;
}) {
  const { setOpen: openWalletModal } = useWalletModal();
  const [project, setProject] = useState<ProjectDTO | null>(null);
  const [similar, setSimilar] = useState<ProjectDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [launchModalOpen, setLaunchModalOpen] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/projects/${encodeURIComponent(slug)}`);
        if (!res.ok) {
          throw new Error(res.status === 404 ? "Project not found." : "Unable to load project.");
        }
        const json = await res.json();
        if (!active) return;
        setProject(json.data);
        setSimilar(json.similar ?? []);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "Failed to load project.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-44 w-full rounded-2xl" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Skeleton className="h-64 lg:col-span-2 rounded-2xl" />
          <Skeleton className="h-64 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="space-y-4">
        <Link href={backHref} className="inline-flex items-center gap-1.5 text-xs text-text-secondary hover:text-text-primary">
          <ArrowLeft className="h-3.5 w-3.5" />
          {backLabel}
        </Link>
        <ErrorState description={error || "Project not found."} />
      </div>
    );
  }

  const domain = extractDomain(project.website);

  return (
    <div className="space-y-8">
      <Link
        href={backHref}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-text-secondary hover:text-text-primary transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        {backLabel}
      </Link>

      {/* Header / Identity Card */}
      <Card className="p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
          <div className="flex items-start gap-4">
            <ProjectAvatar name={project.name} logoUrl={project.logoUrl} size="lg" />
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold text-text-primary">{project.name}</h1>
                <Badge variant="outline">{project.category.name}</Badge>
                <Badge variant="default">{project.status}</Badge>
                <VerificationBadge status={project.verificationStatus} />
              </div>
              <p className="text-sm text-text-secondary max-w-2xl">{project.tagline}</p>
              <div className="flex flex-wrap items-center gap-3 text-xs text-text-secondary">
                <span className="inline-flex items-center gap-1 font-mono">
                  <Globe className="h-3.5 w-3.5" />
                  {domain}
                </span>
                {project.lastReviewedAt && (
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    Last reviewed: {new Date(project.lastReviewedAt).toLocaleDateString()}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Button variant="secondary" onClick={() => openWalletModal(true)}>
              <Wallet className="h-4 w-4" />
              Connect Wallet
            </Button>
            <Button variant="primary" onClick={() => setLaunchModalOpen(true)}>
              Open dApp
              <ExternalLink className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </Card>

      {/* Main Content + Trust Passport */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Description */}
          <Card className="p-6 space-y-3">
            <h2 className="text-base font-semibold text-text-primary">Overview</h2>
            <p className="text-sm text-text-secondary leading-relaxed whitespace-pre-line">
              {project.description}
            </p>
          </Card>

          {/* Deployment & Contract Addresses */}
          <Card className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-text-primary">
                Deployment &amp; Contract Information
              </h2>
              <div className="flex items-center gap-1.5">
                {project.networks.map((n) => (
                  <Badge key={n.id} variant={n.isTestnet ? "warning" : "brand"}>
                    {n.name} (Chain {n.chainId})
                  </Badge>
                ))}
              </div>
            </div>

            {project.contracts.length > 0 ? (
              <div className="space-y-3">
                {project.contracts.map((c) => {
                  const chainId = 43114 as AvalancheChainId;
                  return (
                    <div
                      key={c.id}
                      className="rounded-xl border border-border bg-bg-elevated/50 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-semibold text-text-primary">
                            {c.label}
                          </span>
                          <Badge variant="outline">{c.contractType}</Badge>
                          <VerificationBadge status={c.verificationStatus} />
                        </div>
                        <p className="font-mono text-xs text-text-secondary break-all">
                          {c.address}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <CopyButton value={c.address} label="Copy" />
                        <a
                          href={getExplorerAddressUrl(chainId, c.address)}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <Button variant="outline" size="sm">
                            Explorer
                            <ExternalLink className="h-3 w-3" />
                          </Button>
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-border p-4 text-xs text-text-secondary">
                No individual smart contract addresses are pinned in this passport yet. Always verify
                official contract addresses directly through the project&apos;s official
                documentation before signing transactions.
              </div>
            )}

            {project.contractSourceNote && (
              <p className="text-xs text-text-secondary">
                <strong className="text-text-primary">Contract source note:</strong>{" "}
                {project.contractSourceNote}
              </p>
            )}
          </Card>

          {/* Official Links & Resources */}
          <Card className="p-6 space-y-4">
            <h2 className="text-base font-semibold text-text-primary">
              Official Links &amp; Security References
            </h2>
            <div className="flex flex-wrap gap-2.5">
              <a href={project.website} target="_blank" rel="noopener noreferrer">
                <Button variant="secondary" size="sm">
                  <Globe className="h-3.5 w-3.5" />
                  Website ({domain})
                </Button>
              </a>
              {project.documentationUrl && (
                <a href={project.documentationUrl} target="_blank" rel="noopener noreferrer">
                  <Button variant="outline" size="sm">
                    <BookOpen className="h-3.5 w-3.5" />
                    Documentation
                  </Button>
                </a>
              )}
              {project.githubUrl && (
                <a href={project.githubUrl} target="_blank" rel="noopener noreferrer">
                  <Button variant="outline" size="sm">
                    <Code2 className="h-3.5 w-3.5" />
                    GitHub
                  </Button>
                </a>
              )}
              {project.twitterUrl && (
                <a href={project.twitterUrl} target="_blank" rel="noopener noreferrer">
                  <Button variant="outline" size="sm">
                    X / Twitter
                    <ExternalLink className="h-3 w-3" />
                  </Button>
                </a>
              )}
              {project.discordUrl && (
                <a href={project.discordUrl} target="_blank" rel="noopener noreferrer">
                  <Button variant="outline" size="sm">
                    Discord
                    <ExternalLink className="h-3 w-3" />
                  </Button>
                </a>
              )}
            </div>

            {project.auditLinks.length > 0 && (
              <div className="pt-3 border-t border-border space-y-2">
                <p className="text-xs font-semibold text-text-primary">
                  Published Security / Audit References
                </p>
                <div className="flex flex-wrap gap-2">
                  {project.auditLinks.map((a, idx) => (
                    <a
                      key={idx}
                      href={a.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-bg-elevated px-3 py-1.5 text-xs text-text-primary hover:border-brand"
                    >
                      <ShieldCheck className="h-3.5 w-3.5 text-success" />
                      {a.label}
                      <ExternalLink className="h-3 w-3 text-text-secondary" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </Card>
        </div>

        {/* Right Sidebar: Project Passport Trust System */}
        <div className="space-y-6">
          <Card className="p-5 space-y-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-brand" />
              <h2 className="text-base font-semibold text-text-primary">
                Project Passport
              </h2>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between py-2 border-b border-border">
                <span className="text-text-secondary">Directory Status</span>
                <VerificationBadge status={project.verificationStatus} />
              </div>
              <div className="flex items-center justify-between py-2 border-b border-border">
                <span className="text-text-secondary">Project Status</span>
                <span className="font-medium text-text-primary">{project.status}</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-border">
                <span className="text-text-secondary">Official Links Reviewed</span>
                <span className="font-medium text-text-primary">
                  {project.verificationStatus === "LISTED" ? "Pending Review" : "Yes"}
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-border">
                <span className="text-text-secondary">Contract Checked</span>
                <span className="font-medium text-text-primary">
                  {project.verificationStatus === "CONTRACT_VERIFIED" ? "Yes" : "Not Yet"}
                </span>
              </div>
              <div className="flex items-center justify-between py-2">
                <span className="text-text-secondary">Last Review Date</span>
                <span className="font-mono text-text-primary">
                  {project.lastReviewedAt
                    ? new Date(project.lastReviewedAt).toISOString().slice(0, 10)
                    : "Unreviewed"}
                </span>
              </div>
            </div>

            <div className="rounded-xl bg-bg-elevated p-3.5 space-y-2 text-[11px] text-text-secondary">
              <p className="font-semibold text-text-primary">Verification Levels Explained</p>
              <p>
                <strong className="text-text-primary">1. Listed:</strong> Included in the directory.
              </p>
              <p>
                <strong className="text-text-primary">2. Official Links Checked:</strong> Official
                domain and documentation links have been reviewed.
              </p>
              <p>
                <strong className="text-text-primary">3. Contract Verified:</strong> Listed contract
                addresses were cross-checked against public sources. Does not guarantee smart
                contract safety.
              </p>
            </div>

            <div className="rounded-xl border border-warning/30 bg-warning/10 p-3.5 text-[11px] text-text-secondary flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 text-warning shrink-0 mt-0.5" />
              <p>
                Listing on Avax Discovery does not constitute investment advice, security certification or
                endorsement.
              </p>
            </div>
          </Card>
        </div>
      </div>

      {/* Similar Applications */}
      {similar.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-text-primary">Similar Applications</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {similar.map((item) => (
              <ProjectCard key={item.id} project={item} />
            ))}
          </div>
        </section>
      )}

      {/* Safe External Launch Dialog */}
      <Modal
        open={launchModalOpen}
        onClose={() => setLaunchModalOpen(false)}
        title={`Open ${project.name}`}
        description="You are leaving Avax Discovery to visit an external third-party application."
      >
        <div className="space-y-4">
          <div className="rounded-xl border border-border bg-bg-elevated p-4 space-y-2">
            <p className="text-xs text-text-secondary">Destination URL</p>
            <p className="font-mono text-sm text-text-primary break-all">{project.website}</p>
            <div className="flex items-center gap-2 pt-1">
              <CheckCircle2 className="h-3.5 w-3.5 text-success" />
              <span className="text-xs text-text-secondary">
                Domain: <strong className="text-text-primary">{domain}</strong>
              </span>
            </div>
          </div>

          <p className="text-xs text-text-secondary leading-relaxed">
            Avax Discovery does not inject scripts into external dApps and never automatically signs
            transactions. Verify the URL in your browser address bar before connecting your wallet.
          </p>

          <div className="flex items-center justify-end gap-2">
            <Button variant="outline" onClick={() => setLaunchModalOpen(false)}>
              Cancel
            </Button>
            <a
              href={project.website}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setLaunchModalOpen(false)}
            >
              <Button variant="primary">
                Continue to {domain}
                <ExternalLink className="h-4 w-4" />
              </Button>
            </a>
          </div>
        </div>
      </Modal>
    </div>
  );
}
