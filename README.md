# Prop Evaluation Simulator

**[Try the browser demo](https://terry-development.github.io/prop-eval-simulator/)** · [Download releases](https://github.com/Terry-Development/prop-eval-simulator/releases) · [Report a problem](https://github.com/Terry-Development/prop-eval-simulator/issues)

An MIT-licensed, dependency-free research tool for reproducible Monte Carlo experiments with **hypothetical** two-phase trading evaluations. Explore pass, failure and unfinished outcomes under explicit rule and return assumptions.

## Quick start

1. Use the browser demo, or download the release source and open `standalone.html` directly in a modern browser. No account required.
2. Change the scenario assumptions, choose a seed and select **Run simulation**.
3. Use **Export scenario JSON** to preserve settings. Provided return values are **omitted by default**. If you explicitly include them, the file contains the entire ordered sample; do not share private data.
4. For sample-based models, paste decimal R values or choose a local CSV containing exactly one `gross_r` or `net_r` header. The file is processed in your browser. Select net only when costs have already been included.
5. Export horizon results as CSV. See the [scenario guide](docs/scenarios.md) for a complete synthetic reproducibility example.

For the modular version, install Node.js 20 or newer for testing; use Python 3 if serving locally:

```sh
npm test
npm run build:standalone
python3 -m http.server 8000
```

Visit http://localhost:8000. On Windows with the Python launcher use `py -3 -m http.server 8000`.

## What the tool models

- Configurable two-phase targets, minimum trading days, fixed or close-based trailing overall loss floor, and daily limits with initial or day-open allowance basis.
- Fixed-dollar or percentage-of-current-equity risk; explicit gross R costs or imported net R.
- Binary outcomes, independent empirical resampling, and circular block bootstrap. Compare the latter models under the same assumptions.
- Deterministic seeds, cumulative counts, Wilson 95% sampling intervals, maximum closed-equity drawdown, example path table and CSV output.
- Versioned local JSON scenarios, private-by-default sample handling and a reusable JavaScript engine plus CLI.

### Programmatic use

```sh
node tools/run-scenario.mjs --scenario examples/default-scenario.json
node tools/run-scenario.mjs --scenario examples/block-scenario.json --compare
node tools/run-scenario.mjs --scenario examples/default-scenario.json --format csv
```

For JavaScript/Node:

```js
import { simulate } from "./src/simulator.mjs";
const result = simulate({trials: 1000, seed: 42});
console.log(result.horizons);
```

The browser and CLI use the same engine. No package-registry installation is necessary. Default assumptions are synthetic and not a real probability of passing any particular firm's evaluation. [Read the methodology and limitations](docs/methodology.md).

## Reliability and privacy

Run the original baseline regression plus new rule, JSON, CSV, CLI and exhaustive small-path ledger tests with `npm test`. See [testing](docs/testing.md), [changelog](CHANGELOG.md) and [security](SECURITY.md). The project contains no broker connections, real trading datasets, signals, strategies, account details or API secrets. It does not execute trades.

## Contribute

Real test cases, accessibility improvements, and model reviews are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) and the [roadmap](docs/roadmap.md). Use only synthetic or properly licensed non-private data. Tell us what you tried, what you expected and how we can reproduce the problem; no stars, forks or contribution quotas are expected. MIT licensed.
