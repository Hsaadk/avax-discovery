"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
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
        "btn-glow border border-transparent active:scale-[0.98]",
      secondary:
        "bg-transparent text-text-primary border border-border-strong hover:border-text-primary hover:bg-bg-elevated active:scale-[0.98]",
      outline:
        "bg-transparent text-text-primary hover:bg-bg-elevated border border-border hover:border-border-strong active:scale-[0.98]",
      ghost: "bg-transparent text-text-secondary hover:text-text-primary hover:bg-bg-elevated/60",
      danger: "bg-danger text-white hover:opacity-90 border border-transparent",
    };

    const sizes: Record<string, string> = {
      sm: "h-8 px-4 text-xs rounded-full gap-1.5",
      md: "h-10 px-5 text-[13px] rounded-full gap-2",
      lg: "h-12 px-7 text-sm rounded-full gap-2.5",
    };

    return (
      <button
        ref={ref}
        className={cn(
          "inline-flex items-center justify-center whitespace-nowrap font-medium tracking-wide transition-all duration-500 ease-[cubic-bezier(0.19,1,0.22,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 disabled:opacity-50 disabled:pointer-events-none cursor-pointer",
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
        "rounded-2xl glass-panel transition-all duration-500",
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
    brand: "bg-brand/10 text-brand border-brand/25",
    success: "bg-success/15 text-success border-success/30",
    warning: "bg-warning/15 text-warning border-warning/30",
    danger: "bg-danger/15 text-danger border-danger/30",
    outline: "bg-transparent text-text-secondary border-border",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium tracking-wide whitespace-nowrap",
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
          "live-dot h-1.5 w-1.5 rounded-full",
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
  return <div className={cn("shimmer rounded-2xl", className)} />;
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
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border-strong px-6 py-16 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full border border-border-strong text-text-secondary mb-5">
        <Inbox className="h-5 w-5" />
      </div>
      <h3 className="font-serif text-2xl text-text-primary">{title}</h3>
      <p className="mt-2 max-w-md text-sm text-text-secondary">{description}</p>
      {action && <div className="mt-6">{action}</div>}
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
    <div className="flex flex-col items-center justify-center rounded-2xl border border-danger/30 bg-danger/5 px-6 py-10 text-center">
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
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="modal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
        >
          <motion.div
            className="relative w-full max-w-lg rounded-2xl bg-bg-secondary border border-border p-7 shadow-[0_40px_100px_-30px_rgba(0,0,0,0.7)] max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.7, ease: [0.19, 1, 0.22, 1] }}
          >
            <div className="flex items-start justify-between gap-4 mb-5">
              <div>
                <h2 id="modal-title" className="font-serif text-2xl text-text-primary">
                  {title}
                </h2>
                {description && (
                  <p className="text-xs text-text-secondary mt-1">{description}</p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl p-2 text-text-secondary hover:bg-bg-elevated hover:text-text-primary hover:rotate-90 transition-all duration-300 cursor-pointer"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
