import { describe, expect, it } from "vitest";
import { detectWalletSecret } from "@/lib/zcash/secret-guard";

describe("ZecRecall Secret Guardrail", () => {
  it("blocks a 12-word recovery seed phrase", () => {
    const res = detectWalletSecret(
      "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about"
    );
    expect(res.detected).toBe(true);
    expect(res.reason).toContain("12-word");
  });

  it("blocks Zcash viewing keys and spending keys", () => {
    expect(detectWalletSecret("uview1testkeypayload").detected).toBe(true);
    expect(detectWalletSecret("zxviews1saplingkey").detected).toBe(true);
    expect(detectWalletSecret("secret-extended-key-main1abc").detected).toBe(true);
  });

  it("blocks 64-char raw hex private keys", () => {
    const hex = "a".repeat(64);
    expect(detectWalletSecret(hex).detected).toBe(true);
  });

  it("allows normal numeric block heights", () => {
    expect(detectWalletSecret("3662000").detected).toBe(false);
    expect(detectWalletSecret("1,687,104").detected).toBe(false);
  });
});
