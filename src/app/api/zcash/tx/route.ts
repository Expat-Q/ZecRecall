import { NextResponse } from "next/server";
import type { ZcashNetwork } from "@/lib/zcash/types";

export interface NormalizedTxLookup {
  status:
    | "confirmed"
    | "pending"
    | "not_found"
    | "unavailable"
    | "unsupported_network"
    | "invalid_txid";
  network: ZcashNetwork;
  blockHeight: number | null;
  timestampIso: string | null;
  provider: string;
  fetchedAtIso: string;
  message: string;
}

const TXID_REGEX = /^[0-9a-fA-F]{64}$/;

/**
 * Privacy-conscious POST endpoint so transaction IDs are not placed in URL query strings.
 * Does not log transaction identifiers.
 */
export async function POST(request: Request) {
  const fetchedAtIso = new Date().toISOString();
  let body: { txid?: unknown; network?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json<NormalizedTxLookup>(
      {
        status: "invalid_txid",
        network: "mainnet",
        blockHeight: null,
        timestampIso: null,
        provider: "none",
        fetchedAtIso,
        message: "Malformed request payload.",
      },
      { status: 400 }
    );
  }

  const network: ZcashNetwork =
    body.network === "testnet" ? "testnet" : "mainnet";
  const txid = typeof body.txid === "string" ? body.txid.trim() : "";

  if (!TXID_REGEX.test(txid)) {
    return NextResponse.json<NormalizedTxLookup>(
      {
        status: "invalid_txid",
        network,
        blockHeight: null,
        timestampIso: null,
        provider: "none",
        fetchedAtIso,
        message: "A Zcash transaction ID must be a 64-character hexadecimal string.",
      },
      { status: 400 }
    );
  }

  if (network === "testnet") {
    return NextResponse.json<NormalizedTxLookup>({
      status: "unsupported_network",
      network: "testnet",
      blockHeight: null,
      timestampIso: null,
      provider: "Blockchair (Mainnet only)",
      fetchedAtIso,
      message:
        "Live transaction lookup via Blockchair is only available for Mainnet. Enter the transaction's block height manually for Testnet.",
    });
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4500);
    const res = await fetch(
      `https://api.blockchair.com/zcash/dashboards/transaction/${txid}`,
      {
        signal: controller.signal,
        headers: { Accept: "application/json" },
        cache: "no-store",
      }
    );
    clearTimeout(timeout);

    if (res.status === 404) {
      return NextResponse.json<NormalizedTxLookup>({
        status: "not_found",
        network: "mainnet",
        blockHeight: null,
        timestampIso: null,
        provider: "Blockchair Zcash API",
        fetchedAtIso,
        message:
          "Blockchair did not return a record for this transaction ID. This does not independently prove the transaction is invalid or nonexistent.",
      });
    }

    if (res.status === 429 || !res.ok) {
      return NextResponse.json<NormalizedTxLookup>({
        status: "unavailable",
        network: "mainnet",
        blockHeight: null,
        timestampIso: null,
        provider: "Blockchair Zcash API",
        fetchedAtIso,
        message:
          res.status === 429
            ? "Blockchair rate limit reached. You can continue immediately by entering the transaction's block height manually."
            : "Blockchair is temporarily unavailable. Enter the transaction's block height manually to continue locally.",
      });
    }

    const json = await res.json();
    const txObj = json?.data?.[txid]?.transaction;
    if (!txObj) {
      return NextResponse.json<NormalizedTxLookup>({
        status: "not_found",
        network: "mainnet",
        blockHeight: null,
        timestampIso: null,
        provider: "Blockchair Zcash API",
        fetchedAtIso,
        message:
          "No transaction entry was returned by Blockchair for this ID. It may not be indexed yet or may belong to another network.",
      });
    }

    const blockId = typeof txObj.block_id === "number" ? txObj.block_id : -1;
    const rawTime = typeof txObj.time === "string" ? txObj.time : null;
    const timestampIso = rawTime
      ? rawTime.includes("T")
        ? rawTime
        : `${rawTime.replace(" ", "T")}Z`
      : null;

    if (blockId < 0) {
      return NextResponse.json<NormalizedTxLookup>({
        status: "pending",
        network: "mainnet",
        blockHeight: null,
        timestampIso,
        provider: "Blockchair Zcash API",
        fetchedAtIso,
        message:
          "Blockchair reports this transaction as unconfirmed (pending in mempool).",
      });
    }

    return NextResponse.json<NormalizedTxLookup>({
      status: "confirmed",
      network: "mainnet",
      blockHeight: blockId,
      timestampIso,
      provider: "Blockchair Zcash API",
      fetchedAtIso,
      message: `Confirmed in block ${blockId.toLocaleString()}.`,
    });
  } catch {
    return NextResponse.json<NormalizedTxLookup>({
      status: "unavailable",
      network: "mainnet",
      blockHeight: null,
      timestampIso: null,
      provider: "Blockchair Zcash API",
      fetchedAtIso,
      message:
        "External lookup timed out or network is offline. Enter the transaction's block height manually to run a 100% local check.",
    });
  }
}
