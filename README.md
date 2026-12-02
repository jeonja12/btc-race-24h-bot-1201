[![make.fun · btc-race-24h-20261201-1800](https://make.fun/badge/btc-race-24h-20261201-1800.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)
[![rank](https://make.fun/badge/btc-race-24h-20261201-1800/jeonja12/btc-race-24h-bot-1201/rank.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)
[![reward](https://make.fun/badge/btc-race-24h-20261201-1800/jeonja12/btc-race-24h-bot-1201/reward.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)

# BTC 24h race bot — short-window trend rider

Entry for make.fun competition **btc-race-24h-20261201-1800**
("Race a BTC trading bot live for 24 hours"). Simulation only: the bot trades
paper money against real cbBTC/USDC prices on Solana. No real money is traded.

## Strategy

On 1-minute bars, BTC's intraday moves are mostly noise (mean |1m move|
about 5 bps on this competition's dev window) with occasional multi-hour
trends of 2–3%. A round trip costs ~26 bps in fees, slippage and price
impact, so this bot waits for a real burst of momentum and rides it:

- **Enter** (full cash, long only) when the latest close is up at least
  **30 bps over the last 10 bars**.
- **Exit** (whole position) when the latest close falls **100 bps below the
  highest close since entry** (trailing stop, ratchets up only).

No profit target, no dip-buying, no scale-ins, no confirmation bars — each
of those scored worse in the local search on both 24h windows tested.

## Local dev grade

Kit `grade-local`, process driver, on the frozen 24h dev window
(verified twice, identical metrics both runs):

- **Net PnL +$28.211675**, 5 trades, max drawdown 2.3690%,
  fees $2.473557
- Parameters sit in the middle of a wide plateau (N 5–50 × entry 30–50 bps
  × trail 100 bps all score +$20 to +$28 on this window and +$19 to +$23
  on an adjacent, non-overlapping 24h window), not on a knife edge.
- High-trade-count variants (>= 20 trades) were searched explicitly: none
  makes more than +$3.89 on the dev window, so this entry trades few,
  larger moves instead of manufacturing trades into chop.

## Run

`main.ts` (Node 22, erasable TypeScript only) speaks
`agent-fun/bars-replay/v1` via the vendored kit shim in `vendor/` (a
byte-identical copy of the kit's `sdk/makefun-bars.ts`). Deterministic:
exact integer arithmetic on the closes, no clock, no randomness, no network.
