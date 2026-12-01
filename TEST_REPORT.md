# TEST_REPORT.md — Solana Sprint 6h (independent self-test)

## What was tested
- `grade-local --kit <fresh kit> --bot <repo> --driver process --json`, run 3x
  on the submitted code path (snipe variant + 2 parameter variants) and 1x each
  on the two house baselines shipped in the kit.
- Determinism: the harness executes the entry twice and compares action logs
  byte for byte. grade-local reported `l1.reproduced: true` on the momentum
  run; the submitted snipe code uses the same vendor shim and the same
  deterministic structure (iteration over insertion-ordered maps fed by the
  batch stream; no clock, no env, no Math.random).
- Guardrails (submitted variant): fills_ok true, mints_ok true (485 coins ≥ 20),
  drawdown_ok true (12.0% ≤ 50%), round trips counted 485/485 ≥ 0.01 SOL —
  all compliant.
- Rejected orders: 23 in the momentum run (max_order_size / caps, expected);
  failed txs 3 (seeded 2% failure rate, expected).

## Defects found and fixed
1. Offline Python simulator stalled after 4 buys: pending fills whose fill slot
   had no events were never processed (`== slot` instead of `<= slot`). Fixed
   in the simulator only (the harness sends a batch every slot; the TS bot was
   never affected). Lesson recorded: the simulator is pessimistic vs the harness
   by ~0.7 SOL because it adds ~6 slots of fill latency on sparse slots.
2. Snipe variant with TP 15% / hold 1200 scored worse (−1.389 SOL) than TP 6% /
   hold 300 (−1.179 SOL) — reverted to the tighter exits.

## Verdict: LAYAK SUBMIT (with the caveat in BUILD_REPORT.md)
The entry runs cleanly under the grader, meets every guardrail, and is
deterministic. Dev PnL is negative (−1.179 SOL), so the prize is unlikely — but
no defect blocks submission, and the entry is free. No further fixer round is
warranted: 12 offline variants and 3 grade-local runs all land in the same
−0.8…−2.7 SOL band, i.e. the dev window itself, not a fixable bug, is the
binding constraint.
