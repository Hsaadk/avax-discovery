"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Home,
  Compass,
  LayoutGrid,
  Coins,
  Image as ImageIcon,
  FolderKanban,
  Activity,
  Wallet,
  PlusCircle,
  ShieldAlert,
  Sun,
  Moon,
  Menu,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useTheme } from "@/components/providers/app-providers";
import { GlobalSearch } from "@/components/navigation/global-search";
import { WalletButton, WalletConnectModal } from "@/components/wallet/wallet-connect-modal";
import { AvalancheHeroScene } from "@/components/three/avalanche-hero-scene";

const PRIMARY_NAV = [
  { href: "/", label: "Home", icon: Home },
  { href: "/explore", label: "Explore", icon: Compass },
  { href: "/dapps", label: "dApps", icon: LayoutGrid },
  { href: "/tokens", label: "Tokens", icon: Coins },
  { href: "/nfts", label: "NFTs", icon: ImageIcon },
  { href: "/projects", label: "Projects", icon: FolderKanban },
  { href: "/analytics", label: "Analytics", icon: Activity },
  { href: "/wallet", label: "Wallet", icon: Wallet },
];

const MOBILE_BOTTOM_NAV = [
  { href: "/", label: "Home", icon: Home },
  { href: "/dapps", label: "dApps", icon: LayoutGrid },
  { href: "/tokens", label: "Tokens", icon: Coins },
  { href: "/analytics", label: "Analytics", icon: Activity },
  { href: "/wallet", label: "Wallet", icon: Wallet },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const isHome = pathname === "/";

  return (
    <div className="min-h-screen flex flex-col bg-bg-primary text-text-primary relative">
      {/* Full-Page Fixed Interactive 3D WebGL Globe Background */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <AvalancheHeroScene fullPage />
      </div>

      {/* Edge-to-Edge Hairline Glass Navbar */}
      <header className="sticky top-0 z-30 h-16 w-full glass-chrome border-b border-border">
        <div className="w-full h-full px-4 sm:px-8 lg:px-12 flex items-center justify-between gap-4">
          {/* Left: Brand */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="xl:hidden rounded-lg p-2 text-text-secondary hover:text-text-primary transition-colors"
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <Link href="/" className="flex items-center gap-2.5 group">
              <img
                src="/logos/avalanche.png"
                alt="Avax Discovery"
                className="h-7 w-7 rounded-lg transition-transform duration-300 group-hover:scale-105"
              />
              <span className="text-[15px] font-semibold tracking-tight text-text-primary">
                Avax Discovery
              </span>
            </Link>
          </div>

          {/* Center: Minimal Animated Navigation */}
          <nav className="hidden xl:flex items-center gap-1" aria-label="Primary">
            {PRIMARY_NAV.map((item) => {
              const active =
                item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "relative px-3.5 py-2 text-[13px] font-medium transition-colors",
                    active
                      ? "text-text-primary"
                      : "text-text-secondary hover:text-text-primary"
                  )}
                >
                  <span className="relative z-10">{item.label}</span>
                  {active && (
                    <motion.span
                      layoutId="nav-underline"
                      transition={{ type: "spring", stiffness: 420, damping: 34 }}
                      className="absolute left-3 right-3 bottom-0 h-[2px] rounded-full bg-brand"
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right: Search, Theme, Wallet */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="hidden md:block w-48 lg:w-60">
              <GlobalSearch compact placeholder="Search..." />
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-text-secondary hover:text-text-primary hover:bg-bg-elevated/60 transition-colors cursor-pointer"
              aria-label="Toggle theme"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            <WalletButton />
          </div>
        </div>
      </header>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm xl:hidden"
            onClick={() => setMobileMenuOpen(false)}
          >
            <motion.div
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: "spring", stiffness: 360, damping: 32 }}
              className="w-72 h-full glass-chrome border-r border-border p-5 flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between pb-4 border-b border-border">
                <div className="flex items-center gap-2.5">
                  <img
                    src="/logos/avalanche.png"
                    alt="Avax Discovery"
                    className="h-7 w-7 rounded-lg"
                  />
                  <span className="font-semibold text-sm">Avax Discovery</span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1.5 rounded-lg text-text-secondary hover:text-text-primary"
                  aria-label="Close menu"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <nav className="flex-1 py-4 space-y-1">
                {PRIMARY_NAV.map((item) => {
                  const Icon = item.icon;
                  const active =
                    item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={cn(
                        "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                        active
                          ? "bg-brand/15 text-brand"
                          : "text-text-secondary hover:bg-bg-elevated hover:text-text-primary"
                      )}
                    >
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </Link>
                  );
                })}
                <div className="pt-3 mt-3 border-t border-border space-y-1">
                  <Link
                    href="/submit-project"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-text-secondary hover:bg-bg-elevated"
                  >
                    <PlusCircle className="h-4 w-4" />
                    Submit Project
                  </Link>
                  <Link
                    href="/admin"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-text-secondary hover:bg-bg-elevated"
                  >
                    <ShieldAlert className="h-4 w-4" />
                    Admin
                  </Link>
                </div>
              </nav>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content — Full Screen on Home, Full-Width Padded on Inner Pages */}
      <main
        className={cn(
          "relative z-10 flex-1 w-full pb-24 xl:pb-16",
          isHome ? "" : "px-4 sm:px-8 lg:px-12 py-8"
        )}
      >
        <motion.div
          key={pathname}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        >
          {children}
        </motion.div>
      </main>

      {/* Minimal Full-Width Footer */}
      <footer className="relative z-10 hidden xl:block border-t border-border glass-chrome px-12 py-4 text-xs text-text-secondary">
        <div className="w-full flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="font-medium text-text-primary">Avax Discovery</span>
            <span>Independent Avalanche Explorer</span>
          </div>
          <div className="flex items-center gap-5">
            <Link href="/submit-project" className="hover:text-text-primary transition-colors">
              Submit Project
            </Link>
            <Link href="/admin" className="hover:text-text-primary transition-colors">
              Admin
            </Link>
            <span>Not affiliated with Ava Labs</span>
          </div>
        </div>
      </footer>

      {/* Mobile Floating Bottom Bar */}
      <nav
        className="fixed bottom-3 inset-x-3 z-30 flex items-center justify-around rounded-2xl border border-border glass-chrome h-14 xl:hidden px-2"
        aria-label="Mobile navigation"
      >
        {MOBILE_BOTTOM_NAV.map((item) => {
          const Icon = item.icon;
          const active =
            item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 px-2.5 py-1 rounded-xl text-[10px] font-medium transition-colors",
                active ? "text-brand bg-brand/10" : "text-text-secondary"
              )}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <WalletConnectModal />
    </div>
  );
}
