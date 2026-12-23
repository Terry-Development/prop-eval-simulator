# Roadmap

Features below are candidates for genuine software development. Discuss design and scope before implementation.

| Improvement | Desired outcome |
| --- | --- |
| Model a configurable trailing overall loss floor | Add an explicit rule mode, formally define when the floor trails and test equality and phase resets. |
| Add intraday equity mark simulation | Accept documented synthetic mark sequences and evaluate losses before trade close, with regression cases. |
| Support block bootstrap | Add a block-length option to preserve short-range dependence. Test boundary handling, reproducibility and block lengths. |
| Variable trade count | Model per-day trade counts with a supplied probability distribution and explicit zero-trade days. Verify minimum trading-day semantics. |
| Add reproducible JSON configuration import/export | Design a schema version and strict validation. Round-trip test exported inputs and reproduce results with the same seed. |
| Improve cancellation and computation responsiveness | Run simulations in a local web worker. Preserve seed parity and report progress and cancellation. |
| Accessible visual summaries | Provide a screen-reader-readable version of the equity path, meaningful labels and keyboard navigation tests. |
| Independent reference implementation | Build a small reference engine with deterministic fixtures to check target and loss-floor sequencing across corner cases. |
| Model uncertainty sensitivity | Compare alternative model assumptions across a user-selected grid and distinguish scenario differences from Monte Carlo noise. |
| Calendar-aware simulation | Define trading days from a user-provided calendar, handle holidays without network access and test non-trading days. |
