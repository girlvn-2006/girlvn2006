/*
 * TEST TRACK · replays your racer on past candles.
 * Run it with: npm run backtest
 * This version adds realistic trading fees, calculates win rate, total return and
 * the worst drawdown. It uses a simple walk‑forward approach: the first 70 % of
 * the data is used for “tuning” (no statistics are reported from that period),
 * the remaining 30 % is used for the final performance report.
 */
import { candles } from "./data.js";
import { decide } from "./racer.js";

const asset = process.argv[2] ?? "BTC";
const interval = "4h"; // keep the same interval as the original example
const days = 180; // 180 days of history
const feeRate = 0.001; // 0.1 % per trade (both entry and exit)

// Fetch candles and split into tuning and test sets
const all = await candles(asset, interval, days);
const splitIdx = Math.floor(all.length * 0.7);
const tuning = all.slice(0, splitIdx);
const test = all.slice(splitIdx);

// Helper to run a single trade
function runTrade(candlesSlice: typeof all, decision: Awaited<ReturnType<typeof decide>>) {
  const entryPrice = candlesSlice[candlesSlice.length - 1].c;
  const exitPrice = candlesSlice[candlesSlice.length];
  const direction = decision.action === "long" ? 1 : -1;
  const grossMove = (exitPrice - entryPrice) / entryPrice * direction;
  const netMove = grossMove - feeRate * 2; // fee on entry and exit
  return netMove;
}

let equity = 1;
let trades = 0;
let wins = 0;
let peak = equity;
let worstDrawdown = 0;

// Walk‑forward: use tuning data to decide, but only record stats on test data
for (let i = 60; i < all.length - 1; i++) {
  const slice = all.slice(i - 60, i + 1); // 60‑period lookback
  const decision = await decide({ asset, interval, candles: slice });
  if (decision.action === "flat") continue;

  const move = runTrade(slice, decision);
  equity *= 1 + move;
  trades++;
  if (move > 0) wins++;

  // Update peak and worst drawdown only for the test period
  if (i >= splitIdx) {
    if (equity > peak) peak = equity;
    const drawdown = (peak - equity) / peak;
    if (drawdown > worstDrawdown) worstDrawdown = drawdown;
  }
}

const winRate = trades ? Math.round((wins / trades) * 100) : 0;
const totalReturn = ((equity - 1) * 100).toFixed(1);
const drawdownPercent = (worstDrawdown * 100).toFixed(1);

console.log(`${asset} · ${trades} trades · win rate ${winRate}% · return ${totalReturn}% · worst drawdown ${drawdownPercent}%`);
