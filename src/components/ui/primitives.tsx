"use client";

import React, { useState } from "react";
import { cn } from "@/lib/utils";
import {
  Check,
  Copy,
  ShieldCheck,
  Link2,
  Bookmark,
  AlertCircle,
  Inbox,
  X,
} from "lucide-react";
import type { VerificationStatus } from "@/types";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", ...props }, ref) => {
    const variants: Record<string, string> = {
      primary:
        "bg-brand text-white hover:bg-brand-hover border border-white/15 btn-glow active:scale-[0.98]",
      secondary:
        "glass-panel text-text-primary hover:bg-bg-elevated/80 border border-border active:scale-[0.98]",
      outline:
        "bg-transparent text-text-primary hover:bg-bg-elevated/60 border border-border active:scale-[0.98]",
      ghost: "bg-transparent text-text-secondary hover:text-text-primary hover:bg-bg-elevated/60",
      danger: "bg-danger text-white hover:opacity-90 border border-transparent",
    };

    const sizes: Record<string, string> = {
      sm: "h-8 px-3 text-xs rounded-xl gap-1.5",
      md: "h-9 px-4 text-sm rounded-xl gap-2",
      lg: "h-11 px-6 text-sm rounded-xl gap-2",
    };

    return (
      <button
        ref={ref}
        className={cn(
          "inline-flex items-center justify-center font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 disabled:opacity-50 disabled:pointer-events-none cursor-pointer",
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export function Card({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl glass-panel transition-all duration-200",
        className
      )}
    >
      {children}
    </div>
  );
}

export function Badge({
  className,
  variant = "default",
  children,
}: {
  className?: string;
  variant?: "default" | "brand" | "success" | "warning" | "danger" | "outline";
  children: React.ReactNode;
}) {
  const styles: Record<string, string> = {
    default: "bg-bg-elevated text-text-secondary border-border",
    brand: "bg-brand/15 text-brand border-brand/30",
    success: "bg-success/15 text-success border-success/30",
    warning: "bg-warning/15 text-warning border-warning/30",
    danger: "bg-danger/15 text-danger border-danger/30",
    outline: "bg-transparent text-text-secondary border-border",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap",
        styles[variant],
        className
      )}
    >
      {children}
    </span>
  );
}

export function VerificationBadge({ status }: { status: VerificationStatus | string }) {
  if (status === "CONTRACT_VERIFIED") {
    return (
      <Badge variant="success" className="font-medium">
        <ShieldCheck className="h-3 w-3" />
        Contract Verified
      </Badge>
    );
  }
  if (status === "OFFICIAL_LINKS_CHECKED") {
    return (
      <Badge variant="warning" className="font-medium">
        <Link2 className="h-3 w-3" />
        Official Links Checked
      </Badge>
    );
  }
  return (
    <Badge variant="default" className="font-medium">
      <Bookmark className="h-3 w-3" />
      Listed
    </Badge>
  );
}

export function NetworkBadge({ chainId, name }: { chainId: number; name?: string }) {
  const isTestnet = chainId === 43113;
  return (
    <Badge variant={isTestnet ? "warning" : "brand"}>
      <span
        className={cn(
          "h-1.5 w-1.5 rounded-full",
          isTestnet ? "bg-warning" : "bg-brand"
        )}
      />
      {name || (isTestnet ? "Fuji Testnet" : "C-Chain Mainnet")}
    </Badge>
  );
}

export function ProjectAvatar({
  name,
  logoUrl,
  size = "md",
}: {
  name: string;
  logoUrl?: string | null;
  size?: "sm" | "md" | "lg";
}) {
  const sizes = {
    sm: "h-8 w-8 text-xs rounded-lg",
    md: "h-10 w-10 text-sm rounded-xl",
    lg: "h-14 w-14 text-lg rounded-xl",
  };

  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  if (logoUrl) {
    return (
      <img
        src={logoUrl}
        alt={`${name} logo`}
        className={cn("object-cover border border-border bg-bg-elevated shrink-0", sizes[size])}
      />
    );
  }

  return (
    <div
      className={cn(
        "flex items-center justify-center font-semibold border border-border bg-bg-elevated text-text-primary shrink-0",
        sizes[size]
      )}
    >
      {initials || "AX"}
    </div>
  );
}

export function CopyButton({
  value,
  label,
  className,
}: {
  value: string;
  label?: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border border-border bg-bg-elevated px-2 py-1 text-xs text-text-secondary hover:text-text-primary transition-colors cursor-pointer",
        className
      )}
      title="Copy to clipboard"
    >
      {copied ? (
        <>
          <Check className="h-3 w-3 text-success" />
          <span className="text-success">Copied</span>
        </>
      ) : (
        <>
          <Copy className="h-3 w-3" />
          {label && <span>{label}</span>}
        </>
      )}
    </button>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-lg bg-bg-elevated", className)} />;
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-bg-card/50 px-6 py-12 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-bg-elevated text-text-secondary mb-3">
        <Inbox className="h-5 w-5" />
      </div>
      <h3 className="text-sm font-semibold text-text-primary">{title}</h3>
      <p className="mt-1 max-w-md text-xs text-text-secondary">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title = "Unable to load data",
  description,
  onRetry,
}: {
  title?: string;
  description: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-danger/30 bg-danger/5 px-6 py-10 text-center">
      <AlertCircle className="h-6 w-6 text-danger mb-2" />
      <h3 className="text-sm font-semibold text-text-primary">{title}</h3>
      <p className="mt-1 max-w-md text-xs text-text-secondary">{description}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry} className="mt-4">
          Try Again
        </Button>
      )}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-md p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div
        className="w-full max-w-lg rounded-2xl glass-chrome border border-border p-5 shadow-2xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h2 id="modal-title" className="text-base font-semibold text-text-primary">
              {title}
            </h2>
            {description && (
              <p className="text-xs text-text-secondary mt-0.5">{description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-text-secondary hover:bg-bg-elevated hover:text-text-primary cursor-pointer"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
