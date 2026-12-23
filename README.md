# Prop Evaluation Simulator

An offline, dependency-free research tool for exploring hypothetical two-phase trading evaluations. Run reproducible Monte Carlo experiments, compare pass and failure probabilities, and inspect how risk sizing and loss limits interact with simulated trade returns.

The examples use synthetic assumptions. No live prices, personal trading data, proprietary strategy code, API keys, broker connection, or account service is included.

## Quick start

- Download or clone this repository. Open `standalone.html` directly in a modern browser, or use the local-server option below.
- For the modular source version:
- With Python 3 installed, run:

```sh
python3 -m http.server 8000
```

- Open [http://localhost:8000](http://localhost:8000) in your browser.
- Change the assumptions and select **Run simulation**. Export the horizon results as CSV.

On Windows, if Python was installed with the Python Launcher, use `py -3 -m http.server 8000`.

No package installation or external service is needed. Use a local server for the modular version. To regenerate the self-contained page after changes, run `npm run build:standalone`.

## What the model does

- Two hypothetical phases with configurable targets, daily loss allowance, overall loss limit and minimum trading days.
- Fixed-dollar or percentage-of-current-equity risk.
- Independent binary outcomes or independent bootstrap sampling from supplied gross returns in R.
- Explicit round-trip trading costs expressed in R.
- Pass, failure and unfinished trial counts at 30, 60, 90 and the selected final trading-day horizon, when available.
- Wilson 95% intervals for Monte Carlo sampling error, seed reproducibility, sample equity path, and CSV export.

Read [the methodology](docs/methodology.md) for the precise model, limitations and default assumptions. These are generic rules, unrelated to the particular eligibility, contract or payout terms of any trading firm. This project does not recommend trades, account purchasing or risk levels.

## Test and programmatic access

Install Node.js 20 or newer. No dependencies are required.

```sh
npm test
node --input-type=module -e 'import {simulate} from "./src/simulator.mjs"; console.log(simulate({trials: 1000}).horizons)'
```

`src/simulator.mjs` exports a reusable engine and CSV function. The browser uses that same engine. See the methodology for output semantics.

## Contributing

Bug reports, reproducible test cases, accessibility improvements and methodological reviews are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) and the [roadmap](docs/roadmap.md). Open an issue first for a substantial change, and use synthetic or appropriately licensed data only.

Licensed under the [MIT License](LICENSE).
