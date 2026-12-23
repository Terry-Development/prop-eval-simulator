# Model and limitations

## First experiment

The defaults are illustrative and were selected only to exercise the tool.

| Parameter | Default |
| --- | ---: |
| Initial equity | $5,000 |
| Phase 1 target | 8% of initial equity |
| Phase 2 target | 5% of initial equity |
| Daily allowance | 5% of initial equity |
| Overall allowance | 10% of initial equity |
| Minimum trading days | 3 per phase |
| Fixed risk | $10 per trade |
| Binary win probability | 45% |
| Gross win / loss | +2R / -1R |
| Round-trip cost | 0.05R per trade |
| Trades per trading day | 3 |
| Maximum trading days | 90 across both phases |
| Number of trials | 3,000 |
| PRNG seed | 2401 |

Every trial starts at the same initial equity. Each trading day opens with the preceding close equity. The daily loss floor equals the day-open equity less the daily allowance, which is a percentage of initial phase equity. The overall loss floor is that phase's initial equity less the overall allowance. Both floors are checked after every trade. Reaching a floor at equality is a failure. If both floors are breached on one trade, the trial is classified as overall loss to keep failure categories mutually exclusive.

Risk is either a fixed dollar amount or a percentage of current equity. R is the gross trade return divided by planned dollar risk. The net return equals the dollar risk multiplied by (gross R minus cost R). Each trade update rounds to integer cents using JavaScript Math.round. Sub-cent allowances and risk, and values beyond the exact safe integer money range, are rejected.

After an evaluation's closed-trade equity reaches its target and the minimum number of trading days has elapsed, the phase ends. If the target is reached before the minimum day requirement, trading continues until the requirement and target are simultaneously satisfied or a loss floor is breached. Phase 2 starts on the following trading day using the original starting balance. The time horizon is shared across both phases, and no trades occur after terminal outcomes.

## Randomness and outputs

The binary model samples wins and losses independently from a Bernoulli distribution. The optional bootstrap model draws gross R with replacement from the supplied finite list. The engine uses Mulberry32, a deterministic non-cryptographic random number generator. Identical parameters, ordering, and seed yield identical results.

Passing probability at a horizon is the number of trials finishing both phases at or before that horizon divided by the original number of trials. Failure probability is similarly cumulative and unfinished trials are the remainder. The median time to pass includes only successful trials, so it must be interpreted alongside the pass probability. Maximum drawdown uses the largest peak-to-closed-equity decline within either phase divided by initial equity, then averages this statistic across trials. The example path is the first trial recorded by trading day, with a reset between phases.

The Wilson interval measures only sampling uncertainty conditional on the chosen model. It does not account for specification uncertainty, estimation bias, execution errors, future market changes, or dependence between trades. Feeding historical returns into a bootstrap does not remove those limitations.

## Key limitations

Real trading evaluations may use different rules. This model does not include floating equity, intraday marks, overlapping positions, time zones, market calendars, inactivity, trailing drawdown, consistency rules, variable costs, fill slippage, fees, payouts, refunds, or other firm-specific terms. The model is intentionally offline and does not connect to brokers, place trades, or manage live evaluation accounts. The outputs are hypothetical and are unsuitable as a personal financial or trading recommendation.

Keep investigations reproducible. Report inputs, seeds, dates of any independently verified rule specifications, sample sizes, modeling assumptions, and the uncertainty limits. Do not distribute private returns or credentials in issues.
