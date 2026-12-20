export type ZcashNetwork = "mainnet" | "testnet";

export type WalletFamily =
  | "zodl_zashi"
  | "ywallet"
  | "zingo"
  | "unstoppable"
  | "cake"
  | "other";

export type PoolType = "transparent" | "sapling" | "orchard" | "unknown";

export type RecoverySymptom =
  | "zero_balance"
  | "missing_old_txs"
  | "missing_change"
  | "stuck_sync";

export type DateConfidence = "exact_day" | "same_month" | "same_year" | "unsure";

export interface UpgradeAnchor {
  id: string;
  name: string;
  shortLabel: string;
  height: number;
  timestampIso: string; // UTC ISO string
  blockTimeAfterSec: number; // Target block interval after this anchor
  consensusBranchId?: string;
  notes: string;
}

export interface ChainTipInfo {
  network: ZcashNetwork;
  height: number;
  timestampIso: string;
  blocks24h: number;
  avgBlockTimeSec: number;
  source: "live_blockchair" | "offline_checkpoints";
  bestBlockHash?: string;
}

export interface BlockVerification {
  height: number;
  timestampIso: string;
  date: string;
  hash?: string;
  source: "live_blockchair" | "offline_checkpoints";
}

export interface DiagnosticInput {
  network: ZcashNetwork;
  originWallet: WalletFamily;
  restoreWallet: WalletFamily;
  firstUseDateIso: string; // YYYY-MM-DD
  dateConfidence: DateConfidence;
  restoredBirthdayHeight?: number | null;
  syncPercent: number; // 0..100
  expectedPools: PoolType[];
  symptom: RecoverySymptom;
}

export interface SkippedRangeAnalysis {
  fromHeight: number;
  toHeight: number;
  blockCount: number;
  approxDays: number;
  affectedUpgrades: string[];
}

export interface WalletPlaybookStep {
  title: string;
  detail: string;
  warning?: string;
}

export interface WalletPlaybook {
  wallet: WalletFamily;
  displayName: string;
  supportsCustomBirthday: boolean;
  supportsInternalChangeToggle: boolean;
  defaultLightwalletd: string;
  rescanSteps: WalletPlaybookStep[];
  docsUrl: string;
}

export interface DiagnosticResult {
  generatedAtIso: string;
  network: ZcashNetwork;
  dataSource: "live_blockchair" | "offline_checkpoints";
  chainTip: ChainTipInfo;
  input: DiagnosticInput;
  estimatedFirstUseHeight: number;
  estimatedFirstUseEra: string;
  naive75sEstimateHeight: number;
  naiveDriftBlocks: number;
  recommendedSafeHeight: number;
  safetyPaddingBlocks: number;
  safetyPaddingDays: number;
  restoredHeightTimestampIso: string | null;
  restoredHeightSource: "live_blockchair" | "offline_checkpoints" | null;
  skippedRange: SkippedRangeAnalysis | null;
  severity: "healthy" | "warning" | "critical";
  headline: string;
  summary: string;
  /** Level 1: Verifiable configuration mismatches */
  confirmedConfigIssues: string[];
  /** Level 2: Non-birthday protocol or client causes consistent with symptoms */
  possibleNonBirthdayCauses: string[];
  /** Level 3: Explicit epistemic boundaries */
  cannotProveWithoutSecrets: string[];
  /** Actionable non-custodial steps */
  nextActions: string[];
  playbook: WalletPlaybook;
}

export interface DiagnosticPreset {
  id: string;
  title: string;
  badge: string;
  description: string;
  input: DiagnosticInput;
}
