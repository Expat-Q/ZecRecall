import type { DiagnosticInput } from "./types";

/**
 * Three selectable demonstration scenarios running through the REAL diagnostic engines.
 * Clearly distinguishes verified mainnet chain anchors from fictional wallet scanning heights.
 */
export const SAMPLE_SCENARIOS = {
  demoA_missingPayment: {
    id: "demo-a",
    label: "Demo A · Confirmed payment",
    shortTitle: "The Confirmed Payment",
    summary:
      "A real mainnet block height has confirmed, but the user's wallet hasn't scanned up to that block yet.",
    txBlockHeight: 3_695_000,
    walletScannedHeight: 3_692_600, // 2,400 blocks behind tx
    verifiedExampleTxid:
      "2d69a4ea575115bbae6a7bba324f2ba3f2caa16108e29909f19a6abd7989a002", // Verified NU5 block 1,687,104 coinbase tx
    note: "Fictional wallet scanning scenario anchored against the real Zcash Mainnet tip.",
  },
  demoB_walletSync: {
    id: "demo-b",
    label: "Demo B · Wallet behind",
    shortTitle: "The Wallet Falling Behind",
    summary:
      "A wallet's reported scanned height is 1,250 blocks behind the current Zcash network tip.",
    blocksBehindOffset: 1_250,
    previousOffset: 1_520,
    note: "Simulated wallet height offset relative to the current Zcash Mainnet tip.",
  },
  demoC_restoration: {
    id: "demo-c",
    label: "Demo C · Restored wallet",
    shortTitle: "The Restoration Mistake",
    summary:
      "Wallet first used in March 2024, later restored using block 2,850,000 — skipping earlier history.",
    input: {
      network: "mainnet",
      originWallet: "zodl_zashi",
      restoreWallet: "zodl_zashi",
      firstUseDateIso: "2024-03-15",
      dateConfidence: "same_month",
      restoredBirthdayHeight: 2_850_000,
      syncPercent: 100,
      expectedPools: ["orchard", "sapling"],
      symptom: "missing_old_txs",
    } satisfies DiagnosticInput,
    note: "Fictional restoration scenario evaluated against verified Zcash consensus upgrade checkpoints.",
  },
} as const;
