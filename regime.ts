/*
 * PIT STRATEGY · what kind of market is this?
 * Classify the market based on recent price action.
 *   • trending – price is consistently above (or below) the 20‑period EMA and the EMA slope is strong.
 *   • ranging – price oscillates around the EMA with low volatility (ATR below a threshold).
 *   • volatile – price moves a lot (ATR above a higher threshold) regardless of EMA direction.
 *   • unknown – not enough data to decide.
 */
import type { Snapshot } from "./racer.js";

export type Regime = "trending" | "ranging" | "volatile" | "unknown";

/**
 * Simple market regime classifier.
 * Uses the last 20 candles to compute a 20‑period EMA and the Average True Range (ATR).
 * Thresholds are chosen as sensible defaults and can be tuned later.
 */
export function regimeOf(snap: Snapshot): Regime {
  const candles = snap.candles;
  if (candles.length < 20) return "unknown"; // need enough data

  // ----- EMA (20) -----
  const k = 2 / (20 + 1);
  let ema = candles[0].c; // start EMA with first close
  for (let i = 1; i < candles.length; i++) {
    ema = candles[i].c * k + ema * (1 - k);
  }
  const lastClose = candles[candles.length - 1].c;

  // ----- EMA slope (difference between last two EMA values) -----
  // Re‑calculate EMA for the second‑last candle to get a slope estimate.
  let emaPrev = candles[0].c;
  for (let i = 1; i < candles.length - 1; i++) {
    emaPrev = candles[i].c * k + emaPrev * (1 - k);
  }
  const emaSlope = ema - emaPrev;

  // ----- ATR (14) -----
  const period = 14;
  const trValues: number[] = [];
  for (let i = 1; i < candles.length; i++) {
    const cur = candles[i];
    const prev = candles[i - 1];
    const tr = Math.max(
      cur.h - cur.l,
      Math.abs(cur.h - prev.c),
      Math.abs(cur.l - prev.c)
    );
    trValues.push(tr);
  }
  const recentTR = trValues.slice(-period);
  const atr = recentTR.reduce((a, v) => a + v, 0) / recentTR.length;

  // ----- Thresholds -----
  const ATR_RANGING = 0.005; // 0.5 % of price, adjust as needed
  const ATR_VOLATILE = 0.02; // 2 % of price
  const EMA_SLOPE_TREND = 0.001; // 0.1 % price change per candle

  const price = lastClose;

  // Determine regime
  if (atr < ATR_RANGING && Math.abs(emaSlope) < EMA_SLOPE_TREND) {
    return "ranging";
  }
  if (atr > ATR_VOLATILE) {
    return "volatile";
  }
  // Trending if price stays on one side of EMA and EMA slope is noticeable
  if ((price > ema && emaSlope > EMA_SLOPE_TREND) || (price < ema && emaSlope < -EMA_SLOPE_TREND)) {
    return "trending";
  }
  return "unknown";
}
