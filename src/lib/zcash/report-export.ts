import type { DiagnosticResult } from "./types";

/**
 * Generates a sanitized Support-Desk Markdown ticket containing zero wallet secrets.
 */
export function formatDiagnosticMarkdown(result: DiagnosticResult): string {
  const lines: string[] = [
    `# ZecRecall Sanitized Diagnostic Report`,
    ``,
    `- **Generated:** ${result.generatedAtIso}`,
    `- **Network:** ${result.network.toUpperCase()}`,
    `- **Chain Data Source:** ${result.dataSource === "live_blockchair" ? "Live Blockchair API" : "Verified Offline Consensus Checkpoints"}`,
    `- **Chain Tip:** Block ${result.chainTip.height.toLocaleString()} (${result.chainTip.timestampIso.slice(0, 10)})`,
    `- **Severity:** ${result.severity.toUpperCase()} — ${result.headline}`,
    ``,
    `## 1. Non-Sensitive Configuration Summary`,
    `- **Origin Wallet:** ${result.input.originWallet}`,
    `- **Restore Wallet:** ${result.playbook.displayName}`,
    `- **Approx. First-Use Date:** ${result.input.firstUseDateIso} (confidence: ${result.input.dateConfidence})`,
    `- **Restored Birthday Height:** ${result.input.restoredBirthdayHeight?.toLocaleString() ?? "Not provided"}`,
    `- **Sync Progress:** ${result.input.syncPercent}%`,
    `- **Expected Pools:** ${result.input.expectedPools.join(", ")}`,
    `- **Reported Symptom:** ${result.input.symptom}`,
    ``,
    `## 2. Multi-Era Height Analysis`,
    `- **Estimated First-Use Height:** ${result.estimatedFirstUseHeight.toLocaleString()} (${result.estimatedFirstUseEra})`,
    `- **Legacy 75s Estimate (for comparison):** ${result.naive75sEstimateHeight.toLocaleString()} (drift: ${result.naiveDriftBlocks >= 0 ? "+" : ""}${result.naiveDriftBlocks.toLocaleString()} blocks)`,
    `- **Recommended Conservative Rescan Height:** **${result.recommendedSafeHeight.toLocaleString()}** (${result.safetyPaddingDays}-day safety buffer)`,
    result.skippedRange
      ? `- **Potentially Skipped Window:** Blocks ${result.skippedRange.fromHeight.toLocaleString()} → ${result.skippedRange.toHeight.toLocaleString()} (~${result.skippedRange.blockCount.toLocaleString()} blocks / ~${result.skippedRange.approxDays} days)`
      : `- **Potentially Skipped Window:** None detected`,
    ``,
    `## 3. Confirmed Configuration Issues`,
    ...(result.confirmedConfigIssues.length > 0
      ? result.confirmedConfigIssues.map((i) => `- ${i}`)
      : [`- None confirmed.`]),
    ``,
    `## 4. Possible Non-Birthday Causes`,
    ...result.possibleNonBirthdayCauses.map((i) => `- ${i}`),
    ``,
    `## 5. Recommended Next Actions`,
    ...result.nextActions.map((a, idx) => `${idx + 1}. ${a}`),
    ``,
    `## 6. Privacy & Epistemic Disclaimer`,
    ...result.cannotProveWithoutSecrets.map((d) => `- ${d}`),
    ``,
    `> **Zero-Secret Guarantee:** This report contains no recovery phrases, private keys, spending keys, or viewing keys.`,
  ];

  return lines.join("\n");
}

export function formatDiagnosticJson(result: DiagnosticResult): string {
  const sanitized = {
    schema: "zecrecall.diagnostic.v1",
    containsSecrets: false,
    ...result,
  };
  return JSON.stringify(sanitized, null, 2);
}
