/* App wiring: UI <-> Market <-> Portfolio. */
"use strict";

(function () {
  const $ = (id) => document.getElementById(id);
  const fmt = (n) => "$" + Number(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const els = {
    price: $("lastPrice"), change: $("priceChange"),
    o: $("oVal"), h: $("hVal"), l: $("lVal"), c: $("cVal"),
    chart: $("chart"), chartEmpty: $("chartEmpty"),
    qty: $("qty"), qtyError: $("qtyError"),
    orderType: $("orderType"), limitField: $("limitField"),
    limitPrice: $("limitPrice"), limitError: $("limitError"),
    estCost: $("estCost"), formMsg: $("formMsg"),
    buy: $("buyBtn"), sell: $("sellBtn"),
    posQty: $("posQty"), posAvg: $("posAvg"), posPnl: $("posPnl"),
    kpiCash: $("kpiCash"), kpiHold: $("kpiHold"), kpiEquity: $("kpiEquity"), kpiPnl: $("kpiPnl"),
    equityChart: $("equityChart"),
    historyBody: $("historyBody"),
    resetBtn: $("resetBtn"), toast: $("toast"), clock: $("marketClock"),
  };

  let lastPrice = null;
  let firstPrice = null;

  function toast(msg, type) {
    els.toast.textContent = msg;
    els.toast.className = "toast show " + (type || "");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => els.toast.classList.remove("show"), 2600);
  }

  function validateQty() {
    const q = parseInt(els.qty.value, 10);
    const bad = !(q >= 1);
    els.qtyError.hidden = !bad;
    return bad ? null : q;
  }

  function currentOrderPrice() {
    if (els.orderType.value === "limit") {
      const p = parseFloat(els.limitPrice.value);
      if (!(p > 0)) { els.limitError.hidden = false; return null; }
      els.limitError.hidden = true;
      return p;
    }
    return lastPrice;
  }

  function updateEstimate() {
    const q = parseInt(els.qty.value, 10);
    const p = els.orderType.value === "limit" ? parseFloat(els.limitPrice.value) : lastPrice;
    els.estCost.textContent = q > 0 && p > 0 ? fmt(q * p) : "--";
  }

  function doTrade(side) {
    els.formMsg.textContent = "";
    els.formMsg.className = "form-msg";
    const qty = validateQty();
    if (!qty) return;
    const price = currentOrderPrice();
    if (!price) return;

    const res = Portfolio.execute(side, qty, price);
    if (res.ok) {
      els.formMsg.textContent = res.message;
      els.formMsg.classList.add("ok");
      toast(res.message, "ok");
    } else {
      els.formMsg.textContent = res.message;
      els.formMsg.classList.add("err");
      toast(res.message, "err");
    }
    renderPortfolio(lastPrice);
    renderHistory();
  }

  function renderPortfolio(price) {
    const s = Portfolio.state;
    els.kpiCash.textContent = fmt(s.cash);
    const holdVal = s.qty * (price || 0);
    els.kpiHold.textContent = fmt(holdVal);
    els.kpiEquity.textContent = fmt(Portfolio.equity(price || 0));
    const totalPnl = s.realized + Portfolio.unrealized(price || 0);
    els.kpiPnl.textContent = (totalPnl >= 0 ? "+" : "-") + fmt(Math.abs(totalPnl)).slice(0);
    els.kpiPnl.className = totalPnl >= 0 ? "pnl-pos" : "pnl-neg";
    els.kpiPnl.style.color = totalPnl >= 0 ? "var(--green)" : "var(--red)";

    els.posQty.textContent = s.qty;
    els.posAvg.textContent = s.qty > 0 ? fmt(s.avgPrice) : "--";
    const upnl = Portfolio.unrealized(price || 0);
    els.posPnl.textContent = s.qty > 0 ? (upnl >= 0 ? "+" : "-") + fmt(Math.abs(upnl)) : "--";
    els.posPnl.className = upnl >= 0 ? "pnl-pos" : "pnl-neg";
  }

  function renderHistory() {
    const trades = Portfolio.state.trades;
    if (!trades.length) {
      els.historyBody.innerHTML = '<tr class="empty-row"><td colspan="6">No trades yet. Buy karein aur practice shuru karein!</td></tr>';
      return;
    }
    // Build with DOM APIs to avoid injecting untrusted strings (XSS-safe).
    els.historyBody.innerHTML = "";
    trades.slice(0, 30).forEach((t) => {
      const tr = document.createElement("tr");
      const time = new Date(t.time).toLocaleTimeString();
      const cells = [
        time,
        t.side.toUpperCase(),
        String(t.qty),
        fmt(t.price),
        fmt(t.total),
        t.pnl === null ? "—" : (t.pnl >= 0 ? "+" : "-") + fmt(Math.abs(t.pnl)),
      ];
      cells.forEach((val, i) => {
        const td = document.createElement("td");
        td.textContent = val;
        if (i === 1) td.className = "side-" + t.side;
        tr.appendChild(td);
      });
      els.historyBody.appendChild(tr);
    });
  }

  function onMarketTick(state) {
    lastPrice = state.price;
    if (firstPrice === null) firstPrice = state.candles.length ? state.candles[0].o : state.price;

    els.price.textContent = fmt(state.price);
    const diff = state.price - firstPrice;
    const pct = (diff / firstPrice) * 100;
    els.change.textContent = (diff >= 0 ? "+" : "-") + Math.abs(diff).toFixed(2) + " (" + pct.toFixed(2) + "%)";
    els.change.className = "change " + (diff >= 0 ? "up" : "down");

    const c = state.current || state.candles[state.candles.length - 1];
    if (c) {
      els.o.textContent = c.o.toFixed(2);
      els.h.textContent = c.h.toFixed(2);
      els.l.textContent = c.l.toFixed(2);
      els.c.textContent = c.c.toFixed(2);
    }

    Charts.drawCandles(els.chart, state.candles, state.current);
    els.chartEmpty.classList.add("hidden");

    Portfolio.recordEquity(state.price);
    renderPortfolio(state.price);
    const pts = Portfolio.state.equity.map((p) => p.v);
    Charts.drawEquity(els.equityChart, pts, Portfolio.START_CASH);
    updateEstimate();
  }

  function bindEvents() {
    els.buy.addEventListener("click", () => doTrade("buy"));
    els.sell.addEventListener("click", () => doTrade("sell"));
    els.orderType.addEventListener("change", () => {
      els.limitField.hidden = els.orderType.value !== "limit";
      if (!els.limitField.hidden && !els.limitPrice.value) {
        els.limitPrice.value = lastPrice ? lastPrice.toFixed(2) : "";
      }
      updateEstimate();
    });
    els.qty.addEventListener("input", () => { validateQty(); updateEstimate(); });
    els.limitPrice.addEventListener("input", () => { els.limitError.hidden = true; updateEstimate(); });
    els.resetBtn.addEventListener("click", () => {
      if (confirm("Reset account? Cash wapas $10,000 ho jayega aur saare trades delete ho jayenge.")) {
        Portfolio.reset();
        renderPortfolio(lastPrice);
        renderHistory();
        toast("Account reset to $10,000", "ok");
      }
    });
    window.addEventListener("resize", () => {
      Charts.drawCandles(els.chart, Market.getState().candles, Market.getState().current);
      Charts.drawEquity(els.equityChart, Portfolio.state.equity.map((p) => p.v), Portfolio.START_CASH);
    });
  }

  function startClock() {
    const tickClock = () => {
      els.clock.textContent = new Date().toLocaleTimeString();
    };
    tickClock();
    setInterval(tickClock, 1000);
  }

  bindEvents();
  startClock();
  renderPortfolio(null);
  renderHistory();
  Market.onTick(onMarketTick);
  Market.start();
})();