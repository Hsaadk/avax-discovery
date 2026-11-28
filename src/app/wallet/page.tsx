"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  useAccount,
  useBalance,
  useSendTransaction,
  useWaitForTransactionReceipt,
  useSwitchChain,
  useEstimateGas,
  useGasPrice,
} from "wagmi";
import { parseEther, formatEther, formatUnits, type Address } from "viem";
import { QRCodeSVG } from "qrcode.react";
import {
  Wallet,
  Send,
  QrCode,
  RefreshCw,
  ExternalLink,
  AlertTriangle,
  Shield,
  CheckCircle2,
  Clock,
  Info,
} from "lucide-react";
import {
  Button,
  Card,
  Badge,
  CopyButton,
  Modal,
  NetworkBadge,
  Skeleton,
} from "@/components/ui/primitives";
import {
  useSelectedNetwork,
  useToast,
  useWalletModal,
} from "@/components/providers/app-providers";
import { isValidEvmAddress, shortenAddress } from "@/lib/utils";
import {
  getExplorerAddressUrl,
  getExplorerTxUrl,
  type AvalancheChainId,
} from "@/networks/avalanche";

interface Erc20BalanceItem {
  address: string;
  name: string;
  symbol: string;
  decimals: number;
  balanceFormatted: string | null;
  status: string;
}

interface SessionTx {
  hash: string;
  to: string;
  amount: string;
  chainId: AvalancheChainId;
  timestamp: number;
}

export default function WalletPage() {
  const { address, isConnected, chain } = useAccount();
  const { switchChain } = useSwitchChain();
  const { chainId, network } = useSelectedNetwork();
  const { setOpen: openWalletModal } = useWalletModal();
  const { toast } = useToast();

  const [erc20s, setErc20s] = useState<Erc20BalanceItem[]>([]);
  const [erc20Loading, setErc20Loading] = useState(false);
  const [txHistoryMessage, setTxHistoryMessage] = useState<string | null>(null);
  const [indexedTxs, setIndexedTxs] = useState<
    Array<{
      hash: string;
      from: string;
      to: string | null;
      valueAvax: string;
      timestamp: number;
      status: string;
      blockNumber: string;
    }>
  >([]);
  const [sessionTxs, setSessionTxs] = useState<SessionTx[]>([]);

  // Receive / Send UI state
  const [receiveOpen, setReceiveOpen] = useState(false);
  const [recipient, setRecipient] = useState("");
  const [amount, setAmount] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);

  const {
    data: nativeBalance,
    isLoading: balanceLoading,
    refetch: refetchBalance,
  } = useBalance({
    address,
    chainId,
    query: { enabled: Boolean(address) },
  });

  const validRecipient = isValidEvmAddress(recipient);
  const parsedAmount = (() => {
    try {
      const n = Number(amount);
      if (!amount || Number.isNaN(n) || n <= 0) return null;
      return parseEther(amount);
    } catch {
      return null;
    }
  })();

  const { data: estimatedGas } = useEstimateGas({
    to: validRecipient ? (recipient as Address) : undefined,
    value: parsedAmount ?? undefined,
    chainId,
    query: { enabled: Boolean(isConnected && validRecipient && parsedAmount) },
  });

  const { data: gasPrice } = useGasPrice({ chainId });

  const estimatedFeeAvax =
    estimatedGas && gasPrice ? Number(formatEther(estimatedGas * gasPrice)).toFixed(6) : null;

  const {
    sendTransaction,
    data: txHash,
    isPending: isSigning,
    error: sendError,
    reset: resetSend,
  } = useSendTransaction();

  const {
    isLoading: isConfirming,
    isSuccess: isConfirmed,
    isError: isReceiptError,
  } = useWaitForTransactionReceipt({
    hash: txHash,
    chainId,
  });

  const loadWalletData = useCallback(async () => {
    if (!address) return;
    setErc20Loading(true);
    try {
      const [balRes, txRes] = await Promise.all([
        fetch(`/api/wallet/balances?address=${address}&chainId=${chainId}`),
        fetch(`/api/wallet/transactions?address=${address}&chainId=${chainId}`),
      ]);
      if (balRes.ok) {
        const json = await balRes.json();
        setErc20s(json.data?.tokens ?? []);
      }
      if (txRes.ok) {
        const json = await txRes.json();
        setIndexedTxs(json.data?.transactions ?? []);
        setTxHistoryMessage(json.data?.message ?? null);
      }
    } finally {
      setErc20Loading(false);
    }
  }, [address, chainId]);

  useEffect(() => {
    if (isConnected && address) {
      loadWalletData();
    }
  }, [isConnected, address, loadWalletData]);

  useEffect(() => {
    if (txHash && recipient && amount) {
      setSessionTxs((prev) => {
        if (prev.some((t) => t.hash === txHash)) return prev;
        return [{ hash: txHash, to: recipient, amount, chainId, timestamp: Date.now() }, ...prev];
      });
    }
  }, [txHash, recipient, amount, chainId]);

  useEffect(() => {
    if (isConfirmed) {
      toast({
        title: "Transaction confirmed on-chain",
        description: `Sent ${amount} AVAX on ${network.shortName}.`,
        variant: "success",
      });
      refetchBalance();
      loadWalletData();
    }
  }, [isConfirmed, amount, network.shortName, toast, refetchBalance, loadWalletData]);

  const isNetworkMismatch = isConnected && chain?.id !== chainId;

  const handleConfirmSend = () => {
    if (!validRecipient || !parsedAmount) return;
    setConfirmOpen(false);
    sendTransaction({
      to: recipient as Address,
      value: parsedAmount,
      chainId,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-brand">
            <Wallet className="h-4 w-4" />
            Non-Custodial Avalanche Mini Wallet
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Wallet</h1>
          <p className="text-sm text-text-secondary">
            Non-custodial Avalanche C-Chain balances, receive QR, and transfers.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <NetworkBadge chainId={43114} name="Avalanche C-Chain Mainnet (43114)" />
        </div>
      </div>

      {/* Security Banner */}
      <Card className="p-4 border-border bg-bg-secondary/60 flex items-start gap-3 text-xs text-text-secondary">
        <Shield className="h-4 w-4 text-success shrink-0 mt-0.5" />
        <p>
          <strong className="text-text-primary">Zero-Custody Architecture:</strong> Avax Discovery never
          requests, accesses, or stores seed phrases or private keys. Every transaction on{" "}
          <strong className="text-text-primary">Avalanche C-Chain Mainnet (43114)</strong> requires
          your explicit review and wallet signature.
        </p>
      </Card>

      {!isConnected || !address ? (
        <Card className="p-10 text-center space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand/15 text-brand">
            <Wallet className="h-7 w-7" />
          </div>
          <h2 className="text-xl font-semibold text-text-primary">Connect Your Wallet</h2>
          <p className="text-sm text-text-secondary max-w-md mx-auto">
            Connect Core, MetaMask, or any EVM browser wallet to view your live AVAX and ERC-20
            balances, generate a receive QR code, and send AVAX on Avalanche C-Chain Mainnet.
          </p>
          <div className="pt-2">
            <Button variant="primary" size="lg" onClick={() => openWalletModal(true)}>
              <Wallet className="h-4 w-4" />
              Connect Wallet
            </Button>
          </div>
        </Card>
      ) : (
        <>
          {isNetworkMismatch && (
            <Card className="p-4 border-warning/50 bg-warning/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 text-xs text-text-primary">
                <AlertTriangle className="h-4 w-4 text-warning shrink-0 mt-0.5" />
                <p>
                  Wallet network mismatch: your wallet is connected to{" "}
                  <strong>{chain?.name || `Chain ${chain?.id}`}</strong>, while Avax Discovery is viewing{" "}
                  <strong>{network.name}</strong>.
                </p>
              </div>
              <Button
                size="sm"
                variant="primary"
                onClick={() => switchChain?.({ chainId })}
              >
                Switch to {network.shortName}
              </Button>
            </Card>
          )}

          {/* Account & Native Balance Overview */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="p-6 lg:col-span-2 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-text-secondary">Connected Account</span>
                    <NetworkBadge chainId={chainId} name={network.shortName} />
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-mono text-sm text-text-primary break-all">{address}</p>
                    <CopyButton value={address} label="Copy" />
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      refetchBalance();
                      loadWalletData();
                    }}
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Refresh
                  </Button>
                  <a
                    href={getExplorerAddressUrl(chainId, address)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Button variant="outline" size="sm">
                      Snowtrace <ExternalLink className="h-3 w-3" />
                    </Button>
                  </a>
                </div>
              </div>

              <div className="pt-4 border-t border-border flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <p className="text-xs text-text-secondary">Native Balance</p>
                  {balanceLoading ? (
                    <Skeleton className="h-9 w-40 mt-1" />
                  ) : (
                    <p className="text-3xl font-bold font-mono text-text-primary mt-1">
                      {nativeBalance
                        ? Number(formatUnits(nativeBalance.value, nativeBalance.decimals)).toFixed(4)
                        : "0.0000"}{" "}
                      <span className="text-lg font-normal text-text-secondary">AVAX</span>
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <Button variant="secondary" onClick={() => setReceiveOpen(true)}>
                    <QrCode className="h-4 w-4" />
                    Receive AVAX
                  </Button>
                </div>
              </div>
            </Card>

            {/* Send AVAX Card */}
            <Card className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-text-primary">Send AVAX</h2>
                <Badge variant={network.isTestnet ? "warning" : "brand"}>
                  {network.isTestnet ? "Testnet" : "Mainnet"}
                </Badge>
              </div>

              <div className="space-y-3">
                <div className="space-y-1">
                  <label className="text-xs text-text-secondary">Recipient Address</label>
                  <input
                    value={recipient}
                    onChange={(e) => {
                      setRecipient(e.target.value);
                      if (txHash) resetSend();
                    }}
                    placeholder="0x..."
                    className="w-full h-9 rounded-lg border border-border bg-bg-secondary px-3 font-mono text-xs text-text-primary placeholder:text-text-secondary focus:outline-none focus:border-brand"
                  />
                  {recipient && !validRecipient && (
                    <p className="text-[11px] text-danger">Enter a valid 0x EVM address.</p>
                  )}
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-text-secondary">Amount (AVAX)</label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={amount}
                    onChange={(e) => {
                      setAmount(e.target.value);
                      if (txHash) resetSend();
                    }}
                    placeholder="0.01"
                    className="w-full h-9 rounded-lg border border-border bg-bg-secondary px-3 font-mono text-xs text-text-primary placeholder:text-text-secondary focus:outline-none focus:border-brand"
                  />
                </div>

                <div className="rounded-lg bg-bg-elevated p-2.5 text-xs flex items-center justify-between">
                  <span className="text-text-secondary">Estimated Gas Fee</span>
                  <span className="font-mono text-text-primary">
                    {estimatedFeeAvax ? `~${estimatedFeeAvax} AVAX` : "Enter details"}
                  </span>
                </div>

                <Button
                  variant="primary"
                  className="w-full"
                  disabled={!validRecipient || !parsedAmount || isSigning || isNetworkMismatch}
                  onClick={() => setConfirmOpen(true)}
                >
                  <Send className="h-4 w-4" />
                  {isSigning ? "Awaiting Wallet Signature..." : "Review & Send AVAX"}
                </Button>

                {sendError && (
                  <p className="text-xs text-danger break-words">
                    {sendError.message.slice(0, 160)}
                  </p>
                )}

                {txHash && (
                  <div className="rounded-xl border border-border bg-bg-elevated p-3 space-y-1.5 text-xs">
                    <div className="flex items-center gap-1.5 font-medium">
                      {isConfirming ? (
                        <>
                          <Clock className="h-3.5 w-3.5 text-warning animate-spin" />
                          <span className="text-warning">Pending confirmation...</span>
                        </>
                      ) : isConfirmed ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                          <span className="text-success">Confirmed on-chain</span>
                        </>
                      ) : isReceiptError ? (
                        <>
                          <AlertTriangle className="h-3.5 w-3.5 text-danger" />
                          <span className="text-danger">Transaction reverted or failed</span>
                        </>
                      ) : null}
                    </div>
                    <a
                      href={getExplorerTxUrl(chainId, txHash)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-mono text-brand hover:underline"
                    >
                      {shortenAddress(txHash, 8)} <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                )}
              </div>
            </Card>
          </div>

          {/* Supported ERC-20 Token Balances */}
          <Card className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-text-primary">
                  Supported ERC-20 Token Balances
                </h2>
                <p className="text-xs text-text-secondary">
                  Live on-chain <code className="font-mono">balanceOf()</code> calls on{" "}
                  {network.name}.
                </p>
              </div>
            </div>

            {erc20Loading ? (
              <div className="space-y-2">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : erc20s.length === 0 ? (
              <p className="text-xs text-text-secondary">
                No tracked ERC-20 tokens configured for this network.
              </p>
            ) : (
              <div className="divide-y divide-border">
                {erc20s.map((t) => (
                  <div
                    key={t.address}
                    className="py-3 flex items-center justify-between gap-4 text-sm"
                  >
                    <div>
                      <p className="font-medium text-text-primary">
                        {t.name}{" "}
                        <span className="font-mono text-xs text-text-secondary">{t.symbol}</span>
                      </p>
                      <p className="font-mono text-[11px] text-text-secondary">
                        {shortenAddress(t.address, 6)}
                      </p>
                    </div>
                    <div className="text-right font-mono">
                      {t.balanceFormatted !== null ? (
                        <span className="text-text-primary">
                          {Number(t.balanceFormatted).toFixed(4)} {t.symbol}
                        </span>
                      ) : (
                        <Badge variant="outline">RPC Read Unavailable</Badge>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Transaction History */}
          <Card className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-text-primary">Recent Transactions</h2>
              <a
                href={getExplorerAddressUrl(chainId, address)}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-brand hover:underline inline-flex items-center gap-1"
              >
                Full history on Snowtrace <ExternalLink className="h-3 w-3" />
              </a>
            </div>

            {sessionTxs.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-medium text-text-primary">Sent in this session</p>
                {sessionTxs.map((tx) => (
                  <div
                    key={tx.hash}
                    className="rounded-xl border border-border bg-bg-elevated/50 p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <p className="font-mono text-text-primary">
                        Sent {tx.amount} AVAX → {shortenAddress(tx.to, 6)}
                      </p>
                      <p className="text-text-secondary">
                        {new Date(tx.timestamp).toLocaleTimeString()}
                      </p>
                    </div>
                    <a
                      href={getExplorerTxUrl(tx.chainId, tx.hash)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono text-brand hover:underline inline-flex items-center gap-1"
                    >
                      {shortenAddress(tx.hash, 6)} <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                ))}
              </div>
            )}

            {indexedTxs.length > 0 ? (
              <div className="divide-y divide-border">
                {indexedTxs.map((tx) => (
                  <div
                    key={tx.hash}
                    className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <a
                        href={getExplorerTxUrl(chainId, tx.hash)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-mono text-brand hover:underline inline-flex items-center gap-1"
                      >
                        {shortenAddress(tx.hash, 8)} <ExternalLink className="h-3 w-3" />
                      </a>
                      <p className="text-text-secondary font-mono">
                        {shortenAddress(tx.from, 4)} → {tx.to ? shortenAddress(tx.to, 4) : "Contract"}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-mono font-medium text-text-primary">{tx.valueAvax} AVAX</p>
                      <Badge variant={tx.status === "failed" ? "danger" : "success"}>
                        {tx.status}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-border bg-bg-elevated/40 p-4 flex items-start gap-3 text-xs text-text-secondary">
                <Info className="h-4 w-4 text-brand shrink-0 mt-0.5" />
                <p>
                  {txHistoryMessage ||
                    "No transactions found for this address on Avalanche C-Chain Mainnet (powered by Routescan free API)."}
                </p>
              </div>
            )}
          </Card>
        </>
      )}

      {/* Receive Modal with QR Code */}
      <Modal
        open={receiveOpen}
        onClose={() => setReceiveOpen(false)}
        title="Receive AVAX"
        description={`Only send Avalanche (${network.name}) assets to this address.`}
      >
        {address && (
          <div className="flex flex-col items-center space-y-4">
            <NetworkBadge chainId={chainId} name={`${network.name} (Chain ${chainId})`} />
            <div className="rounded-2xl bg-white p-4">
              <QRCodeSVG value={address} size={184} />
            </div>
            <div className="w-full rounded-xl border border-border bg-bg-elevated p-3 text-center space-y-2">
              <p className="font-mono text-xs text-text-primary break-all">{address}</p>
              <CopyButton value={address} label="Copy Address" />
            </div>
          </div>
        )}
      </Modal>

      {/* Explicit Send Confirmation Modal */}
      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Confirm AVAX Transfer"
        description="Verify destination address, amount, and network before requesting your wallet signature."
      >
        <div className="space-y-4">
          <div className="rounded-xl border border-border bg-bg-elevated p-4 space-y-2.5 text-xs">
            <div className="flex justify-between">
              <span className="text-text-secondary">Network</span>
              <NetworkBadge chainId={chainId} name={network.name} />
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-text-secondary shrink-0">Recipient</span>
              <span className="font-mono text-text-primary break-all text-right">{recipient}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-secondary">Amount</span>
              <span className="font-mono font-semibold text-text-primary">{amount} AVAX</span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-secondary">Est. Network Fee</span>
              <span className="font-mono text-text-primary">
                {estimatedFeeAvax ? `~${estimatedFeeAvax} AVAX` : "Calculated by wallet"}
              </span>
            </div>
          </div>

          {!network.isTestnet && (
            <div className="rounded-xl border border-danger/40 bg-danger/10 p-3 text-xs text-danger flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <p>
                You are sending real AVAX on <strong>Avalanche C-Chain Mainnet</strong>. Blockchain
                transfers are irreversible.
              </p>
            </div>
          )}

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setConfirmOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleConfirmSend}>
              Request Wallet Signature
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
