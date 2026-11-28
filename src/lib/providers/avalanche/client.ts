import {
  createPublicClient,
  http,
  formatEther,
  formatUnits,
  parseAbi,
  type Address,
} from "viem";
import {
  type AvalancheChainId,
  AVALANCHE_NETWORKS,
  avalancheMainnetChain,
} from "@/networks/avalanche";

const ERC20_ABI = parseAbi([
  "function name() view returns (string)",
  "function symbol() view returns (string)",
  "function decimals() view returns (uint8)",
  "function totalSupply() view returns (uint256)",
  "function balanceOf(address owner) view returns (uint256)",
]);

let cachedClient: ReturnType<typeof createPublicClient> | null = null;

export function getAvalancheClient(_chainId: AvalancheChainId = 43114) {
  void _chainId;
  if (cachedClient) return cachedClient;

  const net = AVALANCHE_NETWORKS[43114];
  cachedClient = createPublicClient({
    chain: avalancheMainnetChain,
    transport: http(net.rpcUrl, {
      timeout: 10_000,
      retryCount: 2,
    }),
  });
  return cachedClient;
}

export interface NetworkTelemetry {
  chainId: AvalancheChainId;
  networkName: string;
  isTestnet: boolean;
  connected: boolean;
  blockNumber: string | null;
  gasPriceGwei: string | null;
  gasPriceWei: string | null;
  rpcUrl: string;
  source: string;
  updatedAt: string;
  error?: string;
}

export interface BlockSummary {
  number: string;
  hash: string;
  timestamp: number;
  transactionCount: number;
  gasUsed: string;
  gasLimit: string;
  baseFeeGwei: string | null;
  miner: string;
}

export interface RecentTransactionSummary {
  hash: string;
  blockNumber: string;
  from: string;
  to: string | null;
  valueAvax: string;
  timestamp: number;
}

export interface OnChainTokenMetadata {
  address: string;
  name: string | null;
  symbol: string | null;
  decimals: number | null;
  totalSupply: string | null;
  formattedTotalSupply: string | null;
  onChainVerified: boolean;
}

export async function getNetworkTelemetry(
  chainId: AvalancheChainId = 43114
): Promise<NetworkTelemetry> {
  const net = AVALANCHE_NETWORKS[43114];
  const client = getAvalancheClient(chainId);

  try {
    const [blockNumber, gasPrice] = await Promise.all([
      client.getBlockNumber(),
      client.getGasPrice(),
    ]);

    return {
      chainId: 43114,
      networkName: net.name,
      isTestnet: false,
      connected: true,
      blockNumber: blockNumber.toString(),
      gasPriceWei: gasPrice.toString(),
      gasPriceGwei: Number(formatUnits(gasPrice, 9)).toFixed(2),
      rpcUrl: net.rpcUrl,
      source: "Avalanche C-Chain Mainnet RPC",
      updatedAt: new Date().toISOString(),
    };
  } catch (err) {
    return {
      chainId: 43114,
      networkName: net.name,
      isTestnet: false,
      connected: false,
      blockNumber: null,
      gasPriceWei: null,
      gasPriceGwei: null,
      rpcUrl: net.rpcUrl,
      source: "Avalanche C-Chain Mainnet RPC",
      updatedAt: new Date().toISOString(),
      error: err instanceof Error ? err.message : "RPC connection unavailable",
    };
  }
}

export async function getRecentBlocks(
  chainId: AvalancheChainId = 43114,
  count = 10
): Promise<{ blocks: BlockSummary[]; updatedAt: string; error?: string }> {
  const client = getAvalancheClient(chainId);
  try {
    const latest = await client.getBlockNumber();
    const blockNumbers = Array.from(
      { length: Math.min(count, 15) },
      (_, i) => latest - BigInt(i)
    ).filter((n) => n >= BigInt(0));

    const rawBlocks = await Promise.all(
      blockNumbers.map((n) => client.getBlock({ blockNumber: n }))
    );

    const blocks: BlockSummary[] = rawBlocks.map((b) => ({
      number: b.number.toString(),
      hash: b.hash,
      timestamp: Number(b.timestamp) * 1000,
      transactionCount: b.transactions.length,
      gasUsed: b.gasUsed.toString(),
      gasLimit: b.gasLimit.toString(),
      baseFeeGwei: b.baseFeePerGas
        ? Number(formatUnits(b.baseFeePerGas, 9)).toFixed(2)
        : null,
      miner: b.miner,
    }));

    return { blocks, updatedAt: new Date().toISOString() };
  } catch (err) {
    return {
      blocks: [],
      updatedAt: new Date().toISOString(),
      error: err instanceof Error ? err.message : "Unable to fetch recent blocks",
    };
  }
}

export async function getRecentTransactions(
  chainId: AvalancheChainId = 43114,
  limit = 15
): Promise<{ transactions: RecentTransactionSummary[]; updatedAt: string; error?: string }> {
  const client = getAvalancheClient(chainId);
  try {
    const latest = await client.getBlockNumber();
    const transactions: RecentTransactionSummary[] = [];

    for (let i = 0; i < 6 && transactions.length < limit; i++) {
      const bn = latest - BigInt(i);
      if (bn < BigInt(0)) break;
      const block = await client.getBlock({ blockNumber: bn, includeTransactions: true });
      for (const tx of block.transactions) {
        if (typeof tx === "string") continue;
        transactions.push({
          hash: tx.hash,
          blockNumber: block.number.toString(),
          from: tx.from,
          to: tx.to ?? null,
          valueAvax: Number(formatEther(tx.value)).toFixed(4),
          timestamp: Number(block.timestamp) * 1000,
        });
        if (transactions.length >= limit) break;
      }
    }

    return { transactions, updatedAt: new Date().toISOString() };
  } catch (err) {
    return {
      transactions: [],
      updatedAt: new Date().toISOString(),
      error: err instanceof Error ? err.message : "Unable to fetch recent transactions",
    };
  }
}

export async function getNativeBalance(
  chainId: AvalancheChainId,
  address: Address
): Promise<{ wei: string; formatted: string }> {
  const client = getAvalancheClient(chainId);
  const balance = await client.getBalance({ address });
  return {
    wei: balance.toString(),
    formatted: formatEther(balance),
  };
}

export async function getErc20Balance(
  chainId: AvalancheChainId,
  tokenAddress: Address,
  walletAddress: Address,
  decimals: number
): Promise<{ raw: string; formatted: string } | null> {
  const client = getAvalancheClient(chainId);
  try {
    const raw = await client.readContract({
      address: tokenAddress,
      abi: ERC20_ABI,
      functionName: "balanceOf",
      args: [walletAddress],
    });
    return {
      raw: raw.toString(),
      formatted: formatUnits(raw, decimals),
    };
  } catch {
    return null;
  }
}

export async function getOnChainTokenMetadata(
  chainId: AvalancheChainId,
  tokenAddress: Address
): Promise<OnChainTokenMetadata> {
  const client = getAvalancheClient(chainId);

  const [nameRes, symbolRes, decimalsRes, supplyRes] = await Promise.allSettled([
    client.readContract({ address: tokenAddress, abi: ERC20_ABI, functionName: "name" }),
    client.readContract({ address: tokenAddress, abi: ERC20_ABI, functionName: "symbol" }),
    client.readContract({ address: tokenAddress, abi: ERC20_ABI, functionName: "decimals" }),
    client.readContract({ address: tokenAddress, abi: ERC20_ABI, functionName: "totalSupply" }),
  ]);

  const name = nameRes.status === "fulfilled" ? String(nameRes.value) : null;
  const symbol = symbolRes.status === "fulfilled" ? String(symbolRes.value) : null;
  const decimals = decimalsRes.status === "fulfilled" ? Number(decimalsRes.value) : null;
  const rawSupply = supplyRes.status === "fulfilled" ? supplyRes.value : null;

  const formattedTotalSupply =
    rawSupply !== null && decimals !== null
      ? Number(formatUnits(rawSupply, decimals)).toLocaleString("en-US", {
          maximumFractionDigits: 2,
        })
      : null;

  return {
    address: tokenAddress,
    name,
    symbol,
    decimals,
    totalSupply: rawSupply !== null ? rawSupply.toString() : null,
    formattedTotalSupply,
    onChainVerified: Boolean(name || symbol || decimals !== null),
  };
}
