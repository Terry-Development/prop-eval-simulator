import {test} from "node:test";
import assert from "node:assert/strict";
import {simulate, simulateTrial, parseReturns, wilson, validate, seededRandom, summaryCsv, DEFAULTS} from "../src/simulator.mjs";
const c={capital:1000,dailyLossPct:5,totalLossPct:10,phase1TargetPct:8,phase2TargetPct:5,minTradingDays:1,risk:100,winRate:100,rewardRisk:1,costR:0,tradesPerDay:1,days:90,trials:10,seed:123};
test("two phases reset equity and start on separate days",()=>{
  const r=simulateTrial(c,undefined,true);
  assert.equal(r.status,"passed"); assert.equal(r.phase1Day,1); assert.equal(r.day,2);
  assert.deepEqual(r.history.map(x=>[x.day,x.phase,x.equity]),[[0,1,1000],[1,1,1100],[2,2,1100]]);
});
test("minimum days enforced per phase",()=>{
  const r=simulateTrial({...c,minTradingDays:3}); assert.equal(r.phase1Day,3);assert.equal(r.day,6);
});
test("daily failure at equality",()=>{
  const r=simulateTrial({...c,winRate:0,risk:50});assert.equal(r.status,"daily_loss");assert.equal(r.day,1);
});
test("overall failure at equality across days",()=>{
  const r=simulateTrial({...c,winRate:0,risk:25});assert.equal(r.status,"overall_loss");assert.equal(r.day,4);
});
test("simultaneous breaches assigned to overall failure",()=>{
  assert.equal(simulateTrial({...c,winRate:0}).status,"overall_loss");
});
test("daily floor measured at the start of the day, fixed initial allowance",()=>{
  let i=0; const draws=[0,.99,.99,.99];
  const r=simulateTrial({...c,winRate:50,rewardRisk:1,risk:30,tradesPerDay:2},()=>draws[i++]);
  assert.equal(r.status,"daily_loss"); assert.equal(r.day,2);
});
test("cost may delay reaching target",()=>{
  assert.equal(simulateTrial({...c,costR:.3}).phase1Day,2);
});
test("percent risk compounds and uses cents",()=>{
  const r=simulateTrial({...c,riskMode:"percent",risk:4,phase1TargetPct:7,days:2},undefined,true);
  assert.equal(r.history[2].equity,1081.6);
});
test("horizon censoring keeps failed and unfinished separate",()=>{
  const r=simulate({...c,risk:1,trials:5,days:60});
  assert.equal(r.counts.unfinished,5);assert.deepEqual(r.horizons.map(h=>h.day),[30,60]);assert.equal(r.horizons[0].unfinished,5);
});
test("bootstrap supports arbitrary gross returns",()=>{
  const r=simulateTrial({...c,mode:"bootstrap",returns:[2,-2],risk:50},()=>0);
  assert.equal(r.day,2);assert.equal(r.status,"passed");
  assert.deepEqual(parseReturns("1, -1\n2.5 0"),[1,-1,2.5,0]);
});
test("invalid inputs rejected",()=>{
  for (const x of [{risk:0},{risk:NaN},{seed:-1},{days:1.3},{dailyLossPct:100},{mode:"bootstrap",returns:[1,NaN]},{mode:"bogus"},{trials:20000,days:365,tradesPerDay:100}]){
    assert.throws(()=>validate(x),RangeError);
  }
});
test("same seed gives identical output",()=>{
  assert.deepEqual(simulate({...DEFAULTS,trials:11}),simulate({...DEFAULTS,trials:11}));
  const a=seededRandom(0),b=seededRandom(0);for(let i=0;i<20;i++)assert.equal(a(),b());
});
test("all pass and cumulative horizon reconciliation",()=>{
  const r=simulate(c);assert.equal(r.counts.passed,10);assert.equal(r.medianPassDays,2);
  for(const h of r.horizons){assert.equal(h.passProbability,1);assert.equal(h.passed+h.failed+h.unfinished,10);}
});
test("mixed simulation conserves trial counts and horizon probabilities",()=>{
  const r=simulate({...c,risk:25,winRate:48,trials:1000,tradesPerDay:3});
  assert.equal(Object.values(r.counts).reduce((a,b)=>a+b,0),1000);
  assert.equal(r.horizons.at(-1).passed,r.counts.passed);
  assert.equal(r.horizons.at(-1).failed,r.counts.daily_loss+r.counts.overall_loss);
  for(let i=1;i<r.horizons.length;i++)assert.ok(r.horizons[i].passed>=r.horizons[i-1].passed);
});
test("Wilson interval and CSV output",()=>{
  assert.equal(wilson(0,10)[0],0);assert.ok(Math.abs(wilson(10,10)[1]-1)<1e-9);
  const [lo,hi]=wilson(50,100);assert.ok(lo>.40&&lo<.41);assert.ok(hi>.59&&hi<.60);
  const csv=summaryCsv(simulate(c));assert.ok(csv.startsWith("trading_days,passed,failed,unfinished"));assert.equal(csv.trim().split("\n").length,4);
});
test("sub-cent allowances, comma-only input and tiny percentage risk fail safely",()=>{
  assert.throws(()=>validate({capital:1,dailyLossPct:.01}),RangeError);
  assert.deepEqual(parseReturns(" , , "),[]);
  assert.throws(()=>simulateTrial({capital:1,riskMode:"percent",risk:.01}),RangeError);
});
