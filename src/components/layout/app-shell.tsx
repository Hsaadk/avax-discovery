"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence, useScroll, useMotionValueEvent } from "framer-motion";
import {
  Home,
  LayoutGrid,
  Coins,
  Activity,
  Wallet,
  Sun,
  Moon,
  ArrowUpRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useTheme } from "@/components/providers/app-providers";
import { GlobalSearch } from "@/components/navigation/global-search";
import { WalletButton, WalletConnectModal } from "@/components/wallet/wallet-connect-modal";
import { EASE, EASE_IN_OUT, PageTransition, SmoothScroll } from "@/components/motion/effects";

const PRIMARY_NAV = [
  { href: "/explore", label: "Explore" },
  { href: "/dapps", label: "dApps" },
  { href: "/tokens", label: "Tokens" },
  { href: "/nfts", label: "NFTs" },
  { href: "/projects", label: "Projects" },
  { href: "/analytics", label: "Analytics" },
  { href: "/wallet", label: "Wallet" },
];

const SECONDARY_NAV = [
  { href: "/submit-project", label: "Submit a project" },
  { href: "/admin", label: "Admin" },
];

const MOBILE_BOTTOM_NAV = [
  { href: "/", label: "Home", icon: Home },
  { href: "/dapps", label: "dApps", icon: LayoutGrid },
  { href: "/tokens", label: "Tokens", icon: Coins },
  { href: "/analytics", label: "Analytics", icon: Activity },
  { href: "/wallet", label: "Wallet", icon: Wallet },
];

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("h-7 w-7", className)} fill="none" aria-hidden="true">
      <circle cx="16" cy="16" r="15.25" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1" />
      <path d="M16 7.5 24.5 23H19.4L16 16.9 12.6 23H7.5L16 7.5Z" fill="currentColor" />
      <path d="M16 12.6 17.9 16H14.1L16 12.6Z" fill="var(--brand-red)" />
    </svg>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const isHome = pathname === "/";

  const [navHidden, setNavHidden] = useState(false);
  const [hovered, setHovered] = useState<string | null>(null);

  const { scrollY, scrollYProgress } = useScroll();
  useMotionValueEvent(scrollY, "change", (y) => {
    const prev = scrollY.getPrevious() ?? 0;
    setScrolled(y > 40);
    if (y > 480 && y > prev + 2) setNavHidden(true);
    else if (y < prev - 2 || y <= 480) setNavHidden(false);
  });

  const pill = scrolled && !menuOpen;
  const solid = !isHome || menuOpen;
  // keep the header visible while the menu is open
  const headerHidden = navHidden && !menuOpen;

  useEffect(() => setMenuOpen(false), [pathname]);

  return (
    <div className="min-h-screen flex flex-col text-text-primary relative">
      <SmoothScroll />
      <PageTransition />

      {/* Quiet ambient wash for inner pages (home has the silk hero) */}
      {!isHome && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0"
          style={{
            background:
              "radial-gradient(60% 50% at 85% 0%, color-mix(in srgb, var(--brand-red) 9%, transparent), transparent 70%)",
          }}
        />
      )}

      {/* ---------------- Header ---------------- */}
      <motion.header
        className="pointer-events-none fixed top-0 inset-x-0 z-40 flex justify-center px-0"
        initial={{ y: -110, opacity: 0 }}
        animate={{ y: headerHidden ? -110 : 0, opacity: 1 }}
        transition={{ duration: 0.8, ease: EASE }}
      >
        <motion.div
          className={cn(
            "pointer-events-auto relative w-full overflow-hidden border transition-[background-color,border-color,box-shadow,backdrop-filter] duration-700",
            pill
              ? "glass-chrome border-border-strong shadow-[0_18px_50px_-18px_rgba(0,0,0,0.55)]"
              : solid
                ? "glass-chrome border-transparent border-b-border"
                : "border-transparent"
          )}
          initial={false}
          animate={
            pill
              ? { maxWidth: 1200, marginTop: 12, marginLeft: 12, marginRight: 12, borderRadius: 999 }
              : { maxWidth: 2400, marginTop: 0, marginLeft: 0, marginRight: 0, borderRadius: 0 }
          }
          transition={{ duration: 0.9, ease: EASE }}
        >
          <div
            className={cn(
              "mx-auto max-w-[1440px] flex items-center justify-between gap-4 transition-[height,padding] duration-700 ease-[cubic-bezier(0.19,1,0.22,1)]",
              pill ? "h-14 px-3 sm:px-4" : "h-16 sm:h-[76px] px-5 sm:px-10 lg:px-14"
            )}
          >
            <Link href="/" className="group flex items-center gap-3 shrink-0 text-text-primary">
              <motion.span
                className="flex"
                whileHover={{ rotate: 120 }}
                transition={{ duration: 0.8, ease: EASE }}
              >
                <BrandMark />
              </motion.span>
              <span className="font-serif text-[22px] leading-none tracking-tight">
                Avax{" "}
                <span className="inline-block transition-colors duration-500 group-hover:text-brand">Discovery</span>
              </span>
            </Link>

            <nav
              className="hidden xl:flex items-center gap-0.5"
              aria-label="Primary"
              onMouseLeave={() => setHovered(null)}
            >
              {PRIMARY_NAV.map((item) => {
                const active = isActive(pathname, item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onMouseEnter={() => setHovered(item.href)}
                    className={cn(
                      "group relative rounded-full px-3.5 py-2 text-[13px] tracking-wide transition-colors duration-500",
                      active ? "text-text-primary" : "text-text-secondary hover:text-text-primary"
                    )}
                  >
                    {hovered === item.href && (
                      <motion.span
                        layoutId="nav-hover"
                        className="absolute inset-0 rounded-full border border-border bg-bg-elevated"
                        transition={{ type: "spring", stiffness: 420, damping: 34 }}
                      />
                    )}
                    {active && (
                      <motion.span
                        layoutId="nav-active"
                        className="absolute bottom-0.5 left-4 right-4 h-[2px] rounded-full bg-brand shadow-[0_0_12px_var(--brand-red)]"
                        transition={{ type: "spring", stiffness: 300, damping: 30 }}
                      />
                    )}
                    <span className="roll relative">
                      <span>{item.label}</span>
                      <span aria-hidden="true">{item.label}</span>
                    </span>
                  </Link>
                );
              })}
            </nav>

            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              <div className="hidden md:block w-40 lg:w-48">
                <GlobalSearch compact placeholder="Search" />
              </div>
              <button
                type="button"
                onClick={toggleTheme}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-border text-text-secondary hover:text-text-primary hover:border-border-strong transition-colors duration-500 cursor-pointer"
                aria-label="Toggle theme"
              >
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={theme}
                    initial={{ opacity: 0, rotate: -90, scale: 0.6 }}
                    animate={{ opacity: 1, rotate: 0, scale: 1 }}
                    exit={{ opacity: 0, rotate: 90, scale: 0.6 }}
                    transition={{ duration: 0.4, ease: EASE }}
                  >
                    {theme === "dark" ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
                  </motion.span>
                </AnimatePresence>
              </button>
              <div className="hidden sm:block">
                <WalletButton />
              </div>
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                className="xl:hidden relative flex h-9 w-9 flex-col items-center justify-center gap-[5px] rounded-full border border-border cursor-pointer"
                aria-label={menuOpen ? "Close menu" : "Open menu"}
                aria-expanded={menuOpen}
              >
                <motion.span
                  className="block h-px w-4 bg-text-primary"
                  animate={menuOpen ? { rotate: 45, y: 3 } : { rotate: 0, y: 0 }}
                  transition={{ duration: 0.5, ease: EASE }}
                />
                <motion.span
                  className="block h-px w-4 bg-text-primary"
                  animate={menuOpen ? { rotate: -45, y: -3 } : { rotate: 0, y: 0 }}
                  transition={{ duration: 0.5, ease: EASE }}
                />
              </button>
            </div>
          </div>

          {/* Scroll progress */}
          <motion.span
            aria-hidden="true"
            className="absolute bottom-0 left-0 right-0 h-px origin-left bg-gradient-to-r from-transparent via-brand to-brand"
            style={{ scaleX: scrollYProgress, opacity: pill ? 1 : 0 }}
          />
        </motion.div>
      </motion.header>

      {/* ---------------- Full-screen menu (mobile / tablet) ---------------- */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            className="fixed inset-0 z-30 xl:hidden bg-bg-primary pt-24 px-6 pb-28 flex flex-col overflow-y-auto"
            initial={{ clipPath: "inset(0 0 100% 0)" }}
            animate={{ clipPath: "inset(0 0 0% 0)" }}
            exit={{ clipPath: "inset(0 0 100% 0)" }}
            transition={{ duration: 0.9, ease: EASE_IN_OUT }}
          >
            <div className="md:hidden mb-8">
              <GlobalSearch compact placeholder="Search" />
            </div>
            <nav className="flex-1 space-y-1" aria-label="Menu">
              {[{ href: "/", label: "Home" }, ...PRIMARY_NAV].map((item, i) => {
                const active = isActive(pathname, item.href);
                return (
                  <div key={item.href} className="overflow-hidden">
                    <motion.div
                      initial={{ y: "100%" }}
                      animate={{ y: "0%" }}
                      transition={{ duration: 0.9, delay: 0.25 + i * 0.05, ease: EASE }}
                    >
                      <Link
                        href={item.href}
                        className="group flex items-baseline justify-between border-b border-border py-3"
                      >
                        <span
                          className={cn(
                            "font-serif text-4xl sm:text-5xl transition-colors",
                            active ? "text-text-primary" : "text-text-secondary group-hover:text-text-primary"
                          )}
                        >
                          {item.label}
                        </span>
                        <span className="font-mono text-[11px] text-text-tertiary">
                          {String(i + 1).padStart(2, "0")}
                        </span>
                      </Link>
                    </motion.div>
                  </div>
                );
              })}
            </nav>
            <motion.div
              className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-text-secondary"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.7, duration: 0.8 }}
            >
              {SECONDARY_NAV.map((l) => (
                <Link key={l.href} href={l.href} className="link-underline">
                  {l.label}
                </Link>
              ))}
              <div className="sm:hidden">
                <WalletButton />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ---------------- Content ---------------- */}
      <main
        className={cn(
          "relative z-10 flex-1 w-full pb-28 xl:pb-24",
          isHome ? "" : "mx-auto max-w-[1440px] px-5 sm:px-10 lg:px-14 pt-32 sm:pt-40"
        )}
      >
        <motion.div
          key={pathname}
          initial={{ opacity: 0, y: 60 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.3, delay: 0.35, ease: EASE }}
        >
          {children}
        </motion.div>
      </main>

      {/* ---------------- Footer ---------------- */}
      <footer className="relative z-10 border-t border-border">
        <div className="mx-auto max-w-[1440px] px-5 sm:px-10 lg:px-14 pt-20 pb-28 xl:pb-10">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
            <div className="lg:col-span-6 space-y-6">
              <p className="eyebrow">Avax Discovery</p>
              <p className="font-serif text-4xl sm:text-5xl leading-[1.05] max-w-lg">
                A considered lens on the <span>Avalanche</span> ecosystem.
              </p>
            </div>
            <div className="lg:col-span-3 space-y-4">
              <p className="eyebrow">Index</p>
              <ul className="grid grid-cols-2 gap-y-2.5 gap-x-6">
                {PRIMARY_NAV.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="link-underline text-sm text-text-secondary hover:text-text-primary transition-colors">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div className="lg:col-span-3 space-y-4">
              <p className="eyebrow">Builders</p>
              <ul className="space-y-2.5">
                {SECONDARY_NAV.map((l) => (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      className="group inline-flex items-center gap-1.5 text-sm text-text-secondary hover:text-text-primary transition-colors"
                    >
                      <span className="link-underline">{l.label}</span>
                      <ArrowUpRight className="h-3 w-3 transition-transform duration-500 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div
            aria-hidden="true"
            className="mt-20 select-none font-serif leading-[0.78] tracking-[-0.04em] text-[19vw] lg:text-[16.5vw] text-text-primary/[0.07]"
          >
            Avalanche<span>.</span>
          </div>

          <div className="mt-8 flex flex-col gap-2 border-t border-border pt-6 text-xs text-text-tertiary sm:flex-row sm:justify-between">
            <span>Independent Avalanche C-Chain explorer</span>
            <span>Not affiliated with Ava Labs</span>
          </div>
        </div>
      </footer>

      {/* ---------------- Mobile dock ---------------- */}
      <nav
        className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1 rounded-full border border-border glass-chrome p-1.5 xl:hidden"
        aria-label="Mobile navigation"
      >
        {MOBILE_BOTTOM_NAV.map((item) => {
          const Icon = item.icon;
          const active = isActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-label={item.label}
              className={cn(
                "relative flex h-11 items-center justify-center gap-2 rounded-full px-3.5 text-xs transition-colors duration-500",
                active ? "text-bg-primary" : "text-text-secondary"
              )}
            >
              {active && (
                <motion.span
                  layoutId="dock-pill"
                  transition={{ duration: 0.7, ease: EASE }}
                  className="absolute inset-0 rounded-full bg-text-primary"
                />
              )}
              <Icon className="relative h-4 w-4" />
              {active && <span className="relative font-medium">{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      <WalletConnectModal />
    </div>
  );
}
