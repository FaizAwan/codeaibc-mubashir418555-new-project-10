/* Portfolio state persisted in localStorage: cash, holdings, trades. */
"use strict";

const Portfolio = (() => {
  const KEY = "tradesim_v1";
  const START_CASH = 10000;

  let state = load();

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const s = JSON.parse(raw);
        if (typeof s.cash === "number" && Array.isArray(s.trades)) return s;
      }
    } catch (e) { /* corrupted storage -> fresh start */ }
    return { cash: START_CASH, qty: 0, avgPrice: 0, realized: 0, trades: [], equity: [] };
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage full/blocked */ }
  }

  function round2(n) { return Math.round(n * 100) / 100; }

  /** Execute a market order. Returns {ok, message} */
  function execute(side, qty, price) {
    const cost = round2(qty * price);
    if (side === "buy") {
      if (cost > state.cash + 1e-9) {
        return { ok: false, message: "Insufficient cash. Available: $" + round2(state.cash).toFixed(2) };
      }
      const newQty = state.qty + qty;
      state.avgPrice = newQty > 0
        ? round2((state.avgPrice * state.qty + cost) / newQty)
        : 0;
      state.qty = newQty;
      state.cash = round2(state.cash - cost);
    } else {
      if (qty > state.qty) {
        return { ok: false, message: "You only hold " + state.qty + " shares." };
      }
      const pnl = round2((price - state.avgPrice) * qty);
      state.realized = round2(state.realized + pnl);
      state.qty -= qty;
      state.cash = round2(state.cash + cost);
      if (state.qty === 0) state.avgPrice = 0;
      state.trades.unshift({ time: Date.now(), side, qty, price: round2(price), total: cost, pnl });
      save();
      return { ok: true, message: "Sold " + qty + " shares @ $" + round2(price).toFixed(2) + " (P&L $" + pnl.toFixed(2) + ")", pnl };
    }
    state.trades.unshift({ time: Date.now(), side, qty, price: round2(price), total: cost, pnl: null });
    save();
    return { ok: true, message: "Bought " + qty + " shares @ $" + round2(price).toFixed(2) };
  }

  function unrealized(price) {
    return state.qty > 0 ? round2((price - state.avgPrice) * state.qty) : 0;
  }

  function equity(price) {
    return round2(state.cash + state.qty * price);
  }

  function recordEquity(price) {
    const eq = equity(price);
    const last = state.equity[state.equity.length - 1];
    if (!last || last.t !== Math.floor(Date.now() / 5000)) {
      state.equity.push({ t: Math.floor(Date.now() / 5000), v: eq });
      if (state.equity.length > 120) state.equity.shift();
      save();
    }
  }

  function reset() {
    state = { cash: START_CASH, qty: 0, avgPrice: 0, realized: 0, trades: [], equity: [] };
    save();
  }

  return {
    execute, unrealized, equity, recordEquity, reset,
    get state() { return state; },
    START_CASH,
  };
})();