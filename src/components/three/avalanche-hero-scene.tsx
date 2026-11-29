"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { useTheme } from "@/components/providers/app-providers";

interface AvalancheHeroSceneProps {
  className?: string;
  compact?: boolean;
  fullPage?: boolean;
}

const GLOBE_VERTEX_SHADER = `
  attribute float aSize;
  attribute float aPhase;
  attribute float aAccent;
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uReduced;
  varying float vAlpha;
  varying float vAccent;

  void main() {
    vec3 pos = position;

    // Subtle organic harmonic breathing wave across the sphere
    float wave = sin(pos.y * 2.4 + uTime * 1.15 * uReduced + aPhase) * 0.035
               + cos(pos.x * 2.0 - uTime * 0.85 * uReduced + aPhase) * 0.025;
    pos += normalize(pos) * wave;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    // Depth-based Fresnel fade: crisp in front, softly translucent on back hemisphere
    float depthFade = smoothstep(-2.4, 2.2, (modelMatrix * vec4(pos, 1.0)).z);
    vAlpha = mix(0.18, 0.95, depthFade);
    vAccent = aAccent;

    float twinkle = 0.85 + 0.15 * sin(uTime * 2.2 * uReduced + aPhase * 3.0);
    gl_PointSize = aSize * twinkle * uPixelRatio * (18.0 / max(-mvPosition.z, 1.0));
  }
`;

const GLOBE_FRAGMENT_SHADER = `
  precision highp float;
  uniform vec3 uBaseColor;
  uniform vec3 uAccentColor;
  varying float vAlpha;
  varying float vAccent;

  void main() {
    vec2 center = gl_PointCoord - vec2(0.5);
    float dist = length(center);
    if (dist > 0.5) discard;

    // Smooth radial anti-aliased glowing dot
    float core = smoothstep(0.5, 0.08, dist);
    vec3 color = mix(uBaseColor, uAccentColor, vAccent);
    gl_FragColor = vec4(color, core * vAlpha);
  }
`;

const PULSE_VERTEX_SHADER = `
  attribute float aProgress;
  uniform float uTime;
  uniform float uOffset;
  uniform float uSpeed;
  varying float vIntensity;

  void main() {
    float head = fract(uTime * uSpeed + uOffset);
    float dist = head - aProgress;
    if (dist < 0.0) dist += 1.0;

    // Crisp bright comet head with silky fading tail
    float tail = smoothstep(0.32, 0.0, dist);
    vIntensity = tail;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const PULSE_FRAGMENT_SHADER = `
  precision highp float;
  uniform vec3 uLineColor;
  uniform vec3 uPulseColor;
  uniform float uBaseOpacity;
  varying float vIntensity;

  void main() {
    vec3 col = mix(uLineColor, uPulseColor, vIntensity);
    float alpha = max(uBaseOpacity, vIntensity * 0.92);
    gl_FragColor = vec4(col, alpha);
  }
`;

function fibonacciSpherePoints(count: number, radius: number) {
  const positions = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phases = new Float32Array(count);
  const accents = new Float32Array(count);

  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  for (let i = 0; i < count; i++) {
    const y = 1 - (i / (count - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * i;

    const x = Math.cos(theta) * r;
    const z = Math.sin(theta) * r;

    positions[i * 3] = x * radius;
    positions[i * 3 + 1] = y * radius;
    positions[i * 3 + 2] = z * radius;

    // Deterministic clusters of Avalanche crimson nodes across the globe
    const cluster = Math.sin(x * 3.8) * Math.cos(y * 3.4) * Math.sin(z * 3.6);
    const isAccent = cluster > 0.36 ? 1.0 : 0.0;

    accents[i] = isAccent;
    sizes[i] = isAccent > 0.5 ? 2.55 : 1.55 + (i % 3) * 0.28;
    phases[i] = (i * 0.137) % (Math.PI * 2);
  }

  return { positions, sizes, phases, accents };
}

function latLonToVec3(latDeg: number, lonDeg: number, radius: number): THREE.Vector3 {
  const phi = (90 - latDeg) * (Math.PI / 180);
  const theta = (lonDeg + 180) * (Math.PI / 180);
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
}

const ARC_PAIRS: Array<[[number, number], [number, number]]> = [
  [[40.7, -74.0], [51.5, -0.1]],    // New York -> London
  [[51.5, -0.1], [47.3, 8.5]],      // London -> Zurich
  [[47.3, 8.5], [1.35, 103.8]],     // Zurich -> Singapore
  [[1.35, 103.8], [35.6, 139.7]],   // Singapore -> Tokyo
  [[37.7, -122.4], [35.6, 139.7]],  // SF -> Tokyo
  [[37.7, -122.4], [40.7, -74.0]],  // SF -> NYC
  [[25.2, 55.3], [1.35, 103.8]],    // Dubai -> Singapore
  [[25.2, 55.3], [51.5, -0.1]],     // Dubai -> London
  [[-23.5, -46.6], [40.7, -74.0]],  // Sao Paulo -> NYC
  [[37.5, 127.0], [-33.8, 151.2]],  // Seoul -> Sydney
  [[52.5, 13.4], [25.2, 55.3]],     // Berlin -> Dubai
  [[19.0, 72.8], [37.5, 127.0]],    // Mumbai -> Seoul
];

export function AvalancheHeroScene({
  className = "",
  compact = false,
  fullPage = false,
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
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    renderer.setSize(width, height);
    renderer.setPixelRatio(dpr);
    renderer.setClearColor(0x000000, 0);
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, width / Math.max(height, 1), 0.1, 100);
    camera.position.set(0, 0.25, compact ? 6.4 : 7.0);

    const globeGroup = new THREE.Group();
    const radius = fullPage ? 2.65 : compact ? 1.55 : 2.25;
    globeGroup.position.set(
      fullPage ? (width < 960 ? 0 : 1.75) : compact ? 0 : width < 960 ? 0 : 1.95,
      fullPage ? -0.1 : compact ? -0.1 : -0.05,
      0
    );
    globeGroup.rotation.z = -0.18;
    scene.add(globeGroup);

    // 1. Subtle Inner Atmospheric Rim Sphere (gives glassy depth)
    const innerGeo = new THREE.SphereGeometry(radius * 0.975, 48, 48);
    const innerMat = new THREE.MeshBasicMaterial({
      color: isLight ? 0xe2e8f0 : 0x0b1120,
      transparent: true,
      opacity: isLight ? 0.22 : 0.45,
      depthWrite: false,
    });
    const innerSphere = new THREE.Mesh(innerGeo, innerMat);
    globeGroup.add(innerSphere);

    // 2. High-Density Fibonacci GLSL Particle Globe (3,600+ crisp glowing dots)
    const pointCount = compact ? 1600 : 3600;
    const { positions, sizes, phases, accents } = fibonacciSpherePoints(pointCount, radius);
    const globeGeo = new THREE.BufferGeometry();
    globeGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    globeGeo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
    globeGeo.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
    globeGeo.setAttribute("aAccent", new THREE.BufferAttribute(accents, 1));

    const globeUniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: dpr },
      uReduced: { value: prefersReducedMotion ? 0.15 : 1.0 },
      uBaseColor: { value: new THREE.Color(isLight ? 0x334155 : 0xcbd5e1) },
      uAccentColor: { value: new THREE.Color(0xe84142) },
    };

    const globeMat = new THREE.ShaderMaterial({
      vertexShader: GLOBE_VERTEX_SHADER,
      fragmentShader: GLOBE_FRAGMENT_SHADER,
      uniforms: globeUniforms,
      transparent: true,
      depthWrite: false,
      blending: isLight ? THREE.NormalBlending : THREE.AdditiveBlending,
    });

    const globePoints = new THREE.Points(globeGeo, globeMat);
    globeGroup.add(globePoints);

    // 3. Sweeping 3D Curved Network Arcs with Traveling Crimson Light Pulses
    const arcGeometries: THREE.BufferGeometry[] = [];
    const arcMaterials: THREE.ShaderMaterial[] = [];

    const activeArcs = compact ? ARC_PAIRS.slice(0, 6) : ARC_PAIRS;
    activeArcs.forEach(([from, to], idx) => {
      const start = latLonToVec3(from[0], from[1], radius);
      const end = latLonToVec3(to[0], to[1], radius);
      const mid = start.clone().add(end).multiplyScalar(0.5);
      const dist = start.distanceTo(end);
      mid.normalize().multiplyScalar(radius + Math.min(dist * 0.28, radius * 0.45));

      const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
      const segments = 56;
      const pts = curve.getPoints(segments);
      const geo = new THREE.BufferGeometry().setFromPoints(pts);

      const progress = new Float32Array(pts.length);
      for (let j = 0; j < pts.length; j++) {
        progress[j] = j / (pts.length - 1);
      }
      geo.setAttribute("aProgress", new THREE.BufferAttribute(progress, 1));

      const mat = new THREE.ShaderMaterial({
        vertexShader: PULSE_VERTEX_SHADER,
        fragmentShader: PULSE_FRAGMENT_SHADER,
        uniforms: {
          uTime: { value: 0 },
          uOffset: { value: (idx * 0.27) % 1 },
          uSpeed: { value: 0.22 + (idx % 4) * 0.04 },
          uLineColor: { value: new THREE.Color(isLight ? 0x94a3b8 : 0x475569) },
          uPulseColor: { value: new THREE.Color(0xe84142) },
          uBaseOpacity: { value: isLight ? 0.22 : 0.18 },
        },
        transparent: true,
        depthWrite: false,
        blending: isLight ? THREE.NormalBlending : THREE.AdditiveBlending,
      });

      const line = new THREE.Line(geo, mat);
      globeGroup.add(line);
      arcGeometries.push(geo);
      arcMaterials.push(mat);
    });

    // 4. Delicate Equator & Meridian Halo Rings
    const ringGeo = new THREE.TorusGeometry(radius * 1.18, 0.005, 8, 140);
    const ringMat = new THREE.MeshBasicMaterial({
      color: isLight ? 0x94a3b8 : 0x64748b,
      transparent: true,
      opacity: isLight ? 0.22 : 0.2,
    });
    const haloRing = new THREE.Mesh(ringGeo, ringMat);
    haloRing.rotation.x = Math.PI * 0.46;
    globeGroup.add(haloRing);

    // Pointer-driven smooth orbit
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      pointer.tx = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1));
      pointer.ty = Math.max(-1, Math.min(1, -(((e.clientY - rect.top) / Math.max(rect.height, 1)) * 2 - 1)));
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    const resizeObserver = new ResizeObserver(() => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w > 0 && h > 0) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        globeGroup.position.x = fullPage
          ? w < 960
            ? 0
            : 1.75
          : compact
            ? 0
            : w < 960
              ? 0
              : 1.95;
      }
    });
    resizeObserver.observe(container);

    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      const t = clock.getElapsedTime();
      const s = prefersReducedMotion ? 0.15 : 1;
      const scrollRatio = fullPage
        ? Math.min(window.scrollY / Math.max(window.innerHeight, 1), 3)
        : 0;

      pointer.x += (pointer.tx - pointer.x) * 0.04;
      pointer.y += (pointer.ty - pointer.y) * 0.04;

      globeUniforms.uTime.value = t;
      for (const m of arcMaterials) {
        m.uniforms.uTime.value = t * s;
      }

      globeGroup.rotation.y = t * 0.12 * s + pointer.x * 0.42 + scrollRatio * 0.35;
      globeGroup.rotation.x = 0.22 - pointer.y * 0.22 + scrollRatio * 0.12;
      haloRing.rotation.z = t * 0.06 * s;

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      window.removeEventListener("pointermove", onPointerMove);

      innerGeo.dispose();
      innerMat.dispose();
      globeGeo.dispose();
      globeMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      arcGeometries.forEach((g) => g.dispose());
      arcMaterials.forEach((m) => m.dispose());
      renderer.dispose();
    };
  }, [theme, compact, fullPage]);

  if (!webglReady) return null;

  return (
    <div
      ref={containerRef}
      className={`w-full h-full select-none ${className}`}
      aria-hidden="true"
    />
  );
}
