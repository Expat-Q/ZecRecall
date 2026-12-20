# ZecRecall

**Live Demo:** https://zecrecall.vercel.app  
**Category:** Developer Tools & Infrastructure (Zcash Build Weekend 2026)

## 1. Team
- Name: lagoke10
- Role: Product architecture, Zcash protocol research, full-stack engineering, and testing *(AI-assisted development with Antigravity under participant direction; all consensus parameters, diagnostic rules, and tests were reviewed and verified locally.)*

## 2. Project Description
- What problem does your project solve?
  When a Zcash payment has not appeared, a wallet falls behind, or a restored wallet shows a missing balance, users are left guessing. Raw block explorers only show a transaction's block, and wallet restore screens only estimate a birthday — neither correlates **transaction inclusion height**, **live network tip**, **wallet scanned height**, and **multi-era restoration checkpoints** together without asking for wallet secrets.
- Who is it for?
  Zcash users troubleshooting missing payments, lagging sync, or restored wallets; wallet support teams triaging tickets safely without handling seeds or viewing keys; and Zcash developers testing scanning and multi-era birthday edge cases.
- How does it work?
  ZecRecall provides three focused troubleshooting investigations (plus three one-click demo cases: Demo A, Demo B, and Demo C) in a single privacy-preserving web utility:
  1. **I haven't received a payment:** Looks up a transaction ID via Blockchair (with explicit inline pre-lookup privacy disclosure) or accepts a manual block height 100% locally. Correlates `[Wallet Scanned Height]` vs. `[Transaction Block]` vs. `[Live Network Tip]` on an interactive **Payment & Scanning Timeline** with a live simulation slider that re-runs the real diagnostic engine.
  2. **My wallet isn't syncing:** Compares the wallet's scanned block height against the live Zcash network tip, calculates exact blocks behind, and supports a two-observation check to verify whether scanning is advancing.
  3. **I restored my wallet and my balance is missing:** Compares approximate first-use date against restoration height across Zcash's real multi-era block intervals (**150s** pre-Blossom, **75s** Blossom to NU7, **25s** post-NU7) with an interactive `Current vs. Suggested` scanning coverage timeline, wallet-specific playbooks (Zodl/Zashi, YWallet, Zingo!, Unstoppable, Cake), and sanitized support report export.

## 3. Zcash Integration
- How does your project use or contribute to Zcash?
  Provides an open-source, zero-secret Zcash diagnostic engine (`src/lib/zcash/`) and web workbench that helps users, support teams, and developers diagnose missing payments, sync lag, and multi-era restoration gaps across Mainnet and Testnet.
- Which Zcash tools, libraries or protocols does it use?
  - Live read-only Blockchair Zcash API (`api.blockchair.com`) proxied via Next.js Route Handlers (`/api/zcash/stats`, `/api/zcash/block/[height]`, and `POST /api/zcash/tx`) with automatic fallback to verified offline consensus checkpoints.
  - Verified Zcash Mainnet and Testnet consensus upgrade heights (Genesis, Overwinter, Sapling `419,200`, Blossom `653,600`, Heartwood, Canopy, NU5 Orchard `1,687,104`, NU6 `2,726,400`, NU6.1 `3,146,400`, NU7 `3,543,405`, NU8 `3,685,000`).
  - ZIP-316 internal/change scope troubleshooting and public `lightwalletd` (`zec.rocks`) wallet recovery playbooks.
- What information remains private, if applicable?
  ZecRecall never requests recovery phrases, private keys, spending keys, viewing keys, wallet addresses, or wallet connections. An active client-side **Secret Guardrail** (`src/lib/zcash/secret-guard.ts`) blocks accidental pasting of BIP-39 phrases or Zcash key prefixes (`uview`, `zxviews`, `secret-extended-key`). Transaction IDs are never placed in URLs, never logged, and excluded by default from exported support reports.
- Who can access this information, if applicable?
  All diagnostic calculations execute locally in the browser. Only if a user explicitly chooses automatic transaction ID lookup is that transaction ID sent via `POST` to `api.blockchair.com` (clearly disclosed beforehand); users can always choose manual block-height entry for a 100% local check.

## 4. Installation
- Prerequisites:
  - Node.js `>= 20.x`
  - npm `>= 10.x`
- Dependencies:
  - Runtime: `next` (14.2.35), `react`, `react-dom`, `framer-motion`, `lucide-react`, `zod`, `clsx`, `tailwind-merge`
  - Development & Testing: `typescript`, `tailwindcss`, `vitest`
- Installation steps:
  ```bash
  git clone https://github.com/Expat-Q/ZecRecall.git
  cd ZecRecall
  npm install
  ```

## 5. Running the Project
- Configuration requirements:
  None required. No API keys, no database, and no `.env` file are needed.
- Commands to run the project:
  ```bash
  # Development server (http://localhost:3001)
  npm run dev

  # Production build & start (http://localhost:3001)
  npm run build
  npm run start
  ```

## 6. Testing
- Steps to test the project:
  ```bash
  npm test
  npm run typecheck
  ```
- Expected results:
  - `npm test` runs all **28 automated Vitest tests** across 5 suites (`payment-diagnostics.test.ts`, `sync-diagnostics.test.ts`, `diagnostics.test.ts`, `estimator.test.ts`, `secret-guard.test.ts`) offline with **28/28 passing**.
  - `npm run typecheck` exits with code `0` and zero TypeScript errors.
  - Opening the app and clicking **"Try a sample case"** displays Demo A (2,400-block scanning gap) and lets you drag the simulation slider past the transaction block to see the live engine re-evaluate.

## 7. Project Limitations
- Incomplete features:
  - Live transaction ID lookup via Blockchair supports Mainnet only; Testnet users use the built-in manual block-height mode.
  - Direct browser gRPC `lightwalletd` scanning is intentionally excluded because it requires a proxy and viewing keys, which conflicts with ZecRecall's zero-secret architecture.
- Known issues:
  - Without a user's viewing key or seed phrase, ZecRecall cannot cryptographically prove that a confirmed shielded transaction belongs to a specific wallet or that scanning past a block decrypted a note.
  - If Blockchair free-tier rate limits or network outages occur, live lookups automatically fall back to verified offline consensus checkpoints and manual block-height entry.
