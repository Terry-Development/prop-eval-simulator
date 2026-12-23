// All inputs describe hypothetical evaluation rules. Money is stored in cents.
export const DEFAULTS = Object.freeze({
  capital: 5000, dailyLossPct: 5, totalLossPct: 10,
  phase1TargetPct: 8, phase2TargetPct: 5, minTradingDays: 3,
  risk: 10, riskMode: "fixed", winRate: 45, rewardRisk: 2, costR: 0.05,
  tradesPerDay: 3, days: 90, trials: 3000, seed: 2401,
  mode: "binary", returns: []
});
function number(value, name, min, max, integer = false) {
  if (!Number.isFinite(value) || value < min || value > max ||
      (integer && !Number.isInteger(value))) {
    throw new RangeError(name + " must be " + (integer ? "an integer " : "") + "between " + min + " and " + max);
  }
  return value;
}
export function validate(input = {}) {
  const c = { ...DEFAULTS, ...input };
  number(c.capital, "Starting equity", 1, 1e8);
  number(c.dailyLossPct, "Daily loss limit (%)", 0.01, 99);
  number(c.totalLossPct, "Overall loss limit (%)", 0.01, 99);
  number(c.phase1TargetPct, "Phase 1 target (%)", 0.01, 200);
  number(c.phase2TargetPct, "Phase 2 target (%)", 0.01, 200);
  number(c.minTradingDays, "Minimum trading days", 1, 365, true);
  if (!["fixed", "percent"].includes(c.riskMode)) throw new RangeError("Unknown risk mode");
  number(c.risk, c.riskMode === "fixed" ? "Risk ($)" : "Risk (%)", 0.01, c.riskMode === "fixed" ? 1e8 : 100);
  number(c.winRate, "Win rate (%)", 0, 100);
  number(c.rewardRisk, "Reward / risk", 0.01, 100);
  number(c.costR, "Round-trip cost (R)", 0, 10);
  number(c.tradesPerDay, "Trades per day", 1, 100, true);
  number(c.days, "Simulation trading days", 1, 365, true);
  number(c.trials, "Monte Carlo trials", 1, 20000, true);
  number(c.seed, "Random seed", 0, 4294967295, true);
  if (c.trials * c.days * c.tradesPerDay > 15_000_000) throw new RangeError("Limit the simulation to 15 million possible trade draws");
  if (!["binary", "bootstrap"].includes(c.mode)) throw new RangeError("Unknown return mode");
  if (c.mode === "bootstrap" && (!Array.isArray(c.returns) || c.returns.length < 2 || c.returns.length > 100000 ||
      c.returns.some(v => !Number.isFinite(v) || v < -100 || v > 100))) {
    throw new RangeError("Provide 2–100,000 finite gross returns in R from -100 to 100");
  }
  if ([c.dailyLossPct, c.totalLossPct, c.phase1TargetPct, c.phase2TargetPct].some(p => Math.round(Math.round(c.capital * 100) * p / 100) < 1)) {
    throw new RangeError("Loss allowances and profit targets must each be at least one cent");
  }
  return c;
}
export function parseReturns(value) {
  const s = String(value).trim();
  if (!s) return [];
  return s.split(/[\s,]+/).filter(Boolean).map(Number);
}
// Mulberry32, a reproducible non-cryptographic pseudorandom generator.
export function seededRandom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function drawReturn(c, random) {
  return c.mode === "bootstrap"
    ? c.returns[Math.floor(random() * c.returns.length)]
    : (random() < c.winRate / 100 ? c.rewardRisk : -1);
}
const cents = dollars => Math.round(dollars * 100);
const pctCents = (amount, percent) => Math.round(amount * percent / 100);
function simulateValidated(c, random, trace) {
  const initial = cents(c.capital);
  const target = [c.phase1TargetPct, c.phase2TargetPct].map(p => initial + pctCents(initial, p));
  const floor = initial - pctCents(initial, c.totalLossPct);
  const dailyAllowance = pctCents(initial, c.dailyLossPct);
  let phase = 1, equity = initial, phaseDays = 0, trades = 0, peak = initial, maxDrawdown = 0;
  let phase1Day = null;
  const history = trace ? [{ day: 0, phase: 1, equity: initial / 100 }] : null;
  function result(status, day) {
    return {status, day, phase, phase1Day, trades, maxDrawdownPct: 100 * maxDrawdown / initial, history};
  }
  for (let day = 1; day <= c.days; day++) {
    phaseDays++;
    const dayFloor = equity - dailyAllowance;
    for (let trade = 0; trade < c.tradesPerDay; trade++) {
      const riskCents = c.riskMode === "fixed" ? cents(c.risk) : pctCents(equity, c.risk);
      if (riskCents < 1) throw new RangeError("Risk amount rounds below one cent");
      const net = Math.round(riskCents * (drawReturn(c, random) - c.costR));
      if (!Number.isSafeInteger(net) || !Number.isSafeInteger(equity + net)) throw new RangeError("Equity exceeds the simulator's exact money range");
      equity += net;
      trades++;
      peak = Math.max(peak, equity);
      maxDrawdown = Math.max(maxDrawdown, peak - equity);
      if (equity <= floor || equity <= dayFloor) {
        history?.push({day, phase, equity: equity / 100});
        return result(equity <= floor ? "overall_loss" : "daily_loss", day);
      }
      if (equity >= target[phase - 1] && phaseDays >= c.minTradingDays) {
        history?.push({day, phase, equity: equity / 100});
        if (phase === 2) return result("passed", day);
        phase1Day = day;
        phase = 2; phaseDays = 0; equity = initial; peak = initial;
        break; // The next phase starts at the beginning of the next trading day.
      }
      if (trade === c.tradesPerDay - 1) history?.push({day, phase, equity: equity / 100});
    }
  }
  return result("unfinished", c.days);
}
export function simulateTrial(input, random, trace = false) {
  const c = validate(input);
  return simulateValidated(c, random ?? seededRandom(c.seed), trace);
}
export function wilson(successes, total) {
  if (!Number.isInteger(total) || !Number.isInteger(successes) || total <= 0 || successes < 0 || successes > total) throw new RangeError("Invalid counts");
  const z = 1.959963984540054, p = successes / total, zz = z * z;
  const center = (p + zz / (2 * total)) / (1 + zz / total);
  const spread = z * Math.sqrt(p * (1 - p) / total + zz / (4 * total * total)) / (1 + zz / total);
  return [Math.max(0, center - spread), Math.min(1, center + spread)];
}
export function simulate(input = {}) {
  const c = validate(input);
  const random = seededRandom(c.seed);
  const counts = {passed: 0, daily_loss: 0, overall_loss: 0, unfinished: 0};
  const completed = [];
  let phase1Passed = 0, drawdownSum = 0, example = null;
  const days = [...new Set([30, 60, 90, c.days].filter(d => d <= c.days))].sort((a,b) => a-b);
  const horizonCounts = Object.fromEntries(days.map(d => [d, {passed:0, failed:0}]));
  for (let i = 0; i < c.trials; i++) {
    const r = simulateValidated(c, random, i === 0);
    counts[r.status]++;
    if (r.phase1Day !== null) phase1Passed++;
    drawdownSum += r.maxDrawdownPct;
    if (i === 0) example = r;
    if (r.status === "passed") completed.push(r.day);
    for (const horizon of days) {
      if (r.day <= horizon) {
        if (r.status === "passed") horizonCounts[horizon].passed++;
        else if (r.status !== "unfinished") horizonCounts[horizon].failed++;
      }
    }
  }
  completed.sort((a,b) => a-b);
  const n = completed.length;
  const medianPassDays = n === 0 ? null : (completed[Math.floor((n - 1) / 2)] + completed[Math.floor(n / 2)]) / 2;
  return {
    config: c, counts, phase1Passed, medianPassDays, meanMaxDrawdownPct: drawdownSum / c.trials, example,
    horizons: days.map(day => {
      const {passed, failed} = horizonCounts[day];
      return {day, passed, failed, unfinished: c.trials - passed - failed,
        passProbability: passed / c.trials, interval: wilson(passed, c.trials)};
    })
  };
}
export function summaryCsv(result) {
  const head = "trading_days,passed,failed,unfinished,pass_probability,wilson_95_lower,wilson_95_upper";
  const rows = result.horizons.map(r => [r.day,r.passed,r.failed,r.unfinished,r.passProbability,...r.interval].join(","));
  return [head,...rows].join("\n") + "\n";
}
