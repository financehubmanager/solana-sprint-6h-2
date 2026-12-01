[![make.fun](https://make.fun/badge/u-eager-stork-76-8871-2-sprint-6-hour-solana-437fa3e7.svg)](https://make.fun/c/u-eager-stork-76-8871-2-sprint-6-hour-solana-437fa3e7)
[![Rank](https://make.fun/badge/u-eager-stork-76-8871-2-sprint-6-hour-solana-437fa3e7/financehubmanager/solana-sprint-6h-2/rank.svg)](https://make.fun/c/u-eager-stork-76-8871-2-sprint-6-hour-solana-437fa3e7)
[![Reward](https://make.fun/badge/u-eager-stork-76-8871-2-sprint-6-hour-solana-437fa3e7/financehubmanager/solana-sprint-6h-2/reward.svg)](https://make.fun/c/u-eager-stork-76-8871-2-sprint-6-hour-solana-437fa3e7)

# Solana Sprint 6h — Early-Snipe Scalper

A paper-trading bot for the make.fun bounty
["$2 Sprint: 6-Hour Solana Memecoin Paper-Trading Bot"](https://make.fun/c/u-eager-stork-76-8871-2-sprint-6-hour-solana-437fa3e7).
It trades 10 SOL of paper money on a 6-hour replay of Solana memecoin (pump.fun
bonding-curve) data.

## Strategy

Buy a new coin at the first batch where the 1%-of-real-reserve order cap reaches
0.05 SOL — one buy per mint, stake `min(cap, 0.25 SOL)` — and sell fast into the
pop: take-profit +6%, stop-loss −4%, trailing stop (arms at +5%, gives back 5%),
reversal exit (−8% from the peak price since entry), hard time exit after 300
slots. No momentum filter, no pyramiding. Fully deterministic: no clock, no
environment reads, no randomness.

## Dev-window result (grade-local, kit 1 Des 2026)

Net PnL **−1.179 SOL** (win rate 27.4%, 970 fills, 485 coins, max drawdown
12.0%, all guardrails pass). Every variant tried on this dev window is
negative; see [BUILD_REPORT.md](BUILD_REPORT.md) for the full comparison and
the honest assessment. The final window is fresh unseen data.

## Run

The grader runs `node main.ts` (Node 22, TypeScript stripped as-is). The bot
speaks `agent-fun/replay/v2` on stdin/stdout via the vendored shim in
`vendor/makefun-bot.ts` (a byte-identical copy of the kit's `sdk/ts/makefun-bot.ts`).

## License

MIT — see [LICENSE](LICENSE).
