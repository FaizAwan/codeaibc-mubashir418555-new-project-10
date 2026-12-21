# TradeSim — Trading Practice Simulator

A paper-trading web app to practice buying/selling without real money.

## Tech
- Plain HTML/CSS/JavaScript (no build step, no backend)
- Simulated random-walk market with candlestick chart (custom canvas renderer)
- Data stored in `localStorage` (browser only — clearing browser data resets the account)

## Features
- Live simulated market (new candle every 2 seconds)
- Market & limit orders, buy/sell with validation
- Portfolio KPIs: cash, holdings value, equity, total P&L
- Equity curve chart, trade history table, account reset

## Run
Just open `index.html` in a browser (or use the CodeAIBC preview).

## Notes
- Starting balance: $10,000 (demo).
- This is educational only — not financial advice.