"use client";

import React from "react";
import Link from "next/link";
import { useAccount, useConnect, useDisconnect, useSwitchChain } from "wagmi";
import { Modal, Button, CopyButton, NetworkBadge } from "@/components/ui/primitives";
import { useSelectedNetwork, useToast, useWalletModal } from "@/components/providers/app-providers";
import { shortenAddress } from "@/lib/utils";
import { Shield, Wallet, LogOut, ExternalLink, AlertTriangle } from "lucide-react";

export function WalletConnectModal() {
  const { open, setOpen } = useWalletModal();
  const { address, isConnected, chain } = useAccount();
  const { connectors, connect, isPending, error } = useConnect();
  const { disconnect } = useDisconnect();
  const { switchChain } = useSwitchChain();
  const { chainId, network } = useSelectedNetwork();
  const { toast } = useToast();

  const isMismatch = isConnected && chain?.id !== chainId;

  return (
    <Modal
      open={open}
      onClose={() => setOpen(false)}
      title={isConnected ? "Connected Wallet" : "Connect an Avalanche Wallet"}
      description={
        isConnected
          ? "Manage your connected non-custodial EVM wallet."
          : "Connect MetaMask, Core, or another compatible EVM wallet. Avax Discovery never requests or stores private keys."
      }
    >
      {isConnected && address ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-border bg-bg-elevated p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-text-secondary">Connected Address</span>
              <CopyButton value={address} label="Copy" />
            </div>
            <p className="font-mono text-sm text-text-primary break-all">{address}</p>
            <div className="flex items-center justify-between pt-2 border-t border-border">
              <span className="text-xs text-text-secondary">Wallet Network</span>
              <NetworkBadge chainId={chain?.id ?? chainId} name={chain?.name} />
            </div>
          </div>

          {isMismatch && (
            <div className="rounded-xl border border-warning/40 bg-warning/10 p-3 text-xs text-text-primary flex items-start gap-2.5">
              <AlertTriangle className="h-4 w-4 text-warning shrink-0 mt-0.5" />
              <div className="space-y-2">
                <p>
                  Your wallet is on <strong>{chain?.name || `Chain ${chain?.id}`}</strong>, while
                  Avax Discovery is set to <strong>{network.shortName}</strong>.
                </p>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => switchChain?.({ chainId })}
                >
                  Switch Wallet to {network.shortName}
                </Button>
              </div>
            </div>
          )}

          <div className="flex items-center gap-2">
            <Link href="/wallet" onClick={() => setOpen(false)} className="flex-1">
              <Button variant="primary" className="w-full">
                <Wallet className="h-4 w-4" />
                Open Mini Wallet
              </Button>
            </Link>
            <Button
              variant="outline"
              onClick={() => {
                disconnect();
                setOpen(false);
                toast({ title: "Wallet disconnected", variant: "info" });
              }}
            >
              <LogOut className="h-4 w-4" />
              Disconnect
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="space-y-2">
            {connectors.map((connector) => (
              <button
                key={connector.uid}
                type="button"
                disabled={isPending}
                onClick={() =>
                  connect(
                    { connector, chainId },
                    {
                      onSuccess: () => {
                        setOpen(false);
                        toast({
                          title: "Wallet connected",
                          description: `Connected via ${connector.name}`,
                          variant: "success",
                        });
                      },
                    }
                  )
                }
                className="flex w-full items-center justify-between rounded-xl border border-border bg-bg-elevated px-4 py-3 text-left hover:border-brand/60 transition-colors cursor-pointer disabled:opacity-50"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-bg-card border border-border text-brand">
                    <Wallet className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-text-primary">{connector.name}</p>
                    <p className="text-xs text-text-secondary">
                      {connector.id === "walletConnect"
                        ? "Scan QR with Core, MetaMask Mobile, Trust, Rainbow & 300+ wallets"
                        : "Supports MetaMask, Core, Rabby & browser EVM wallets"}
                    </p>
                  </div>
                </div>
                <span className="text-xs text-brand font-medium">
                  {isPending ? "Connecting..." : "Connect"}
                </span>
              </button>
            ))}
          </div>

          {error && (
            <div className="rounded-lg border border-danger/40 bg-danger/10 p-3 text-xs text-danger">
              {error.message || "No injected EVM wallet detected in this browser."}
            </div>
          )}

          <div className="rounded-xl border border-border bg-bg-secondary p-3 text-xs text-text-secondary space-y-1.5">
            <div className="flex items-center gap-1.5 text-text-primary font-medium">
              <Shield className="h-3.5 w-3.5 text-success" />
              Non-Custodial Security Guarantee
            </div>
            <p>
              Avax Discovery never asks for seed phrases or private keys. Every transaction requires your
              explicit wallet signature.
            </p>
            <a
              href="https://core.app"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-brand hover:underline pt-1"
            >
              Need an Avalanche wallet? Explore Core <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      )}
    </Modal>
  );
}

export function WalletButton() {
  const { address, isConnected } = useAccount();
  const { setOpen } = useWalletModal();

  if (isConnected && address) {
    return (
      <Button
        variant="secondary"
        size="sm"
        onClick={() => setOpen(true)}
        className="font-mono"
      >
        <span className="h-2 w-2 rounded-full bg-success" />
        {shortenAddress(address, 4)}
      </Button>
    );
  }

  return (
    <Button variant="primary" size="sm" onClick={() => setOpen(true)}>
      <Wallet className="h-3.5 w-3.5" />
      <span>Connect Wallet</span>
    </Button>
  );
}
