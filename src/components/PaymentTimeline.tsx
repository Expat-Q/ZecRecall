"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import type { PaymentDiagnosticResult } from "@/lib/zcash/payment-diagnostics";

interface Props {
  result: PaymentDiagnosticResult;
  simulatedWalletHeight: number | null;
  onSimulateHeightChange: (h: number | null) => void;
}

export function PaymentTimeline({
  result,
  simulatedWalletHeight,
  onSimulateHeightChange,
}: Props) {
  const prefersReduced = useReducedMotion();

  if (result.txBlockHeight === null || result.walletScannedHeight === null) {
    return null;
  }

  const txH = result.txBlockHeight;
  const walletH = result.walletScannedHeight;
  const tipH = result.chainTipHeight;

  const minVal = Math.min(walletH, txH, tipH);
  const maxVal = Math.max(walletH, txH, tipH);
  const rawSpan = Math.max(maxVal - minVal, 500);
  const startH = Math.max(0, Math.floor(minVal - rawSpan * 0.15));
  const endH = maxVal;
  const span = Math.max(endH - startH, 1);

  const pct = (h: number) =>
    Math.max(2, Math.min(98, ((h - startH) / span) * 100));

  const walletPct = pct(walletH);
  const txPct = pct(txH);
  const tipPct = pct(tipH);

  const hasGap = walletH < txH;
  const gapLeft = Math.min(walletPct, txPct);
  const gapWidth = hasGap ? Math.max(2, txPct - walletPct) : 0;

  const sliderMin = Math.max(0, Math.min(walletH, txH) - 1000);
  const sliderMax = Math.max(tipH, txH + 1000);

  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-zinc-900">
            Payment &amp; scanning timeline
          </h3>
          <p className="mt-0.5 text-xs text-zinc-500">
            Compares your wallet&rsquo;s scanned block, the transaction block,
            and the current network tip.
          </p>
        </div>
        {simulatedWalletHeight !== null && (
          <button
            type="button"
            onClick={() => onSimulateHeightChange(null)}
            className="rounded-full bg-[#F4B728]/25 px-3 py-1 text-[11px] font-medium text-zinc-900 hover:bg-[#F4B728]/40"
          >
            Reset simulation
          </button>
        )}
      </div>

      {/* Horizontal Position Track */}
      <div className="mt-7 mb-2 px-1">
        <div className="relative h-14">
          {/* Base Chain Line */}
          <div className="absolute left-0 right-0 top-5 h-3 rounded-full bg-stone-100 border border-stone-200" />

          {/* Scanned Portion */}
          <motion.div
            initial={false}
            animate={{ width: `${walletPct}%` }}
            transition={
              prefersReduced
                ? { duration: 0 }
                : { type: "spring", stiffness: 240, damping: 28 }
            }
            className="absolute left-0 top-5 h-3 rounded-l-full bg-zinc-900"
          />

          {/* Remaining Scanning Gap (Wallet -> Transaction) */}
          {hasGap && (
            <motion.div
              initial={false}
              animate={{ left: `${gapLeft}%`, width: `${gapWidth}%` }}
              transition={
                prefersReduced
                  ? { duration: 0 }
                  : { type: "spring", stiffness: 240, damping: 28 }
              }
              className="absolute top-5 h-3 bg-amber-300/90 border-y border-amber-500"
            />
          )}

          {/* Marker 1: Wallet Scanned Height */}
          <motion.div
            initial={false}
            animate={{ left: `${walletPct}%` }}
            transition={
              prefersReduced
                ? { duration: 0 }
                : { type: "spring", stiffness: 240, damping: 28 }
            }
            className="absolute top-3 -translate-x-1/2"
          >
            <div className="mx-auto h-7 w-0.5 bg-zinc-900" />
            <div className="mx-auto -mt-5 h-3.5 w-3.5 rounded-full border-2 border-white bg-zinc-900 shadow" />
          </motion.div>

          {/* Marker 2: Transaction Inclusion Block */}
          <div
            className="absolute top-3 -translate-x-1/2"
            style={{ left: `${txPct}%` }}
          >
            <div className="mx-auto h-7 w-0.5 bg-[#D99B00]" />
            <div className="mx-auto -mt-5 h-4 w-4 rounded-full border-2 border-white bg-[#F4B728] shadow" />
          </div>

          {/* Marker 3: Current Network Tip */}
          <div
            className="absolute top-3 -translate-x-1/2"
            style={{ left: `${tipPct}%` }}
          >
            <div className="mx-auto h-7 w-0.5 bg-emerald-700" />
            <div className="mx-auto -mt-5 h-3.5 w-3.5 rounded-full border-2 border-white bg-emerald-600 shadow" />
          </div>
        </div>

        <div className="flex items-center justify-between font-mono text-[11px] text-zinc-400">
          <span>Block {startH.toLocaleString()}</span>
          <span>Network tip · {tipH.toLocaleString()}</span>
        </div>
      </div>

      {/* Three Clear Position Cards */}
      <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3 text-xs">
        <div className="rounded-xl border border-stone-200/80 bg-[#FAF9F6] p-3">
          <div className="flex items-center gap-2 text-zinc-500">
            <span className="h-2.5 w-2.5 rounded-full bg-zinc-900" />
            <span>1. Wallet scanned</span>
          </div>
          <p className="mt-1 font-mono font-semibold text-zinc-900">
            Block {walletH.toLocaleString()}
          </p>
        </div>

        <div className="rounded-xl border border-stone-200/80 bg-[#FAF9F6] p-3">
          <div className="flex items-center gap-2 text-zinc-500">
            <span className="h-2.5 w-2.5 rounded-full bg-[#F4B728]" />
            <span>2. Transaction block</span>
          </div>
          <p className="mt-1 font-mono font-semibold text-zinc-900">
            Block {txH.toLocaleString()}
          </p>
        </div>

        <div className="rounded-xl border border-stone-200/80 bg-[#FAF9F6] p-3">
          <div className="flex items-center gap-2 text-zinc-500">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
            <span>3. Network tip</span>
          </div>
          <p className="mt-1 font-mono font-semibold text-emerald-700">
            Block {tipH.toLocaleString()}
          </p>
        </div>
      </div>

      {/* Interactive Simulation Control (Signature Demo Moment) */}
      <div className="mt-5 rounded-xl border border-stone-200 bg-[#FAF9F6] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-medium text-zinc-800">
            Simulate wallet catching up{" "}
            <span className="font-normal text-zinc-500">
              (interactive simulation — does not sync your wallet)
            </span>
          </span>
          <span className="font-mono font-semibold text-zinc-900">
            {walletH.toLocaleString()}
          </span>
        </div>
        <input
          type="range"
          min={sliderMin}
          max={sliderMax}
          step={100}
          value={walletH}
          onChange={(e) => onSimulateHeightChange(Number(e.target.value))}
          className="mt-2.5 w-full accent-zinc-900"
          aria-label="Simulate wallet scanned block height"
        />
        <p className="mt-1.5 text-[11px] text-zinc-500">
          Drag right past block {txH.toLocaleString()} to see how the diagnostic
          engine re-evaluates the situation once a scanning delay is ruled out.
        </p>
      </div>
    </div>
  );
}
