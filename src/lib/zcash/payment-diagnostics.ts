import type { ChainTipInfo, ZcashNetwork } from "./types";

export type PaymentDiagnosticCode =
  | "tx_confirmed_wallet_behind"
  | "tx_confirmed_wallet_at_block"
  | "tx_confirmed_wallet_past"
  | "tx_pending"
  | "tx_not_found"
  | "network_mismatch"
  | "service_unavailable"
  | "insufficient_info";

export interface PaymentDiagnosticInput {
  network: ZcashNetwork;
  txStatus:
    | "confirmed"
    | "pending"
    | "not_found"
    | "unavailable"
    | "unsupported_network"
    | "manual";
  txBlockHeight: number | null;
  txTimestampIso?: string | null;
  walletScannedHeight: number | null;
  chainTip: ChainTipInfo;
  providerLabel: string;
}

export interface PaymentDiagnosticResult {
  code: PaymentDiagnosticCode;
  tone: "positive" | "attention" | "neutral" | "error";
  headline: string;
  explanation: string;
  nextAction: string;
  supportingEvidence: string[];
  whatRemainsUnknown: string[];
  confirmations: number | null;
  blocksToReachTx: number | null;
  blocksBehindTip: number | null;
  txBlockHeight: number | null;
  walletScannedHeight: number | null;
  chainTipHeight: number;
  dataSourceLabel: string;
  freshnessIso: string;
}

export function isValidBlockHeight(val: unknown): val is number {
  return (
    typeof val === "number" &&
    Number.isFinite(val) &&
    Number.isInteger(val) &&
    val >= 0
  );
}

const STANDARD_UNKNOWNS = [
  "A confirmed shielded transaction does not publicly reveal who sent or received it — ZecRecall cannot prove that your wallet owns the payment.",
  "Scanning past a transaction's block does not prove your wallet recognized or decrypted a note in that block.",
  "ZecRecall never requests your seed phrase, viewing key, or wallet address.",
];

export function diagnoseMissingPayment(
  input: PaymentDiagnosticInput
): PaymentDiagnosticResult {
  const tip = input.chainTip.height;
  const sourceLabel = `${input.providerLabel} · Network tip via ${
    input.chainTip.source === "live_blockchair"
      ? "Live Blockchair API"
      : "Verified Offline Checkpoints"
  }`;

  // 1. Handle provider-level non-confirmed states first
  if (input.txStatus === "pending") {
    return {
      code: "tx_pending",
      tone: "attention",
      headline: "This transaction is still pending confirmation.",
      explanation:
        "The lookup provider sees this transaction in the mempool, but it has not been included in a mined block yet.",
      nextAction:
        "Wait for the transaction to be included in a block and for your wallet to scan that block.",
      supportingEvidence: [
        `Provider (${input.providerLabel}) reported mempool/unconfirmed status.`,
        `Current ${input.network} network tip: block ${tip.toLocaleString()}.`,
      ],
      whatRemainsUnknown: [
        "Whether the transaction will confirm quickly or be dropped from the mempool.",
        ...STANDARD_UNKNOWNS,
      ],
      confirmations: 0,
      blocksToReachTx: null,
      blocksBehindTip: isValidBlockHeight(input.walletScannedHeight)
        ? Math.max(0, tip - input.walletScannedHeight)
        : null,
      txBlockHeight: null,
      walletScannedHeight: isValidBlockHeight(input.walletScannedHeight)
        ? input.walletScannedHeight
        : null,
      chainTipHeight: tip,
      dataSourceLabel: sourceLabel,
      freshnessIso: input.chainTip.timestampIso,
    };
  }

  if (input.txStatus === "not_found") {
    return {
      code: "tx_not_found",
      tone: "neutral",
      headline: "The provider could not locate this transaction ID.",
      explanation:
        "Blockchair did not return a record for this transaction. This does NOT prove the transaction failed or does not exist — it may still be propagating, unindexed, or on a different network (Mainnet vs. Testnet).",
      nextAction:
        "Double-check the transaction ID and network (Mainnet vs. Testnet), wait a minute if just sent, or switch to manual block-height entry if you know the block number.",
      supportingEvidence: [
        `Provider (${input.providerLabel}) returned no matching record on ${input.network}.`,
      ],
      whatRemainsUnknown: [
        "Whether the transaction exists on Testnet, in another node's mempool, or was never broadcast.",
        ...STANDARD_UNKNOWNS,
      ],
      confirmations: null,
      blocksToReachTx: null,
      blocksBehindTip: isValidBlockHeight(input.walletScannedHeight)
        ? Math.max(0, tip - input.walletScannedHeight)
        : null,
      txBlockHeight: null,
      walletScannedHeight: isValidBlockHeight(input.walletScannedHeight)
        ? input.walletScannedHeight
        : null,
      chainTipHeight: tip,
      dataSourceLabel: sourceLabel,
      freshnessIso: input.chainTip.timestampIso,
    };
  }

  if (
    input.txStatus === "unavailable" ||
    input.txStatus === "unsupported_network"
  ) {
    return {
      code: "service_unavailable",
      tone: "neutral",
      headline: "Automatic transaction lookup is unavailable right now.",
      explanation:
        input.txStatus === "unsupported_network"
          ? "Automatic lookup via Blockchair supports Mainnet only. You can still run this check 100% locally by entering the transaction's block height manually."
          : "The external lookup service timed out or hit a rate limit. You can continue locally right away by entering the transaction's block height manually.",
      nextAction:
        'Select "I know the transaction\'s block height" to compare your wallet against the transaction block locally without external lookups.',
      supportingEvidence: [
        `Provider status: ${input.txStatus} (${input.providerLabel}).`,
      ],
      whatRemainsUnknown: [
        "The transaction's confirmation status and block height.",
        ...STANDARD_UNKNOWNS,
      ],
      confirmations: null,
      blocksToReachTx: null,
      blocksBehindTip: isValidBlockHeight(input.walletScannedHeight)
        ? Math.max(0, tip - input.walletScannedHeight)
        : null,
      txBlockHeight: null,
      walletScannedHeight: isValidBlockHeight(input.walletScannedHeight)
        ? input.walletScannedHeight
        : null,
      chainTipHeight: tip,
      dataSourceLabel: sourceLabel,
      freshnessIso: input.chainTip.timestampIso,
    };
  }

  // 2. Validate numeric heights (must be non-negative integers)
  const validTx = isValidBlockHeight(input.txBlockHeight);
  const validWallet = isValidBlockHeight(input.walletScannedHeight);

  if (!validTx || !validWallet) {
    return {
      code: "insufficient_info",
      tone: "neutral",
      headline: "We need both block heights to compare your wallet.",
      explanation:
        "Enter a valid whole-number transaction block height (or look up a transaction ID) and your wallet's latest scanned block height.",
      nextAction:
        "Provide whole, non-negative block numbers for both the transaction block and your wallet's scanned height.",
      supportingEvidence: [
        validTx
          ? `Transaction block provided: ${input.txBlockHeight!.toLocaleString()}.`
          : "Transaction block height is missing or invalid.",
        validWallet
          ? `Wallet scanned height provided: ${input.walletScannedHeight!.toLocaleString()}.`
          : "Wallet scanned height is missing or invalid.",
      ],
      whatRemainsUnknown: [
        "Whether your wallet has reached the transaction's block.",
        ...STANDARD_UNKNOWNS,
      ],
      confirmations:
        validTx && input.txBlockHeight! <= tip
          ? tip - input.txBlockHeight! + 1
          : null,
      blocksToReachTx: null,
      blocksBehindTip: validWallet ? Math.max(0, tip - input.walletScannedHeight!) : null,
      txBlockHeight: validTx ? input.txBlockHeight! : null,
      walletScannedHeight: validWallet ? input.walletScannedHeight! : null,
      chainTipHeight: tip,
      dataSourceLabel: sourceLabel,
      freshnessIso: input.chainTip.timestampIso,
    };
  }

  const txH = input.txBlockHeight!;
  const walletH = input.walletScannedHeight!;

  // 3. Check network mismatch (either height exceeds current network tip)
  if (txH > tip || walletH > tip) {
    const which =
      txH > tip && walletH > tip
        ? "Both the transaction block and wallet height"
        : txH > tip
          ? `The transaction block (${txH.toLocaleString()})`
          : `Your wallet's reported height (${walletH.toLocaleString()})`;

    return {
      code: "network_mismatch",
      tone: "error",
      headline: "Block height exceeds the current network tip.",
      explanation: `${which} is higher than the current ${input.network} tip (${tip.toLocaleString()}). This usually indicates a Mainnet vs. Testnet mismatch, stale offline tip data, or a typo.`,
      nextAction:
        "Check whether your wallet or transaction is on Mainnet or Testnet, refresh live network data, and verify the block numbers.",
      supportingEvidence: [
        `Transaction block: ${txH.toLocaleString()}`,
        `Wallet scanned height: ${walletH.toLocaleString()}`,
        `Retrieved ${input.network} tip: ${tip.toLocaleString()}`,
      ],
      whatRemainsUnknown: [
        "Whether the entered heights belong to Testnet (which has higher block numbers than Mainnet) or contain a typo.",
        ...STANDARD_UNKNOWNS,
      ],
      confirmations: txH <= tip ? tip - txH + 1 : null,
      blocksToReachTx: txH > walletH ? txH - walletH : 0,
      blocksBehindTip: walletH <= tip ? tip - walletH : null,
      txBlockHeight: txH,
      walletScannedHeight: walletH,
      chainTipHeight: tip,
      dataSourceLabel: sourceLabel,
      freshnessIso: input.chainTip.timestampIso,
    };
  }

  const confirmations = tip - txH + 1;
  const blocksBehindTip = tip - walletH;

  // 4. Core correlation: Wallet has NOT reached transaction block
  if (walletH < txH) {
    const gap = txH - walletH;
    return {
      code: "tx_confirmed_wallet_behind",
      tone: "attention",
      headline: "Your wallet hasn't reached this payment yet.",
      explanation: `The transaction was included in block ${txH.toLocaleString()} (${confirmations.toLocaleString()} confirmation${confirmations === 1 ? "" : "s"}). Your wallet reports scanning up to block ${walletH.toLocaleString()}, so it still needs to scan ${gap.toLocaleString()} block${gap === 1 ? "" : "s"} to reach this transaction.`,
      nextAction:
        "Allow your wallet to continue syncing and check again once its scanned height reaches or passes block " +
        txH.toLocaleString() +
        ".",
      supportingEvidence: [
        `Transaction inclusion block: ${txH.toLocaleString()} (${confirmations.toLocaleString()} confirmations relative to tip ${tip.toLocaleString()}).`,
        `Wallet reported scanned height: ${walletH.toLocaleString()}.`,
        `Remaining blocks to reach transaction: ${gap.toLocaleString()}.`,
        `Wallet is ${blocksBehindTip.toLocaleString()} blocks behind the network tip.`,
      ],
      whatRemainsUnknown: [
        "Whether your wallet is actively advancing or stalled on a slow lightwalletd server (compare two observations a minute apart to check).",
        ...STANDARD_UNKNOWNS,
      ],
      confirmations,
      blocksToReachTx: gap,
      blocksBehindTip,
      txBlockHeight: txH,
      walletScannedHeight: walletH,
      chainTipHeight: tip,
      dataSourceLabel: sourceLabel,
      freshnessIso: input.chainTip.timestampIso,
    };
  }

  // 5. Wallet is exactly at transaction block
  if (walletH === txH) {
    return {
      code: "tx_confirmed_wallet_at_block",
      tone: "positive",
      headline: "Your wallet has just reached this transaction's block.",
      explanation: `Your wallet reports scanning up to block ${walletH.toLocaleString()}, which matches the transaction's inclusion block (${txH.toLocaleString()}). Some wallets wait for additional confirmations or finishing the current sync batch before displaying the balance.`,
      nextAction:
        "Let your wallet finish syncing to the network tip. If the payment still does not appear after syncing past this block, check your recipient address, pool (Transparent/Sapling/Orchard), or wallet restoration birthday.",
      supportingEvidence: [
        `Transaction inclusion block: ${txH.toLocaleString()} (${confirmations.toLocaleString()} confirmations).`,
        `Wallet scanned height: ${walletH.toLocaleString()} (0 blocks remaining to reach tx).`,
        `Blocks remaining to network tip: ${blocksBehindTip.toLocaleString()}.`,
      ],
      whatRemainsUnknown: [
        "Whether your wallet requires additional confirmations to mark funds spendable.",
        ...STANDARD_UNKNOWNS,
      ],
      confirmations,
      blocksToReachTx: 0,
      blocksBehindTip,
      txBlockHeight: txH,
      walletScannedHeight: walletH,
      chainTipHeight: tip,
      dataSourceLabel: sourceLabel,
      freshnessIso: input.chainTip.timestampIso,
    };
  }

  // 6. Wallet has already scanned PAST transaction block
  const blocksPast = walletH - txH;
  return {
    code: "tx_confirmed_wallet_past",
    tone: "neutral",
    headline:
      "Your wallet reports scanning past this transaction. A scanning delay alone no longer explains its absence.",
    explanation: `Your wallet reports scanning up to block ${walletH.toLocaleString()} — ${blocksPast.toLocaleString()} block${blocksPast === 1 ? "" : "s"} past the transaction block (${txH.toLocaleString()}). If the payment is still missing, the cause is unlikely to be a simple sync delay.`,
    nextAction:
      "Verify that the sender used an address belonging to this wallet, check whether your wallet started scanning AFTER block " +
      txH.toLocaleString() +
      " during a restore (try Investigation 3), and check shielded vs. transparent pool visibility.",
    supportingEvidence: [
      `Transaction inclusion block: ${txH.toLocaleString()} (${confirmations.toLocaleString()} confirmations).`,
      `Wallet reported scanned height: ${walletH.toLocaleString()} (${blocksPast.toLocaleString()} blocks past the transaction).`,
    ],
    whatRemainsUnknown: [
      "Whether the wallet's initial birthday height started AFTER block " +
        txH.toLocaleString() +
        " (which would skip the block even if the wallet later reached a higher height).",
      "Whether the transaction was sent to a different wallet, wrong network, or unsupported pool.",
      ...STANDARD_UNKNOWNS,
    ],
    confirmations,
    blocksToReachTx: 0,
    blocksBehindTip,
    txBlockHeight: txH,
    walletScannedHeight: walletH,
    chainTipHeight: tip,
    dataSourceLabel: sourceLabel,
    freshnessIso: input.chainTip.timestampIso,
  };
}
