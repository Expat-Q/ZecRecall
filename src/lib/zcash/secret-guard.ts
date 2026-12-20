export interface SecretCheckResult {
  detected: boolean;
  reason: string | null;
}

const SECRET_PREFIXES = [
  "secret-extended-key-main",
  "secret-extended-key-test",
  "uview1",
  "uviewtest1",
  "uivk1",
  "uivktest1",
  "zxviews1",
  "zxviewtestsapling1",
  "xprv",
  "tprv",
];

/**
 * Client-side guardrail that detects if a user accidentally pastes a
 * BIP-39 recovery phrase, Zcash viewing key, or spending key into any field.
 * ZecRecall intentionally rejects all wallet secrets.
 */
export function detectWalletSecret(raw: string): SecretCheckResult {
  const trimmed = raw.trim();
  if (!trimmed) return { detected: false, reason: null };

  const lower = trimmed.toLowerCase();

  for (const prefix of SECRET_PREFIXES) {
    if (lower.includes(prefix)) {
      return {
        detected: true,
        reason: `Blocked input matching Zcash key prefix ("${prefix}"). ZecRecall never accepts viewing keys or spending keys.`,
      };
    }
  }

  // Detect 12, 15, 18, 21, or 24 lowercase alphabetic words (typical BIP-39 mnemonic)
  const words = trimmed.split(/\s+/).filter(Boolean);
  if (
    (words.length === 12 ||
      words.length === 15 ||
      words.length === 18 ||
      words.length === 21 ||
      words.length === 24) &&
    words.every((w) => /^[a-z]{3,10}$/.test(w))
  ) {
    return {
      detected: true,
      reason: `Blocked ${words.length}-word phrase that looks like a wallet recovery seed. Never paste your seed phrase into any web tool.`,
    };
  }

  // Detect 64-char raw hex private key
  if (/^(0x)?[0-9a-fA-F]{64}$/.test(trimmed)) {
    return {
      detected: true,
      reason:
        "Blocked 64-character hex string that resembles a private key. ZecRecall does not process keys.",
    };
  }

  return { detected: false, reason: null };
}
