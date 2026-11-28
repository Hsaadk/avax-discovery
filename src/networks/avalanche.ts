import { defineChain } from "viem";

export type AvalancheChainId = 43114;

export interface AvalancheNetworkConfig {
  id: AvalancheChainId;
  slug: "mainnet";
  name: string;
  shortName: string;
  chainId: AvalancheChainId;
  currencySymbol: "AVAX";
  decimals: 18;
  rpcUrl: string;
  explorerUrl: string;
  snowtraceUrl: string;
  isTestnet: false;
}

export const AVALANCHE_MAINNET_RPC =
  process.env.NEXT_PUBLIC_AVALANCHE_MAINNET_RPC_URL ||
  "https://api.avax.network/ext/bc/C/rpc";

export const AVALANCHE_NETWORKS: Record<AvalancheChainId, AvalancheNetworkConfig> = {
  43114: {
    id: 43114,
    slug: "mainnet",
    name: "Avalanche C-Chain",
    shortName: "C-Chain Mainnet",
    chainId: 43114,
    currencySymbol: "AVAX",
    decimals: 18,
    rpcUrl: AVALANCHE_MAINNET_RPC,
    explorerUrl: "https://explorer.avax.network/c-chain",
    snowtraceUrl: "https://snowtrace.io",
    isTestnet: false,
  },
};

export const DEFAULT_CHAIN_ID: AvalancheChainId = 43114;

export function isSupportedAvalancheChain(chainId: number): chainId is AvalancheChainId {
  return chainId === 43114;
}

export function getNetworkConfig(): AvalancheNetworkConfig {
  return AVALANCHE_NETWORKS[43114];
}

export function getExplorerAddressUrl(
  _chainId: AvalancheChainId,
  address: string
): string {
  return `${AVALANCHE_NETWORKS[43114].snowtraceUrl}/address/${address}`;
}

export function getExplorerTxUrl(_chainId: AvalancheChainId, txHash: string): string {
  return `${AVALANCHE_NETWORKS[43114].snowtraceUrl}/tx/${txHash}`;
}

export function getExplorerBlockUrl(
  _chainId: AvalancheChainId,
  blockNumber: string | number
): string {
  return `${AVALANCHE_NETWORKS[43114].snowtraceUrl}/block/${blockNumber}`;
}

export const avalancheMainnetChain = defineChain({
  id: 43114,
  name: "Avalanche C-Chain",
  nativeCurrency: { name: "Avalanche", symbol: "AVAX", decimals: 18 },
  rpcUrls: {
    default: { http: [AVALANCHE_MAINNET_RPC] },
  },
  blockExplorers: {
    default: { name: "Snowtrace", url: "https://snowtrace.io" },
  },
  testnet: false,
});
