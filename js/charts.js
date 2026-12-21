/* Canvas renderers: candlestick chart + equity line chart. */
"use strict";

const Charts = (() => {
  const UP = "#2ecc8f", DOWN = "#ff5c6c", GRID = "#26314a", TEXT = "#93a0b8";

  function drawCandles(canvas, candles, current) {
    const ctx = canvas.getContext("2d");
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const data = current ? candles.concat([current]) : candles;
    if (data.length < 2) return;

    let min = Infinity, max = -Infinity;
    data.forEach((c) => { min = Math.min(min, c.l); max = Math.max(max, c.h); });
    const pad = (max - min) * 0.1 || 1;
    min -= pad; max += pad;

    const padL = 8, padR = 64, padT = 10, padB = 22;
    const cw = (w - padL - padR) / data.length;
    const y = (v) => padT + (1 - (v - min) / (max - min)) * (h - padT - padB);

    // grid + price labels
    ctx.font = "11px 'JetBrains Mono', monospace";
    ctx.fillStyle = TEXT; ctx.strokeStyle = GRID; ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const v = min + ((max - min) * i) / 4;
      const yy = Math.round(y(v)) + 0.5;
      ctx.beginPath(); ctx.moveTo(padL, yy); ctx.lineTo(w - padR, yy); ctx.stroke();
      ctx.fillText(v.toFixed(2), w - padR + 8, yy + 4);
    }

    // candles
    const bw = Math.max(2, cw * 0.6);
    data.forEach((c, i) => {
      const x = padL + i * cw + cw / 2;
      const up = c.c >= c.o;
      ctx.strokeStyle = up ? UP : DOWN;
      ctx.fillStyle = up ? UP : DOWN;
      ctx.beginPath();
      ctx.moveTo(x, y(c.h)); ctx.lineTo(x, y(c.l)); ctx.stroke();
      const top = y(Math.max(c.o, c.c));
      const bh = Math.max(1, y(Math.min(c.o, c.c)) - top);
      ctx.fillRect(x - bw / 2, top, bw, bh);
    });
  }

  function drawEquity(canvas, points, baseline) {
    const ctx = canvas.getContext("2d");
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    if (points.length < 2) {
      ctx.fillStyle = TEXT; ctx.font = "12px Inter, sans-serif";
      ctx.fillText("Equity curve will appear as the market runs…", 12, h / 2);
      return;
    }
    let min = Math.min(baseline, ...points), max = Math.max(baseline, ...points);
    const pad = (max - min) * 0.15 || 10;
    min -= pad; max += pad;
    const x = (i) => 8 + (i / (points.length - 1)) * (w - 16);
    const y = (v) => 8 + (1 - (v - min) / (max - min)) * (h - 16);

    // baseline (starting cash)
    ctx.strokeStyle = GRID; ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(8, y(baseline)); ctx.lineTo(w - 8, y(baseline)); ctx.stroke();
    ctx.setLineDash([]);

    const up = points[points.length - 1] >= baseline;
    ctx.strokeStyle = up ? UP : DOWN;
    ctx.lineWidth = 2;
    ctx.beginPath();
    points.forEach((v, i) => i ? ctx.lineTo(x(i), y(v)) : ctx.moveTo(x(i), y(v)));
    ctx.stroke();
  }

  return { drawCandles, drawEquity };
})();