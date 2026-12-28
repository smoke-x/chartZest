# ChartZest v4

This is the editable source for [ChartZest](https://chartzest.techlets-pvt-7071.chatgpt.site/). The HTML, CSS and JavaScript in `dist/` run directly in the browser. There is no compilation step, package install or application database.

## Run on your computer

Extract the ZIP. Open a terminal in the folder containing this README and `dist/`. With Python 3 installed, run the command for your system.

**Windows**

```powershell
py -3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

**macOS or Linux**

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open [ChartZest](http://127.0.0.1:8000/) in a browser. Try the [overview](http://127.0.0.1:8000/#overview), [gold](http://127.0.0.1:8000/#charts/XAUUSD) or [EUR/USD](http://127.0.0.1:8000/#charts/EURUSD). Press Ctrl+C in the terminal to stop the server.

For an existing web server, set the document root to `dist/`. Preserve the folder structure and script order in `index.html`.

## Where to edit

| Files under dist/ | Purpose |
| --- | --- |
| index.html, app.js, hub.js | Entry point, navigation, dashboard, screener and watchlists |
| style.css, studio.css, coverage.css, trade.css | Layout, colours and responsive styles |
| plot.js, studio.js, draw.js, technicals.js | Charts, workspace tools, drawings and indicators |
| market.js, feeds.js, coverage.js | Symbol catalogue, market data, source status and provider views |
| multi.js | Multi-chart layouts |
| paper.js, engine.js, lab.js | Virtual trading and historical strategy tests |
| icons.js, assets/ | Icons, logo, Inter fonts and third-party licence notices |

## Data and storage

An internet connection is required for market data and embedded widgets. ChartZest uses Kraken, Gold API, Frankfurter and optional CoinLore data. TradingView provides hosted chart and heatmap widgets. PSX symbols link to the exchange portal. The provider systems and market data licences are external. Before publishing a copy, confirm that each provider permits your intended use, including public display and exports.

Watchlists, drawings, preferences and practice accounts are stored in each browser for that site address. A local copy starts with its own storage. Paper trades are virtual.

## Test the project

With Node.js installed, run these commands from the folder containing this README. These tests use built-in Node modules and local fixtures. The website does not load the test fixtures.

```sh
node tests/market.test.cjs
node tests/feeds.test.cjs
node tests/flows.test.cjs
```

## Export details

The application and tests come from version 4, commit `6027788fc8c54090e1677803c7a2050aba14fd8a`. This portable export omits Git history, the original host’s project identifier and deployment settings. Keep the font and icon licence notices with the assets.
