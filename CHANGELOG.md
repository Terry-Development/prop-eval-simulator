# Changelog

## 0.2.0 — release candidate, 2027-01-01

- Added strict versioned scenario JSON import/export; ordered returns are excluded from exports unless explicitly selected.
- Added local gross/net R CSV import with explicit cost handling and CSV/JSON validation.
- Added circular moving-block bootstrap, paired-assumption IID/block comparison, optional closed-equity trailing overall floor and daily opening-equity allowance basis.
- Added readable example path table, stale-result handling, keyboard-scrollable tables, sample preview, reset and input-bound fixes.
- Added dependency-free scenario CLI, synthetic fixtures, and 20 new automated tests on top of 16 baseline tests (including UI adapter and 1,024 independent ledger paths).
- Baseline v0.1.0 default synthetic outcome preserved exactly. Not evidence of actual trading results.
- Full browser and remote CI verification remain release gates. See docs/testing.md.

## 0.1.0 — initial public project, 2026-12-24 MYT

- Offline standalone and modular simulation engine, binary and IID return models, CSV summaries, seeded trials and basic regression tests.
- Source was published in the repository; no tagged GitHub Release existed as of 2027-01-01.
