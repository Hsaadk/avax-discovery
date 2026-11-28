export interface WalletNftItem {
  tokenId: string;
  contractAddress: string;
  collectionName: string;
  name: string;
  symbol?: string;
  imageUrl?: string;
}

export interface WalletNftResponse {
  configured: boolean;
  providerName: string;
  items: WalletNftItem[];
  message?: string;
  updatedAt: string;
}

export interface NFTProvider {
  isConfigured(): boolean;
  getWalletNFTs(address: string, chainId: number): Promise<WalletNftResponse>;
}

interface RoutescanErc721Holding {
  tokenAddress?: string;
  tokenId?: string;
  tokenName?: string;
  tokenSymbol?: string;
  token?: {
    name?: string;
    symbol?: string;
    icon?: string;
  };
  metadata?: {
    name?: string;
    image?: string;
  };
}

class RoutescanNFTProvider implements NFTProvider {
  private getApiKey(): string | undefined {
    return process.env.NFT_PROVIDER_API_KEY?.trim() || process.env.TX_INDEXER_API_KEY?.trim();
  }

  isConfigured(): boolean {
    return true; // Routescan v2 Avalanche ERC-721 holdings works with or without API key
  }

  async getWalletNFTs(address: string, _chainId: number): Promise<WalletNftResponse> {
    void _chainId;
    const nowIso = new Date().toISOString();
    const apiKey = this.getApiKey();

    try {
      const headers: Record<string, string> = { Accept: "application/json" };
      if (apiKey) headers.apikey = apiKey;

      const url = `https://api.routescan.io/v2/network/mainnet/evm/43114/address/${encodeURIComponent(
        address
      )}/erc721-holdings?limit=24`;

      const res = await fetch(url, {
        headers,
        signal: AbortSignal.timeout(8_000),
        cache: "no-store",
      });

      if (!res.ok) {
        throw new Error(`Routescan NFT HTTP ${res.status}`);
      }

      const body = (await res.json()) as { items?: RoutescanErc721Holding[] };
      const rawItems = Array.isArray(body.items) ? body.items : [];

      const items: WalletNftItem[] = rawItems.map((it, idx) => {
        const contractAddress = it.tokenAddress || "";
        const tokenId = it.tokenId || String(idx);
        const collectionName = it.tokenName || it.token?.name || "Avalanche ERC-721";
        const symbol = it.tokenSymbol || it.token?.symbol;
        const name = it.metadata?.name || `${collectionName} #${tokenId}`;
        const rawImage = it.metadata?.image || it.token?.icon;
        const imageUrl =
          rawImage && rawImage.startsWith("ipfs://")
            ? `https://ipfs.io/ipfs/${rawImage.slice(7)}`
            : rawImage;

        return {
          tokenId,
          contractAddress,
          collectionName,
          symbol,
          name,
          imageUrl,
        };
      });

      return {
        configured: true,
        providerName: apiKey
          ? "Routescan v2 NFT Indexer (Authenticated)"
          : "Routescan v2 NFT Indexer",
        items,
        message:
          items.length === 0
            ? "No ERC-721 NFTs were found for this wallet on Avalanche C-Chain Mainnet."
            : undefined,
        updatedAt: nowIso,
      };
    } catch {
      return {
        configured: false,
        providerName: "Routescan v2 NFT Indexer",
        items: [],
        message:
          "Unable to reach Routescan NFT indexing API right now. Try refreshing shortly.",
        updatedAt: nowIso,
      };
    }
  }
}

export const nftProvider: NFTProvider = new RoutescanNFTProvider();

export interface OpenSeaCollectionStats {
  floorPrice: number | null;
  floorPriceSymbol: string | null;
  totalVolume: number | null;
  numOwners: number | null;
  totalSales: number | null;
}

export interface OpenSeaNftGalleryItem {
  identifier: string;
  name: string;
  imageUrl: string | null;
  openseaUrl: string | null;
  contract: string;
}

export async function getOpenSeaAvalancheCollectionData(
  contractAddress: string,
  openseaSlug?: string | null
): Promise<{
  configured: boolean;
  stats: OpenSeaCollectionStats | null;
  gallery: OpenSeaNftGalleryItem[];
  source: string;
}> {
  const apiKey = process.env.NFT_PROVIDER_API_KEY?.trim();
  if (!apiKey) {
    return {
      configured: false,
      stats: null,
      gallery: [],
      source: "OpenSea v2 API (Not Configured)",
    };
  }

  const headers = {
    "x-api-key": apiKey,
    Accept: "application/json",
  };

  try {
    const nftsUrl = openseaSlug
      ? `https://api.opensea.io/api/v2/collection/${encodeURIComponent(openseaSlug)}/nfts?limit=12`
      : `https://api.opensea.io/api/v2/chain/avalanche/contract/${encodeURIComponent(
          contractAddress
        )}/nfts?limit=12`;

    const [nftsRes, statsRes] = await Promise.all([
      fetch(nftsUrl, { headers, signal: AbortSignal.timeout(8_000), cache: "no-store" }),
      openseaSlug
        ? fetch(
            `https://api.opensea.io/api/v2/collections/${encodeURIComponent(openseaSlug)}/stats`,
            { headers, signal: AbortSignal.timeout(8_000), cache: "no-store" }
          ).catch(() => null)
        : Promise.resolve(null),
    ]);

    let gallery: OpenSeaNftGalleryItem[] = [];
    if (nftsRes.ok) {
      const nftsJson = (await nftsRes.json()) as {
        nfts?: Array<{
          identifier?: string;
          name?: string;
          image_url?: string;
          display_image_url?: string;
          opensea_url?: string;
          contract?: string;
        }>;
      };
      gallery = (nftsJson.nfts ?? []).map((n, idx) => ({
        identifier: n.identifier || String(idx),
        name: n.name || `#${n.identifier || idx}`,
        imageUrl: n.display_image_url || n.image_url || null,
        openseaUrl: n.opensea_url || null,
        contract: n.contract || contractAddress,
      }));
    }

    let stats: OpenSeaCollectionStats | null = null;
    if (statsRes?.ok) {
      const sJson = (await statsRes.json()) as {
        total?: {
          floor_price?: number;
          floor_price_symbol?: string;
          volume?: number;
          num_owners?: number;
          sales?: number;
        };
      };
      if (sJson.total) {
        stats = {
          floorPrice:
            typeof sJson.total.floor_price === "number" && sJson.total.floor_price > 0
              ? sJson.total.floor_price
              : null,
          floorPriceSymbol: sJson.total.floor_price_symbol || "AVAX",
          totalVolume:
            typeof sJson.total.volume === "number" && sJson.total.volume > 0
              ? sJson.total.volume
              : null,
          numOwners:
            typeof sJson.total.num_owners === "number" ? sJson.total.num_owners : null,
          totalSales: typeof sJson.total.sales === "number" ? sJson.total.sales : null,
        };
      }
    }

    return {
      configured: true,
      stats,
      gallery,
      source: "OpenSea v2 API",
    };
  } catch {
    return {
      configured: true,
      stats: null,
      gallery: [],
      source: "OpenSea v2 API",
    };
  }
}
