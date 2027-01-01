/*
 * AERODYNAMICS · market data for practice and backtests.
 * Candles, funding and open interest come from Hyperliquid's public API (no key needed).
 */
import type { Candle, Snapshot } from "./racer.js";

/** fetch 4‑hour candles (or any interval) for the given asset */
export async function candles(asset: string, interval = "4h", days = 120): Promise<Candle[]> {
  const endTime = Date.now();
  const startTime = endTime - days * 864e5;
  const r = await fetch("https://api.hyperliquid.xyz/info", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      type: "candleSnapshot",
      req: { coin: asset, interval, startTime, endTime },
    }),
  });
  if (!r.ok) throw new Error(`market data answered ${r.status}`);
  const rows = (await r.json()) as { t: number; o: string; h: string; l: string; c: string; v: string }[];
  return rows.filter(x => interval !== "4h" || x.t + 14400000 <= endTime).map(x => ({ t: x.t, o: +x.o, h: +x.h, l: +x.l, c: +x.c, v: +x.v }));
}

/** fetch funding rate and open interest for a single asset */
async function fetchFundingAndOi(asset: string): Promise<{ funding: number; openInterest: number }> {
  const r = await fetch("https://api.hyperliquid.xyz/info", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ type: "metaAndAssetCtxs" }),
  });
  if (!r.ok) throw new Error(`meta data answered ${r.status}`);
  const data = (await r.json()) as [
    { universe: { name: string }[] },
    { funding: string; openInterest: string }[]
  ];
  const universe = data[0].universe;
  const assetIdx = universe.findIndex(u => u.name === asset);
  if (assetIdx === -1) throw new Error(`asset ${asset} not found in meta response`);
  const ctx = data[1][assetIdx];
  return { funding: +ctx.funding, openInterest: +ctx.openInterest };
}

/** build a snapshot that includes recent candles, funding and open interest */
export async function snapshot(asset: string, interval = "4h"): Promise<Snapshot> {
  // get the most recent 60 candles (default 4‑hour interval)
  const recentCandles = (await candles(asset, interval, 20)).slice(-60);
  // fetch funding and open interest for the same asset
  const { funding, openInterest } = await fetchFundingAndOi(asset).catch(() => ({funding: undefined, openInterest: undefined}));
  if (interval === "4h" && (!recentCandles.length || Date.now() - (recentCandles.at(-1)!.t + 14400000) >= 14400000)) throw new Error("Stale 4h market candles");
  return { asset, interval, candles: recentCandles, funding, openInterest };
}
