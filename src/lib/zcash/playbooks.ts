import type { WalletFamily, WalletPlaybook } from "./types";

export const WALLET_PLAYBOOKS: Record<WalletFamily, WalletPlaybook> = {
  zodl_zashi: {
    wallet: "zodl_zashi",
    displayName: "Zodl (formerly Zashi)",
    supportsCustomBirthday: true,
    supportsInternalChangeToggle: false,
    defaultLightwalletd: "zec.rocks:443",
    docsUrl: "https://support.zodl.com/",
    rescanSteps: [
      {
        title: "Verify your 24-word backup offline before resetting",
        detail:
          "Confirm your written seed phrase is stored safely offline. Never type it into a browser or support chat.",
      },
      {
        title: "Check Advanced Settings -> Server & Sync Status",
        detail:
          "Ensure the app is connected to a healthy lightwalletd server (e.g., na.zec.rocks:443 or eu.zec.rocks:443) and reaches 100% sync.",
      },
      {
        title: "Restore with the Recommended Safe Birthday Height",
        detail:
          "In Zodl/Zashi, choose Restore Existing Wallet, enter your seed locally on your device, and enter the recommended conservative block height (not a date guessed with a 75s calculator).",
      },
      {
        title: "Cross-wallet note (ZIP-316)",
        detail:
          "Zodl uses ZIP-316 Unified Addresses with internal change scopes by default. If restoring a legacy Sapling-only wallet, allow full Sapling + Orchard scan.",
      },
    ],
  },
  ywallet: {
    wallet: "ywallet",
    displayName: "YWallet",
    supportsCustomBirthday: true,
    supportsInternalChangeToggle: true,
    defaultLightwalletd: "lwd1.zcash-infra.com:9067 / zec.rocks:443",
    docsUrl: "https://ywallet.app/",
    rescanSteps: [
      {
        title: "Use Rescan Without Re-Entering Seed",
        detail:
          "Open Settings -> Rescan in YWallet and enter the recommended safe block height directly.",
      },
      {
        title: "Enable Internal Change Scope for Cross-Wallet Restores",
        detail:
          "If your seed originated in Zodl/Zashi or Zingo!, enable 'Use Internal Change' (ZIP-316 internal scope) in Advanced/Account settings before rescanning so change notes are discovered.",
        warning:
          "Leaving Internal Change disabled when restoring a Zashi/Zingo seed commonly hides shielded change outputs.",
      },
      {
        title: "Verify Pool Visibility (Transparent / Sapling / Orchard)",
        detail:
          "Check the pool breakdown tab in YWallet to confirm whether funds sit in Transparent, Sapling, or Orchard.",
      },
    ],
  },
  zingo: {
    wallet: "zingo",
    displayName: "Zingo! (Mobile & PC)",
    supportsCustomBirthday: true,
    supportsInternalChangeToggle: false,
    defaultLightwalletd: "zec.rocks:443 / testnet.zec.rocks:443",
    docsUrl: "https://zingolabs.org/",
    rescanSteps: [
      {
        title: "Switch Lightwalletd Server if Sync Stalls",
        detail:
          "Open Settings -> Server and select an active zec.rocks endpoint (avoid deprecated mainnet.lightwalletd.com:9067).",
      },
      {
        title: "Trigger Rescan from Recommended Safe Height",
        detail:
          "Use Zingo!'s Rescan option (or re-restore with the conservative birthday height) and keep the app awake until sync hits 100%.",
      },
      {
        title: "Confirm Mainnet vs. Testnet Build",
        detail:
          "Zingo! ships separate Testnet (TAZ) builds. Verify your network matches the addresses you originally funded.",
      },
    ],
  },
  unstoppable: {
    wallet: "unstoppable",
    displayName: "Unstoppable Wallet",
    supportsCustomBirthday: true,
    supportsInternalChangeToggle: false,
    defaultLightwalletd: "Built-in Zcash sync node",
    docsUrl: "https://unstoppable.money/",
    rescanSteps: [
      {
        title: "Set Birthday Height in Zcash Coin Restore Settings",
        detail:
          "During restore or in Settings -> Manage Wallets -> Zcash Sync Mode, select 'Restore from Block Height' and enter the recommended safe height.",
      },
      {
        title: "Wait for Compact Block Scan to Complete",
        detail:
          "Shielded trial decryption happens locally on-device; avoid backgrounding the app until sync reaches 100%.",
      },
    ],
  },
  cake: {
    wallet: "cake",
    displayName: "Cake Wallet",
    supportsCustomBirthday: true,
    supportsInternalChangeToggle: false,
    defaultLightwalletd: "Cake / zec.rocks lightwalletd",
    docsUrl: "https://docs.cakewallet.com/",
    rescanSteps: [
      {
        title: "Open Sync / Rescan Settings",
        detail:
          "Tap the sync indicator -> Reconnect or Rescan -> enter the recommended safe block height (or an earlier calendar date with at least 21 days margin).",
      },
      {
        title: "Check Node Health",
        detail:
          "Switch to a verified zec.rocks lightwalletd endpoint if the current node lags behind the live chain tip.",
      },
    ],
  },
  other: {
    wallet: "other",
    displayName: "Other Zcash Light Wallet",
    supportsCustomBirthday: true,
    supportsInternalChangeToggle: false,
    defaultLightwalletd: "zec.rocks:443",
    docsUrl: "https://zechub.wiki/",
    rescanSteps: [
      {
        title: "Verify Pool Support (Transparent, Sapling, Orchard)",
        detail:
          "Confirm your wallet supports the shielded pool (Sapling vs. Orchard) where funds were originally received.",
      },
      {
        title: "Rescan from Conservative Birthday Height",
        detail:
          "Set your restoration birthday to the recommended safe height—or Sapling activation (419,200 mainnet / 280,000 testnet) if unsure.",
      },
      {
        title: "Confirm Healthy Lightwalletd Endpoint",
        detail:
          "Check https://status.zec.rocks/ and switch servers if blocks stop advancing.",
      },
    ],
  },
};
