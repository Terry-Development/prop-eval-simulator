# Reproducible scenarios (schema 1, engine 0.2.0)

## Known synthetic examples

The default scenario contains no empirical trade series. With Node 20+:

```sh
node tools/run-scenario.mjs --scenario examples/default-scenario.json
```

For engine 0.2.0 the seed-2401 example should produce exactly 2,262 passed, 0 overall/daily failures, and 738 unfinished out of 3,000 synthetic trials at 90 trading days. It does not estimate real evaluation outcomes. Results from other inputs may differ.

The block example embeds eight synthetic returns and a block length of three:

```sh
node tools/run-scenario.mjs --scenario examples/block-scenario.json --compare
```

In the browser, import the corresponding JSON via **Import scenario JSON**, run the model, and optionally compare IID vs block. Every result depends on the explicit assumptions; the comparison is a sensitivity experiment, not a trading improvement recommendation.

## JSON design

Each scenario contains schemaVersion, engineVersion, returnSampleIncluded, and all configuration fields. Unsupported versions, fields, values, inconsistent metadata and malformed records are rejected rather than silently substituted. A settings-only scenario with the raw sample omitted can be loaded, but cannot be simulated until a sample is supplied. Reproduction requires exactly the same ordered sample. A full scenario reproduces both sample and settings for the same engine version.

To reproduce a sample-omitted file from the command line, provide that same ordered CSV:

```sh
node tools/run-scenario.mjs --scenario my-scenario.json --returns my-returns.csv
```

The CLI refuses a replacement sample for an already complete scenario, mismatched basis, and unsupported flags. Its JSON summary reports sample size without disclosing the raw sample. CSV output has cumulative horizon counts and Wilson intervals. The CLI emits JSON or CSV to standard output; no external service or network needed.

## CSV trade-return format

UTF-8, comma-separated, optional quoted fields and BOM. A header is mandatory; exactly one of gross_r or net_r must appear. Other columns are ignored. Blank lines are ignored, malformed rows are rejected, and each value must be a finite decimal between -100 and 100 R. Files up to 5 MiB and at most 100,000 observations. Decimal separator is a dot. No currency symbols, formulas or percentages.

```csv
trade_id,gross_r
1,-1
2,2
3,0.5
```

Gross R is the return before the separate cost deduction; net R already includes costs, and extra cost must be zero. On browser import of net R the cost is set to zero. Keep data chronologically ordered when using block bootstrap; the file does not supply actual calendar dates or intratrade marks.

## Tiny hand-checkable rule case

Initial equity $100, target 5% per phase, daily allowance 10%, total loss allowance 15%, fixed risk $5, gross +1R on every trade, cost 0, at least one day per phase. With one trade per day the first win reaches $105 on day 1, phase 2 resets to $100 for day 2 and the second win reaches $105. Both phases pass at day 2. This is a deterministic unit-test illustration, not a market outcome.
