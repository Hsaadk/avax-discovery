"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { WagmiProvider } from "wagmi";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { wagmiConfig } from "@/lib/wallet/wagmi-config";
import {
  DEFAULT_CHAIN_ID,
  type AvalancheChainId,
  AVALANCHE_NETWORKS,
  type AvalancheNetworkConfig,
} from "@/networks/avalanche";
import { CheckCircle2, AlertTriangle, Info, X } from "lucide-react";

type Theme = "dark" | "light";

interface ThemeContextValue {
  theme: Theme;
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "dark",
  toggleTheme: () => {},
  setTheme: () => {},
});

export function useTheme() {
  return useContext(ThemeContext);
}

interface NetworkContextValue {
  chainId: AvalancheChainId;
  network: AvalancheNetworkConfig;
  setChainId: (chainId: AvalancheChainId) => void;
}

const NetworkContext = createContext<NetworkContextValue>({
  chainId: DEFAULT_CHAIN_ID,
  network: AVALANCHE_NETWORKS[43114],
  setChainId: () => {},
});

export function useSelectedNetwork() {
  return useContext(NetworkContext);
}

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant?: "success" | "error" | "info";
}

interface ToastContextValue {
  toast: (item: Omit<ToastItem, "id">) => void;
}

const ToastContext = createContext<ToastContextValue>({
  toast: () => {},
});

export function useToast() {
  return useContext(ToastContext);
}

interface WalletModalContextValue {
  open: boolean;
  setOpen: (open: boolean) => void;
}

const WalletModalContext = createContext<WalletModalContextValue>({
  open: false,
  setOpen: () => {},
});

export function useWalletModal() {
  return useContext(WalletModalContext);
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            refetchOnWindowFocus: false,
          },
        },
      })
  );

  const [theme, setThemeState] = useState<Theme>("dark");
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [walletModalOpen, setWalletModalOpen] = useState(false);

  useEffect(() => {
    const savedTheme = localStorage.getItem("avax-hub-theme");
    if (savedTheme === "light" || savedTheme === "dark") {
      setThemeState(savedTheme);
      document.documentElement.setAttribute("data-theme", savedTheme);
    } else {
      document.documentElement.setAttribute("data-theme", "dark");
    }
  }, []);

  const setTheme = useCallback((next: Theme) => {
    setThemeState(next);
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("avax-hub-theme", next);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(theme === "dark" ? "light" : "dark");
  }, [theme, setTheme]);

  const setChainId = useCallback((_next: AvalancheChainId) => {
    void _next;
  }, []);

  const toast = useCallback((item: Omit<ToastItem, "id">) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { ...item, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <ThemeContext.Provider value={{ theme, toggleTheme, setTheme }}>
          <NetworkContext.Provider
            value={{
              chainId: 43114,
              network: AVALANCHE_NETWORKS[43114],
              setChainId,
            }}
          >
            <ToastContext.Provider value={{ toast }}>
              <WalletModalContext.Provider
                value={{ open: walletModalOpen, setOpen: setWalletModalOpen }}
              >
                {children}

                <div
                  aria-live="polite"
                  className="fixed bottom-20 right-4 z-50 flex flex-col gap-2 md:bottom-5 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
                >
                  {toasts.map((t) => (
                    <div
                      key={t.id}
                      className="pointer-events-auto flex items-start gap-3 rounded-xl border border-border bg-bg-elevated p-3.5 shadow-xl"
                    >
                      {t.variant === "success" ? (
                        <CheckCircle2 className="h-4 w-4 text-success shrink-0 mt-0.5" />
                      ) : t.variant === "error" ? (
                        <AlertTriangle className="h-4 w-4 text-danger shrink-0 mt-0.5" />
                      ) : (
                        <Info className="h-4 w-4 text-brand shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-text-primary">{t.title}</p>
                        {t.description && (
                          <p className="text-xs text-text-secondary mt-0.5">{t.description}</p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => dismissToast(t.id)}
                        className="text-text-secondary hover:text-text-primary"
                        aria-label="Dismiss notification"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </WalletModalContext.Provider>
            </ToastContext.Provider>
          </NetworkContext.Provider>
        </ThemeContext.Provider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
