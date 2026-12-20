import type { DiagnosticPreset } from "./types";

export const DIAGNOSTIC_PRESETS: DiagnosticPreset[] = [
  {
    id: "nu7-25s-trap",
    title: "Post-NU7 25s Estimator Trap",
    badge: "Critical · 2026 Bug",
    description:
      "User first funded wallet on 2026-11-20 (after NU7 switched Zcash to 25s blocks), but used an outdated 75s calculator and restored at height 3,662,000 — skipping ~68,000 blocks.",
    input: {
      network: "mainnet",
      originWallet: "zodl_zashi",
      restoreWallet: "zodl_zashi",
      firstUseDateIso: "2026-11-20",
      dateConfidence: "exact_day",
      restoredBirthdayHeight: 3_662_000,
      syncPercent: 100,
      expectedPools: ["orchard"],
      symptom: "zero_balance",
    },
  },
  {
    id: "late-birthday-orchard",
    title: "Post-NU5 Late Birthday",
    badge: "Critical · Skipped 1.1M Blocks",
    description:
      "User created a shielded wallet in June 2022 right after NU5 Orchard activation, then restored in 2026 using height 2,800,000.",
    input: {
      network: "mainnet",
      originWallet: "zingo",
      restoreWallet: "zingo",
      firstUseDateIso: "2022-06-15",
      dateConfidence: "same_month",
      restoredBirthdayHeight: 2_800_000,
      syncPercent: 100,
      expectedPools: ["sapling", "orchard"],
      symptom: "missing_old_txs",
    },
  },
  {
    id: "zip316-internal-change",
    title: "Cross-Wallet ZIP-316 Change",
    badge: "Warning · Non-Birthday Cause",
    description:
      "Birthday height is safe, but user migrated a Zodl/Zashi seed into YWallet and is missing shielded change outputs.",
    input: {
      network: "mainnet",
      originWallet: "zodl_zashi",
      restoreWallet: "ywallet",
      firstUseDateIso: "2025-02-10",
      dateConfidence: "same_month",
      restoredBirthdayHeight: 2_750_000,
      syncPercent: 100,
      expectedPools: ["orchard"],
      symptom: "missing_change",
    },
  },
  {
    id: "incomplete-sync-lag",
    title: "Safe Birthday, Stalled Sync",
    badge: "Warning · Lightwalletd Lag",
    description:
      "Birthday height is already conservative, but sync stalled at 62% on an outdated lightwalletd endpoint.",
    input: {
      network: "mainnet",
      originWallet: "cake",
      restoreWallet: "cake",
      firstUseDateIso: "2024-12-01",
      dateConfidence: "same_month",
      restoredBirthdayHeight: 2_700_000,
      syncPercent: 62,
      expectedPools: ["sapling", "orchard"],
      symptom: "stuck_sync",
    },
  },
];
