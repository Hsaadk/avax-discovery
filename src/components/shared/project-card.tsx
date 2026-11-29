"use client";

import React from "react";
import Link from "next/link";
import { ExternalLink, ArrowUpRight } from "lucide-react";
import type { ProjectDTO } from "@/types";
import {
  Badge,
  VerificationBadge,
  ProjectAvatar,
  Button,
} from "@/components/ui/primitives";
import { extractDomain } from "@/lib/utils";

export function ProjectCard({
  project,
  detailBase = "/dapps",
}: {
  project: ProjectDTO;
  detailBase?: "/dapps" | "/projects";
}) {
  const detailHref = `${detailBase}/${project.slug}`;

  return (
    <div className="group h-full rounded-2xl glass-panel-interactive flex flex-col justify-between p-6 overflow-hidden">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="relative transition-transform duration-700 ease-[cubic-bezier(0.19,1,0.22,1)] group-hover:scale-105">
              <ProjectAvatar name={project.name} logoUrl={project.logoUrl} size="md" />
            </div>
            <div className="min-w-0">
              <Link
                href={detailHref}
                className="font-serif text-2xl leading-tight text-text-primary truncate block after:absolute after:inset-0 after:content-['']"
              >
                {project.name}
              </Link>
              <p className="text-xs text-text-secondary truncate">
                {project.category.name}
              </p>
            </div>
          </div>
          {project.featured && (
            <Badge variant="brand" className="shrink-0">
              Featured
            </Badge>
          )}
        </div>

        <p className="mt-4 text-[13px] text-text-secondary line-clamp-2 leading-relaxed">
          {project.tagline}
        </p>

        <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
          <VerificationBadge status={project.verificationStatus} />
        </div>
      </div>

      <div className="relative z-10 mt-5 pt-4 border-t border-border flex items-center justify-between gap-2">
        <span className="text-[11px] font-mono text-text-secondary truncate">
          {extractDomain(project.website)}
        </span>
        <div className="flex items-center gap-1.5 shrink-0">
          <Link href={detailHref}>
            <Button variant="secondary" size="sm">
              Open
            </Button>
          </Link>
          <a
            href={project.website}
            target="_blank"
            rel="noopener noreferrer"
            title={`Visit ${extractDomain(project.website)}`}
            aria-label={`Visit ${project.name} at ${extractDomain(project.website)}`}
          >
            <Button variant="outline" size="sm" className="px-2">
              <ExternalLink className="h-3.5 w-3.5" />
            </Button>
          </a>
        </div>
      </div>
    </div>
  );
}

export function FeaturedProjectCard({ project }: { project: ProjectDTO }) {
  return (
    <div className="group h-full rounded-2xl glass-panel-interactive p-8 flex flex-col justify-between overflow-hidden">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <div className="relative transition-transform duration-700 ease-[cubic-bezier(0.19,1,0.22,1)] group-hover:scale-105">
              <ProjectAvatar name={project.name} logoUrl={project.logoUrl} size="lg" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <Link
                  href={`/projects/${project.slug}`}
                  className="font-serif text-3xl leading-tight text-text-primary"
                >
                  {project.name}
                </Link>
                <Badge variant="outline">{project.category.name}</Badge>
              </div>
              <p className="text-xs text-text-secondary mt-0.5 font-mono">
                {extractDomain(project.website)}
              </p>
            </div>
          </div>
          <VerificationBadge status={project.verificationStatus} />
        </div>

        <p className="mt-4 text-sm text-text-secondary leading-relaxed line-clamp-2">
          {project.description}
        </p>
      </div>

      <div className="relative mt-6 pt-5 border-t border-border flex items-center justify-between gap-2">
        <span className="text-xs text-text-secondary">Verified Passport</span>
        <div className="flex items-center gap-2">
          <Link href={`/projects/${project.slug}`}>
            <Button variant="secondary" size="sm">
              Passport
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
          <a href={project.website} target="_blank" rel="noopener noreferrer">
            <Button variant="primary" size="sm">
              Launch
              <ExternalLink className="h-3.5 w-3.5" />
            </Button>
          </a>
        </div>
      </div>
    </div>
  );
}
