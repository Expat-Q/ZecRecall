import { describe, expect, it } from "vitest";
import { getOfflineTip } from "@/lib/zcash/checkpoints";
import {
  computeConservativeSafeHeight,
  estimateDateFromHeight,
  estimateHeightFromDate,
  estimateNaive75sHeight,
} from "@/lib/zcash/estimator";

describe("ZecRecall Multi-Era Estimator", () => {
  const mainTip = getOfflineTip("mainnet");

  it("maps Pre-Blossom 150s era date between Sapling and Blossom", () => {
    const res = estimateHeightFromDate("2018-11-15", "mainnet", mainTip);
    expect(res.height).toBeGreaterThan(419_200);
    expect(res.height).toBeLessThan(653_600);
    expect(res.clampedToGenesis).toBe(false);
    expect(res.isFuture).toBe(false);
  });

  it("maps NU5 activation date accurately near block 1,687,104", () => {
    const res = estimateHeightFromDate("2022-05-31T17:50:05Z", "mainnet", mainTip);
    expect(Math.abs(res.height - 1_687_104)).toBeLessThan(5);
  });

  it("exposes massive naive 75s drift in Post-NU7 25s era", () => {
    const est = estimateHeightFromDate("2026-11-20", "mainnet", mainTip);
    const naive = estimateNaive75sHeight("2026-11-20", mainTip);
    expect(est.height).toBeGreaterThan(3_543_405);
    expect(naive - est.height).toBeGreaterThan(50_000);
  });

  it("clamps pre-genesis dates safely to block 0", () => {
    const res = estimateHeightFromDate("2015-01-01", "mainnet", mainTip);
    expect(res.height).toBe(0);
    expect(res.clampedToGenesis).toBe(true);
  });

  it("flags future dates without producing NaN or negative heights", () => {
    const res = estimateHeightFromDate("2028-06-01", "mainnet", mainTip);
    expect(res.isFuture).toBe(true);
    expect(res.height).toBe(mainTip.height);
  });

  it("floors Orchard-only safe rescan height at NU5 activation", () => {
    const safe = computeConservativeSafeHeight({
      estimatedHeight: 1_700_000,
      dateConfidence: "unsure",
      expectedPools: ["orchard"],
      network: "mainnet",
      tip: mainTip,
    });
    expect(safe.safeHeight).toBeGreaterThanOrEqual(1_687_000);
  });

  it("converts height back to ISO timestamp cleanly", () => {
    const iso = estimateDateFromHeight(1_687_104, "mainnet", mainTip);
    expect(iso.startsWith("2022-05-31")).toBe(true);
  });
});
