import { getAnchors, getOfflineTip } from "./checkpoints";
import type {
  ChainTipInfo,
  DateConfidence,
  PoolType,
  UpgradeAnchor,
  ZcashNetwork,
} from "./types";

const MS_PER_SEC = 1000;
const SEC_PER_DAY = 86_400;

/**
 * Returns sorted anchors augmented with the current chain tip so piecewise
 * interpolation stays anchored to live chain reality.
 */
function buildInterpolationPoints(
  network: ZcashNetwork,
  tip: ChainTipInfo
): Array<{ height: number; tsMs: number; name: string; blockTimeAfterSec: number }> {
  const anchors = getAnchors(network);
  const points = anchors.map((a) => ({
    height: a.height,
    tsMs: Date.parse(a.timestampIso),
    name: a.name,
    blockTimeAfterSec: a.blockTimeAfterSec,
  }));

  const last = points[points.length - 1];
  const tipMs = Date.parse(tip.timestampIso);
  if (tip.height > last.height && tipMs > last.tsMs) {
    points.push({
      height: tip.height,
      tsMs: tipMs,
      name: "Current Chain Tip",
      blockTimeAfterSec: tip.avgBlockTimeSec || 25,
    });
  }

  return points;
}

/**
 * Piecewise multi-era estimation of Zcash block height from a UTC calendar date.
 * Accurately accounts for 150s (Genesis->Blossom), 75s (Blossom->NU7), and 25s (Post-NU7) eras.
 */
export function estimateHeightFromDate(
  dateIso: string,
  network: ZcashNetwork,
  tip: ChainTipInfo = getOfflineTip(network)
): { height: number; eraName: string; clampedToGenesis: boolean; isFuture: boolean } {
  const parsedMs = Date.parse(
    dateIso.includes("T") ? dateIso : `${dateIso}T00:00:00Z`
  );
  if (Number.isNaN(parsedMs)) {
    throw new Error(`Invalid ISO date: ${dateIso}`);
  }

  const points = buildInterpolationPoints(network, tip);
  const first = points[0];
  const last = points[points.length - 1];

  if (parsedMs <= first.tsMs) {
    return {
      height: 0,
      eraName: "Pre-Genesis (clamped to 0)",
      clampedToGenesis: true,
      isFuture: false,
    };
  }

  if (parsedMs >= last.tsMs) {
    const extraSec = (parsedMs - last.tsMs) / MS_PER_SEC;
    const isFuture = extraSec > SEC_PER_DAY; // >24h beyond known tip
    const projected = Math.round(
      last.height + extraSec / (last.blockTimeAfterSec || 25)
    );
    return {
      height: isFuture ? last.height : Math.min(projected, tip.height),
      eraName: "Post-NU8 (25s Era)",
      clampedToGenesis: false,
      isFuture,
    };
  }

  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    if (parsedMs >= a.tsMs && parsedMs <= b.tsMs) {
      const ratio = (parsedMs - a.tsMs) / (b.tsMs - a.tsMs);
      const height = Math.round(a.height + ratio * (b.height - a.height));
      return {
        height,
        eraName: `${a.name} (${a.blockTimeAfterSec}s era)`,
        clampedToGenesis: false,
        isFuture: false,
      };
    }
  }

  return {
    height: last.height,
    eraName: last.name,
    clampedToGenesis: false,
    isFuture: false,
  };
}

/**
 * Piecewise multi-era estimation of UTC timestamp from a Zcash block height.
 */
export function estimateDateFromHeight(
  height: number,
  network: ZcashNetwork,
  tip: ChainTipInfo = getOfflineTip(network)
): string {
  const points = buildInterpolationPoints(network, tip);
  if (height <= 0) return points[0].tsMs ? new Date(points[0].tsMs).toISOString() : "2016-10-28T16:12:00Z";

  const last = points[points.length - 1];
  if (height >= last.height) {
    const extraBlocks = height - last.height;
    const extraMs = extraBlocks * (last.blockTimeAfterSec || 25) * MS_PER_SEC;
    return new Date(last.tsMs + extraMs).toISOString();
  }

  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    if (height >= a.height && height <= b.height) {
      const ratio = (height - a.height) / (b.height - a.height);
      const tsMs = Math.round(a.tsMs + ratio * (b.tsMs - a.tsMs));
      return new Date(tsMs).toISOString();
    }
  }

  return new Date(last.tsMs).toISOString();
}

/**
 * Simulates what a naive legacy 75-second-per-block estimator working backwards
 * from chain tip would output — showing why outdated calculators fail post-NU7 (25s)
 * and pre-Blossom (150s).
 */
export function estimateNaive75sHeight(
  dateIso: string,
  tip: ChainTipInfo
): number {
  const targetMs = Date.parse(
    dateIso.includes("T") ? dateIso : `${dateIso}T00:00:00Z`
  );
  const tipMs = Date.parse(tip.timestampIso);
  if (Number.isNaN(targetMs) || Number.isNaN(tipMs)) return 0;

  const deltaSec = Math.max(0, (tipMs - targetMs) / MS_PER_SEC);
  const naiveBlocksBack = Math.round(deltaSec / 75);
  return Math.max(0, tip.height - naiveBlocksBack);
}

/**
 * Computes a conservative safe rescan starting height based on date uncertainty
 * and expected shielded pools (never recommends below Sapling if user only used
 * Orchard/Sapling, unless transparent or unknown is selected).
 */
export function computeConservativeSafeHeight(params: {
  estimatedHeight: number;
  dateConfidence: DateConfidence;
  expectedPools: PoolType[];
  network: ZcashNetwork;
  tip: ChainTipInfo;
}): { safeHeight: number; paddingBlocks: number; paddingDays: number } {
  const { estimatedHeight, dateConfidence, expectedPools, network } = params;
  const anchors = getAnchors(network);

  // Determine active block time around the estimated height
  let blockTimeSec = 75;
  for (const a of anchors) {
    if (estimatedHeight >= a.height) {
      blockTimeSec = a.blockTimeAfterSec;
    }
  }

  const paddingDaysByConfidence: Record<DateConfidence, number> = {
    exact_day: 3,
    same_month: 21,
    same_year: 90,
    unsure: 180,
  };

  const paddingDays = paddingDaysByConfidence[dateConfidence];
  const paddingBlocks = Math.round((paddingDays * SEC_PER_DAY) / blockTimeSec);
  let safeHeight = Math.max(0, estimatedHeight - paddingBlocks);

  // If user is certain they ONLY used Orchard, floor at NU5 activation
  const onlyOrchard =
    expectedPools.length === 1 && expectedPools[0] === "orchard";
  const onlyShieldedNoTransparent =
    expectedPools.length > 0 &&
    !expectedPools.includes("transparent") &&
    !expectedPools.includes("unknown");

  const saplingAnchor = anchors.find((a) => a.id === "sapling");
  const nu5Anchor = anchors.find((a) => a.id === "nu5");

  if (onlyOrchard && nu5Anchor && safeHeight < nu5Anchor.height) {
    safeHeight = nu5Anchor.height;
  } else if (
    onlyShieldedNoTransparent &&
    saplingAnchor &&
    safeHeight < saplingAnchor.height
  ) {
    safeHeight = saplingAnchor.height;
  }

  // Round down to nearest 1,000 blocks for clean user entry (unless 0)
  if (safeHeight > 1_000) {
    safeHeight = Math.floor(safeHeight / 1_000) * 1_000;
  }

  return { safeHeight, paddingBlocks, paddingDays };
}

export function getUpgradesInRange(
  fromHeight: number,
  toHeight: number,
  network: ZcashNetwork
): UpgradeAnchor[] {
  return getAnchors(network).filter(
    (a) => a.height >= fromHeight && a.height <= toHeight
  );
}
