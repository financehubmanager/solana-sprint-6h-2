# BUILD_REPORT.md — Solana Sprint 6h (u-eager-stork-76-8871-2-sprint-6-hour-solana-437fa3e7)

## Entry
Early-snipe scalper for the pump.fun bonding-curve replay (agent-fun/replay/v2).
Buys a new coin at the first batch where the 1%-of-real-reserve order cap reaches
0.05 SOL, one buy per mint, stake min(cap, 0.25 SOL). Exits: take-profit +6%,
stop-loss −4%, trailing stop (arms +5%, gives back 5%), reversal exit (−8% from
peak price since entry), hard time exit after 300 slots. No momentum filter, no
pyramiding, no clock/randomness/env reads — fully deterministic.

## Why this shape
Offline oracle analysis of the dev window (128,058 events, 1,222 mints):
buying at the first slot a coin reaches 1 SOL real reserves and selling at the
best price within 300 slots is +0.079 SOL median per 0.25 SOL stake at trade
level — but only +0.008–0.019 SOL at slot level, with the peak a median 4–11
slots out. The edge is a fast pop right after a coin becomes tradable, so the
bot buys early and sells fast. Momentum-chasing (buy after +8% in 48 slots)
buys the top: the house pilot momentum baseline scores −9.49 SOL on this dev
window, my own momentum variant −1.455 SOL.

## grade-local (dev window, --driver process, kit fresh 1 Des 2026)
| Variant | Net PnL (SOL) | Win rate | Fills | Coins | Max DD |
|---|---|---|---|---|---|
| Snipe (submitted): cap 0.05, TP 6%, SL 4%, hold 300 | **−1.179** | 27.4% | 970 | 485 | 12.0% |
| Snipe, TP 15%, hold 1200, cap 0.02 | −1.389 | 20.8% | 1,248 | 624 | 14.3% |
| Momentum (window 48, +8% entry, TP 12%/SL 7%) | −1.455 | 26.1% | 444 | 160 | 15.9% |
| House pilot momentum baseline | −9.489 | 7.7% | 412 | 47 | 95.9% |
| House equal-weight baseline | −0.019 | 0% | 5 | 5 | 0.9% |

## Submitted variant, detail
- Net PnL: −1,178,722,281 lamports (−1.179 SOL), return −11.8%.
- Fees: 1,146,464,036 lamports (1.146 SOL) — curve fees dominate; gross trading
  PnL before fees ≈ −0.033 SOL, i.e. the strategy is ~breakeven before fees.
- Round trips counted: 485 / 485 coins (guardrail: ≥20 coins, ≥0.01 SOL each) —
  compliant. Max drawdown 12.0% (limit 50%) — compliant.
- 90% bootstrap interval: [−1.885 SOL, −0.458 SOL] — entirely below zero.
- Top-3 coins = 14.0% of gains; net without top 3 = −1.538 SOL.
- result_sha256 (submitted snipe run): b51482ba5e368300e994ddd33c6ca34433cce4f9bb01a032d9e3cd56f768512c;
  action_log_sha256: bf91bf25adb53fa51c9b49550367d3e6462e2b27d33d5fa9963d66811619727e.
  Determinism: the harness executes the entry twice and compares action logs
  byte for byte — l1.reproduced: true on the submitted run.

## Honest assessment
Dev PnL is NEGATIVE on every variant tried (12 offline sweep variants + 3
grade-local runs). The dev window punishes every tested entry style; the
equal-weight baseline is closest to zero only because it barely trades (5 fills,
fails the 20-coin guardrail). This entry is submitted because the entry is free,
the final window is fresh unseen data (6 hours collected after entries close),
and the submitted variant is the best-scoring guardrail-compliant active
strategy found — but it does NOT clear the "dev PnL > 0 with margin" bar, so
the prize is unlikely. No claim is made that this bot will profit on the final
window.
