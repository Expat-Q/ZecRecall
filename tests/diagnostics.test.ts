import { describe, expect, it } from "vitest";
import { runRecoveryDiagnostic } from "@/lib/zcash/diagnostics";
import { DIAGNOSTIC_PRESETS } from "@/lib/zcash/presets";
import {
  formatDiagnosticJson,
  formatDiagnosticMarkdown,
} from "@/lib/zcash/report-export";

describe("ZecRecall Diagnostic Engine", () => {
  it("flags critical skipped window for Post-NU7 25s Estimator Trap preset", () => {
    const res = runRecoveryDiagnostic(DIAGNOSTIC_PRESETS[0].input);
    expect(res.severity).toBe("critical");
    expect(res.skippedRange).not.toBeNull();
    expect(res.skippedRange!.blockCount).toBeGreaterThan(60_000);
    expect(res.recommendedSafeHeight).toBeLessThan(res.estimatedFirstUseHeight);
    expect(res.confirmedConfigIssues.length).toBeGreaterThan(0);
  });

  it("flags ZIP-316 internal change scope on Zodl/Zashi -> YWallet preset", () => {
    const res = runRecoveryDiagnostic(DIAGNOSTIC_PRESETS[2].input);
    expect(res.skippedRange).toBeNull();
    expect(
      res.possibleNonBirthdayCauses.some((c) => c.includes("ZIP-316"))
    ).toBe(true);
    expect(res.playbook.supportsInternalChangeToggle).toBe(true);
  });

  it("flags incomplete sync when syncPercent < 100", () => {
    const res = runRecoveryDiagnostic(DIAGNOSTIC_PRESETS[3].input);
    expect(
      res.confirmedConfigIssues.some((c) => c.includes("62%"))
    ).toBe(true);
  });

  it("detects restored height exceeding chain tip (network mismatch)", () => {
    const res = runRecoveryDiagnostic({
      ...DIAGNOSTIC_PRESETS[0].input,
      network: "mainnet",
      restoredBirthdayHeight: 4_750_000, // Testnet height entered on Mainnet
    });
    expect(
      res.confirmedConfigIssues.some((c) => c.includes("exceeds the current"))
    ).toBe(true);
  });

  it("always includes epistemic disclaimer and exports sanitized reports with zero secrets", () => {
    const res = runRecoveryDiagnostic(DIAGNOSTIC_PRESETS[1].input);
    expect(res.cannotProveWithoutSecrets.length).toBeGreaterThanOrEqual(3);
    const md = formatDiagnosticMarkdown(res);
    const json = JSON.parse(formatDiagnosticJson(res));
    expect(md).toContain("Zero-Secret Guarantee");
    expect(json.containsSecrets).toBe(false);
    expect(json.schema).toBe("zecrecall.diagnostic.v1");
  });
});
