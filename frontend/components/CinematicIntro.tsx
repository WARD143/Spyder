'use client';

import React, { useEffect, useState, useRef, useMemo } from 'react';
import { usePathname } from 'next/navigation';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import gsap from 'gsap';

// Module-level flags to track initial hard load / refresh state across SPA navigations
let isHardLoadEvaluated = false;
let isHardLoadOnHome = false;

// ─── Audio Synthesis ─────────────────────────────────────────────────────────
function playBeep(ctx: AudioContext, freq = 1000, duration = 0.06, vol = 0.08) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'square';
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  gain.gain.setValueAtTime(vol, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(ctx.currentTime);
  osc.stop(ctx.currentTime + duration);
}

function playImpact(ctx: AudioContext) {
  const bufLen = ctx.sampleRate * 0.5;
  const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < bufLen; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufLen, 3);
  const source = ctx.createBufferSource();
  source.buffer = buf;
  const filt = ctx.createBiquadFilter();
  filt.type = 'lowpass';
  filt.frequency.value = 180;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(1.2, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.5);
  source.connect(filt);
  filt.connect(gain);
  gain.connect(ctx.destination);
  source.start();
}

function playWhoosh(ctx: AudioContext) {
  const bufLen = ctx.sampleRate * 1.5;
  const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < bufLen; i++) data[i] = Math.random() * 2 - 1;
  const source = ctx.createBufferSource();
  source.buffer = buf;
  const filt = ctx.createBiquadFilter();
  filt.type = 'bandpass';
  filt.frequency.setValueAtTime(200, ctx.currentTime);
  filt.frequency.linearRampToValueAtTime(4000, ctx.currentTime + 1);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.001, ctx.currentTime);
  gain.gain.linearRampToValueAtTime(0.3, ctx.currentTime + 0.3);
  gain.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 1.2);
  source.connect(filt);
  filt.connect(gain);
  gain.connect(ctx.destination);
  source.start();
}

// ─── 3D Particle System ───────────────────────────────────────────────────────
const PARTICLE_COUNT = 5000;

const ParticleField = ({ stage, onExploded }: { stage: number; onExploded: () => void }) => {
  const ref = useRef<THREE.Points>(null);
  const { camera } = useThree();
  const gsapState = useRef({ collapse: 0, explode: 0, time: 0 });

  const { startPos, targetPos, colorsArr } = useMemo(() => {
    const startPos = new Float32Array(PARTICLE_COUNT * 3);
    const targetPos = new Float32Array(PARTICLE_COUNT * 3);
    const colorsArr = new Float32Array(PARTICLE_COUNT * 3);
    const cA = new THREE.Color('#00D4FF');
    const cB = new THREE.Color('#7B2FFF');
    const cC = new THREE.Color('#FF4FD8');

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const phi = Math.acos(2 * Math.random() - 1);
      const theta = Math.random() * Math.PI * 2;
      const r = 15 + Math.random() * 15;
      startPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      startPos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      startPos[i * 3 + 2] = r * Math.cos(phi);

      const t = (i / PARTICLE_COUNT) * Math.PI * 2;
      const p = 3, q = 2;
      const tr = 0.5 * (2 + Math.cos(q * t));
      targetPos[i * 3] = tr * Math.cos(p * t) * (3 + Math.random() * 0.5);
      targetPos[i * 3 + 1] = tr * Math.sin(p * t) * (3 + Math.random() * 0.5);
      targetPos[i * 3 + 2] = -Math.sin(q * t) * (3 + Math.random() * 0.5);

      const pick = Math.random();
      const c = pick < 0.4 ? cA : pick < 0.7 ? cB : cC;
      colorsArr[i * 3] = c.r;
      colorsArr[i * 3 + 1] = c.g;
      colorsArr[i * 3 + 2] = c.b;
    }
    return { startPos, targetPos, colorsArr };
  }, []);

  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(startPos.slice(), 3));
    g.setAttribute('color', new THREE.BufferAttribute(colorsArr, 3));
    return g;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (stage === 4) {
      gsap.to(gsapState.current, { collapse: 1, duration: 2.5, ease: 'power3.inOut' });
    }
    if (stage === 5) {
      gsap.to(gsapState.current, {
        explode: 1, duration: 1.2, ease: 'expo.in',
        onComplete: onExploded,
      });
      gsap.to(camera.position, { z: 5, duration: 1.2, ease: 'expo.in' });
    }
  }, [stage, camera, onExploded]);

  useFrame((_, delta) => {
    if (!ref.current) return;
    gsapState.current.time += delta;
    const posAttr = ref.current.geometry.attributes.position;
    const arr = posAttr.array as Float32Array;
    const { collapse, explode, time } = gsapState.current;

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const i3 = i * 3;
      if (explode > 0) {
        arr[i3] += arr[i3] * explode * delta * 6;
        arr[i3 + 1] += arr[i3 + 1] * explode * delta * 6;
        arr[i3 + 2] += (5 + arr[i3 + 2] * explode) * delta * 20;
      } else {
        const sx = startPos[i3], sy = startPos[i3 + 1], sz = startPos[i3 + 2];
        const tx = targetPos[i3], ty = targetPos[i3 + 1], tz = targetPos[i3 + 2];
        const noise = Math.sin(time * 0.8 + i * 0.01) * 0.15 * (1 - collapse);
        arr[i3] = THREE.MathUtils.lerp(sx + noise, tx, collapse);
        arr[i3 + 1] = THREE.MathUtils.lerp(sy + noise, ty, collapse);
        arr[i3 + 2] = THREE.MathUtils.lerp(sz, tz, collapse);
        if (collapse > 0.85) {
          const angle = time * 0.15;
          const x = arr[i3], z = arr[i3 + 2];
          arr[i3] = x * Math.cos(angle) + z * Math.sin(angle);
          arr[i3 + 2] = -x * Math.sin(angle) + z * Math.cos(angle);
        }
      }
    }
    posAttr.needsUpdate = true;
  });

  return (
    <points ref={ref} geometry={geo}>
      <pointsMaterial
        size={0.06}
        vertexColors
        transparent
        opacity={0.9}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        sizeAttenuation
      />
    </points>
  );
};

// ─── Main Intro Component ─────────────────────────────────────────────────────
const BOOT_LINES = [
  '> BOOT SEQUENCE INITIATED',
  '> Loading Aether Registry v2.0 ...',
  '> Connecting AI Provider Network ...',
  '> Connecting AI Agent Registry ...',
  '> Initializing Algorand Blockchain ...',
  '> Verifying Smart Contracts ...',
  '> Loading x402 Payment Protocol ...',
  '> Establishing Encrypted Channels ...',
  '> Synchronizing Distributed Ledger ...',
  '> All Systems Operational. Welcome.',
];

export default function CinematicIntro() {
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);
  const [shouldPlay, setShouldPlay] = useState(false);
  const [scene, setScene] = useState<0 | 1 | 2 | 3 | 4 | 5 | 6>(0);
  const [visibleLogs, setVisibleLogs] = useState<string[]>([]);
  const [fadingOut, setFadingOut] = useState(false);
  const audioCtx = useRef<AudioContext | null>(null);

  // Mount detection for client rendering & hydration safety
  useEffect(() => {
    setMounted(true);
  }, []);

  // Evaluate Navigation Timing API & trigger intro ONLY on initial hard load / refresh at '/'
  useEffect(() => {
    if (!mounted) return;

    if (!isHardLoadEvaluated) {
      isHardLoadEvaluated = true;

      let isHardNavigation = false;
      if (typeof window !== 'undefined' && window.performance) {
        const navEntries = performance.getEntriesByType('navigation');
        if (navEntries.length > 0) {
          const navTiming = navEntries[0] as PerformanceNavigationTiming;
          // Play ONLY on "navigate" (direct open) or "reload" (F5/Ctrl+R). Skip "back_forward".
          if (navTiming.type === 'navigate' || navTiming.type === 'reload') {
            isHardNavigation = true;
          }
        } else {
          isHardNavigation = true;
        }
      } else {
        isHardNavigation = true;
      }

      if (isHardNavigation && pathname === '/') {
        isHardLoadOnHome = true;
      } else {
        isHardLoadOnHome = false;
      }
    }

    // Play intro ONLY if hard navigation occurred directly on '/' and hasn't finished yet
    if (isHardLoadOnHome && pathname === '/') {
      setFadingOut(false);
      setVisibleLogs([]);
      setScene(1);
      setShouldPlay(true);

      try {
        if (!audioCtx.current) {
          audioCtx.current = new (window.AudioContext ||
            (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
        }
      } catch { /* ignore */ }
    } else {
      // Skip intro on all SPA client-side route transitions and non-home routes
      setShouldPlay(false);
      setFadingOut(false);
      setScene(0);
      setVisibleLogs([]);
    }
  }, [pathname, mounted]);

  // Scene transitions
  useEffect(() => {
    if (!shouldPlay) return;

    if (scene === 1) {
      const t = setTimeout(() => setScene(2), 2200);
      return () => clearTimeout(t);
    }
    if (scene === 2) {
      let idx = 0;
      const tick = setInterval(() => {
        if (idx < BOOT_LINES.length) {
          const line = BOOT_LINES[idx];
          setVisibleLogs(p => [...p, line]);
          idx++;
          if (audioCtx.current) {
            try { playBeep(audioCtx.current, 900 + Math.random() * 600); } catch { /* */ }
          }
        } else {
          clearInterval(tick);
          setTimeout(() => setScene(3), 800);
        }
      }, 180);
      return () => clearInterval(tick);
    }
    if (scene === 3) {
      const t = setTimeout(() => setScene(4), 1500);
      return () => clearTimeout(t);
    }
    if (scene === 4) {
      const t = setTimeout(() => {
        if (audioCtx.current) {
          try { playImpact(audioCtx.current); } catch { /* */ }
        }
        setScene(5);
      }, 3200);
      return () => clearTimeout(t);
    }
  }, [scene, shouldPlay]);

  const handleExploded = () => {
    if (audioCtx.current) {
      try { playWhoosh(audioCtx.current); } catch { /* */ }
    }
    setFadingOut(true);
    setTimeout(() => {
      setShouldPlay(false);
      // Mark hard load on home as completed so SPA route transitions to '/' won't replay it
      isHardLoadOnHome = false;
    }, 1200);
  };

  // Don't render anything until mounted and valid trigger
  if (!mounted || !shouldPlay) return null;

  return (
    <div
      className="fixed inset-0 z-[9999] bg-black overflow-hidden select-none"
      style={{
        opacity: fadingOut ? 0 : 1,
        transition: fadingOut ? 'opacity 1.2s ease-in-out' : 'none',
        pointerEvents: fadingOut ? 'none' : 'all',
      }}
    >
      {/* ── Scene 1: INITIALIZING ── */}
      {scene === 1 && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-6">
          <div
            className="text-[#00D4FF] font-mono text-3xl md:text-5xl font-bold tracking-[0.4em]"
            style={{ textShadow: '0 0 30px rgba(0,212,255,0.8), 0 0 60px rgba(0,212,255,0.4)', animation: 'blink-cursor 1s step-end infinite' }}
          >
            INITIALIZING<span style={{ opacity: 0, animation: 'blink-cursor 0.8s step-end infinite' }}>_</span>
          </div>
          <div className="text-[#7B2FFF] font-mono text-sm tracking-widest opacity-60">
            AETHER REGISTRY v2.0 — AI Agent Commerce Platform
          </div>
          <div className="mt-8 w-64 h-0.5 bg-gray-800 relative overflow-hidden rounded-full">
            <div className="absolute inset-0 bg-gradient-to-r from-[#00D4FF] to-[#7B2FFF] rounded-full" style={{ animation: 'loading-bar 2s ease-out forwards' }} />
          </div>
        </div>
      )}

      {/* ── Scene 2: Boot Logs ── */}
      {scene === 2 && (
        <div className="absolute inset-0 flex flex-col justify-center px-10 md:px-24 py-20">
          <div className="text-[#7B2FFF] font-mono text-xs tracking-widest mb-6 uppercase">
            System Boot — Aether OS
          </div>
          {visibleLogs.map((line, i) => (
            <div
              key={i}
              className="font-mono text-sm md:text-base mb-2 flex items-center gap-3"
              style={{ color: i === visibleLogs.length - 1 ? '#00D4FF' : '#4DFFA4', textShadow: '0 0 8px currentColor', opacity: i === visibleLogs.length - 1 ? 1 : 0.7 }}
            >
              <span style={{ color: '#4DFFA4' }}>✓</span>
              <span>{line}</span>
              {i === visibleLogs.length - 1 && (
                <span className="inline-block w-2 h-4 bg-[#00D4FF] ml-1" style={{ animation: 'blink-cursor 0.7s step-end infinite' }} />
              )}
            </div>
          ))}
        </div>
      )}

      {/* ── Scenes 3-5: 3D Particle System ── */}
      {(scene === 3 || scene === 4 || scene === 5) && (
        <div className="absolute inset-0">
          <Canvas
            camera={{ position: [0, 0, 20], fov: 55 }}
            gl={{ antialias: true, alpha: false }}
            style={{ background: 'black' }}
          >
            <ParticleField stage={scene} onExploded={handleExploded} />
          </Canvas>

          {/* Logo text shown during Scene 4 */}
          {scene === 4 && (
            <div
              className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none"
              style={{ animation: 'logo-fade-in 1.5s ease-out 1s both' }}
            >
              <div
                className="font-bold tracking-[0.35em] text-4xl md:text-6xl lg:text-7xl text-transparent"
                style={{
                  backgroundImage: 'linear-gradient(135deg, #00D4FF 0%, #7B2FFF 50%, #FF4FD8 100%)',
                  WebkitBackgroundClip: 'text',
                  backgroundClip: 'text',
                  filter: 'drop-shadow(0 0 30px rgba(123,47,255,0.9)) drop-shadow(0 0 60px rgba(0,212,255,0.5))',
                  fontFamily: 'monospace',
                }}
              >
                AETHER REGISTRY
              </div>
              <div
                className="mt-3 text-xs md:text-sm tracking-[0.6em] font-mono"
                style={{ color: '#7B2FFF', textShadow: '0 0 20px rgba(123,47,255,0.8)' }}
              >
                AI AGENT COMMERCE PLATFORM
              </div>
            </div>
          )}
        </div>
      )}

      {/* Global CSS keyframes injected via style tag */}
      <style>{`
        @keyframes blink-cursor {
          0%, 100% { opacity: 1; }
          50% { opacity: 0; }
        }
        @keyframes loading-bar {
          from { width: 0%; }
          to { width: 100%; }
        }
        @keyframes logo-fade-in {
          from { opacity: 0; transform: scale(0.92); }
          to { opacity: 1; transform: scale(1); }
        }
      `}</style>
    </div>
  );
}
