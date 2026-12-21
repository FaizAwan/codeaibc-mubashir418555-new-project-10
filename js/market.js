/* Simulated market engine: random-walk price with candles. */
"use strict";

const Market = (() => {
  const CANDLE_MS = 2000;          // new candle every 2 seconds (demo speed)
  const MAX_CANDLES = 90;
  const START_PRICE = 100;

  let price = START_PRICE;
  let candles = [];                // {o,h,l,c}
  let current = null;
  let timer = null;
  const listeners = [];

  function seedHistory() {
    let p = START_PRICE;
    for (let i = 0; i < 40; i++) {
      const o = p;
      const drift = (Math.random() - 0.48) * 1.6;
      const c = Math.max(1, o + drift);
      candles.push({ o, h: Math.max(o, c) + Math.random() * 0.6, l: Math.min(o, c) - Math.random() * 0.6, c });
      p = c;
    }
    price = p;
  }

  function newCandle() {
    if (current) candles.push(current);
    if (candles.length > MAX_CANDLES) candles.shift();
    current = { o: price, h: price, l: price, c: price };
  }

  function tick() {
    // small random walk each 250ms inside the forming candle
    const move = (Math.random() - 0.5) * 0.5;
    price = Math.max(1, price + move);
    if (!current) newCandle();
    current.h = Math.max(current.h, price);
    current.l = Math.min(current.l, price);
    current.c = price;
    listeners.forEach((fn) => fn(getState()));
  }

  function getState() {
    return {
      price,
      candles: candles.slice(),
      current: current ? { ...current } : null,
    };
  }

  function start() {
    seedHistory();
    newCandle();
    timer = setInterval(tick, 250);
    setInterval(newCandle, CANDLE_MS);
    listeners.forEach((fn) => fn(getState()));
  }

  return {
    start,
    onTick: (fn) => listeners.push(fn),
    getState,
  };
})();