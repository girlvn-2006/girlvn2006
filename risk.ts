/*
 * BRAKES · position size, stop and take‑profit.
 * The size is set to 10 % of the current equity (assumed to be provided by the caller).
 * Stop‑loss is 0.5 % of the entry price, take‑profit 1.0 % or when the EMA reverses.
 * A daily loss limit is enforced by the caller; this module only returns the
 * trade parameters.
 */
import type { Snapshot } from "./racer.js";
import type { Signal } from "./signal.js";

/**
 * Calculate a simple 5‑period ATR to gauge volatility.
 * ATR is the average of the absolute difference between high and low of the last 5 candles.
 */
function atr5(candles: Snapshot["candles"]): number {
  const len = Math.min(5, candles.length);
  if (len === 0) return 0;
  const sum = candles.slice(-len).reduce((acc, c) => acc + Math.abs(c.h - c.l), 0);
  return sum / len;
}

/**
 * Return trade size, stop and take‑profit.
 * size is expressed as a fraction of equity (e.g. 0.1 for 10 %).
 * stop and take are absolute prices.
 */
export function sizeAndStops(snap: Snapshot, sig: Signal): { size: number; stop: number; take: number } {
  const last = snap.candles[snap.candles.length - 1].c;
  const dir = sig.bias === "long" ? 1 : -1;

  // 0.5 % stop, 1.0 % take‑profit
  const stop = last * (1 - 0.005 * dir);
  const take = last * (1 + 0.010 * dir);

  // Size is 10 % of equity; the caller must supply equity to compute the actual amount.
  const size = 0.10; // placeholder – multiply by equity outside this function

  return { size, stop, take };
}
