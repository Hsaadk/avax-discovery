"use client";

/**
 * SilkHero — a slow, dark draped-silk surface rendered with Three.js.
 * One full-screen fragment shader: a folded height field lit by a soft key
 * light (which follows the cursor) plus a crimson sheen at grazing angles.
 * Renders only while visible and at reduced resolution, so it stays light on
 * integrated GPUs.
 */

import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { useTheme } from "@/components/providers/app-providers";

const VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const FRAGMENT = /* glsl */ `
  precision highp float;
  uniform float uTime;
  uniform vec2 uRes;
  uniform vec2 uMouse;
  uniform float uLight;
  uniform float uReveal;
  varying vec2 vUv;

  // Folded silk height field
  float silk(vec2 p, float t) {
    float h = 0.0;
    h += sin(p.x * 1.6 + p.y * 0.9 + t * 0.55) * 0.55;
    h += sin(p.x * 2.7 - p.y * 1.7 + t * 0.35 + sin(p.y * 1.3 + t * 0.2) * 1.4) * 0.32;
    h += sin(p.y * 3.4 + p.x * 0.6 - t * 0.45 + sin(p.x * 2.1 - t * 0.3)) * 0.16;
    h += sin((p.x + p.y) * 5.2 + t * 0.7) * 0.04;
    return h;
  }

  void main() {
    float aspect = uRes.x / max(uRes.y, 1.0);
    vec2 p = (vUv - 0.5) * vec2(aspect, 1.0) * 2.2;
    // Gentle diagonal drape
    p = mat2(0.86, -0.5, 0.5, 0.86) * p;
    float t = uTime * 0.18;

    float e = 0.01;
    float h = silk(p, t);
    float hx = silk(p + vec2(e, 0.0), t) - h;
    float hy = silk(p + vec2(0.0, e), t) - h;
    vec3 n = normalize(vec3(-hx / e * 0.85, -hy / e * 0.85, 1.0));

    vec3 v = vec3(0.0, 0.0, 1.0);
    vec2 m = (uMouse - 0.5) * 2.0;
    vec3 L = normalize(vec3(-0.45 + m.x * 0.5, 0.65 + m.y * 0.35, 0.75));

    float diff = clamp(dot(n, L), 0.0, 1.0);
    vec3 hv = normalize(L + v);
    float spec = pow(clamp(dot(n, hv), 0.0, 1.0), 38.0);
    float sheen = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 1.8);

    vec3 crimson = vec3(0.91, 0.28, 0.29);

    // Dark: charcoal silk, ivory highlights, crimson sheen in the folds
    vec3 darkBase = vec3(0.043, 0.043, 0.047);
    vec3 dark = darkBase + vec3(0.26, 0.245, 0.23) * pow(diff, 2.6);
    dark += vec3(0.95, 0.9, 0.84) * spec * 0.45;
    dark += crimson * sheen * 1.05;
    dark += crimson * 0.06 * smoothstep(0.2, 1.0, h);

    // Light: ivory silk, ink shadows, rose sheen
    vec3 lightBase = vec3(0.957, 0.941, 0.91);
    vec3 light = lightBase * (0.82 + 0.18 * diff);
    light += vec3(1.0) * spec * 0.18;
    light = mix(light, vec3(0.93, 0.62, 0.6), sheen * 0.55);

    vec3 col = mix(dark, light, uLight);

    // Vignette + fade into the page at the bottom
    vec2 q = vUv - 0.5;
    float vig = smoothstep(1.15, 0.2, length(q * vec2(0.9, 1.2)));
    col = mix(mix(darkBase, lightBase, uLight), col, vig);
    float bottom = smoothstep(0.0, 0.42, vUv.y);
    col = mix(mix(darkBase, lightBase, uLight), col, bottom);

    // Film-grain dither (prevents banding on dark gradients)
    float g = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233)) + uTime) * 43758.5453);
    col += (g - 0.5) * 0.012;

    gl_FragColor = vec4(col * uReveal + mix(darkBase, lightBase, uLight) * (1.0 - uReveal), 1.0);
  }
`;

export function SilkHero({ className }: { className?: string }) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const { theme } = useTheme();
  const themeRef = useRef(theme);

  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false, powerPreference: "low-power" });
    } catch {
      return; // CSS fallback underneath stays visible
    }

    const scale = Math.min(window.devicePixelRatio || 1, 1) * 0.75;
    renderer.setPixelRatio(scale);
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    const canvas = renderer.domElement;
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.display = "block";
    host.appendChild(canvas);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const uniforms = {
      uTime: { value: 0 },
      uRes: { value: new THREE.Vector2(1, 1) },
      uMouse: { value: new THREE.Vector2(0.5, 0.6) },
      uLight: { value: themeRef.current === "light" ? 1 : 0 },
      uReveal: { value: 0 },
    };
    const material = new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms });
    const geometry = new THREE.PlaneGeometry(2, 2);
    scene.add(new THREE.Mesh(geometry, material));

    const resize = () => {
      const w = host.clientWidth || window.innerWidth;
      const h = host.clientHeight || window.innerHeight;
      renderer.setSize(w, h, false);
      uniforms.uRes.value.set(w, h);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(host);

    const target = new THREE.Vector2(0.5, 0.6);
    const onPointer = (e: PointerEvent) => {
      const r = host.getBoundingClientRect();
      target.set((e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height);
    };
    window.addEventListener("pointermove", onPointer, { passive: true });

    let visible = true;
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !raf) loop();
    });
    io.observe(host);

    let last = performance.now();
    let raf = 0;
    let lightMix = uniforms.uLight.value;

    const loop = () => {
      if (!visible || document.hidden) {
        raf = 0;
        return;
      }
      raf = requestAnimationFrame(loop);
      const now = performance.now();
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      uniforms.uTime.value += dt * (reduced ? 0.1 : 1);
      uniforms.uMouse.value.lerp(target, 1 - Math.pow(0.04, dt));
      lightMix += ((themeRef.current === "light" ? 1 : 0) - lightMix) * (1 - Math.pow(0.01, dt));
      uniforms.uLight.value = lightMix;
      uniforms.uReveal.value = Math.min(1, uniforms.uReveal.value + dt * 0.6);
      renderer.render(scene, camera);
    };
    const onVisibility = () => {
      if (!document.hidden && !raf) {
        last = performance.now();
        loop();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    loop();

    return () => {
      cancelAnimationFrame(raf);
      raf = 0;
      visible = false;
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("pointermove", onPointer);
      document.removeEventListener("visibilitychange", onVisibility);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      canvas.remove();
    };
  }, []);

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className={className}
      style={{
        background:
          "radial-gradient(80% 60% at 70% 30%, color-mix(in srgb, var(--brand-red) 14%, transparent), transparent 70%), var(--bg-primary)",
      }}
    />
  );
}
