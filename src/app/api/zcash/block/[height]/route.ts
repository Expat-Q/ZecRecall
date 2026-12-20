import { NextResponse } from "next/server";
import { estimateDateFromHeight } from "@/lib/zcash/estimator";
import type { BlockVerification } from "@/lib/zcash/types";

export async function GET(
  request: Request,
  context: { params: { height: string } }
) {
  const { searchParams } = new URL(request.url);
  const network = searchParams.get("network") === "testnet" ? "testnet" : "mainnet";
  const height = Number(context.params.height);

  if (!Number.isInteger(height) || height < 0 || height > 20_000_000) {
    return NextResponse.json({ error: "Invalid block height" }, { status: 400 });
  }

  const fallbackIso = estimateDateFromHeight(height, network);
  const fallback: BlockVerification = {
    height,
    timestampIso: fallbackIso,
    date: fallbackIso.slice(0, 10),
    source: "offline_checkpoints",
  };

  if (network === "testnet") {
    return NextResponse.json<BlockVerification>(fallback);
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4500);
    const res = await fetch(
      `https://api.blockchair.com/zcash/dashboards/block/${height}`,
      {
        signal: controller.signal,
        headers: { Accept: "application/json" },
      }
    );
    clearTimeout(timeout);

    if (!res.ok) {
      return NextResponse.json<BlockVerification>(fallback);
    }

    const json = await res.json();
    const blk = json?.data?.[String(height)]?.block;
    if (!blk || typeof blk.time !== "string") {
      return NextResponse.json<BlockVerification>(fallback);
    }

    const iso = blk.time.includes("T")
      ? blk.time
      : `${blk.time.replace(" ", "T")}Z`;

    const verified: BlockVerification = {
      height,
      timestampIso: iso,
      date: blk.date || iso.slice(0, 10),
      hash: typeof blk.hash === "string" ? blk.hash : undefined,
      source: "live_blockchair",
    };

    return NextResponse.json<BlockVerification>(verified, {
      headers: { "Cache-Control": "public, max-age=86400" },
    });
  } catch {
    return NextResponse.json<BlockVerification>(fallback);
  }
}
