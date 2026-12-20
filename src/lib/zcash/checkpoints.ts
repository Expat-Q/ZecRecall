import type { ChainTipInfo, UpgradeAnchor, ZcashNetwork } from "./types";

/**
 * Verified Zcash Mainnet consensus upgrade anchors.
 * Sources:
 * - ZecHub Wiki (https://zechub.wiki/)
 * - Zcash Protocol Specs / ZIPs (https://zips.z.cash/)
 * - Live Blockchair API verification on 2026-12-20 (block 1,687,104 & tip 3,696,933)
 */
export const MAINNET_ANCHORS: UpgradeAnchor[] = [
  {
    id: "genesis",
    name: "Genesis",
    shortLabel: "Genesis",
    height: 0,
    timestampIso: "2016-10-28T16:12:00Z",
    blockTimeAfterSec: 150,
    notes: "Zcash mainnet launch (150-second block target).",
  },
  {
    id: "overwinter",
    name: "Overwinter (NU1)",
    shortLabel: "NU1",
    height: 347_500,
    timestampIso: "2018-06-26T00:00:00Z",
    blockTimeAfterSec: 150,
    consensusBranchId: "0x5ba81b19",
    notes: "Network upgrade foundation.",
  },
  {
    id: "sapling",
    name: "Sapling (NU2)",
    shortLabel: "Sapling",
    height: 419_200,
    timestampIso: "2018-10-29T01:00:00Z",
    blockTimeAfterSec: 150,
    consensusBranchId: "0x76b809bb",
    notes: "First practical mobile shielded pool (zs1 addresses).",
  },
  {
    id: "blossom",
    name: "Blossom (NU3)",
    shortLabel: "Blossom 75s",
    height: 653_600,
    timestampIso: "2019-12-11T17:00:00Z",
    blockTimeAfterSec: 75,
    consensusBranchId: "0x2bb40e60",
    notes: "Target block interval halved from 150s to 75s.",
  },
  {
    id: "heartwood",
    name: "Heartwood (NU4)",
    shortLabel: "Heartwood",
    height: 903_000,
    timestampIso: "2020-07-16T06:00:00Z",
    blockTimeAfterSec: 75,
    consensusBranchId: "0xf5b9230b",
    notes: "Shielded coinbase & FlyClient support.",
  },
  {
    id: "canopy",
    name: "Canopy",
    shortLabel: "Canopy",
    height: 1_046_400,
    timestampIso: "2020-11-18T11:30:00Z",
    blockTimeAfterSec: 75,
    consensusBranchId: "0xe9ff75a6",
    notes: "First Zcash halving & Dev Fund.",
  },
  {
    id: "nu5",
    name: "NU5 (Orchard & UAs)",
    shortLabel: "NU5 Orchard",
    height: 1_687_104,
    timestampIso: "2022-05-31T17:50:05Z", // Verified live via Blockchair API
    blockTimeAfterSec: 75,
    consensusBranchId: "0xc2d6d0b4",
    notes: "Orchard shielded pool and ZIP-316 Unified Addresses (u1).",
  },
  {
    id: "nu6",
    name: "NU6",
    shortLabel: "NU6",
    height: 2_726_400,
    timestampIso: "2024-11-23T16:30:00Z",
    blockTimeAfterSec: 75,
    consensusBranchId: "0xc8e71055",
    notes: "Second halving & lockbox funding stream.",
  },
  {
    id: "nu6_1",
    name: "NU6.1",
    shortLabel: "NU6.1",
    height: 3_146_400,
    timestampIso: "2025-11-24T04:00:00Z",
    blockTimeAfterSec: 75,
    consensusBranchId: "0x4dec4df0",
    notes: "Protocol maintenance & lockbox extension.",
  },
  {
    id: "nu7",
    name: "NU7 (25s Blocks)",
    shortLabel: "NU7 25s",
    height: 3_543_405,
    timestampIso: "2026-11-05T12:00:00Z",
    blockTimeAfterSec: 25,
    consensusBranchId: "0x77190ad9",
    notes: "Target block interval reduced from 75s to 25s (3x faster).",
  },
  {
    id: "nu8",
    name: "NU8",
    shortLabel: "NU8",
    height: 3_685_000,
    timestampIso: "2026-12-17T00:00:00Z",
    blockTimeAfterSec: 25,
    consensusBranchId: "0x42E13092",
    notes: "Latest mainnet consensus upgrade.",
  },
];

/**
 * Verified Zcash Testnet (TAZ) consensus upgrade anchors.
 * Testnet heights diverge significantly from mainnet.
 */
export const TESTNET_ANCHORS: UpgradeAnchor[] = [
  {
    id: "genesis",
    name: "Testnet Genesis",
    shortLabel: "Genesis",
    height: 0,
    timestampIso: "2016-10-28T16:12:00Z",
    blockTimeAfterSec: 150,
    notes: "Zcash testnet launch.",
  },
  {
    id: "overwinter",
    name: "Overwinter (Testnet)",
    shortLabel: "NU1",
    height: 207_500,
    timestampIso: "2018-04-20T00:00:00Z",
    blockTimeAfterSec: 150,
    consensusBranchId: "0x5ba81b19",
    notes: "Testnet Overwinter activation.",
  },
  {
    id: "sapling",
    name: "Sapling (Testnet)",
    shortLabel: "Sapling",
    height: 280_000,
    timestampIso: "2018-08-20T00:00:00Z",
    blockTimeAfterSec: 150,
    consensusBranchId: "0x76b809bb",
    notes: "Testnet Sapling activation.",
  },
  {
    id: "blossom",
    name: "Blossom (Testnet 75s)",
    shortLabel: "Blossom 75s",
    height: 584_000,
    timestampIso: "2019-10-24T00:00:00Z",
    blockTimeAfterSec: 75,
    consensusBranchId: "0x2bb40e60",
    notes: "Testnet block target halved to 75s.",
  },
  {
    id: "heartwood",
    name: "Heartwood (Testnet)",
    shortLabel: "Heartwood",
    height: 903_800,
    timestampIso: "2020-05-14T00:00:00Z",
    blockTimeAfterSec: 75,
    consensusBranchId: "0xf5b9230b",
    notes: "Testnet Heartwood activation.",
  },
  {
    id: "nu5",
    name: "NU5 Orchard (Testnet)",
    shortLabel: "NU5 Orchard",
    height: 1_842_420,
    timestampIso: "2022-04-12T00:00:00Z",
    blockTimeAfterSec: 75,
    consensusBranchId: "0xc2d6d0b4",
    notes: "Testnet Orchard & Unified Address activation.",
  },
  {
    id: "nu7",
    name: "NU7 (Testnet 25s)",
    shortLabel: "NU7 25s",
    height: 4_465_026,
    timestampIso: "2026-09-20T00:00:00Z",
    blockTimeAfterSec: 25,
    consensusBranchId: "0x77190ad9",
    notes: "Testnet 25s block-time transition.",
  },
  {
    id: "nu8",
    name: "NU8 (Testnet)",
    shortLabel: "NU8",
    height: 4_726_000,
    timestampIso: "2026-12-05T00:00:00Z",
    blockTimeAfterSec: 25,
    consensusBranchId: "0x42E13092",
    notes: "Latest testnet consensus upgrade.",
  },
];

export const OFFLINE_CHAIN_TIPS: Record<ZcashNetwork, ChainTipInfo> = {
  mainnet: {
    network: "mainnet",
    height: 3_696_933,
    timestampIso: "2026-12-20T14:18:00Z",
    blocks24h: 3_473,
    avgBlockTimeSec: 24.88,
    source: "offline_checkpoints",
  },
  testnet: {
    network: "testnet",
    height: 4_778_000,
    timestampIso: "2026-12-20T14:18:00Z",
    blocks24h: 3_456,
    avgBlockTimeSec: 25.0,
    source: "offline_checkpoints",
  },
};

export function getAnchors(network: ZcashNetwork): UpgradeAnchor[] {
  return network === "mainnet" ? MAINNET_ANCHORS : TESTNET_ANCHORS;
}

export function getOfflineTip(network: ZcashNetwork): ChainTipInfo {
  return OFFLINE_CHAIN_TIPS[network];
}
