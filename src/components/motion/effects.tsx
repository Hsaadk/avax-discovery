"use client";

import React, { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  AnimatePresence,
  motion,
  useInView,
  useMotionValue,
  useSpring,
  animate,
  type Variants,
} from "framer-motion";
import Lenis from "lenis";
import { cn } from "@/lib/utils";

/** Expo-out: long, soft settle — the signature curve of the site. */
export const EASE = [0.19, 1, 0.22, 1] as const;
/** Quart in-out for covering moves. */
export const EASE_IN_OUT = [0.76, 0, 0.24, 1] as const;

/* ------------------------------------------------------------------ */
/* Smooth inertial scrolling                                            */
/* ------------------------------------------------------------------ */

let lenisInstance: Lenis | null = null;
export const getLenis = () => lenisInstance;

export function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({ duration: 1.15, easing: (t) => 1 - Math.pow(1 - t, 4), smoothWheel: true });
    lenisInstance = lenis;
    let raf = 0;
    const loop = (time: number) => {
      lenis.raf(time);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      lenis.destroy();
      lenisInstance = null;
    };
  }, []);
  return null;
}

/* ------------------------------------------------------------------ */
/* Page transition curtain                                              */
/*                                                                      */
/* Internal link clicks are intercepted (capture phase, so Next's Link  */
/* sees defaultPrevented and stands down). The curtain rises, the route */
/* changes underneath, then the curtain lifts away.                     */
/* ------------------------------------------------------------------ */

const ROUTE_LABELS: Record<string, string> = {
  "/": "Home",
  "/explore": "Explore",
  "/dapps": "dApps",
  "/tokens": "Tokens",
  "/nfts": "Collectibles",
  "/projects": "Projects",
  "/analytics": "Analytics",
  "/wallet": "Wallet",
  "/submit-project": "Submit",
  "/admin": "Admin",
};

function labelFor(pathname: string) {
  if (ROUTE_LABELS[pathname]) return ROUTE_LABELS[pathname];
  const base = "/" + (pathname.split("/")[1] ?? "");
  return ROUTE_LABELS[base] ?? "Avax Discovery";
}

type Phase = "idle" | "cover" | "covered" | "reveal";

export function PageTransition() {
  const router = useRouter();
  const pathname = usePathname();
  const [phase, setPhase] = useState<Phase>("idle");
  const [label, setLabel] = useState("");
  const pendingHref = useRef<string | null>(null);
  const phaseRef = useRef<Phase>("idle");
  phaseRef.current = phase;

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as HTMLElement | null)?.closest?.("a");
      if (!a || !a.href) return;
      if ((a.target && a.target !== "_self") || a.hasAttribute("download")) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname) return; // query/hash only — let Next handle
      if (phaseRef.current !== "idle") {
        e.preventDefault();
        return;
      }
      e.preventDefault();
      const href = url.pathname + url.search + url.hash;
      pendingHref.current = href;
      router.prefetch(href);
      setLabel(labelFor(url.pathname));
      setPhase("cover");
    };

    window.addEventListener("click", onClick, true);
    return () => window.removeEventListener("click", onClick, true);
  }, [router]);

  // Route arrived underneath the curtain → lift it.
  useEffect(() => {
    if (phaseRef.current === "covered" || phaseRef.current === "cover") {
      getLenis()?.scrollTo(0, { immediate: true });
      window.scrollTo(0, 0);
      const id = window.setTimeout(() => setPhase("reveal"), 120);
      return () => window.clearTimeout(id);
    }
  }, [pathname]);

  // Safety: never leave the curtain down.
  useEffect(() => {
    if (phase !== "covered") return;
    const id = window.setTimeout(() => setPhase("reveal"), 8000);
    return () => window.clearTimeout(id);
  }, [phase]);

  const visible = phase !== "idle";

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="curtain"
          aria-hidden="true"
          className="fixed inset-0 z-[80] pointer-events-auto"
          initial={false}
        >
          <motion.div
            className="absolute inset-x-0 -top-[12vh] h-[124vh] bg-[var(--curtain)] flex items-center justify-center"
            initial={{ y: "100%", borderTopLeftRadius: "50% 12vh", borderTopRightRadius: "50% 12vh" }}
            animate={
              phase === "reveal"
                ? { y: "-100%", borderBottomLeftRadius: "50% 12vh", borderBottomRightRadius: "50% 12vh", borderTopLeftRadius: "0% 0vh", borderTopRightRadius: "0% 0vh" }
                : { y: "0%", borderTopLeftRadius: "0% 0vh", borderTopRightRadius: "0% 0vh" }
            }
            transition={{ duration: phase === "reveal" ? 0.95 : 0.75, ease: EASE_IN_OUT }}
            onAnimationComplete={() => {
              if (phase === "cover") {
                setPhase("covered");
                if (pendingHref.current) router.push(pendingHref.current);
                pendingHref.current = null;
              } else if (phase === "reveal") {
                setPhase("idle");
              }
            }}
          >
            <div className="overflow-hidden">
              <motion.p
                className="font-serif text-[#f2ede4] text-6xl sm:text-8xl tracking-tight"
                initial={{ y: "110%" }}
                animate={{ y: phase === "reveal" ? "-110%" : "0%" }}
                transition={{ duration: 0.8, delay: phase === "reveal" ? 0 : 0.25, ease: EASE }}
              >
                {label}
              </motion.p>
            </div>
            <motion.span
              className="absolute bottom-[22vh] left-1/2 h-px w-40 -translate-x-1/2 origin-left bg-[#e8484b]"
              initial={{ scaleX: 0 }}
              animate={{ scaleX: phase === "covered" || phase === "reveal" ? 1 : 0.3 }}
              transition={{ duration: 1.2, ease: EASE }}
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ------------------------------------------------------------------ */
/* Masked line reveal — the headline treatment                          */
/* ------------------------------------------------------------------ */

export function LineReveal({
  lines,
  className,
  lineClassName,
  delay = 0,
  stagger = 0.1,
  inView = false,
}: {
  lines: React.ReactNode[];
  className?: string;
  lineClassName?: string;
  delay?: number;
  stagger?: number;
  /** Animate when scrolled into view instead of on mount. */
  inView?: boolean;
}) {
  const trigger = inView
    ? { whileInView: { y: "0%" }, viewport: { once: true, margin: "-60px" } }
    : { animate: { y: "0%" } };
  return (
    <span className={cn("block", className)}>
      {lines.map((line, i) => (
        <span key={i} className="block overflow-hidden pb-[0.12em] -mb-[0.12em]">
          <motion.span
            className={cn("block will-change-transform", lineClassName)}
            initial={{ y: "108%" }}
            {...trigger}
            transition={{ duration: 1.3, delay: delay + i * stagger, ease: EASE }}
          >
            {line}
          </motion.span>
        </span>
      ))}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Reveal / stagger                                                     */
/* ------------------------------------------------------------------ */

export function Reveal({
  children,
  className,
  delay = 0,
  y = 40,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 1.2, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

const staggerParent: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08 } },
};

const staggerChild: Variants = {
  hidden: { opacity: 0, y: 40 },
  visible: { opacity: 1, y: 0, transition: { duration: 1.1, ease: EASE } },
};

export function Stagger({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <motion.div
      className={className}
      variants={staggerParent}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: "-60px" }}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <motion.div className={className} variants={staggerChild}>
      {children}
    </motion.div>
  );
}

/** A hairline that draws itself across when scrolled into view. */
export function DrawLine({ className, delay = 0 }: { className?: string; delay?: number }) {
  return (
    <motion.div
      aria-hidden="true"
      className={cn("h-px w-full origin-left bg-border-strong", className)}
      initial={{ scaleX: 0 }}
      whileInView={{ scaleX: 1 }}
      viewport={{ once: true }}
      transition={{ duration: 1.6, delay, ease: EASE }}
    />
  );
}

/* ------------------------------------------------------------------ */
/* Count-up number                                                      */
/* ------------------------------------------------------------------ */

export function CountUp({
  value,
  format,
  className,
  duration = 1.8,
}: {
  value: number;
  format: (n: number) => string;
  className?: string;
  duration?: number;
}) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const inView = useInView(ref, { once: true });
  const prev = useRef(0);
  const [display, setDisplay] = useState(() => format(0));

  useEffect(() => {
    if (!inView) return;
    const controls = animate(prev.current, value, {
      duration,
      ease: EASE,
      onUpdate: (v) => setDisplay(format(v)),
    });
    prev.current = value;
    return () => controls.stop();
  }, [inView, value, duration, format]);

  return (
    <span ref={ref} className={cn("tabular-nums", className)}>
      {display}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Magnetic (subtle)                                                    */
/* ------------------------------------------------------------------ */

export function Magnetic({
  children,
  strength = 0.18,
  className,
}: {
  children: React.ReactNode;
  strength?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 150, damping: 15, mass: 0.4 });
  const sy = useSpring(y, { stiffness: 150, damping: 15, mass: 0.4 });

  return (
    <motion.div
      ref={ref}
      className={cn("inline-block", className)}
      style={{ x: sx, y: sy }}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse") return;
        const r = ref.current?.getBoundingClientRect();
        if (!r) return;
        x.set((e.clientX - (r.left + r.width / 2)) * strength);
        y.set((e.clientY - (r.top + r.height / 2)) * strength);
      }}
      onPointerLeave={() => {
        x.set(0);
        y.set(0);
      }}
    >
      {children}
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* Editorial section heading                                            */
/* ------------------------------------------------------------------ */

export function SectionHeading({
  index,
  eyebrow,
  title,
  action,
  className,
}: {
  index: string;
  eyebrow: string;
  title: React.ReactNode[];
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("space-y-8", className)}>
      <div className="flex items-center justify-between gap-4">
        <motion.p
          className="eyebrow flex items-center gap-4"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 1, ease: EASE }}
        >
          <span className="text-text-primary">({index})</span>
          <span>{eyebrow}</span>
        </motion.p>
        {action}
      </div>
      <DrawLine />
      <h2 className="font-serif font-normal text-5xl sm:text-6xl lg:text-7xl leading-[0.98] tracking-[-0.02em] text-text-primary">
        <LineReveal lines={title} inView />
      </h2>
    </div>
  );
}
