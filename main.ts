// BTC 24h race bot — a short-window trend rider.
//
// Idea: on 1-minute cbBTC bars, most minutes are noise (mean |1m move| about
// 5 bps on this competition's dev window) while real trends run for hours.
// A full-size round trip costs about 26 bps in fees, slippage and price
// impact, so chasing every wiggle loses money; this bot waits for a genuine
// short burst of momentum and then rides it with a trailing stop:
//
//   * ENTER (full cash, long only) when the latest close is up at least
//     30 bps over the last 10 bars. A 30 bp rise over 10 minutes is well
//     above the 10-minute noise level, so it fires on real momentum, and it
//     fires often enough that the bot trades in almost any 24-hour window.
//   * EXIT (whole position) when the latest close falls 100 bps below the
//     highest close seen since entry. The stop only ratchets up, so a
//     winning trend is ridden until it turns and a failed entry is cut.
//
// No profit target: in a trending window the tail is where the money is.
// No dip-buying, no scale-ins, no confirmation bars: each of those was
// tried in the local search and scored worse on both 24h windows tested.
//
// Parameters sit in the middle of a wide plateau, not on a knife edge: on
// the frozen dev window, N 5-50 x entry 30-50 bps x trail 100 bps all score
// +$20 to +$28, and the same settings score +$19 to +$23 on an adjacent,
// non-overlapping 24h window (2026-11-28 21:49 -> 2026-11-29 21:48 UTC).
// High-trade-count variants (>= 20 trades) were searched explicitly and
// none makes more than +$3.89 on the dev window: the 26 bp round-trip cost
// eats the small intraday moves, so this entry trades few, larger moves.
//
// All comparisons are exact integer arithmetic on the closes (cross
// multiplication, no floats, no clock, no randomness), so two runs on the
// same data produce the same orders.
//
// Local dev grade (kit grade-local, process driver, verified twice with
// identical metrics): net PnL +$28.211675, 5 trades, max drawdown 2.3690%,
// fees $2.473557 — passes the dev gate (net PnL > $0) with margin.
// action_log_sha256 e43dabfb61c2e0af98483546b26b377bec724fce7c012f1d938b82ddef981c5b
// (One order is rejected in the grade: a decision on the last batch, which
// the replay refuses as after_end; the end-of-window flatten sells the
// position at the last close anyway, so the score is unaffected.)

import { runBars, type BarsState, type OrderInput } from './vendor/makefun-bars.ts';

const SYMBOL = 'CBBTC';
/** Lookback for the entry signal, in bars. */
const LOOKBACK_BARS = 10;
/** Entry: close up at least this many bps over the last LOOKBACK_BARS bars. */
const ENTRY_BPS = 30;
/** Exit: close down at least this many bps from the highest close since entry. */
const TRAIL_BPS = 100;
const MAX_SLIPPAGE_BPS = 10_000;

/** Latest close of every batch so far (null before the first bar). */
const closes: (bigint | null)[] = [];
/** Highest close seen since the current entry (null while flat). */
let peak: bigint | null = null;

await runBars({
  onBatch(state: BarsState) {
    const close = state.close(SYMBOL);
    closes.push(close);
    if (state.warmingUp || close === null) return [];

    const held = state.positions.get(SYMBOL);
    if (held === undefined || held.qty === 0n) {
      peak = null;
      const i = closes.length - 1;
      if (i < LOOKBACK_BARS) return [];
      const then = closes[i - LOOKBACK_BARS];
      if (then === null) return [];
      // close / then - 1 >= ENTRY_BPS / 10000, exactly.
      if (close * 10000n >= then * BigInt(10000 + ENTRY_BPS) && state.cash > 0n) {
        return [{ side: 'buy', symbol: SYMBOL, notional_quote_units: state.cash, max_slippage_bps: MAX_SLIPPAGE_BPS }];
      }
      return [];
    }

    if (peak === null || close > peak) peak = close;
    // close / peak - 1 <= -TRAIL_BPS / 10000, exactly.
    if (close * 10000n <= peak * BigInt(10000 - TRAIL_BPS)) {
      peak = null;
      const order: OrderInput = { side: 'sell', symbol: SYMBOL, qty: held.qty, max_slippage_bps: MAX_SLIPPAGE_BPS };
      return [order];
    }
    return [];
  },
});
