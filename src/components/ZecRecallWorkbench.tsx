"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Copy,
  ExternalLink,
  HelpCircle,
  Lock,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  X,
} from "lucide-react";
import type { NormalizedTxLookup } from "@/app/api/zcash/tx/route";
import { getOfflineTip } from "@/lib/zcash/checkpoints";
import { runRecoveryDiagnostic } from "@/lib/zcash/diagnostics";
import {
  diagnoseMissingPayment,
  type PaymentDiagnosticInput,
} from "@/lib/zcash/payment-diagnostics";
import { SAMPLE_SCENARIOS } from "@/lib/zcash/sample-cases";
import { detectWalletSecret } from "@/lib/zcash/secret-guard";
import { diagnoseWalletSync } from "@/lib/zcash/sync-diagnostics";
import type {
  ChainTipInfo,
  DateConfidence,
  DiagnosticInput,
  WalletFamily,
  ZcashNetwork,
} from "@/lib/zcash/types";
import { PaymentTimeline } from "./PaymentTimeline";
import { SimpleScanningTimeline } from "./SimpleScanningTimeline";

type ActiveView = "home" | "payment" | "sync" | "restore";

const WALLET_OPTIONS: Array<{ value: WalletFamily; label: string }> = [
  { value: "zodl_zashi", label: "Zodl (formerly Zashi)" },
  { value: "ywallet", label: "YWallet" },
  { value: "zingo", label: "Zingo!" },
  { value: "unstoppable", label: "Unstoppable Wallet" },
  { value: "cake", label: "Cake Wallet" },
  { value: "other", label: "Other Zcash Wallet" },
];

function parseStrictHeight(raw: string): number | null {
  const cleaned = raw.replace(/[,_\s]/g, "");
  if (!cleaned) return null;
  if (!/^\d+$/.test(cleaned)) return null;
  const n = Number(cleaned);
  return Number.isSafeInteger(n) ? n : null;
}

export function ZecRecallWorkbench() {
  const [view, setView] = useState<ActiveView>("home");
  const [network, setNetwork] = useState<ZcashNetwork>("mainnet");
  const [chainTip, setChainTip] = useState<ChainTipInfo>(
    getOfflineTip("mainnet")
  );
  const [refreshingTip, setRefreshingTip] = useState(false);
  const [showHowItWorks, setShowHowItWorks] = useState(false);
  const [secretAlert, setSecretAlert] = useState<string | null>(null);
  const [activeDemo, setActiveDemo] = useState<null | "a" | "b" | "c">(null);
  const [copiedReport, setCopiedReport] = useState(false);

  // --- Investigation 1: Missing Payment state ---
  const [paymentMode, setPaymentMode] = useState<"txid" | "manual">("txid");
  const [txidInput, setTxidInput] = useState("");
  const [manualTxHeightInput, setManualTxHeightInput] = useState("");
  const [paymentWalletHeightInput, setPaymentWalletHeightInput] = useState("");
  const [showWhereHeight, setShowWhereHeight] = useState(false);
  const [txLookup, setTxLookup] = useState<NormalizedTxLookup | null>(null);
  const [lookingUpTx, setLookingUpTx] = useState(false);
  const [paymentChecked, setPaymentChecked] = useState(false);
  const [simulatedWalletHeight, setSimulatedWalletHeight] = useState<
    number | null
  >(null);
  const [showPaymentDetails, setShowPaymentDetails] = useState(false);

  // --- Investigation 2: Wallet Sync state ---
  const [syncWalletHeightInput, setSyncWalletHeightInput] = useState("");
  const [prevSyncHeight, setPrevSyncHeight] = useState<number | null>(null);
  const [syncChecked, setSyncChecked] = useState(false);

  // --- Investigation 3: Restored Wallet state ---
  const [restoreInput, setRestoreInput] = useState<DiagnosticInput>(
    SAMPLE_SCENARIOS.demoC_restoration.input
  );
  const [restoreHeightText, setRestoreHeightText] = useState("");
  const [restoreChecked, setRestoreChecked] = useState(false);
  const [restoreAccordion, setRestoreAccordion] = useState<string | null>(null);

  const fetchNetworkTip = async (targetNet: ZcashNetwork = network) => {
    if (targetNet === "testnet") {
      setChainTip(getOfflineTip("testnet"));
      return;
    }
    setRefreshingTip(true);
    try {
      const res = await fetch("/api/zcash/stats?network=mainnet");
      if (res.ok) {
        const data: ChainTipInfo = await res.json();
        if (typeof data.height === "number") setChainTip(data);
      }
    } catch {
      setChainTip(getOfflineTip("mainnet"));
    } finally {
      setRefreshingTip(false);
    }
  };

  useEffect(() => {
    fetchNetworkTip(network);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [network]);

  const guardInput = (raw: string): boolean => {
    const check = detectWalletSecret(raw);
    if (check.detected) {
      setSecretAlert(check.reason);
      return true;
    }
    setSecretAlert(null);
    return false;
  };

  const resetAll = () => {
    setSecretAlert(null);
    setActiveDemo(null);
    setTxidInput("");
    setManualTxHeightInput("");
    setPaymentWalletHeightInput("");
    setTxLookup(null);
    setPaymentChecked(false);
    setSimulatedWalletHeight(null);
    setSyncWalletHeightInput("");
    setPrevSyncHeight(null);
    setSyncChecked(false);
    setRestoreHeightText("");
    setRestoreChecked(false);
    setView("home");
  };

  // --- One-Click Sample Scenarios (Demo A, B, C) ---
  const openDemoA = () => {
    setSecretAlert(null);
    setNetwork("mainnet");
    setActiveDemo("a");
    setPaymentMode("manual");
    const txH = Math.min(
      SAMPLE_SCENARIOS.demoA_missingPayment.txBlockHeight,
      Math.max(10_000, chainTip.height - 500)
    );
    const wH = Math.max(0, txH - 2_400);
    setManualTxHeightInput(String(txH));
    setPaymentWalletHeightInput(String(wH));
    setTxLookup(null);
    setSimulatedWalletHeight(null);
    setPaymentChecked(true);
    setShowPaymentDetails(false);
    setView("payment");
  };

  const openDemoB = () => {
    setSecretAlert(null);
    setNetwork("mainnet");
    setActiveDemo("b");
    const wH = Math.max(
      0,
      chainTip.height - SAMPLE_SCENARIOS.demoB_walletSync.blocksBehindOffset
    );
    setSyncWalletHeightInput(String(wH));
    setPrevSyncHeight(null);
    setSyncChecked(true);
    setView("sync");
  };

  const openDemoC = () => {
    setSecretAlert(null);
    setNetwork("mainnet");
    setActiveDemo("c");
    setRestoreInput(SAMPLE_SCENARIOS.demoC_restoration.input);
    setRestoreHeightText(
      String(SAMPLE_SCENARIOS.demoC_restoration.input.restoredBirthdayHeight)
    );
    setRestoreChecked(true);
    setRestoreAccordion(null);
    setView("restore");
  };

  // --- Execute Investigation 1 ---
  const handleCheckPayment = async () => {
    setSimulatedWalletHeight(null);
    if (paymentMode === "txid") {
      const cleanedTx = txidInput.trim();
      if (!cleanedTx) {
        setTxLookup(null);
        setPaymentChecked(true);
        return;
      }
      setLookingUpTx(true);
      try {
        const res = await fetch("/api/zcash/tx", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ txid: cleanedTx, network }),
        });
        const data: NormalizedTxLookup = await res.json();
        setTxLookup(data);
      } catch {
        setTxLookup({
          status: "unavailable",
          network,
          blockHeight: null,
          timestampIso: null,
          provider: "Blockchair Zcash API",
          fetchedAtIso: new Date().toISOString(),
          message: "Lookup failed; use manual block height instead.",
        });
      } finally {
        setLookingUpTx(false);
        setPaymentChecked(true);
      }
    } else {
      setTxLookup(null);
      setPaymentChecked(true);
    }
  };

  // Computed Investigation 1 Result
  const paymentResult = useMemo(() => {
    const rawWallet = parseStrictHeight(paymentWalletHeightInput);
    const effectiveWallet =
      simulatedWalletHeight !== null ? simulatedWalletHeight : rawWallet;

    let txStatus: PaymentDiagnosticInput["txStatus"] = "manual";
    let txBlockHeight: number | null = parseStrictHeight(manualTxHeightInput);
    let providerLabel = "User-supplied transaction block (100% local)";
    let txTimestampIso: string | null = null;

    if (paymentMode === "txid") {
      if (txLookup) {
        txStatus =
          txLookup.status === "invalid_txid" ? "not_found" : txLookup.status;
        txBlockHeight = txLookup.blockHeight;
        providerLabel = txLookup.provider;
        txTimestampIso = txLookup.timestampIso;
      } else {
        txStatus = "manual";
        txBlockHeight = null;
        providerLabel = "No lookup performed";
      }
    } else if (activeDemo === "a") {
      providerLabel = "Demo A · Verified Mainnet tip + fictional wallet height";
    }

    return diagnoseMissingPayment({
      network,
      txStatus,
      txBlockHeight,
      txTimestampIso,
      walletScannedHeight: effectiveWallet,
      chainTip,
      providerLabel,
    });
  }, [
    paymentMode,
    txLookup,
    manualTxHeightInput,
    paymentWalletHeightInput,
    simulatedWalletHeight,
    network,
    chainTip,
    activeDemo,
  ]);

  // Computed Investigation 2 Result
  const syncResult = useMemo(() => {
    const wH = parseStrictHeight(syncWalletHeightInput);
    return diagnoseWalletSync({
      walletScannedHeight: wH,
      previousScannedHeight: prevSyncHeight,
      chainTip,
    });
  }, [syncWalletHeightInput, prevSyncHeight, chainTip]);

  // Computed Investigation 3 Result
  const restoreResult = useMemo(
    () => runRecoveryDiagnostic(restoreInput, { chainTip }),
    [restoreInput, chainTip]
  );

  // Privacy-conscious sanitized support report (NO TXIDs, NO addresses, NO keys)
  const copySanitizedReport = async (category: ActiveView) => {
    const lines = [
      `# ZecRecall Sanitized Diagnostic Summary`,
      `- Category: ${category}`,
      `- Network: ${network.toUpperCase()}`,
      `- Chain Tip: Block ${chainTip.height.toLocaleString()} (${chainTip.source})`,
      `- Data Freshness: ${chainTip.timestampIso}`,
    ];
    if (category === "payment") {
      lines.push(
        `- Finding: ${paymentResult.headline}`,
        `- Transaction Block: ${paymentResult.txBlockHeight?.toLocaleString() ?? "Not available"}`,
        `- Wallet Scanned Height: ${paymentResult.walletScannedHeight?.toLocaleString() ?? "Not provided"}`,
        `- Remaining Blocks to Reach Tx: ${paymentResult.blocksToReachTx?.toLocaleString() ?? "N/A"}`,
        `- Next Step: ${paymentResult.nextAction}`,
        `- Privacy Note: Transaction IDs, addresses, and wallet secrets are excluded.`
      );
    } else if (category === "sync") {
      lines.push(
        `- Finding: ${syncResult.headline}`,
        `- Wallet Scanned Height: ${syncResult.walletScannedHeight?.toLocaleString() ?? "Not provided"}`,
        `- Blocks Behind Tip: ${syncResult.blocksBehind?.toLocaleString() ?? "N/A"}`,
        `- Next Step: ${syncResult.nextAction}`
      );
    } else if (category === "restore") {
      lines.push(
        `- Finding: ${restoreResult.headline}`,
        `- Estimated First Use: ${restoreResult.input.firstUseDateIso} (~${restoreResult.estimatedFirstUseHeight.toLocaleString()})`,
        `- Restored Height: ${restoreResult.input.restoredBirthdayHeight?.toLocaleString() ?? "Not provided"}`,
        `- Suggested Starting Block: ${restoreResult.recommendedSafeHeight.toLocaleString()}`
      );
    }
    await navigator.clipboard.writeText(lines.join("\n"));
    setCopiedReport(true);
    setTimeout(() => setCopiedReport(false), 2000);
  };

  const toneBadge = (tone: "positive" | "attention" | "neutral" | "error") =>
    ({
      positive: "bg-emerald-500",
      attention: "bg-amber-500",
      neutral: "bg-zinc-400",
      error: "bg-red-500",
    })[tone];

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-zinc-900">
      {/* Minimal Header */}
      <header className="border-b border-stone-200/80 bg-[#FAF9F6]/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-5 py-4">
          <button
            type="button"
            onClick={() => setView("home")}
            className="flex items-center gap-2.5 text-left"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-900 font-mono text-xs font-bold text-[#F4B728]">
              ZR
            </span>
            <span className="text-base font-semibold tracking-tight text-zinc-900">
              ZecRecall
            </span>
          </button>

          <nav className="flex items-center gap-5 text-sm text-zinc-600">
            <button
              type="button"
              onClick={() => setShowHowItWorks(true)}
              className="hover:text-zinc-900 transition"
            >
              How it works
            </button>
            <a
              href="https://github.com/Expat-Q/ZecRecall"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 hover:text-zinc-900 transition"
            >
              GitHub <ExternalLink className="h-3.5 w-3.5 opacity-60" />
            </a>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-5 py-8 sm:py-12">
        {secretAlert && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-900"
          >
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <div>
              <p className="font-semibold">Secret Guardrail Activated</p>
              <p className="mt-0.5">{secretAlert}</p>
            </div>
          </div>
        )}

        <AnimatePresence mode="wait">
          {/* ==================== HOMEPAGE ("Where's my Zcash?") ==================== */}
          {view === "home" && (
            <motion.section
              key="home"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22 }}
              className="space-y-7"
            >
              <div className="text-center">
                <h1 className="text-3xl font-semibold tracking-tight text-zinc-900 sm:text-5xl">
                  Where&rsquo;s my Zcash?
                </h1>
                <p className="mx-auto mt-3 max-w-lg text-base text-zinc-600">
                  Troubleshoot missing payments, incomplete wallet history and
                  synchronisation issues.
                </p>
              </div>

              {/* Three Simple Choices */}
              <div className="space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  What happened?
                </p>

                <div className="grid grid-cols-1 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveDemo(null);
                      setPaymentChecked(false);
                      setView("payment");
                    }}
                    className="group flex items-center justify-between gap-4 rounded-2xl border border-stone-200 bg-white p-5 text-left shadow-sm transition hover:border-zinc-900"
                  >
                    <div>
                      <p className="text-base font-semibold text-zinc-900">
                        1. I haven&rsquo;t received a payment.
                      </p>
                      <p className="mt-1 text-sm text-zinc-600">
                        Check whether a transaction has been confirmed and
                        whether your wallet has reached its block.
                      </p>
                    </div>
                    <ArrowRight className="h-5 w-5 shrink-0 text-zinc-400 transition group-hover:translate-x-0.5 group-hover:text-zinc-900" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setActiveDemo(null);
                      setSyncChecked(false);
                      setView("sync");
                    }}
                    className="group flex items-center justify-between gap-4 rounded-2xl border border-stone-200 bg-white p-5 text-left shadow-sm transition hover:border-zinc-900"
                  >
                    <div>
                      <p className="text-base font-semibold text-zinc-900">
                        2. My wallet isn&rsquo;t syncing.
                      </p>
                      <p className="mt-1 text-sm text-zinc-600">
                        Compare your wallet&rsquo;s scanned height with the
                        Zcash network.
                      </p>
                    </div>
                    <ArrowRight className="h-5 w-5 shrink-0 text-zinc-400 transition group-hover:translate-x-0.5 group-hover:text-zinc-900" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setActiveDemo(null);
                      setRestoreChecked(false);
                      setView("restore");
                    }}
                    className="group flex items-center justify-between gap-4 rounded-2xl border border-stone-200 bg-white p-5 text-left shadow-sm transition hover:border-zinc-900"
                  >
                    <div>
                      <p className="text-base font-semibold text-zinc-900">
                        3. I restored my wallet and my balance is missing.
                      </p>
                      <p className="mt-1 text-sm text-zinc-600">
                        Check whether your wallet may have skipped earlier
                        transaction history.
                      </p>
                    </div>
                    <ArrowRight className="h-5 w-5 shrink-0 text-zinc-400 transition group-hover:translate-x-0.5 group-hover:text-zinc-900" />
                  </button>
                </div>
              </div>

              {/* Prominent One-Click Demo + Reassurance */}
              <div className="flex flex-col items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={openDemoA}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-900 px-6 py-3 text-sm font-medium text-white shadow-sm hover:bg-zinc-800 transition"
                >
                  <Sparkles className="h-4 w-4 text-[#F4B728]" />
                  Try a sample case
                </button>
                <p className="inline-flex items-center gap-1.5 text-xs text-zinc-500">
                  <Lock className="h-3.5 w-3.5 text-zinc-400" />
                  No seed phrase. No private keys. No wallet connection
                  required.
                </p>
              </div>
            </motion.section>
          )}

          {/* ==================== INVESTIGATION 1: MISSING PAYMENT ==================== */}
          {view === "payment" && (
            <motion.section
              key="payment"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="space-y-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <button
                  type="button"
                  onClick={resetAll}
                  className="inline-flex items-center gap-1 font-medium text-zinc-600 hover:text-zinc-900"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Start over
                </button>
                {activeDemo && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={openDemoA}
                      className={`rounded-full px-3 py-1 font-medium ${
                        activeDemo === "a"
                          ? "bg-[#F4B728] text-zinc-950"
                          : "border border-stone-300 bg-white text-zinc-700"
                      }`}
                    >
                      Demo A · Payment
                    </button>
                    <button
                      type="button"
                      onClick={openDemoB}
                      className="rounded-full border border-stone-300 bg-white px-3 py-1 text-zinc-700 hover:bg-stone-50"
                    >
                      Demo B · Sync
                    </button>
                    <button
                      type="button"
                      onClick={openDemoC}
                      className="rounded-full border border-stone-300 bg-white px-3 py-1 text-zinc-700 hover:bg-stone-50"
                    >
                      Demo C · Restore
                    </button>
                  </div>
                )}
              </div>

              {/* Input Card */}
              <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h1 className="text-xl font-semibold text-zinc-900">
                      Check a missing payment
                    </h1>
                    <p className="mt-0.5 text-xs text-zinc-500">
                      Compare the transaction&rsquo;s block with your
                      wallet&rsquo;s latest scanned block.
                    </p>
                  </div>
                  <div className="inline-flex rounded-lg border border-stone-200 bg-[#FAF9F6] p-0.5 text-xs">
                    {(["mainnet", "testnet"] as ZcashNetwork[]).map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setNetwork(n)}
                        className={`rounded-md px-2.5 py-1 capitalize font-medium ${
                          network === n
                            ? "bg-white text-zinc-900 shadow-sm"
                            : "text-zinc-500"
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Step 1: TXID or Manual Block Height */}
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-zinc-800">
                      Step 1 · Transaction information
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setPaymentMode(
                          paymentMode === "txid" ? "manual" : "txid"
                        );
                        setPaymentChecked(false);
                      }}
                      className="text-xs font-medium text-zinc-700 underline underline-offset-2 hover:text-zinc-950"
                    >
                      {paymentMode === "txid"
                        ? "I know the transaction's block height"
                        : "Look up by transaction ID instead"}
                    </button>
                  </div>

                  {paymentMode === "txid" ? (
                    <div className="space-y-2">
                      <input
                        type="text"
                        placeholder="64-character Zcash transaction ID"
                        value={txidInput}
                        onChange={(e) => {
                          if (!guardInput(e.target.value)) {
                            setTxidInput(e.target.value);
                          }
                        }}
                        className="w-full rounded-xl border border-stone-300 bg-[#FAF9F6] px-4 py-3 font-mono text-xs text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none"
                      />
                      <p className="rounded-xl bg-[#FAF9F6] border border-stone-200/80 px-3.5 py-2.5 text-[11px] leading-relaxed text-zinc-600">
                        <strong className="text-zinc-800">
                          Privacy notice:
                        </strong>{" "}
                        Looking up a transaction ID sends it to{" "}
                        <span className="font-mono">api.blockchair.com</span>{" "}
                        to retrieve its block height and confirmation status.
                        Prefer not to share a TXID externally? Switch to{" "}
                        <button
                          type="button"
                          onClick={() => setPaymentMode("manual")}
                          className="font-semibold text-zinc-900 underline"
                        >
                          manual block height
                        </button>{" "}
                        for a 100% local check.
                      </p>
                    </div>
                  ) : (
                    <input
                      type="text"
                      inputMode="numeric"
                      placeholder="Transaction block height (e.g. 3695000)"
                      value={manualTxHeightInput}
                      onChange={(e) => {
                        if (!guardInput(e.target.value)) {
                          setActiveDemo(null);
                          setManualTxHeightInput(e.target.value);
                        }
                      }}
                      className="w-full rounded-xl border border-stone-300 bg-[#FAF9F6] px-4 py-3 font-mono text-sm text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none"
                    />
                  )}
                </div>

                {/* Step 2: Wallet Scanned Height */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-zinc-800">
                      Step 2 · Your wallet&rsquo;s latest scanned block height
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowWhereHeight((v) => !v)}
                      className="inline-flex items-center gap-1 text-xs text-zinc-600 hover:text-zinc-900"
                    >
                      <HelpCircle className="h-3.5 w-3.5" /> Where can I find
                      this?
                    </button>
                  </div>
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="e.g. 3692600"
                    value={paymentWalletHeightInput}
                    onChange={(e) => {
                      if (!guardInput(e.target.value)) {
                        setActiveDemo(null);
                        setSimulatedWalletHeight(null);
                        setPaymentWalletHeightInput(e.target.value);
                      }
                    }}
                    className="w-full rounded-xl border border-stone-300 bg-[#FAF9F6] px-4 py-3 font-mono text-sm text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none"
                  />
                  {showWhereHeight && (
                    <p className="rounded-xl bg-[#FAF9F6] border border-stone-200 p-3 text-xs leading-relaxed text-zinc-600">
                      In <strong>Zodl (Zashi)</strong>, <strong>Zingo!</strong>,
                      or <strong>YWallet</strong>, open the sync status bar or{" "}
                      <strong>Settings → Server / Sync Status</strong> to read
                      your wallet&rsquo;s current scanned block number.
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  disabled={lookingUpTx}
                  onClick={handleCheckPayment}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-900 px-5 py-3.5 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-60 transition"
                >
                  {lookingUpTx ? (
                    <>
                      <RefreshCw className="h-4 w-4 animate-spin" /> Checking
                      transaction...
                    </>
                  ) : (
                    <>Check payment</>
                  )}
                </button>
              </div>

              {/* Result Section */}
              {paymentChecked && (
                <div className="space-y-5">
                  <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 rounded-full border border-stone-200 bg-[#FAF9F6] px-3 py-1 text-xs font-medium text-zinc-700">
                        <span
                          className={`h-2 w-2 rounded-full ${toneBadge(
                            paymentResult.tone
                          )}`}
                        />
                        {activeDemo === "a"
                          ? "Demo A · Confirmed payment scenario"
                          : "Payment diagnosis"}
                      </span>
                      <button
                        type="button"
                        onClick={() => copySanitizedReport("payment")}
                        className="inline-flex items-center gap-1 text-xs font-medium text-zinc-600 hover:text-zinc-900"
                      >
                        {copiedReport ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        {copiedReport ? "Copied summary" : "Copy support report"}
                      </button>
                    </div>

                    <h2 className="mt-4 text-2xl font-semibold tracking-tight text-zinc-900">
                      {paymentResult.headline}
                    </h2>
                    <p className="mt-2.5 text-sm leading-relaxed text-zinc-600 sm:text-base">
                      {paymentResult.explanation}
                    </p>

                    <div className="mt-5 rounded-xl border border-[#F4B728]/60 bg-[#FFFDF5] p-4">
                      <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                        What to do next
                      </p>
                      <p className="mt-1 text-sm font-medium text-zinc-900">
                        {paymentResult.nextAction}
                      </p>
                    </div>
                  </div>

                  {/* Signature Interactive Payment Timeline */}
                  <PaymentTimeline
                    result={paymentResult}
                    simulatedWalletHeight={simulatedWalletHeight}
                    onSimulateHeightChange={setSimulatedWalletHeight}
                  />

                  {/* Expandable "How did we determine this?" */}
                  <div className="rounded-2xl border border-stone-200 bg-white">
                    <button
                      type="button"
                      onClick={() => setShowPaymentDetails((v) => !v)}
                      className="flex w-full items-center justify-between px-6 py-4 text-left text-sm font-medium text-zinc-900"
                    >
                      <span>How did we determine this?</span>
                      <ChevronDown
                        className={`h-4 w-4 text-zinc-400 transition ${
                          showPaymentDetails ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                    {showPaymentDetails && (
                      <div className="space-y-4 border-t border-stone-100 px-6 py-4 text-xs text-zinc-600">
                        <div>
                          <p className="font-semibold text-zinc-900">
                            Supporting evidence
                          </p>
                          <ul className="mt-1.5 space-y-1 list-disc pl-4">
                            {paymentResult.supportingEvidence.map((e, i) => (
                              <li key={i}>{e}</li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <p className="font-semibold text-zinc-900">
                            What remains unknown
                          </p>
                          <ul className="mt-1.5 space-y-1 list-disc pl-4">
                            {paymentResult.whatRemainsUnknown.map((u, i) => (
                              <li key={i}>{u}</li>
                            ))}
                          </ul>
                        </div>
                        <p className="font-mono text-[11px] text-zinc-500">
                          Source: {paymentResult.dataSourceLabel} · Freshness:{" "}
                          {paymentResult.freshnessIso.slice(0, 19)}Z
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </motion.section>
          )}

          {/* ==================== INVESTIGATION 2: WALLET SYNC ==================== */}
          {view === "sync" && (
            <motion.section
              key="sync"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="space-y-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <button
                  type="button"
                  onClick={resetAll}
                  className="inline-flex items-center gap-1 font-medium text-zinc-600 hover:text-zinc-900"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Start over
                </button>
                {activeDemo && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={openDemoA}
                      className="rounded-full border border-stone-300 bg-white px-3 py-1 text-zinc-700"
                    >
                      Demo A · Payment
                    </button>
                    <button
                      type="button"
                      onClick={openDemoB}
                      className="rounded-full bg-[#F4B728] px-3 py-1 font-medium text-zinc-950"
                    >
                      Demo B · Sync
                    </button>
                    <button
                      type="button"
                      onClick={openDemoC}
                      className="rounded-full border border-stone-300 bg-white px-3 py-1 text-zinc-700"
                    >
                      Demo C · Restore
                    </button>
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h1 className="text-xl font-semibold text-zinc-900">
                      Check wallet synchronisation
                    </h1>
                    <p className="mt-0.5 text-xs text-zinc-500">
                      Compare your wallet&rsquo;s scanned block height against
                      the Zcash network.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => fetchNetworkTip(network)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-[#FAF9F6] px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-stone-100"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${
                        refreshingTip ? "animate-spin" : ""
                      }`}
                    />
                    Tip #{chainTip.height.toLocaleString()}
                  </button>
                </div>

                <label className="block">
                  <span className="text-xs font-semibold text-zinc-800">
                    What block has your wallet scanned up to?
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder={`e.g. ${(chainTip.height - 1250).toString()}`}
                    value={syncWalletHeightInput}
                    onChange={(e) => {
                      if (!guardInput(e.target.value)) {
                        setActiveDemo(null);
                        setSyncWalletHeightInput(e.target.value);
                      }
                    }}
                    className="mt-1.5 w-full rounded-xl border border-stone-300 bg-[#FAF9F6] px-4 py-3 font-mono text-sm text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none"
                  />
                </label>

                <button
                  type="button"
                  onClick={() => setSyncChecked(true)}
                  className="w-full rounded-xl bg-zinc-900 px-5 py-3.5 text-sm font-medium text-white hover:bg-zinc-800 transition"
                >
                  Check synchronisation
                </button>
              </div>

              {syncChecked && (
                <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 rounded-full border border-stone-200 bg-[#FAF9F6] px-3 py-1 text-xs font-medium text-zinc-700">
                      <span
                        className={`h-2 w-2 rounded-full ${toneBadge(
                          syncResult.tone
                        )}`}
                      />
                      {syncResult.dataSourceLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() => copySanitizedReport("sync")}
                      className="inline-flex items-center gap-1 text-xs font-medium text-zinc-600 hover:text-zinc-900"
                    >
                      {copiedReport ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      {copiedReport ? "Copied summary" : "Copy support report"}
                    </button>
                  </div>

                  <div>
                    <h2 className="text-2xl font-semibold text-zinc-900">
                      {syncResult.headline}
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-zinc-600">
                      {syncResult.explanation}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
                    <div className="rounded-xl border border-stone-200/80 bg-[#FAF9F6] p-3.5">
                      <span className="text-zinc-500">Wallet scanned</span>
                      <p className="mt-1 font-mono text-base font-semibold text-zinc-900">
                        {syncResult.walletScannedHeight?.toLocaleString() ?? "—"}
                      </p>
                    </div>
                    <div className="rounded-xl border border-stone-200/80 bg-[#FAF9F6] p-3.5">
                      <span className="text-zinc-500">Current network tip</span>
                      <p className="mt-1 font-mono text-base font-semibold text-emerald-700">
                        {syncResult.chainTipHeight?.toLocaleString() ?? "—"}
                      </p>
                    </div>
                    <div className="rounded-xl border border-stone-200/80 bg-[#FAF9F6] p-3.5">
                      <span className="text-zinc-500">Blocks remaining</span>
                      <p className="mt-1 font-mono text-base font-semibold text-amber-700">
                        {syncResult.blocksBehind?.toLocaleString() ?? "—"}
                      </p>
                      {syncResult.approxHistoricalTimeSpan && (
                        <p className="mt-0.5 text-[11px] text-zinc-500">
                          {syncResult.approxHistoricalTimeSpan}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Optional Second-Observation Comparison */}
                  {syncResult.walletScannedHeight !== null && (
                    <div className="rounded-xl border border-stone-200 bg-[#FAF9F6] p-4 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-medium text-zinc-800">
                          Check whether scanning is advancing
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setPrevSyncHeight(syncResult.walletScannedHeight)
                          }
                          className="rounded-lg border border-stone-300 bg-white px-2.5 py-1 font-medium text-zinc-800 hover:bg-stone-50"
                        >
                          Save block {syncResult.walletScannedHeight.toLocaleString()}{" "}
                          as 1st check
                        </button>
                      </div>
                      {syncResult.observationDelta && (
                        <p className="mt-2 text-zinc-700">
                          {syncResult.observationDelta.summary}
                        </p>
                      )}
                    </div>
                  )}

                  <div className="rounded-xl border border-[#F4B728]/60 bg-[#FFFDF5] p-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                      What to do next
                    </p>
                    <p className="mt-1 text-sm font-medium text-zinc-900">
                      {syncResult.nextAction}
                    </p>
                  </div>

                  <ul className="space-y-1 text-[11px] text-zinc-500 list-disc pl-4">
                    {syncResult.limitations.map((l, i) => (
                      <li key={i}>{l}</li>
                    ))}
                  </ul>
                </div>
              )}
            </motion.section>
          )}

          {/* ==================== INVESTIGATION 3: RESTORED WALLET ==================== */}
          {view === "restore" && (
            <motion.section
              key="restore"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="space-y-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <button
                  type="button"
                  onClick={resetAll}
                  className="inline-flex items-center gap-1 font-medium text-zinc-600 hover:text-zinc-900"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Start over
                </button>
                {activeDemo && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={openDemoA}
                      className="rounded-full border border-stone-300 bg-white px-3 py-1 text-zinc-700"
                    >
                      Demo A · Payment
                    </button>
                    <button
                      type="button"
                      onClick={openDemoB}
                      className="rounded-full border border-stone-300 bg-white px-3 py-1 text-zinc-700"
                    >
                      Demo B · Sync
                    </button>
                    <button
                      type="button"
                      onClick={openDemoC}
                      className="rounded-full bg-[#F4B728] px-3 py-1 font-medium text-zinc-950"
                    >
                      Demo C · Restore
                    </button>
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm space-y-4">
                <div>
                  <h1 className="text-xl font-semibold text-zinc-900">
                    Check a restored wallet
                  </h1>
                  <p className="mt-0.5 text-xs text-zinc-500">
                    See if your restoration starting height skipped earlier
                    history.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="block text-xs">
                    <span className="font-semibold text-zinc-800">
                      When did you first use your wallet?
                    </span>
                    <input
                      type="date"
                      value={restoreInput.firstUseDateIso}
                      onChange={(e) =>
                        setRestoreInput((p) => ({
                          ...p,
                          firstUseDateIso: e.target.value,
                        }))
                      }
                      className="mt-1.5 w-full rounded-xl border border-stone-300 bg-[#FAF9F6] px-3.5 py-2.5 font-mono text-sm text-zinc-900"
                    />
                  </label>

                  <label className="block text-xs">
                    <span className="font-semibold text-zinc-800">
                      What block height did you restore from?
                    </span>
                    <input
                      type="text"
                      inputMode="numeric"
                      placeholder="e.g. 2850000 (optional)"
                      value={restoreHeightText}
                      onChange={(e) => {
                        if (!guardInput(e.target.value)) {
                          setActiveDemo(null);
                          setRestoreHeightText(e.target.value);
                          setRestoreInput((p) => ({
                            ...p,
                            restoredBirthdayHeight: parseStrictHeight(
                              e.target.value
                            ),
                          }));
                        }
                      }}
                      className="mt-1.5 w-full rounded-xl border border-stone-300 bg-[#FAF9F6] px-3.5 py-2.5 font-mono text-sm text-zinc-900"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
                  <label className="block">
                    <span className="font-medium text-zinc-700">
                      Date certainty
                    </span>
                    <select
                      value={restoreInput.dateConfidence}
                      onChange={(e) =>
                        setRestoreInput((p) => ({
                          ...p,
                          dateConfidence: e.target.value as DateConfidence,
                        }))
                      }
                      className="mt-1 w-full rounded-xl border border-stone-300 bg-[#FAF9F6] px-3 py-2 text-zinc-900"
                    >
                      <option value="exact_day">Exact day (±3d buffer)</option>
                      <option value="same_month">
                        Around that month (±21d buffer)
                      </option>
                      <option value="same_year">
                        Around that year (±90d buffer)
                      </option>
                      <option value="unsure">Not sure (±180d buffer)</option>
                    </select>
                  </label>

                  <label className="block">
                    <span className="font-medium text-zinc-700">Wallet app</span>
                    <select
                      value={restoreInput.restoreWallet}
                      onChange={(e) => {
                        const w = e.target.value as WalletFamily;
                        setRestoreInput((p) => ({
                          ...p,
                          restoreWallet: w,
                          originWallet: w,
                        }));
                      }}
                      className="mt-1 w-full rounded-xl border border-stone-300 bg-[#FAF9F6] px-3 py-2 text-zinc-900"
                    >
                      {WALLET_OPTIONS.map((w) => (
                        <option key={w.value} value={w.value}>
                          {w.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <button
                  type="button"
                  onClick={() => setRestoreChecked(true)}
                  className="w-full rounded-xl bg-zinc-900 px-5 py-3.5 text-sm font-medium text-white hover:bg-zinc-800 transition"
                >
                  Check restored wallet
                </button>
              </div>

              {restoreChecked && (
                <div className="space-y-5">
                  <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-2 rounded-full border border-stone-200 bg-[#FAF9F6] px-3 py-1 text-xs font-medium text-zinc-700">
                        <span
                          className={`h-2 w-2 rounded-full ${
                            restoreResult.skippedRange
                              ? "bg-amber-500"
                              : "bg-emerald-500"
                          }`}
                        />
                        {restoreResult.skippedRange
                          ? "History may have been skipped"
                          : "Restoration check"}
                      </span>
                      <button
                        type="button"
                        onClick={() => copySanitizedReport("restore")}
                        className="inline-flex items-center gap-1 text-xs font-medium text-zinc-600 hover:text-zinc-900"
                      >
                        {copiedReport ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        {copiedReport ? "Copied summary" : "Copy support report"}
                      </button>
                    </div>
                    <h2 className="mt-4 text-2xl font-semibold text-zinc-900">
                      {restoreResult.skippedRange
                        ? "Your wallet may have missed earlier transactions."
                        : restoreInput.restoredBirthdayHeight
                          ? "Your scanning range looks consistent."
                          : "Suggested starting block calculated."}
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-zinc-600">
                      {restoreResult.summary}
                    </p>
                    <div className="mt-4 rounded-xl border border-[#F4B728]/60 bg-[#FFFDF5] p-4">
                      <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                        Suggested next step
                      </p>
                      <p className="mt-1 text-sm font-medium text-zinc-900">
                        Rescan {restoreResult.playbook.displayName} from block{" "}
                        {restoreResult.recommendedSafeHeight.toLocaleString()}{" "}
                        or earlier.
                      </p>
                    </div>
                  </div>

                  <SimpleScanningTimeline result={restoreResult} />

                  {/* Expandable Technical Details & Playbook */}
                  <div className="divide-y divide-stone-200 rounded-2xl border border-stone-200 bg-white">
                    <div>
                      <button
                        type="button"
                        onClick={() =>
                          setRestoreAccordion(
                            restoreAccordion === "wallet" ? null : "wallet"
                          )
                        }
                        className="flex w-full items-center justify-between px-6 py-4 text-left text-sm font-medium text-zinc-900"
                      >
                        <span>
                          Wallet instructions ({restoreResult.playbook.displayName})
                        </span>
                        <ChevronDown
                          className={`h-4 w-4 text-zinc-400 transition ${
                            restoreAccordion === "wallet" ? "rotate-180" : ""
                          }`}
                        />
                      </button>
                      {restoreAccordion === "wallet" && (
                        <ol className="space-y-2 border-t border-stone-100 px-6 py-4 text-xs text-zinc-600 list-decimal pl-10">
                          {restoreResult.playbook.rescanSteps.map((s, i) => (
                            <li key={i}>
                              <strong className="text-zinc-900">
                                {s.title}:
                              </strong>{" "}
                              {s.detail}
                            </li>
                          ))}
                        </ol>
                      )}
                    </div>

                    <div>
                      <button
                        type="button"
                        onClick={() =>
                          setRestoreAccordion(
                            restoreAccordion === "tech" ? null : "tech"
                          )
                        }
                        className="flex w-full items-center justify-between px-6 py-4 text-left text-sm font-medium text-zinc-900"
                      >
                        <span>Technical details &amp; limitations</span>
                        <ChevronDown
                          className={`h-4 w-4 text-zinc-400 transition ${
                            restoreAccordion === "tech" ? "rotate-180" : ""
                          }`}
                        />
                      </button>
                      {restoreAccordion === "tech" && (
                        <div className="space-y-2 border-t border-stone-100 px-6 py-4 text-xs text-zinc-600">
                          <p>
                            Multi-era consensus checkpoints (150s pre-Blossom,
                            75s Blossom→NU7, 25s post-NU7). Legacy 75s drift:{" "}
                            <span className="font-mono font-semibold text-zinc-900">
                              {restoreResult.naiveDriftBlocks >= 0 ? "+" : ""}
                              {restoreResult.naiveDriftBlocks.toLocaleString()}{" "}
                              blocks
                            </span>
                            .
                          </p>
                          <ul className="space-y-1 list-disc pl-4">
                            {restoreResult.cannotProveWithoutSecrets.map(
                              (c, i) => (
                                <li key={i}>{c}</li>
                              )
                            )}
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </motion.section>
          )}
        </AnimatePresence>
      </main>

      {/* Clean How It Works Modal */}
      {showHowItWorks && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-md rounded-2xl border border-stone-200 bg-white p-6 shadow-xl">
            <button
              type="button"
              onClick={() => setShowHowItWorks(false)}
              className="absolute right-4 top-4 rounded-lg p-1 text-zinc-400 hover:bg-stone-100"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
            <h2 className="text-lg font-semibold text-zinc-900">
              How ZecRecall works
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-zinc-600">
              ZecRecall correlates public Zcash chain heights with your
              wallet&rsquo;s reported scanning state across three common issues:
              missing payments, lagging sync, and late restoration birthdays.
            </p>
            <p className="mt-3 text-xs leading-relaxed text-zinc-500">
              It never requests your seed phrase, viewing keys, or wallet
              addresses — and always separates confirmed blockchain facts from
              what cannot be proven without wallet secrets.
            </p>
            <button
              type="button"
              onClick={() => setShowHowItWorks(false)}
              className="mt-5 w-full rounded-xl bg-zinc-900 py-2.5 text-sm font-medium text-white hover:bg-zinc-800"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
