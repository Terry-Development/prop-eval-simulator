# Roadmap

## Implemented in 0.2.0 candidate

- #1 Versioned scenario JSON, sample omission by default, full reproducibility with an identical return sample.
- #2 Accessible text table for illustrative path and keyboard-scrollable tables.
- #3 Circular moving-block model, block length validation, IID parity at size one.
- Fixed or close-based trailing overall loss floor; initial or day-open daily allowance basis; local CSV return import; comparison; CLI; independent synthetic ledger tests.

## Future — prioritize actual user needs

| Improvement | Desired outcome |
| --- | --- |
| Intratrade equity marks | Require dated/ordered mark sequences and test loss before close; never assume unavailable floating equity. |
| Variable trade count | Support zero-trade days with explicit minimum-trading-day semantics. |
| Web worker / responsiveness | Keep seed parity while supporting progress and cancellation. |
| Sensitivity grid | Explore user-selected assumption ranges and distinguish Monte Carlo error from model uncertainty. |
| Calendar-aware simulation | Use a user-provided calendar and documented reset semantics. |
| Downstream integration | Stable reusable engine interface; consider registry publication only when an actual integration needs it. |

Use the existing issues and discuss major changes with maintainers. Do not open duplicate issues or manufacture activity.
