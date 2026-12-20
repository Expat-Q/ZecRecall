import { describe, expect, it } from "vitest";
import { getOfflineTip } from "@/lib/zcash/checkpoints";
import { diagnoseWalletSync } from "@/lib/zcash/sync-diagnostics";

describe("Investigation 2 — Wallet Synchronisation Diagnostics", () => {
  const tip = getOfflineTip("mainnet"); // 3,696,933

  it("reports at_tip when wallet height equals network tip", () => {
    const res = diagnoseWalletSync({
      walletScannedHeight: tip.height,
      chainTip: tip,
    });
    expect(res.code).toBe("at_tip");
    expect(res.blocksBehind).toBe(0);
  });

  it("calculates exact blocks behind when wallet is lagging", () => {
    const res = diagnoseWalletSync({
      walletScannedHeight: tip.height - 1_250,
      chainTip: tip,
    });
    expect(res.code).toBe("behind_network");
    expect(res.blocksBehind).toBe(1_250);
    expect(res.headline).toContain("1,250");
  });

  it("detects when wallet height exceeds retrieved network tip", () => {
    const res = diagnoseWalletSync({
      walletScannedHeight: tip.height + 500,
      chainTip: tip,
    });
    expect(res.code).toBe("ahead_of_tip");
  });

  it("compares two observations to verify whether scanning is advancing", () => {
    const advancing = diagnoseWalletSync({
      walletScannedHeight: tip.height - 1_000,
      previousScannedHeight: tip.height - 1_250,
      chainTip: tip,
    });
    expect(advancing.observationDelta?.blocksAdvanced).toBe(250);

    const unchanged = diagnoseWalletSync({
      walletScannedHeight: tip.height - 1_250,
      previousScannedHeight: tip.height - 1_250,
      chainTip: tip,
    });
    expect(unchanged.observationDelta?.blocksAdvanced).toBe(0);
  });

  it("handles unavailable network data and invalid/negative/decimal inputs cleanly", () => {
    expect(
      diagnoseWalletSync({ walletScannedHeight: 3_000_000, chainTip: null })
        .code
    ).toBe("network_unavailable");

    for (const bad of [null, -10, 3690000.5]) {
      expect(
        diagnoseWalletSync({
          walletScannedHeight: bad as number | null,
          chainTip: tip,
        }).code
      ).toBe("insufficient_info");
    }
  });
});
