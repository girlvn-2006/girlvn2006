/*
 * TELEMETRY · every decision with its inputs, and its outcome when the next round arrives.
 * The file stores a JSON‑Lines log (journal.jsonl). Each decision is written with a unique
 * identifier (the timestamp of the candle that was used). When the next market snapshot
 * arrives the caller can invoke `recordOutcome` with the same identifier and the profit/
 * loss of that trade; the function appends a separate line that links the outcome to the
 * original decision.
 */
import { appendFile } from "node:fs/promises";
import type { Decision, Snapshot } from "./racer.js";

/**
 * Record a decision together with the market snapshot that produced it.
 * The record includes a unique `id` (the timestamp of the last candle) so that the
 * outcome can be linked later.
 */
export async function recordDecision(snap: Snapshot, d: Decision) {
  const lastCandle = snap.candles[snap.candles.length - 1];
  const id = lastCandle?.t ?? Date.now();
  const entry = {
    id,
    at: new Date().toISOString(),
    asset: snap.asset,
    price: lastCandle?.c ?? null,
    decision: d,
    outcome: null, // will be filled later
  };
  await appendFile("journal.jsonl", JSON.stringify(entry) + "\n");
  return id;
}

/**
 * Record the result of a previously stored decision.
 * `id` must be the same value that `recordDecision` returned for that trade.
 * `pnl` is the profit‑and‑loss expressed in the account currency (positive = profit).
 */
export async function recordOutcome(id: number, pnl: number) {
  const entry = {
    id,
    at: new Date().toISOString(),
    outcome: { pnl },
  };
  await appendFile("journal.jsonl", JSON.stringify(entry) + "\n");
}

/**
 * Backward‑compatible wrapper used by the existing code.
 * It records the decision and returns the generated id so the caller can store it
 * and later call `recordOutcome` when the round finishes.
 */
export async function record(snap: Snapshot, d: Decision) {
  return await recordDecision(snap, d);
}
