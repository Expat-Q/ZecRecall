import { getOfflineTip } from "./checkpoints";
import {
  computeConservativeSafeHeight,
  estimateDateFromHeight,
  estimateHeightFromDate,
  estimateNaive75sHeight,
  getUpgradesInRange,
} from "./estimator";
import { WALLET_PLAYBOOKS } from "./playbooks";
import type {
  BlockVerification,
  ChainTipInfo,
  DiagnosticInput,
  DiagnosticResult,
  SkippedRangeAnalysis,
} from "./types";

export function runRecoveryDiagnostic(
  input: DiagnosticInput,
  options?: {
    chainTip?: ChainTipInfo;
    restoredBlockVerification?: BlockVerification | null;
  }
): DiagnosticResult {
  const tip = options?.chainTip ?? getOfflineTip(input.network);
  const playbook = WALLET_PLAYBOOKS[input.restoreWallet];

  const est = estimateHeightFromDate(input.firstUseDateIso, input.network, tip);
  const naive75s = estimateNaive75sHeight(input.firstUseDateIso, tip);
  const naiveDriftBlocks = naive75s - est.height;

  const { safeHeight, paddingBlocks, paddingDays } =
    computeConservativeSafeHeight({
      estimatedHeight: est.height,
      dateConfidence: input.dateConfidence,
      expectedPools: input.expectedPools,
      network: input.network,
      tip,
    });

  const confirmedConfigIssues: string[] = [];
  const possibleNonBirthdayCauses: string[] = [];
  const nextActions: string[] = [];

  if (est.isFuture) {
    confirmedConfigIssues.push(
      `First-use date (${input.firstUseDateIso}) is in the future relative to the chain tip (${tip.timestampIso.slice(0, 10)}). Correct the first-use date before rescanning.`
    );
  }

  if (est.clampedToGenesis) {
    confirmedConfigIssues.push(
      `First-use date (${input.firstUseDateIso}) precedes Zcash Genesis (2016-10-28). Clamped safely to block 0.`
    );
  }

  let skippedRange: SkippedRangeAnalysis | null = null;
  let restoredHeightTimestampIso: string | null = null;
  let restoredHeightSource: "live_blockchair" | "offline_checkpoints" | null =
    null;

  const restored =
    typeof input.restoredBirthdayHeight === "number" &&
    Number.isFinite(input.restoredBirthdayHeight)
      ? Math.max(0, Math.floor(input.restoredBirthdayHeight))
      : null;

  if (restored !== null) {
    if (options?.restoredBlockVerification?.height === restored) {
      restoredHeightTimestampIso = options.restoredBlockVerification.timestampIso;
      restoredHeightSource = options.restoredBlockVerification.source;
    } else {
      restoredHeightTimestampIso = estimateDateFromHeight(
        restored,
        input.network,
        tip
      );
      restoredHeightSource = "offline_checkpoints";
    }

    if (restored > tip.height) {
      confirmedConfigIssues.push(
        `Restored birthday height (${restored.toLocaleString()}) exceeds the current ${input.network} chain tip (${tip.height.toLocaleString()}). This commonly happens when entering a Testnet height on Mainnet (or vice versa) or a typo.`
      );
    }

    if (restored > est.height) {
      const clampedTo = Math.min(restored, tip.height);
      const fromHeight = Math.min(safeHeight, est.height);
      const blockCount = Math.max(0, clampedTo - fromHeight);
      const fromTs = Date.parse(
        estimateDateFromHeight(fromHeight, input.network, tip)
      );
      const toTs = Date.parse(restoredHeightTimestampIso);
      const approxDays = Math.max(
        1,
        Math.round(Math.abs(toTs - fromTs) / 86_400_000)
      );
      const affectedUpgrades = getUpgradesInRange(
        fromHeight,
        clampedTo,
        input.network
      ).map((u) => u.name);

      skippedRange = {
        fromHeight,
        toHeight: clampedTo,
        blockCount,
        approxDays,
        affectedUpgrades,
      };

      confirmedConfigIssues.push(
        `Restored birthday height (${restored.toLocaleString()}) is ${(restored - est.height).toLocaleString()} blocks AFTER your estimated first-use height (~${est.height.toLocaleString()}). Any shielded note mined before block ${restored.toLocaleString()} was never scanned.`
      );

      nextActions.push(
        `Rescan ${playbook.displayName} starting from conservative height ${safeHeight.toLocaleString()} (includes a ${paddingDays}-day / ${paddingBlocks.toLocaleString()}-block safety buffer).`
      );
    } else if (restored > safeHeight) {
      confirmedConfigIssues.push(
        `Restored birthday height (${restored.toLocaleString()}) is close to your estimated first-use height (~${est.height.toLocaleString()}) without enough safety margin for "${input.dateConfidence.replace("_", " ")}" date uncertainty.`
      );
      nextActions.push(
        `If early transactions are still missing, lower the rescan height to ${safeHeight.toLocaleString()}.`
      );
    }
  } else {
    nextActions.push(
      `Use conservative birthday height ${safeHeight.toLocaleString()} when restoring ${playbook.displayName}.`
    );
  }

  // Highlight NU7 25s vs legacy 75s drift when significant (> 5,000 blocks)
  if (Math.abs(naiveDriftBlocks) >= 5_000) {
    possibleNonBirthdayCauses.push(
      `Multi-Era Block-Time Drift: A legacy 75-second calculator estimates height ${naive75s.toLocaleString()} for ${input.firstUseDateIso}, which differs by ${Math.abs(naiveDriftBlocks).toLocaleString()} blocks from Zcash's actual multi-era consensus timeline (150s pre-Blossom, 75s Blossom–NU7, 25s post-NU7).`
    );
  }

  // Sync progress check
  if (input.syncPercent < 100) {
    confirmedConfigIssues.push(
      `Wallet synchronization is incomplete (${input.syncPercent}%). Balances and recent transactions cannot be relied on until compact-block scanning reaches 100%.`
    );
    nextActions.push(
      `Keep ${playbook.displayName} open until sync reaches 100%, or switch to an active lightwalletd server (${playbook.defaultLightwalletd}) — do not use deprecated mainnet.lightwalletd.com:9067.`
    );
  }

  // Cross-wallet ZIP-316 internal change scope check
  const isCrossWallet = input.originWallet !== input.restoreWallet;
  if (
    isCrossWallet ||
    input.symptom === "missing_change" ||
    (input.originWallet === "zodl_zashi" && input.restoreWallet === "ywallet")
  ) {
    possibleNonBirthdayCauses.push(
      `ZIP-316 Internal / Change Scope Mismatch: Restoring a seed across wallet families (especially Zodl/Zashi or Zingo! into YWallet) can hide shielded change notes unless "Use Internal Change" / internal scope scanning is enabled.`
    );
    if (input.restoreWallet === "ywallet") {
      nextActions.push(
        `In YWallet, enable "Use Internal Change" in Account/Advanced settings before rescanning.`
      );
    }
  }

  // Pool compatibility checks
  if (input.expectedPools.includes("orchard") && est.height < 1_687_104 && input.network === "mainnet") {
    possibleNonBirthdayCauses.push(
      `Pool Timeline Note: Orchard activated at NU5 (block 1,687,104 on 2022-05-31). Funds received earlier than NU5 would be in Sapling (zs1) or Transparent (t1/t3) pools.`
    );
  }

  if (input.expectedPools.includes("transparent") || input.expectedPools.includes("unknown")) {
    possibleNonBirthdayCauses.push(
      `Transparent vs. Shielded Pool Visibility: Some wallets hide transparent (t1/t3) balances or require manual shielding/address-gap discovery beyond index 0.`
    );
  }

  if (possibleNonBirthdayCauses.length === 0) {
    possibleNonBirthdayCauses.push(
      "Wrong seed phrase / passphrase (BIP-39 optional 25th word) or restoring on the wrong network (Mainnet vs. Testnet TAZ)."
    );
  }

  const cannotProveWithoutSecrets = [
    "ZecRecall cannot prove whether your wallet actually holds unspent ZEC or received a specific shielded note — that requires local trial decryption with your viewing key or seed phrase.",
    "ZecRecall cannot verify whether your 24-word recovery phrase matches the original wallet that received funds.",
    "All diagnostics run locally without collecting seeds, private keys, or viewing keys.",
  ];

  let severity: DiagnosticResult["severity"] = "healthy";
  let headline = "Birthday Height Appears Safe — Check Sync & Wallet Settings";
  let summary = `Your configured restoration height covers the estimated first-use date (${input.firstUseDateIso}). Investigate sync status, ZIP-316 internal change scopes, or pool settings before doing a full rescan.`;

  if (skippedRange && skippedRange.blockCount > 0) {
    severity = "critical";
    headline = `Potentially Skipped ~${skippedRange.blockCount.toLocaleString()} Blocks (~${skippedRange.approxDays} Days)`;
    summary = `Your restoration height (${restored?.toLocaleString()}) starts AFTER your estimated first-use height (~${est.height.toLocaleString()}). Rescanning from ${safeHeight.toLocaleString()} will cover the missed window safely.`;
  } else if (confirmedConfigIssues.length > 0) {
    severity = "warning";
    headline = "Configuration or Synchronization Issue Detected";
    summary = confirmedConfigIssues[0];
  } else if (isCrossWallet || input.symptom === "missing_change") {
    severity = "warning";
    headline = "Birthday Looks Safe — Likely Cross-Wallet / ZIP-316 Scope Issue";
    summary = `Your birthday height does not skip ${input.firstUseDateIso}, so a missing balance or change output points to wallet derivation/internal-change settings or pool visibility.`;
  }

  return {
    generatedAtIso: new Date().toISOString(),
    network: input.network,
    dataSource: tip.source,
    chainTip: tip,
    input,
    estimatedFirstUseHeight: est.height,
    estimatedFirstUseEra: est.eraName,
    naive75sEstimateHeight: naive75s,
    naiveDriftBlocks,
    recommendedSafeHeight: safeHeight,
    safetyPaddingBlocks: paddingBlocks,
    safetyPaddingDays: paddingDays,
    restoredHeightTimestampIso,
    restoredHeightSource,
    skippedRange,
    severity,
    headline,
    summary,
    confirmedConfigIssues,
    possibleNonBirthdayCauses,
    cannotProveWithoutSecrets,
    nextActions,
    playbook,
  };
}
