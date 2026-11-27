"use client";

import React, { useEffect, useRef, useState } from "react";
import { siteConfig } from "@/config/site";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import {
  PRELOADER_REVEAL_EVENT,
  createPreloaderReveal,
} from "@/lib/animations";

interface PreloaderWindow extends Window {
  __portfolioPreloaderRevealed?: boolean;
}

export function Preloader() {
  const prefersReducedMotion = useReducedMotion();
  const configuredDelay = siteConfig.loader.delaySeconds;

  const shouldRun = configuredDelay > 0 && !prefersReducedMotion;
  const [isVisible, setIsVisible] = useState(shouldRun);
  const [progress, setProgress] = useState(0);

  const primaryCurtainRef = useRef<HTMLDivElement>(null);
  const accentCurtainRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!shouldRun) {
      if (typeof window !== "undefined") {
        (window as PreloaderWindow).__portfolioPreloaderRevealed = true;
      }
      return;
    }

    (window as PreloaderWindow).__portfolioPreloaderRevealed = false;
    document.body.style.overflow = "hidden";

    const totalDurationMs = configuredDelay * 1000;
    const startTime = performance.now();
    let rafId = 0;
    let holdTimer: ReturnType<typeof setTimeout> | null = null;
    let revealTimeline: ReturnType<typeof createPreloaderReveal> = null;
    let isDisposed = false;

    const triggerReveal = () => {
      if (isDisposed) return;

      revealTimeline = createPreloaderReveal({
        primaryCurtain: primaryCurtainRef.current,
        accentCurtain: accentCurtainRef.current,
        content: contentRef.current,
        onRevealStart: () => {
          if (isDisposed) return;
          document.body.style.overflow = "";
          (window as PreloaderWindow).__portfolioPreloaderRevealed = true;
          window.dispatchEvent(new CustomEvent(PRELOADER_REVEAL_EVENT));
        },
        onComplete: () => {
          if (isDisposed) return;
          document.body.style.overflow = "";
          setIsVisible(false);
        },
      });
    };

    const tick = (now: number) => {
      if (isDisposed) return;

      const elapsed = now - startTime;
      const ratio = Math.min(1, elapsed / totalDurationMs);
      // Smooth ease-out progression so the counter glides steadily to 100%
      const easedProgress = (1 - Math.pow(1 - ratio, 2)) * 100;
      setProgress(ratio >= 1 ? 100 : easedProgress);

      if (ratio < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        holdTimer = setTimeout(triggerReveal, 120);
      }
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      isDisposed = true;
      window.cancelAnimationFrame(rafId);
      if (holdTimer !== null) {
        clearTimeout(holdTimer);
      }
      revealTimeline?.kill();
      document.body.style.overflow = "";
    };
  }, [configuredDelay, shouldRun]);

  if (!shouldRun || !isVisible) return null;

  const displayPercent = Math.min(100, Math.round(progress));

  return (
    <div
      role="status"
      aria-label="Loading portfolio"
      className="fixed inset-0 z-50 pointer-events-auto overflow-hidden"
    >
      {/* Trailing accent curtain that follows closely behind the main slide-up reveal */}
      <div
        ref={accentCurtainRef}
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-[#0b1224] via-[#131d3d] to-indigo-950/95 border-b border-cyan-400/30 will-change-transform"
      />

      {/* Primary preloader curtain */}
      <div
        ref={primaryCurtainRef}
        className="relative z-10 w-full h-full flex flex-col items-center justify-center bg-[#070b14] border-b border-indigo-500/30 will-change-transform"
      >
        {/* Background ambient lighting */}
        <div className="absolute w-96 h-96 bg-indigo-600/20 rounded-full blur-[120px] pointer-events-none animate-pulse" />
        <div className="absolute w-72 h-72 bg-cyan-500/15 rounded-full blur-[100px] pointer-events-none" />

        <div
          ref={contentRef}
          className="relative z-10 flex flex-col items-center max-w-sm px-6 text-center will-change-transform"
        >
          {/* Animated Brand Monogram / Orbit */}
          <div className="relative flex items-center justify-center w-24 h-24 mb-8">
            <div className="absolute inset-0 rounded-2xl bg-gradient-to-tr from-indigo-600 to-cyan-500 opacity-20 blur-lg animate-pulse" />
            <div className="relative flex items-center justify-center w-20 h-20 rounded-2xl bg-[#0c1322] border border-indigo-500/30 shadow-2xl">
              <span className="font-heading text-2xl font-bold bg-gradient-to-r from-indigo-400 via-purple-300 to-cyan-300 bg-clip-text text-transparent">
                DM
              </span>
            </div>
            {/* Circular Orbit Indicator */}
            <div
              className="absolute -inset-1 rounded-3xl border border-indigo-500/30 animate-spin"
              style={{ animationDuration: "8s" }}
            />
          </div>

          {/* Title */}
          <h2 className="font-heading text-xl font-semibold text-white tracking-tight mb-2">
            {siteConfig.name}
          </h2>
          <p className="text-xs font-mono uppercase tracking-widest text-indigo-300/80 mb-6">
            Full Stack Developer
          </p>

          {/* Progress Bar */}
          <div className="w-48 h-1 bg-slate-800 rounded-full overflow-hidden mb-3 border border-slate-700/50">
            <div
              className="h-full bg-gradient-to-r from-indigo-500 via-purple-500 to-cyan-400"
              style={{ width: `${displayPercent}%` }}
            />
          </div>

          {/* Percentage Counter */}
          <span className="text-xs font-mono tabular-nums text-slate-400">
            {displayPercent}%
          </span>
        </div>
      </div>
    </div>
  );
}
