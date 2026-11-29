"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValue, useSpring, useMotionTemplate } from "framer-motion";
import { EASE } from "@/components/motion/effects";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* Rotating word — cycles through words with a blur/slide swap          */
/* ------------------------------------------------------------------ */

export function RotatingWord({
  words,
  className,
  interval = 2600,
}: {
  words: string[];
  className?: string;
  interval?: number;
}) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => setIndex((v) => (v + 1) % words.length), interval);
    return () => clearInterval(id);
  }, [words.length, interval]);

  return (
    <span className="relative inline-block" aria-live="polite">
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={words[index]}
          className="inline-block"
          initial={{ y: "55%", opacity: 0, filter: "blur(10px)" }}
          animate={{ y: "0%", opacity: 1, filter: "blur(0px)" }}
          exit={{ y: "-55%", opacity: 0, filter: "blur(10px)" }}
          transition={{ duration: 0.65, ease: EASE }}
        >
          <span className={cn("inline-block", className)}>{words[index]}</span>
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Hero backdrop — blueprint grid + cursor-following crimson spotlight  */
/* ------------------------------------------------------------------ */

export function HeroBackdrop() {
  const ref = useRef<HTMLDivElement | null>(null);
  const x = useMotionValue(-1000);
  const y = useMotionValue(-1000);
  const sx = useSpring(x, { stiffness: 80, damping: 20, mass: 0.6 });
  const sy = useSpring(y, { stiffness: 80, damping: 20, mass: 0.6 });
  const spotlight = useMotionTemplate`radial-gradient(520px circle at ${sx}px ${sy}px, color-mix(in srgb, var(--brand-red) 22%, transparent), transparent 70%)`;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const r0 = el.getBoundingClientRect();
    x.jump(r0.width * 0.7);
    y.jump(r0.height * 0.4);
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const r = el.getBoundingClientRect();
      x.set(e.clientX - r.left);
      y.set(e.clientY - r.top);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [x, y]);

  return (
    <div ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0">
      <div className="hero-grid absolute inset-0" />
      <motion.div className="absolute inset-0" style={{ background: spotlight }} />
      <div className="absolute -top-40 right-[-10%] h-[620px] w-[620px] rounded-full bg-brand/20 blur-[140px] aurora-drift" />
      <div className="absolute bottom-0 inset-x-0 h-48 bg-gradient-to-b from-transparent to-bg-primary" />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Ecosystem orbit — Avalanche core with token/app logos in orbit       */
/* ------------------------------------------------------------------ */

const INNER = ["aave.png", "benqi.jpg", "lfj.jpg", "gmx.png", "savax.png"];
const OUTER = ["usdc.png", "btcb.png", "weth.png", "core.png", "dexalot.png", "opensea.png", "gunz.jpg", "stargate.jpg"];

function Ring({
  size,
  items,
  duration,
  reverse = false,
  chip = 52,
}: {
  size: number; // percent of container
  items: string[];
  duration: number;
  reverse?: boolean;
  chip?: number;
}) {
  const spin = { animationDuration: `${duration}s`, animationDirection: reverse ? "reverse" : "normal" } as const;
  const counter = { animationDuration: `${duration}s`, animationDirection: reverse ? "normal" : "reverse" } as const;
  return (
    <div
      className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-border-strong"
      style={{ width: `${size}%`, height: `${size}%` }}
    >
      <div className="orbit-spin absolute inset-0" style={spin}>
        {/* comet */}
        <span className="absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 h-2 w-2 rounded-full bg-brand shadow-[0_0_16px_4px_var(--brand-red)]" />
        {items.map((src, i) => {
          const a = (i / items.length) * Math.PI * 2 + Math.PI / 5;
          return (
            <div
              key={src}
              className="absolute"
              style={{
                left: `${(50 + 50 * Math.cos(a)).toFixed(3)}%`,
                top: `${(50 + 50 * Math.sin(a)).toFixed(3)}%`,
                width: chip,
                height: chip,
                transform: "translate(-50%, -50%)",
              }}
            >
              <div className="orbit-spin h-full w-full" style={counter}>
                <div className="group h-full w-full rounded-full border border-border-strong bg-bg-card/80 p-1 shadow-[0_8px_30px_rgba(0,0,0,0.35)] backdrop-blur-md transition-transform duration-500 hover:scale-125">
                  { }
                  <img src={`/logos/${src}`} alt="" className="h-full w-full rounded-full object-cover" draggable={false} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function HeroOrbit({
  price,
  change,
  block,
  live,
}: {
  price: string | null;
  change: number | null;
  block: string | null;
  live: boolean;
}) {
  return (
    <div className="relative aspect-square w-full max-w-[540px] select-none">
      <div className="absolute inset-[22%] rounded-full bg-brand/35 blur-[70px] glow-breathe" />

      <Ring size={100} items={OUTER} duration={70} chip={50} />
      <Ring size={64} items={INNER} duration={45} reverse chip={46} />

      {/* Core */}
      <div className="absolute left-1/2 top-1/2 h-[30%] w-[30%] -translate-x-1/2 -translate-y-1/2">
        <span className="ring-pulse absolute inset-0 rounded-full border border-brand/60" />
        <span className="ring-pulse absolute inset-0 rounded-full border border-brand/40" style={{ animationDelay: "1.6s" }} />
        <div className="relative flex h-full w-full items-center justify-center rounded-full border border-border-strong bg-gradient-to-br from-bg-card to-bg-primary shadow-[0_0_80px_-10px_var(--brand-red)]">
          <svg viewBox="0 0 32 32" className="h-1/2 w-1/2" fill="none" aria-hidden="true">
            <path d="M16 5 27 25H20.4L16 17.2 11.6 25H5L16 5Z" fill="var(--brand-red)" />
            <path d="M16 11.6 18.5 16H13.5L16 11.6Z" fill="var(--text-primary)" />
          </svg>
        </div>
      </div>

      {/* Floating telemetry cards */}
      <motion.div
        className="absolute left-[-6%] top-[12%] z-10 rounded-2xl border border-border-strong bg-bg-card/90 px-4 py-3 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.6)] backdrop-blur-xl"
        animate={{ y: [0, -10, 0] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
      >
        <p className="eyebrow">AVAX / USD</p>
        <p className="mt-1 flex items-baseline gap-2">
          <span className="font-serif text-3xl leading-none text-text-primary">{price ?? "—"}</span>
          {change != null && (
            <span className={cn("font-mono text-xs", change >= 0 ? "text-success" : "text-danger")}>
              {change >= 0 ? "▲" : "▼"} {Math.abs(change).toFixed(2)}%
            </span>
          )}
        </p>
      </motion.div>

      <motion.div
        className="absolute bottom-[10%] right-[-4%] flex items-center gap-3 z-10 rounded-2xl border border-border-strong bg-bg-card/90 px-4 py-3 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.6)] backdrop-blur-xl"
        animate={{ y: [0, 10, 0] }}
        transition={{ duration: 7, repeat: Infinity, ease: "easeInOut", delay: 0.8 }}
      >
        <span className={cn("h-2 w-2 rounded-full", live ? "live-dot bg-success" : "bg-danger")} />
        <div>
          <p className="eyebrow">Latest block</p>
          <p className="mt-0.5 font-mono text-sm text-text-primary">{block ? `#${block}` : "—"}</p>
        </div>
      </motion.div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Spotlight card — border + wash follow the cursor                     */
/* ------------------------------------------------------------------ */

export function Spotlight({
  children,
  className,
  as: Tag = "div",
}: {
  children: React.ReactNode;
  className?: string;
  as?: "div" | "article";
}) {
  return (
    <Tag
      className={cn("spotlight", className)}
      onPointerMove={(e: React.PointerEvent<HTMLElement>) => {
        const r = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
        e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
      }}
    >
      {children}
    </Tag>
  );
}
