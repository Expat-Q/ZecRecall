"use client";

import React from "react";
import { getAnchors } from "@/lib/zcash/checkpoints";
import type { DiagnosticResult } from "@/lib/zcash/types";

interface Props {
  result: DiagnosticResult;
}

export function ScanningTimelineSvg({ result }: Props) {
  const anchors = getAnchors(result.network);
  const maxHeight = Math.max(
    result.chainTip.height,
    result.input.restoredBirthdayHeight ?? 0,
    1
  );

  const width = 920;
  const height = 246;
  const padL = 44;
  const padR = 44;
  const trackW = width - padL - padR;
  const trackY = 112;

  const xOf = (block: number) =>
    padL + Math.max(0, Math.min(1, block / maxHeight)) * trackW;

  const safeX = xOf(result.recommendedSafeHeight);
  const estX = xOf(result.estimatedFirstUseHeight);
  const restored = result.input.restoredBirthdayHeight;
  const restoredX =
    typeof restored === "number" && Number.isFinite(restored)
      ? xOf(Math.min(restored, maxHeight))
      : null;

  // Era background bands
  const blossom = anchors.find((a) => a.id === "blossom")?.height ?? 653_600;
  const nu7 = anchors.find((a) => a.id === "nu7")?.height ?? 3_543_405;
  const xBlossom = xOf(blossom);
  const xNu7 = xOf(nu7);

  // Selected major milestone labels that won't overlap
  const visibleMilestones = anchors.filter((a) =>
    ["genesis", "sapling", "blossom", "nu5", "nu6", "nu7"].includes(a.id)
  );

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
            Blockchain Scanning-Range Timeline ({result.network.toUpperCase()})
          </h2>
          <p className="text-xs text-slate-600">
            Visualizes Zcash block-time eras (150s → 75s → 25s), your configured scan start, and any potentially skipped blocks.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="inline-flex items-center gap-1.5 text-slate-700">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
            Safe Rescan ({result.recommendedSafeHeight.toLocaleString()})
          </span>
          {result.skippedRange && (
            <span className="inline-flex items-center gap-1.5 text-amber-800 font-medium">
              <span className="h-2.5 w-2.5 rounded-sm bg-amber-500" />
              Skipped Window (~{result.skippedRange.blockCount.toLocaleString()} blks)
            </span>
          )}
          <span className="inline-flex items-center gap-1.5 text-slate-700">
            <span className="h-2.5 w-2.5 rounded-full bg-blue-600" />
            Scanned Range
          </span>
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full min-w-[640px] h-auto"
          role="img"
          aria-label="Zcash blockchain scanning range timeline"
        >
          {/* Era Bands */}
          <rect
            x={padL}
            y={trackY - 18}
            width={Math.max(0, xBlossom - padL)}
            height={36}
            rx={6}
            fill="#F1F5F9"
          />
          <rect
            x={xBlossom}
            y={trackY - 18}
            width={Math.max(0, xNu7 - xBlossom)}
            height={36}
            fill="#EFF6FF"
          />
          <rect
            x={xNu7}
            y={trackY - 18}
            width={Math.max(0, padL + trackW - xNu7)}
            height={36}
            rx={6}
            fill="#ECFDF5"
          />

          {/* Era Labels */}
          <text x={(padL + xBlossom) / 2} y={trackY - 26} textAnchor="middle" className="fill-slate-500 text-[10px] font-medium">
            150s Era
          </text>
          <text x={(xBlossom + xNu7) / 2} y={trackY - 26} textAnchor="middle" className="fill-blue-700 text-[10px] font-medium">
            75s Era (Blossom → NU7)
          </text>
          <text x={Math.min(width - 55, (xNu7 + padL + trackW) / 2)} y={trackY - 26} textAnchor="middle" className="fill-emerald-700 text-[10px] font-semibold">
            25s Era
          </text>

          {/* Base Chain Track */}
          <line
            x1={padL}
            y1={trackY}
            x2={padL + trackW}
            y2={trackY}
            stroke="#CBD5E1"
            strokeWidth={8}
            strokeLinecap="round"
          />

          {/* Scanned Range (restored -> tip, or safe -> tip if restored unset) */}
          <line
            x1={restoredX ?? safeX}
            y1={trackY}
            x2={padL + trackW}
            y2={trackY}
            stroke="#2563EB"
            strokeWidth={8}
            strokeLinecap="round"
          />

          {/* Potentially Skipped Block Range */}
          {result.skippedRange && restoredX !== null && (
            <>
              <rect
                x={Math.min(safeX, restoredX)}
                y={trackY - 12}
                width={Math.max(6, Math.abs(restoredX - safeX))}
                height={24}
                rx={4}
                fill="#F59E0B"
                fillOpacity={0.28}
                stroke="#D97706"
                strokeWidth={2}
              />
              <line
                x1={safeX}
                y1={trackY}
                x2={restoredX}
                y2={trackY}
                stroke="#D97706"
                strokeWidth={6}
                strokeDasharray="6 4"
              />
            </>
          )}

          {/* Consensus Upgrade Ticks */}
          {visibleMilestones.map((m) => {
            const mx = xOf(m.height);
            return (
              <g key={m.id}>
                <line
                  x1={mx}
                  y1={trackY + 14}
                  x2={mx}
                  y2={trackY + 26}
                  stroke="#94A3B8"
                  strokeWidth={1.5}
                />
                <text
                  x={mx}
                  y={trackY + 40}
                  textAnchor="middle"
                  className="fill-slate-600 text-[10px] font-medium"
                >
                  {m.shortLabel}
                </text>
                <text
                  x={mx}
                  y={trackY + 53}
                  textAnchor="middle"
                  className="fill-slate-400 text-[9px] font-mono"
                >
                  {(m.height / 1_000_000).toFixed(2)}M
                </text>
              </g>
            );
          })}

          {/* Marker: Recommended Safe Rescan Height */}
          <g>
            <line
              x1={safeX}
              y1={trackY - 46}
              x2={safeX}
              y2={trackY + 12}
              stroke="#059669"
              strokeWidth={2}
            />
            <circle cx={safeX} cy={trackY} r={6} fill="#059669" stroke="#FFFFFF" strokeWidth={2} />
            <rect
              x={Math.max(8, Math.min(width - 170, safeX - 78))}
              y={14}
              width={156}
              height={34}
              rx={6}
              fill="#059669"
            />
            <text
              x={Math.max(86, Math.min(width - 92, safeX))}
              y={29}
              textAnchor="middle"
              className="fill-white text-[10px] font-semibold"
            >
              SAFE RESCAN START
            </text>
            <text
              x={Math.max(86, Math.min(width - 92, safeX))}
              y={42}
              textAnchor="middle"
              className="fill-emerald-100 text-[10px] font-mono"
            >
              Block {result.recommendedSafeHeight.toLocaleString()}
            </text>
          </g>

          {/* Marker: Estimated First-Use Height (subtle diamond) */}
          <circle cx={estX} cy={trackY} r={4} fill="#0F172A" />

          {/* Marker: User's Restored Birthday Height */}
          {restoredX !== null && typeof restored === "number" && (
            <g>
              <line
                x1={restoredX}
                y1={trackY - 14}
                x2={restoredX}
                y2={trackY + 84}
                stroke={result.skippedRange ? "#DC2626" : "#2563EB"}
                strokeWidth={2}
              />
              <circle
                cx={restoredX}
                cy={trackY}
                r={6}
                fill={result.skippedRange ? "#DC2626" : "#2563EB"}
                stroke="#FFFFFF"
                strokeWidth={2}
              />
              <rect
                x={Math.max(8, Math.min(width - 178, restoredX - 86))}
                y={trackY + 84}
                width={172}
                height={34}
                rx={6}
                fill={result.skippedRange ? "#DC2626" : "#1D4ED8"}
              />
              <text
                x={Math.max(94, Math.min(width - 92, restoredX))}
                y={trackY + 99}
                textAnchor="middle"
                className="fill-white text-[10px] font-semibold"
              >
                YOUR RESTORED HEIGHT
              </text>
              <text
                x={Math.max(94, Math.min(width - 92, restoredX))}
                y={trackY + 112}
                textAnchor="middle"
                className="fill-white/90 text-[10px] font-mono"
              >
                Block {restored.toLocaleString()}
              </text>
            </g>
          )}

          {/* Tip Marker */}
          <circle cx={padL + trackW} cy={trackY} r={5} fill="#0F172A" />
          <text
            x={padL + trackW}
            y={trackY - 10}
            textAnchor="end"
            className="fill-slate-700 text-[10px] font-mono font-semibold"
          >
            Tip {result.chainTip.height.toLocaleString()}
          </text>
        </svg>
      </div>
    </div>
  );
}
