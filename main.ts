// Early-snipe scalper for the pump.fun bonding-curve replay (agent-fun/replay/v2).
//
// Why this shape: on the dev window the oracle shows a fresh curve that reaches
// 1 SOL of real reserves keeps pumping for a few slots after (median peak a few
// slots out, most coins up at slot level), then dumps. Chasing the rise after it
// happened buys the top. So this bot buys EARLY — the first batch where the 1%
// order cap lets it buy a meaningful amount — and sells FAST into the pop:
// a small take-profit, a tight stop, a trailing stop once up, and a hard time
// exit. No momentum filter, no pyramiding: every qualifying new coin gets one
// small buy, once. Nothing reads the clock, the environment or Math.random, so
// two runs agree byte for byte.
//
// Guardrails: one buy per mint, buy >= 0.01 SOL (a qualifying round trip), at
// most 5 open positions, sells always whole positions.

import { LAMPORTS_PER_SOL, runBot, type OrderInput } from './vendor/makefun-bot.ts';

const LAMPORTS = 1_000_000_000;
const SOL = LAMPORTS_PER_SOL;

// ---- tunables (SOL units unless noted) ----
const MIN_CAP_SOL = 0.05; // buy once the 1%-of-real-reserve cap reaches this
const STAKE_SOL = 0.25; // SOL per position (capped by the order cap)
const MIN_BUY_SOL = 0.02; // smallest buy worth sending
const BUY_SLIP_BPS = 1500;
const TP = 0.06; // take profit, over cost
const SL = 0.04; // stop loss, under cost
const TRAIL_ARM = 0.05; // arm the trailing stop once up this much
const TRAIL = 0.05; // give back at most this much from the peak value
const REVERSAL = 0.08; // exit when price falls this much below its peak since entry
const MAX_HOLD = 300; // slots before a time exit
const FEE_RATE = 0.0125; // protocol 95bps + creator 30bps fallback, charged per side

interface Held {
  opened: number;
  peakValue: number; // best close value seen, SOL
  peakPrice: number; // best price seen since entry, SOL per token
  exiting: boolean;
}

const held = new Map<string, Held>();
const bought = new Set<string>();

/** Price of one token in SOL from virtual reserves. */
function priceOf(vq: bigint, vt: bigint): number {
  if (vt <= 0n) return 0;
  return Number(vq) / Number(vt);
}

/** SOL received selling `tokens` into a curve with virtual reserves vq/vt, after curve fees. */
function sellValue(tokens: bigint, vq: bigint, vt: bigint): number {
  const t = Number(tokens);
  if (t <= 0 || vt <= 0n) return 0;
  const gross = (t * Number(vq)) / (Number(vt) + t);
  return (gross / LAMPORTS) * (1 - FEE_RATE);
}

await runBot({
  onBatch(state, batch) {
    const now = batch.slot;
    const txSol = Number(state.txFeeLamports()) / LAMPORTS;
    const cap = state.hello.caps.max_orders_per_batch;
    const orders: OrderInput[] = [];
    const pendingByMint = new Map<string, number>();
    for (const po of state.pending.values()) {
      pendingByMint.set(po.order.mint, (pendingByMint.get(po.order.mint) ?? 0) + 1);
    }

    // ---- exits first ----
    for (const [mint, h] of held) {
      const pos = state.positions.get(mint);
      const curve = state.curves.get(mint);
      if (pos === undefined) {
        if (!pendingByMint.has(mint)) held.delete(mint);
        continue;
      }
      if (curve === undefined || curve.complete) continue;
      const price = priceOf(curve.virtual_quote_reserves, curve.virtual_token_reserves);
      const value = sellValue(BigInt(pos.token_amount), curve.virtual_quote_reserves, curve.virtual_token_reserves) - txSol;
      const cost = Number(pos.cost_lamports) / LAMPORTS;
      if (price > h.peakPrice) h.peakPrice = price;
      if (value > h.peakValue) h.peakValue = value;
      let exit = false;
      if (value >= cost * (1 + TP)) exit = true; // take profit
      else if (value <= cost * (1 - SL)) exit = true; // stop loss
      else if (h.peakValue >= cost * (1 + TRAIL_ARM) && value <= h.peakValue * (1 - TRAIL)) exit = true; // trailing stop
      else if (h.peakPrice > 0 && price <= h.peakPrice * (1 - REVERSAL)) exit = true; // momentum reversed
      else if (now - h.opened >= MAX_HOLD) exit = true; // time exit
      if (!exit) continue;
      h.exiting = true;
      let sellPending = false;
      for (const po of state.pending.values()) {
        if (po.order.mint === mint && po.order.side === 'sell') sellPending = true;
      }
      if (sellPending) continue;
      if (orders.length >= cap) break;
      orders.push({ side: 'sell', mint, token_amount: pos.token_amount, max_slippage_bps: 10_000 });
    }

    // ---- entries: first tradable moment, one buy per mint ----
    let free = Number(state.freeCashLamports()) / LAMPORTS;
    let slotsLeft = state.hello.caps.max_open_positions - state.committedPositionCount();
    const traded = new Set<string>();
    for (const e of batch.events) {
      if (e.event === 'TradeEvent') traded.add(e.mint);
    }
    for (const mint of traded) {
      if (orders.length >= cap || slotsLeft <= 0) break;
      if (held.has(mint) || bought.has(mint) || pendingByMint.has(mint)) continue;
      const curve = state.curves.get(mint);
      if (curve === undefined || curve.complete) continue;
      const capSol = Math.floor(Number(state.maxBuyLamports(mint))) / LAMPORTS;
      if (capSol < MIN_CAP_SOL) continue;
      let amount = Math.min(capSol, STAKE_SOL);
      if (amount > free - txSol) amount = free - txSol;
      if (amount < MIN_BUY_SOL) continue;
      const lamports = BigInt(Math.floor(amount * LAMPORTS));
      const price = priceOf(curve.virtual_quote_reserves, curve.virtual_token_reserves);
      orders.push({ side: 'buy', mint, quote_lamports: lamports, max_slippage_bps: BUY_SLIP_BPS });
      held.set(mint, { opened: now, peakValue: 0, peakPrice: price, exiting: false });
      bought.add(mint);
      free -= amount + txSol;
      slotsLeft--;
    }

    return orders;
  },
});
