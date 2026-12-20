# ZecRecall — Where's My Zcash?

**Category:** VI — Developer Tools & Infrastructure (Zcash Build Weekend 2026)  
**One-Line Pitch:** ZecRecall helps users troubleshoot missing Zcash payments, wallet synchronisation issues, and restoration problems without sharing their private keys.

## 1. Team
- **Name:** Expat-Q
- **Repository:** https://github.com/Expat-Q/ZecRecall
- **Role:** Product architecture, Zcash protocol research, full-stack engineering & testing
- **AI Assistance Disclosure:** Built with AI-assisted coding (Antigravity) under the participant's direction; all protocol consensus parameters, diagnostic classifications, and automated tests were reviewed and verified locally.

## 2. Project Description
- **What problem does your project solve?**
  When a Zcash payment hasn't appeared, a wallet falls behind, or a restored wallet shows a missing balance, users are left guessing — and neither a raw block explorer nor a wallet's built-in birthday picker correlates **transaction inclusion height**, **live network tip**, **wallet scanned height**, and **multi-era restoration checkpoints** together in one privacy-preserving diagnostic flow.
- **Who is it for?**
  Zcash users troubleshooting missing payments or slow sync, users restoring wallets, wallet support teams triaging tickets without handling secrets, and developers testing scanning/birthday edge cases.
- **How does it work?**
  Three focused investigations in one calm, zero-secret utility:
  1. **I haven't received a payment:** Look up a transaction ID via Blockchair (with explicit pre-lookup privacy disclosure) OR enter a transaction block height 100% locally. Correlates `[Wallet Scanned Height]` vs. `[Transaction Block]` vs. `[Live Network Tip]` on an interactive **Payment & Scanning Timeline** (including a live *"Simulate wallet catching up"* control that re-runs the real diagnostic engine).
  2. **My wallet isn't syncing:** Compares your wallet's scanned block height against the live Zcash network tip, calculates exact blocks behind, and supports a two-observation check to verify whether scanning is advancing.
  3. **I restored my wallet and my balance is missing:** Compares approximate first-use date against restoration height across Zcash's real multi-era block times (**150s** pre-Blossom, **75s** Blossom→NU7, **25s** post-NU7) with an interactive `Current vs. Suggested` scanning coverage timeline and wallet-specific playbooks (Zodl/Zashi, YWallet, Zingo!, Unstoppable, Cake).

## 3. Zcash Integration
- **How does your project use or contribute to Zcash?**
  Provides an independent, open-source Zcash troubleshooting engine (`src/lib/zcash/`) covering missing payment correlation, sync gap analysis, and multi-era birthday diagnostics.
- **Which Zcash tools, libraries or protocols does it use?**
  - Live read-only Blockchair Zcash API proxied through Next.js (`/api/zcash/stats`, `/api/zcash/block/[height]`, and privacy-conscious `POST /api/zcash/tx`) with automatic offline consensus checkpoint fallback.
  - Verified Zcash Mainnet & Testnet consensus upgrade heights (Genesis, Overwinter, Sapling `419,200`, Blossom `653,600`, Heartwood, Canopy, NU5 `1,687,104`, NU6 `2,726,400`, NU6.1 `3,146,400`, NU7 `3,543,405`, NU8 `3,685,000`).
- **What information remains private, if applicable?**
  Never requests recovery phrases, private keys, spending keys, viewing keys, wallet addresses, or wallet connections. An active **Secret Guardrail** (`secret-guard.ts`) blocks accidental pasting of seed phrases or keys. Transaction IDs are never placed in URLs, never logged, and excluded by default from copied support reports; users can always run 100% local checks using manual block heights.
- **Who can access this information, if applicable?**
  Only when a user explicitly submits a TXID for automatic lookup is that TXID sent to `api.blockchair.com` (disclosed inline beforehand). All other checks run locally with optional read-only public tip fetches.

## 4. Installation
- **Prerequisites:** Node.js `>= 20.x`, npm `>= 10.x`
- **Installation steps:**
  ```bash
  cd zecrecall
  npm install
  ```

## 5. Running the Project
- **Configuration requirements:** None. Zero API keys, zero database, zero `.env` files required.
- **Commands:**
  ```bash
  npm run dev      # http://localhost:3001
  npm run build && npm run start
  ```

## 6. Testing
- **Steps to test the project:**
  ```bash
  npm test
  npm run typecheck
  ```
- **Expected results:**
  All 28 automated Vitest tests across 5 test files (`payment-diagnostics.test.ts`, `sync-diagnostics.test.ts`, `diagnostics.test.ts`, `estimator.test.ts`, `secret-guard.test.ts`) pass offline.

## 7. Project Limitations
- **Epistemic boundaries:** Without a user's viewing key or seed phrase, ZecRecall cannot cryptographically prove that a confirmed shielded transaction belongs to a specific wallet or that scanning past a block decrypted a note.
- **Testnet TX lookup:** Blockchair's live transaction API supports Mainnet only; Testnet users can run the exact same check locally via manual block height entry.
