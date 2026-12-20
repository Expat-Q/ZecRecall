import { isValidBlockHeight } from "./payment-diagnostics";
import type { ChainTipInfo } from "./types";

export type SyncDiagnosticCode =
  | "at_tip"
  | "behind_network"
  | "ahead_of_tip"
  | "network_unavailable"
  | "insufficient_info";

export interface SyncDiagnosticInput {
  walletScannedHeight: number | null;
  previousScannedHeight?: number | null;
  chainTip: ChainTipInfo | null;
}

export interface SyncDiagnosticResult {
  code: SyncDiagnosticCode;
  tone: "positive" | "attention" | "neutral" | "error";
  headline: string;
  explanation: string;
  nextAction: string;
  walletScannedHeight: number | null;
  chainTipHeight: number | null;
  blocksBehind: number | null;
  approxHistoricalTimeSpan: string | null;
  observationDelta: {
    previousHeight: number;
    currentHeight: number;
    blocksAdvanced: number;
    summary: string;
  } | null;
  limitations: string[];
  dataSourceLabel: string;
  freshnessIso: string | null;
}

function formatHistoricalSpan(blocks: number, avgBlockSec: number): string {
  const sec = Math.max(0, Math.round(blocks * avgBlockSec));
  if (sec < 120) return `~${sec} seconds of chain history`;
  const mins = Math.round(sec / 60);
  if (mins < 120) return `~${mins} minutes of chain history`;
  const hrs = Number((sec / 3600).toFixed(1));
  if (hrs < 48) return `~${hrs} hours of chain history`;
  const days = Number((sec / 86400).toFixed(1));
  return `~${days} days of chain history`;
}

export function diagnoseWalletSync(
  input: SyncDiagnosticInput
): SyncDiagnosticResult {
  const baseLimits = [
    "A single height check shows whether a gap exists right now — it cannot prove by itself whether a wallet is permanently stuck.",
    "Historical chain time covered by missing blocks is NOT the time your wallet will take to finish syncing (actual sync speed depends on your device, connection, and lightwalletd server).",
  ];

  if (!input.chainTip) {
    return {
      code: "network_unavailable",
      tone: "neutral",
      headline: "Network tip data is currently unavailable.",
      explanation:
        "ZecRecall could not retrieve the current Zcash network block height.",
      nextAction: "Check your internet connection and click Refresh network height.",
      walletScannedHeight: isValidBlockHeight(input.walletScannedHeight)
        ? input.walletScannedHeight
        : null,
      chainTipHeight: null,
      blocksBehind: null,
      approxHistoricalTimeSpan: null,
      observationDelta: null,
      limitations: baseLimits,
      dataSourceLabel: "Unavailable",
      freshnessIso: null,
    };
  }

  const tip = input.chainTip.height;
  const sourceLabel =
    input.chainTip.source === "live_blockchair"
      ? `Live Blockchair API (${input.chainTip.network})`
      : `Verified Offline Checkpoints (${input.chainTip.network})`;

  if (!isValidBlockHeight(input.walletScannedHeight)) {
    return {
      code: "insufficient_info",
      tone: "neutral",
      headline: "Enter your wallet's scanned block height to check sync.",
      explanation:
        "Provide a whole, non-negative block number from your wallet's sync or status screen.",
      nextAction:
        "Check your wallet's Sync Status / Settings screen for the latest scanned block height.",
      walletScannedHeight: null,
      chainTipHeight: tip,
      blocksBehind: null,
      approxHistoricalTimeSpan: null,
      observationDelta: null,
      limitations: baseLimits,
      dataSourceLabel: sourceLabel,
      freshnessIso: input.chainTip.timestampIso,
    };
  }

  const walletH = input.walletScannedHeight;
  let observationDelta: SyncDiagnosticResult["observationDelta"] = null;
  if (isValidBlockHeight(input.previousScannedHeight)) {
    const diff = walletH - input.previousScannedHeight;
    observationDelta = {
      previousHeight: input.previousScannedHeight,
      currentHeight: walletH,
      blocksAdvanced: diff,
      summary:
        diff > 0
          ? `Your wallet advanced by +${diff.toLocaleString()} blocks since your previous observation (${input.previousScannedHeight.toLocaleString()} → ${walletH.toLocaleString()}), confirming scanning is making progress.`
          : diff === 0
            ? `Your wallet's height did not change between observations (${walletH.toLocaleString()}). If this persists for several minutes, try switching lightwalletd servers.`
            : `Reported height decreased by ${Math.abs(diff).toLocaleString()} blocks (possible rescan or chain reorg).`,
    };
  }

  if (walletH > tip) {
    return {
      code: "ahead_of_tip",
      tone: "error",
      headline: "Your wallet's height is higher than the retrieved network tip.",
      explanation: `Your wallet reports block ${walletH.toLocaleString()}, while the retrieved ${input.chainTip.network} tip is ${tip.toLocaleString()}. This commonly happens when comparing a Testnet wallet against Mainnet, or if offline checkpoint data is slightly behind live blocks.`,
      nextAction:
        "Refresh live network data and confirm your wallet is on the same network (Mainnet vs. Testnet).",
      walletScannedHeight: walletH,
      chainTipHeight: tip,
      blocksBehind: 0,
      approxHistoricalTimeSpan: null,
      observationDelta,
      limitations: baseLimits,
      dataSourceLabel: sourceLabel,
      freshnessIso: input.chainTip.timestampIso,
    };
  }

  const behind = tip - walletH;
  if (behind === 0) {
    return {
      code: "at_tip",
      tone: "positive",
      headline: "Your wallet reports reaching the current network tip.",
      explanation: `Your wallet's scanned height (${walletH.toLocaleString()}) matches the retrieved ${input.chainTip.network} tip (${tip.toLocaleString()}).`,
      nextAction:
        "If a payment is still missing even at the network tip, check Investigation 1 (Missing payment) or Investigation 3 (Restored wallet birthday).",
      walletScannedHeight: walletH,
      chainTipHeight: tip,
      blocksBehind: 0,
      approxHistoricalTimeSpan: "0 blocks behind",
      observationDelta,
      limitations: baseLimits,
      dataSourceLabel: sourceLabel,
      freshnessIso: input.chainTip.timestampIso,
    };
  }

  const span = formatHistoricalSpan(behind, input.chainTip.avgBlockTimeSec || 25);

  return {
    code: "behind_network",
    tone: "attention",
    headline: `Your wallet is ${behind.toLocaleString()} block${behind === 1 ? "" : "s"} behind.`,
    explanation: `Your wallet reports scanning up to block ${walletH.toLocaleString()}, while the ${input.chainTip.network} network is at block ${tip.toLocaleString()}. Your wallet may not display recent transactions until it scans their blocks.`,
    nextAction:
      "Keep your wallet open and check again in a minute to confirm the block number is rising. If it stays unchanged, switch to a healthy lightwalletd server (e.g. na.zec.rocks:443 or eu.zec.rocks:443).",
    walletScannedHeight: walletH,
    chainTipHeight: tip,
    blocksBehind: behind,
    approxHistoricalTimeSpan: span,
    observationDelta,
    limitations: baseLimits,
    dataSourceLabel: sourceLabel,
    freshnessIso: input.chainTip.timestampIso,
  };
}
