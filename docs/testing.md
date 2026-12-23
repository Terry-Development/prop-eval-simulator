# Release validation

Version 0.1.0, 23 December 2026.

- Node 24.24.0: 16 automated engine tests pass.
- Static JavaScript syntax checks pass for the modular engine, dashboard, standalone builder and embedded standalone script.
- HTML element-ID reconciliation passes for the dashboard.
- Standalone HTML generated from the maintained modular sources. CI rebuilds the page and checks for generated-file drift.
- Default configuration produces 2,262 passes in 3,000 synthetic trials by day 90, with 738 unfinished and zero failures in those draws. This validates reproducibility of a specific configuration, not live performance.
- Interactive browser test could not be run in the development workspace because Chromium's executable is missing. Browser behavior still needs live testing after publication.

The GitHub Actions workflow declares Node 20, 22 and 24. Remote CI has not yet run.
