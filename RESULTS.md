# girlvn2006 — verification (2027-01-01 UTC)

Strategy: volatility-normalized 5, 15, 35-bar log-return momentum, medium/slow direction consensus with short-horizon pullback resumption, empirical rank reversal and volatility expansion guard. Closed 4h candles; base target 0.20x, no hard minimum, max 1.00x per market; 0.025x same-side rebalance deadband (not a minimum entry).

## Original project

The original backtest.ts fails TypeScript compilation (arithmetic with nonnumeric value), whereas original racer decision module can be replayed. Original size fixed at 0.10x and live data default 1m. The comparison runs both decision engines on the same 4h dataset and uses their respective Arena target rules: not a comparison against original 1m live performance. Original regime thresholds incorrectly compare absolute price-unit ATR to percentage-like constants.

## Historical replay — public Hyperliquid candles

Data collected 2027-01-01. Signal uses up to 60 completed 4h bars; target executed next open, 0.05% fee per turnover unit including terminal close. Each market/month starts flat. No historical funding, slippage or intrabar stop execution; stop/take prices are diagnostics, not independent Arena orders.

| Month UTC | Asset | Target changes old/new | Return % old/new | Max drawdown % old/new |
|---|---|---:|---:|---:|
| 2026-11 | BTC | 49/83 | 0.4456/-2.4582 | 0.4009/3.6445 |
| 2026-11 | ETH | 46/82 | 0.3699/-0.3458 | 0.9407/1.7355 |
| 2026-11 | SOL | 56/84 | -0.3482/-0.0246 | 1.0718/2.0945 |
| 2026-12 | BTC | 48/66 | 1.2054/0.5637 | 0.6534/0.8492 |
| 2026-12 | ETH | 60/68 | 0.0304/0.8088 | 1.0111/0.8541 |
| 2026-12 | SOL | 64/76 | -0.3231/-2.3029 | 2.3083/2.5180 |

Total target changes 323 → 459 (entries/exits/resizes, not closed round trips). Returns improved in 2/6 samples, declined in 4/6; drawdown increased in 5/6 samples. Max sampled new drawdown 3.6445%. These samples were inspected during development; not an independent holdout. Higher cadence and flexible sizing do not prove improved profit or safety. Treat this as a candidate for simulated testing, not validated improvement or live-profit assurance.

Reproduce using npm run backtest -- BTC 90 30, or npm run backtest -- BTC market-data/BTC.json 2026-11-01 2026-12-01 with matching data; repeat ETH/SOL. Set BACKTEST_BASELINE_MODULE to original racer.ts for same-data baseline. Input SHA-256:
- BTC: df6560960853ddc29e52de09287b00e2abfe9a343d6976c5f1a5a8f51b8ac6de
- ETH: 6138e8dcc38792ec76f532032e1aa5b89f4346372019255845124c15aecd2efc
- SOL: aa4a1cf2c2ea865a0d652b24704c3fea9abd454a8a8b7f338ca0ade16e11b1bd

## Actual local practice — 2027-01-01

| Observed UTC | Market | Last closed candle open UTC | Bars | Action | Target |
|---|---|---|---:|---|---:|
| 2027-01-01T09:36:04.744Z | BTC | 2027-01-01T04:00:00.000Z | 60 | flat | 0 |
| 2027-01-01T09:36:04.077Z | ETH | 2027-01-01T04:00:00.000Z | 60 | flat | 0 |
| 2027-01-01T09:36:04.072Z | SOL | 2027-01-01T04:00:00.000Z | 60 | flat | 0 |

Local snapshots only; no wallet, signed orders or Arena interaction. Not registered Garage laps.

## Verification

TypeScript checked all edited files, Agent and SDK dependencies successfully. Five deterministic tests passed (synthetic correctness fixtures, not a market return): horizon agreement, directional entries and funding, flexible sizing, invalid input hold, target mapping and deadband. Agent, SDK, journal, package, identities and workflow untouched; no workflow in supplied ZIP. Signature schema and execution spacing preserved; 15-minute scans and 61-second order spacing; key supports RACER_KEY or AGENT_KEY. State is in-memory and first valid target after restart may be resent. Live fills, ranking, score and Garage practice credit remain unverified.
