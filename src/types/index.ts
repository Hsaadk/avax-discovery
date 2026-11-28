export type VerificationStatus = "LISTED" | "OFFICIAL_LINKS_CHECKED" | "CONTRACT_VERIFIED";
export type ProjectStatus = "ACTIVE" | "BETA" | "UPCOMING" | "ARCHIVED";

export interface CategoryDTO {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon: string;
  projectCount?: number;
}

export interface NetworkDTO {
  id: string;
  name: string;
  slug: string;
  chainId: number;
  explorerUrl: string;
  currencySymbol: string;
  isTestnet: boolean;
}

export interface ContractDTO {
  id: string;
  label: string;
  address: string;
  contractType: string;
  verificationStatus: string;
  sourceUrl: string | null;
  network: NetworkDTO;
}

export interface ProjectDTO {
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
  status: ProjectStatus;
  verificationStatus: VerificationStatus;
  auditLinks: Array<{ label: string; url: string }>;
  contractSourceNote: string | null;
  featured: boolean;
  lastReviewedAt: string | null;
  createdAt: string;
  category: CategoryDTO;
  networks: NetworkDTO[];
  contracts: ContractDTO[];
}

export interface TokenDTO {
  id: string;
  address: string;
  name: string;
  symbol: string;
  decimals: number;
  logoUrl: string | null;
  coingeckoId: string | null;
  website: string | null;
  isFeatured: boolean;
  network: NetworkDTO;
  priceUsd: number | null;
  change24hPct: number | null;
  marketCapUsd: number | null;
  volume24hUsd: number | null;
  priceStatus: "available" | "unavailable" | "not_indexed";
  priceSource: string;
  priceUpdatedAt: string;
}

export interface NftCollectionDTO {
  id: string;
  name: string;
  slug: string;
  description: string;
  category: string;
  logoUrl: string | null;
  bannerUrl: string | null;
  creatorName: string | null;
  contractAddress: string;
  totalSupply: number | null;
  website: string | null;
  marketplaceUrl: string | null;
  twitterUrl: string | null;
  verificationStatus: string;
  lastReviewedAt: string | null;
  network: NetworkDTO;
}
