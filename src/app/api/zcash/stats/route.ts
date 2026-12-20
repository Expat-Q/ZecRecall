import { NextResponse } from "next/server";
import { getOfflineTip } from "@/lib/zcash/checkpoints";
import type { ChainTipInfo } from "@/lib/zcash/types";

export const revalidate = 60;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const network = searchParams.get("network") === "testnet" ? "testnet" : "mainnet";

  if (network === "testnet") {
    return NextResponse.json<ChainTipInfo>(getOfflineTip("testnet"), {
      headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" },
    });
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4500);
    const res = await fetch("https://api.blockchair.com/zcash/stats", {
      signal: controller.signal,
      next: { revalidate: 60 },
      headers: { Accept: "application/json" },
    });
    clearTimeout(timeout);

    if (!res.ok) {
      return NextResponse.json<ChainTipInfo>(getOfflineTip("mainnet"));
    }

    const json = await res.json();
    const d = json?.data;
    if (!d || typeof d.best_block_height !== "number") {
      return NextResponse.json<ChainTipInfo>(getOfflineTip("mainnet"));
    }

    const blocks24h = typeof d.blocks_24h === "number" && d.blocks_24h > 0 ? d.blocks_24h : 3456;
    const avgBlockTimeSec = Number((86400 / blocks24h).toFixed(2));

    const tip: ChainTipInfo = {
      network: "mainnet",
      height: d.best_block_height,
      timestampIso: new Date().toISOString(),
      blocks24h,
      avgBlockTimeSec,
      source: "live_blockchair",
      bestBlockHash: typeof d.best_block_hash === "string" ? d.best_block_hash : undefined,
    };

    return NextResponse.json<ChainTipInfo>(tip, {
      headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" },
    });
  } catch {
    return NextResponse.json<ChainTipInfo>(getOfflineTip("mainnet"));
  }
}
