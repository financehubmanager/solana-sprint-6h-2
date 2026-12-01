# SIM_JUDGE_REPORT.md — Solana Sprint 6h (objective gate, program-scored bounty)

This bounty is program-scored (net PnL, no pairwise AI judge), so the sim-judge
here is an OBJECTIVE comparison on the dev window: new variant vs previous
variant vs house baselines, same kit, same `grade-local --driver process`.

| Entry | Dev net PnL (SOL) | Win rate | Coins | Max DD | Guardrails |
|---|---|---|---|---|---|
| NEW (submitted): snipe TP 6% / SL 4% / hold 300 / cap 0.05 | −1.179 | 27.4% | 485 | 12.0% | pass |
| OLD: snipe TP 15% / hold 1200 / cap 0.02 | −1.389 | 20.8% | 624 | 14.3% | pass |
| OLD: momentum TP 12% / SL 7% / window 48 | −1.455 | 26.1% | 160 | 15.9% | pass |
| House pilot momentum baseline | −9.489 | 7.7% | 47 | 95.9% | fails DD |
| House equal-weight baseline | −0.019 | 0.0% | 5 | 0.9% | fails 20-coin rule |

## Verdict: WORTH SUBMIT (weak) — submit the NEW variant
- NEW beats OLD on every metric: +0.21 SOL vs the wide-TP snipe, +0.28 SOL vs
  momentum, and far ahead of the house momentum baseline. The 90% interval of
  NEW [−1.885, −0.458] sits entirely below zero, so this is a WEAK verdict, not
  a strong one: no variant clears the prize bar (net PnL > 0) on dev.
- No further fixer round: 12 offline sweep variants span −0.76…−2.67 SOL; the
  differences between the top variants are within noise, and the binding
  constraint is the dev window (fees 1.15 SOL vs ~breakeven gross edge), not a
  fixable defect. Per the gate rules, a proxy gate must not kill an entry the
  tester found LAYAK SUBMIT — and the tester did. Cutoff is < 1 hour away, so
  the weak verdict proceeds to submit.
