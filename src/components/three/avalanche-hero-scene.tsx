"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { useTheme } from "@/components/providers/app-providers";

interface AvalancheHeroSceneProps {
  className?: string;
  compact?: boolean;
}

const VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 1.0);
  }
`;

// Classy custom GLSL liquid-silk WebGL aurora shader (Stripe / Apple luxury aesthetic)
const FRAGMENT_SHADER = `
  precision highp float;
  varying vec2 vUv;
  uniform float uTime;
  uniform vec2 uMouse;
  uniform vec2 uResolution;
  uniform float uLightMode;

  // Smooth 2D simplex-style noise
  vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec3 permute(vec3 x) { return mod289(((x * 34.0) + 1.0) * x); }

  float snoise(vec2 v) {
    const vec4 C = vec4(0.211324865405187, 0.366025403784439,
                        -0.577350269189626, 0.024390243902439);
    vec2 i  = floor(v + dot(v, C.yy));
    vec2 x0 = v -   i + dot(i, C.xx);
    vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
    vec4 x12 = x0.xyxy + C.xxzz;
    x12.xy -= i1;
    i = mod289(i);
    vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
    vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
    m = m * m;
    m = m * m;
    vec3 x = 2.0 * fract(p * C.www) - 1.0;
    vec3 h = abs(x) - 0.5;
    vec3 ox = floor(x + 0.5);
    vec3 a0 = x - ox;
    m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
    vec3 g;
    g.x  = a0.x  * x0.x  + h.x  * x0.y;
    g.yz = a0.yz * x12.xz + h.yz * x12.yw;
    return 130.0 * dot(m, g);
  }

  void main() {
    vec2 uv = vUv;
    float aspect = uResolution.x / max(uResolution.y, 1.0);
    vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);

    // Subtle pointer influence
    vec2 mouseOffset = (uMouse - 0.5) * 0.22;
    float t = uTime * 0.16;

    // Layered organic silk waves
    float n1 = snoise(p * 1.15 + vec2(t * 0.65, -t * 0.35) + mouseOffset);
    float n2 = snoise(p * 2.1 - vec2(t * 0.45, t * 0.55) + n1 * 0.55);
    float n3 = snoise(p * 0.75 + vec2(-t * 0.25, t * 0.2) + n2 * 0.35);

    // Silk ribbon intensity concentrated elegantly on the right/center-right
    float ribbon = smoothstep(-0.25, 0.78, n2 * 0.6 + n3 * 0.5);
    float glowCenter = exp(-length(p - vec2(0.38 * aspect * 0.5, 0.04) - mouseOffset * 0.6) * 1.45);
    float softMist = exp(-length(p - vec2(-0.35, -0.35)) * 1.35);

    if (uLightMode > 0.5) {
      vec3 base = vec3(0.957, 0.969, 0.984);
      vec3 crimsonSoft = vec3(0.95, 0.32, 0.34);
      vec3 iceBlue = vec3(0.84, 0.90, 0.98);
      vec3 col = mix(base, iceBlue, softMist * 0.45 + ribbon * 0.12);
      col = mix(col, crimsonSoft, glowCenter * ribbon * 0.26);
      gl_FragColor = vec4(col, 1.0);
    } else {
      vec3 obsidian = vec3(0.022, 0.028, 0.046);
      vec3 deepSlate = vec3(0.055, 0.075, 0.125);
      vec3 avalancheRed = vec3(0.91, 0.255, 0.259);
      vec3 warmRose = vec3(0.62, 0.11, 0.16);
      vec3 silverSheen = vec3(0.75, 0.82, 0.92);

      vec3 col = mix(obsidian, deepSlate, clamp(ribbon * 0.75 + softMist * 0.35, 0.0, 1.0));
      col += warmRose * glowCenter * (0.42 + 0.35 * ribbon);
      col += avalancheRed * pow(max(0.0, ribbon), 2.8) * glowCenter * 0.68;
      // Subtle pearlescent silk highlight along wave crest
      float crest = smoothstep(0.55, 0.88, n2) * glowCenter;
      col += silverSheen * crest * 0.14;

      // Soft bottom fade into page canvas so there is zero hard edge
      float bottomFade = smoothstep(0.0, 0.22, uv.y);
      col = mix(obsidian, col, bottomFade);

      gl_FragColor = vec4(col, 1.0);
    }
  }
`;

export function AvalancheHeroScene({
  className = "",
  compact = false,
}: AvalancheHeroSceneProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { theme } = useTheme();
  const [webglReady, setWebglReady] = useState(true);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      setWebglReady(false);
      return;
    }

    const isLight = theme === "light";
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || (compact ? 220 : 620);

    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    // 1. Background GLSL Liquid-Silk Shader Scene
    const bgScene = new THREE.Scene();
    const bgCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const shaderUniforms = {
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector2(0.5, 0.5) },
      uResolution: { value: new THREE.Vector2(width, height) },
      uLightMode: { value: isLight ? 1.0 : 0.0 },
    };
    const bgGeo = new THREE.PlaneGeometry(2, 2);
    const bgMat = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms: shaderUniforms,
      depthWrite: false,
      depthTest: false,
    });
    bgScene.add(new THREE.Mesh(bgGeo, bgMat));

    // 2. Foreground Sculpted Liquid-Glass 3D Sculpture Scene (No wireframes!)
    const fgScene = new THREE.Scene();
    const fgCamera = new THREE.PerspectiveCamera(40, width / Math.max(height, 1), 0.1, 100);
    fgCamera.position.set(0, 0, compact ? 6.2 : 6.6);

    const ambient = new THREE.AmbientLight(0xffffff, isLight ? 0.9 : 0.5);
    fgScene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
    keyLight.position.set(5, 6, 6);
    fgScene.add(keyLight);

    const rimCrimson = new THREE.PointLight(0xe84142, 16, 22);
    rimCrimson.position.set(-3, -2, 3.5);
    fgScene.add(rimCrimson);

    const rimIce = new THREE.PointLight(0x93c5fd, 10, 22);
    rimIce.position.set(4, 3.5, 2.5);
    fgScene.add(rimIce);

    const sculptureGroup = new THREE.Group();
    sculptureGroup.position.set(compact ? 0 : width < 960 ? 0 : 2.15, 0.05, 0);
    fgScene.add(sculptureGroup);

    // Smooth sculpted TorusKnot — metallic liquid glass with clearcoat
    const knotGeo = new THREE.TorusKnotGeometry(compact ? 0.95 : 1.3, compact ? 0.28 : 0.36, 180, 36, 2, 3);
    const knotMat = new THREE.MeshPhysicalMaterial({
      color: isLight ? 0xf8fafc : 0x161d2d,
      emissive: 0x3b0709,
      emissiveIntensity: isLight ? 0.18 : 0.55,
      metalness: 0.72,
      roughness: 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      reflectivity: 1.0,
    });
    const knotMesh = new THREE.Mesh(knotGeo, knotMat);
    sculptureGroup.add(knotMesh);

    // Subtle thin glowing halo ring behind the sculpture
    const haloGeo = new THREE.TorusGeometry(compact ? 1.55 : 2.1, 0.012, 16, 160);
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0xe84142,
      transparent: true,
      opacity: isLight ? 0.3 : 0.42,
    });
    const haloMesh = new THREE.Mesh(haloGeo, haloMat);
    haloMesh.rotation.x = Math.PI * 0.38;
    sculptureGroup.add(haloMesh);

    // Smooth pointer tracking
    const pointer = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };
    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      pointer.tx = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(rect.width, 1)));
      pointer.ty = Math.max(0, Math.min(1, 1 - (e.clientY - rect.top) / Math.max(rect.height, 1)));
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    const resizeObserver = new ResizeObserver(() => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w > 0 && h > 0) {
        fgCamera.aspect = w / h;
        fgCamera.updateProjectionMatrix();
        renderer.setSize(w, h);
        shaderUniforms.uResolution.value.set(w, h);
        sculptureGroup.position.x = compact ? 0 : w < 960 ? 0 : 2.15;
      }
    });
    resizeObserver.observe(container);

    renderer.autoClear = false;
    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      const t = clock.getElapsedTime();
      const s = prefersReducedMotion ? 0.15 : 1;

      pointer.x += (pointer.tx - pointer.x) * 0.04;
      pointer.y += (pointer.ty - pointer.y) * 0.04;

      shaderUniforms.uTime.value = t * s;
      shaderUniforms.uMouse.value.set(pointer.x, pointer.y);

      const nx = (pointer.x - 0.5) * 2;
      const ny = (pointer.y - 0.5) * 2;

      knotMesh.rotation.x = t * 0.16 * s + ny * 0.25;
      knotMesh.rotation.y = t * 0.22 * s + nx * 0.35;
      knotMesh.position.y = Math.sin(t * 0.9 * s) * 0.1;

      haloMesh.rotation.z = t * 0.12 * s;
      haloMesh.rotation.y = nx * 0.22;

      renderer.clear();
      renderer.render(bgScene, bgCamera);
      renderer.clearDepth();
      renderer.render(fgScene, fgCamera);

      rafId = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      bgGeo.dispose();
      bgMat.dispose();
      knotGeo.dispose();
      knotMat.dispose();
      haloGeo.dispose();
      haloMat.dispose();
      renderer.dispose();
    };
  }, [theme, compact]);

  if (!webglReady) return null;

  return (
    <div
      ref={containerRef}
      className={`w-full h-full select-none ${className}`}
      aria-hidden="true"
    />
  );
}
