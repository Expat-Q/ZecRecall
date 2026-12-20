"use client";

import React, { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import type { DiagnosticResult } from "@/lib/zcash/types";

interface Props {
  result: DiagnosticResult;
}

export function SimpleScanningTimeline({ result }: Props) {
  const prefersReduced = useReducedMotion();
  const [mode, setMode] = useState<"current" | "suggested">("current");

  const restored = result.input.restoredBirthdayHeight;
  const hasRestored =
    typeof restored === "number" && Number.isFinite(restored) && restored > 0;

  const tip = Math.max(result.chainTip.height, restored ?? 0, 1);

  // Focus the horizontal window around the relevant history so visual separation is crystal clear
  const minCandidate = Math.min(
    result.recommendedSafeHeight,
    result.estimatedFirstUseHeight,
    hasRestored ? restored : result.recommendedSafeHeight
  );
  const span = Math.max(tip - minCandidate, 120_000);
  const windowStart = Math.max(0, Math.floor(minCandidate - span * 0.14));
  const windowEnd = tip;
  const windowSpan = Math.max(windowEnd - windowStart, 1);

  const pct = (h: number) =>
    Math.max(0, Math.min(100, ((h - windowStart) / windowSpan) * 100));

  const safePct = pct(result.recommendedSafeHeight);
  const firstUsePct = pct(result.estimatedFirstUseHeight);
  const restoredPct = hasRestored ? pct(Math.min(restored, windowEnd)) : null;

  const activeStartPct =
    mode === "suggested" ? safePct : (restoredPct ?? safePct);
  const skippedLeft = Math.min(safePct, restoredPct ?? safePct);
  const skippedWidth =
    result.skippedRange && restoredPct !== null
      ? Math.max(2, Math.abs(restoredPct - safePct))
      : 0;

  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-sm font-semibold text-zinc-900">
            Scanning coverage timeline
          </h3>
          <p className="mt-0.5 text-xs text-zinc-500">
            Compare what your wallet scanned with the suggested starting point.
          </p>
        </div>

        {/* Interactive Mode Switcher */}
        <div
          className="inline-flex rounded-xl border border-stone-200 bg-[#FAF9F6] p-1 text-xs"
          role="tablist"
          aria-label="Compare scanning range"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === "current"}
            onClick={() => setMode("current")}
            className={`rounded-lg px-3 py-1.5 font-medium transition ${
              mode === "current"
                ? "bg-zinc-900 text-white shadow-sm"
                : "text-zinc-600 hover:text-zinc-900"
            }`}
          >
            Current scanning range
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "suggested"}
            onClick={() => setMode("suggested")}
            className={`rounded-lg px-3 py-1.5 font-medium transition ${
              mode === "suggested"
                ? "bg-[#F4B728] text-zinc-950 font-semibold shadow-sm"
                : "text-zinc-600 hover:text-zinc-900"
            }`}
          >
            Suggested scanning range
          </button>
        </div>
      </div>

      {/* Horizontal Visual Track */}
      <div className="mt-7 mb-2 px-1">
        <div className="relative h-14">
          {/* Base timeline bar */}
          <div className="absolute left-0 right-0 top-5 h-3.5 rounded-full bg-stone-100 border border-stone-200" />

          {/* Potentially skipped history window (visible in Current mode) */}
          {mode === "current" && skippedWidth > 0 && (
            <div
              className="absolute top-5 h-3.5 rounded-l-full bg-amber-200/90 border border-amber-400"
              style={{ left: `${skippedLeft}%`, width: `${skippedWidth}%` }}
            />
          )}

          {/* Active Scanned Range Bar (animates smoothly between Current & Suggested) */}
          <motion.div
            initial={false}
            animate={{
              left: `${activeStartPct}%`,
              width: `${Math.max(2, 100 - activeStartPct)}%`,
            }}
            transition={
              prefersReduced
                ? { duration: 0 }
                : { type: "spring", stiffness: 220, damping: 28 }
            }
            className={`absolute top-5 h-3.5 rounded-full ${
              mode === "suggested" ? "bg-emerald-600" : "bg-zinc-900"
            }`}
          />

          {/* Pin: First Wallet Use */}
          <div
            className="absolute top-3.5 -translate-x-1/2"
            style={{ left: `${firstUsePct}%` }}
          >
            <div className="mx-auto h-6 w-0.5 bg-zinc-700" />
            <div className="mx-auto -mt-4 h-3 w-3 rounded-full border-2 border-white bg-zinc-900 shadow" />
          </div>

          {/* Pin: Restored Start (if provided) */}
          {restoredPct !== null && (
            <div
              className="absolute top-3.5 -translate-x-1/2"
              style={{ left: `${restoredPct}%` }}
            >
              <div className="mx-auto h-6 w-0.5 bg-amber-600" />
              <div className="mx-auto -mt-4 h-3 w-3 rounded-full border-2 border-white bg-amber-500 shadow" />
            </div>
          )}

          {/* Pin: Suggested Safe Start (in Suggested mode) */}
          {mode === "suggested" && (
            <div
              className="absolute top-3.5 -translate-x-1/2"
              style={{ left: `${safePct}%` }}
            >
              <div className="mx-auto h-6 w-0.5 bg-emerald-700" />
              <div className="mx-auto -mt-4 h-3.5 w-3.5 rounded-full border-2 border-white bg-emerald-600 shadow" />
            </div>
          )}
        </div>

        {/* Clean Axis Endpoints */}
        <div className="flex items-center justify-between text-[11px] font-mono text-zinc-400">
          <span>Block {windowStart.toLocaleString()}</span>
          <span>Today · Block {tip.toLocaleString()}</span>
        </div>
      </div>

      {/* Plain-Language Legend Cards */}
      <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3 text-xs">
        <div className="rounded-xl bg-[#FAF9F6] p-3 border border-stone-200/80">
          <div className="flex items-center gap-2 text-zinc-500">
            <span className="h-2.5 w-2.5 rounded-full bg-zinc-900" />
            <span>When you first used your wallet</span>
          </div>
          <p className="mt-1 font-mono font-semibold text-zinc-900">
            {result.input.firstUseDateIso} (~{result.estimatedFirstUseHeight.toLocaleString()})
          </p>
        </div>

        <div className="rounded-xl bg-[#FAF9F6] p-3 border border-stone-200/80">
          <div className="flex items-center gap-2 text-zinc-500">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
            <span>
              {hasRestored
                ? "Where scanning began"
                : "Where scanning began"}
            </span>
          </div>
          <p className="mt-1 font-mono font-semibold text-zinc-900">
            {hasRestored
              ? `Block ${restored.toLocaleString()}`
              : "Not provided"}
          </p>
        </div>

        <div className="rounded-xl bg-[#FAF9F6] p-3 border border-stone-200/80">
          <div className="flex items-center gap-2 text-zinc-500">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
            <span>Suggested starting block</span>
          </div>
          <p className="mt-1 font-mono font-semibold text-emerald-700">
            Block {result.recommendedSafeHeight.toLocaleString()}
          </p>
        </div>
      </div>

      <p className="mt-3 text-[11px] text-zinc-500">
        {mode === "current"
          ? !hasRestored
            ? "No restoration starting block was provided yet. Switch to Suggested scanning range to preview a safe baseline."
            : result.skippedRange
              ? `In your current configuration, roughly ${result.skippedRange.approxDays.toLocaleString()} days of earlier history (~${result.skippedRange.blockCount.toLocaleString()} blocks) sit before your scan start.`
              : "Your current starting block covers your estimated first-use date."
          : `Switching to block ${result.recommendedSafeHeight.toLocaleString()} expands scanning coverage to include a ${result.safetyPaddingDays}-day safety buffer before your first use. This shows scanning coverage only and does not prove unspent balances.`}
      </p>
    </div>
  );
}
