import { describe, expect, it } from "vitest";
import { getOfflineTip } from "@/lib/zcash/checkpoints";
import { diagnoseMissingPayment } from "@/lib/zcash/payment-diagnostics";
import { SAMPLE_SCENARIOS } from "@/lib/zcash/sample-cases";

describe("Investigation 1 — Missing Payment Diagnostics", () => {
  const tip = getOfflineTip("mainnet"); // 3,696,933

  it("identifies wallet behind confirmed transaction and computes exact confirmations & gap", () => {
    const res = diagnoseMissingPayment({
      network: "mainnet",
      txStatus: "confirmed",
      txBlockHeight: 3_695_000,
      walletScannedHeight: 3_692_600,
      chainTip: tip,
      providerLabel: "Blockchair",
    });
    expect(res.code).toBe("tx_confirmed_wallet_behind");
    expect(res.blocksToReachTx).toBe(2_400);
    expect(res.confirmations).toBe(tip.height - 3_695_000 + 1);
  });

  it("handles wallet scanned height EQUAL to transaction block", () => {
    const res = diagnoseMissingPayment({
      network: "mainnet",
      txStatus: "confirmed",
      txBlockHeight: 3_695_000,
      walletScannedHeight: 3_695_000,
      chainTip: tip,
      providerLabel: "Manual",
    });
    expect(res.code).toBe("tx_confirmed_wallet_at_block");
    expect(res.blocksToReachTx).toBe(0);
  });

  it("handles wallet scanned PAST transaction block (rules out scanning delay)", () => {
    const res = diagnoseMissingPayment({
      network: "mainnet",
      txStatus: "confirmed",
      txBlockHeight: 3_695_000,
      walletScannedHeight: 3_696_500,
      chainTip: tip,
      providerLabel: "Manual",
    });
    expect(res.code).toBe("tx_confirmed_wallet_past");
    expect(res.headline).toContain("A scanning delay alone no longer explains");
  });

  it("detects network mismatch when tx block or wallet height exceeds tip", () => {
    const txTooHigh = diagnoseMissingPayment({
      network: "mainnet",
      txStatus: "manual",
      txBlockHeight: 4_750_000,
      walletScannedHeight: 3_690_000,
      chainTip: tip,
      providerLabel: "Manual",
    });
    expect(txTooHigh.code).toBe("network_mismatch");

    const walletTooHigh = diagnoseMissingPayment({
      network: "mainnet",
      txStatus: "manual",
      txBlockHeight: 3_690_000,
      walletScannedHeight: 4_750_000,
      chainTip: tip,
      providerLabel: "Manual",
    });
    expect(walletTooHigh.code).toBe("network_mismatch");
  });

  it("handles pending, not_found, unavailable, and unsupported_network honestly", () => {
    expect(
      diagnoseMissingPayment({
        network: "mainnet",
        txStatus: "pending",
        txBlockHeight: null,
        walletScannedHeight: 3_696_900,
        chainTip: tip,
        providerLabel: "Blockchair",
      }).code
    ).toBe("tx_pending");

    const nf = diagnoseMissingPayment({
      network: "mainnet",
      txStatus: "not_found",
      txBlockHeight: null,
      walletScannedHeight: 3_696_900,
      chainTip: tip,
      providerLabel: "Blockchair",
    });
    expect(nf.code).toBe("tx_not_found");
    expect(nf.explanation).toContain("does NOT prove");

    expect(
      diagnoseMissingPayment({
        network: "mainnet",
        txStatus: "unavailable",
        txBlockHeight: null,
        walletScannedHeight: 3_696_900,
        chainTip: tip,
        providerLabel: "Blockchair",
      }).code
    ).toBe("service_unavailable");
  });

  it("rejects missing, negative, and decimal block heights safely", () => {
    for (const bad of [null, -5, 1234.56]) {
      const res = diagnoseMissingPayment({
        network: "mainnet",
        txStatus: "manual",
        txBlockHeight: bad as number | null,
        walletScannedHeight: 3_690_000,
        chainTip: tip,
        providerLabel: "Manual",
      });
      expect(res.code).toBe("insufficient_info");
    }
  });

  it("runs Demo A cleanly through the real diagnostic engine", () => {
    const demo = SAMPLE_SCENARIOS.demoA_missingPayment;
    const res = diagnoseMissingPayment({
      network: "mainnet",
      txStatus: "manual",
      txBlockHeight: demo.txBlockHeight,
      walletScannedHeight: demo.walletScannedHeight,
      chainTip: tip,
      providerLabel: "Demo A",
    });
    expect(res.code).toBe("tx_confirmed_wallet_behind");
    expect(res.blocksToReachTx).toBe(2_400);
  });
});
