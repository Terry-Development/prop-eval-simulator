# Testing and verification

## 0.2.0 candidate (1 January 2027 MYT)

Run `npm test` using Node.js 20+ and `npm run build:standalone`. The CI workflow is configured for Node.js 20, 22 and 24; remote CI has not been run for this candidate yet.

- 16 baseline tests plus 20 new tests passed locally on Node 24.24.0 (36 total).
- Exact default synthetic golden parity: 2262 passed, 0 failed, 738 unfinished (3,000 trials; seed 2401).
- An independent integer ledger checked all 256 eight-event binary paths for each of four drawdown-rule combinations (1,024 paths).
- JSON strictness, missing returns protection, cost-basis enforcement, CSV validation, CLI parity, circular wrap, block length one IID parity, scenario privacy, count reconciliation and phase reset have regression tests.
- The generated standalone script was executed in a limited Node DOM adapter exercising main settings, stale output, file imports, private/default and full scenario exports, comparison, errors, reset and CSV download. This is NOT a real-browser or screen-reader test.
- A real Chromium smoke test was attempted but the installed launcher lacks its browser binary in the execution environment; no real-browser result is asserted for 0.2.0. Before publishing and inviting users, run the checklist below using an actual browser.
- The original 0.1.0 public demo was browser-tested on 2027-01-01 and reproduced its synthetic default output; this does not establish 0.2.0 browser correctness.

### Actual browser release checklist

Open standalone.html directly and the modular version served from localhost. Confirm baseline 75.4% passed and 24.6% unfinished; change seed and confirm stale export disabled until rerun; import examples/synthetic-returns.csv in block mode and compare IID/block; export JSON with and without sample, import both, confirm redacted version requests the sample; import net_r and ensure cost zero; test malformed returns and invalid JSON; download results CSV; navigate with keyboard, expand the path table and test a 390 px viewport for horizontal overflow. Check devtools for errors and external requests during the scenario workflow. No private sample should be sent to any network destination.

## 0.1.0 history

The prior publication audit verified 20 source/docs/test files at c932aad and a successful Node CI matrix. Sixteen baseline tests passed. The earlier publication audit did not test rendering in its local browser; subsequent 1 January live public demo verification is recorded above.
