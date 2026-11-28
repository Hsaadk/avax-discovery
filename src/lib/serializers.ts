import type { ProjectDTO, VerificationStatus, ProjectStatus } from "@/types";
import { safeJsonParse } from "./utils";

type RawProject = {
  id: string;
  name: string;
  slug: string;
  tagline: string;
  description: string;
  logoUrl: string | null;
  bannerUrl: string | null;
  website: string;
  documentationUrl: string | null;
  twitterUrl: string | null;
  discordUrl: string | null;
  telegramUrl: string | null;
  githubUrl: string | null;
  projectType: string;
  status: string;
  verificationStatus: string;
  auditLinks: string | null;
  contractSourceNote: string | null;
  featured: boolean;
  lastReviewedAt: Date | null;
  createdAt: Date;
  category: {
    id: string;
    name: string;
    slug: string;
    description: string;
    icon: string;
  };
  networks: Array<{
    network: {
      id: string;
      name: string;
      slug: string;
      chainId: number;
      explorerUrl: string;
      currencySymbol: string;
      isTestnet: boolean;
    };
  }>;
  contracts: Array<{
    id: string;
    label: string;
    address: string;
    contractType: string;
    verificationStatus: string;
    sourceUrl: string | null;
    network: {
      id: string;
      name: string;
      slug: string;
      chainId: number;
      explorerUrl: string;
      currencySymbol: string;
      isTestnet: boolean;
    };
  }>;
};

export function serializeProject(p: RawProject): ProjectDTO {
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    tagline: p.tagline,
    description: p.description,
    logoUrl: p.logoUrl,
    bannerUrl: p.bannerUrl,
    website: p.website,
    documentationUrl: p.documentationUrl,
    twitterUrl: p.twitterUrl,
    discordUrl: p.discordUrl,
    telegramUrl: p.telegramUrl,
    githubUrl: p.githubUrl,
    projectType: p.projectType,
    status: p.status as ProjectStatus,
    verificationStatus: p.verificationStatus as VerificationStatus,
    auditLinks: safeJsonParse<Array<{ label: string; url: string }>>(p.auditLinks, []),
    contractSourceNote: p.contractSourceNote,
    featured: p.featured,
    lastReviewedAt: p.lastReviewedAt ? p.lastReviewedAt.toISOString() : null,
    createdAt: p.createdAt.toISOString(),
    category: p.category,
    networks: p.networks.map((pn) => pn.network),
    contracts: p.contracts,
  };
}

export const PROJECT_INCLUDE = {
  category: true,
  networks: {
    include: { network: true },
  },
  contracts: {
    include: { network: true },
  },
} as const;
