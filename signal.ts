/*
 * ENGINE · the signal: what makes your racer move.
 * Implements a 20‑period EMA trend with a 5‑period RSI filter.
 * Added: EMA slope check to avoid flat markets and a minimum strength
 * threshold based on price distance from EMA.
 */
import type { Snapshot } from "./racer.js";
import type { Regime } from "./regime.js";

export type Signal = { bias: "long" | "short" | "flat"; strength: number; reason: string };

/** simple exponential moving average */
function ema(values: number[], period: number): number {
  const k = 2 / (period + 1);
  let emaPrev = values[0];
  for (let i = 1; i < values.length; i++) {
    emaPrev = values[i] * k + emaPrev * (1 - k);
  }
  return emaPrev;
}

/** simple relative strength index over the last period candles */
function rsi(values: number[], period: number): number {
  if (values.length < period + 1) return 50; // neutral if not enough data
  let gains = 0;
  let losses = 0;
  for (let i = values.length - period; i < values.length; i++) {
    const change = values[i] - values[i - 1];
    if (change > 0) gains += change;
    else losses -= change; // losses are positive
  }
  const avgGain = gains / period;
  const avgLoss = losses / period;
  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return 100 - 100 / (1 + rs);
}

/** calculate EMA slope (difference between last two EMA values) */
function emaSlope(values: number[], period: number): number {
  if (values.length < period + 2) return 0;
  const emaPrev = ema(values.slice(-period - 1, -1), period);
  const emaCurr = ema(values.slice(-period), period);
  return emaCurr - emaPrev;
}

export function signal(snap: Snapshot, regime: Regime): Signal {
  const closes = snap.candles.map(c => c.c);
  if (closes.length < 20) {
    return { bias: "flat", strength: 0, reason: "Not enough data for EMA" };
  }

  const ema20 = ema(closes.slice(-20), 20);
  const lastClose = closes[closes.length - 1];
  const rsi5 = rsi(closes, 5);
  const slope = emaSlope(closes, 20);

  // distance from EMA as a percentage of EMA
  const distancePct = Math.abs(lastClose - ema20) / ema20 * 100;

  // Require a meaningful EMA slope and distance to consider a trend
  const slopeOk = Math.abs(slope) / ema20 * 100 > 0.05; // >0.05% change
  const distanceOk = distancePct > 0.1; // price at least 0.1% away from EMA

  if (!slopeOk || !distanceOk) {
    return { bias: "flat", strength: 0, reason: "EMA slope or price distance too small – market is flat" };
  }

  // Determine bias based on EMA trend
  if (lastClose > ema20) {
    if (rsi5 >= 30 && rsi5 <= 70) {
      return {
        bias: "long",
        strength: distancePct,
        reason: `Price (${lastClose.toFixed(2)}) above 20‑EMA (${ema20.toFixed(2)}) with EMA slope ${slope.toFixed(4)} and RSI (${rsi5.toFixed(1)}) in 30‑70 – buy signal.`
      };
    }
    return { bias: "flat", strength: 0, reason: `Price above EMA but RSI (${rsi5.toFixed(1)}) out of 30‑70 range – avoid over‑extension.` };
  }

  if (lastClose < ema20) {
    if (rsi5 >= 30 && rsi5 <= 70) {
      return {
        bias: "short",
        strength: distancePct,
        reason: `Price (${lastClose.toFixed(2)}) below 20‑EMA (${ema20.toFixed(2)}) with EMA slope ${slope.toFixed(4)} and RSI (${rsi5.toFixed(1)}) in 30‑70 – sell signal.`
      };
    }
    return { bias: "flat", strength: 0, reason: `Price below EMA but RSI (${rsi5.toFixed(1)}) out of 30‑70 range – avoid over‑extension.` };
  }

  return { bias: "flat", strength: 0, reason: "Price equals EMA – no clear trend." };
}
