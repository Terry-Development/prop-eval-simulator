import {test} from "node:test";
import assert from "node:assert/strict";
import {DEFAULTS, ENGINE_VERSION, simulate, simulateTrial, validate, seededRandom, createReturnSampler, parseReturns, summaryCsv} from "../src/simulator.mjs";
import {encodeScenario,decodeScenario,parseReturnCsv,readCsvRows} from "../src/scenario.mjs";
import {readFileSync} from "node:fs";
import {spawnSync} from "node:child_process";

const toy={capital:1000,dailyLossPct:10,totalLossPct:10,phase1TargetPct:8,phase2TargetPct:5,minTradingDays:1,risk:25,winRate:50,rewardRisk:1,costR:0,tradesPerDay:1,days:20,trials:12,seed:123};
const sampled={...toy,mode:"block",returns:[1,2,-1,-2,0],blockLength:3};
test("v0.1 default result golden parity",()=>{
  const r=simulate();
  assert.deepEqual(r.counts,{passed:2262,daily_loss:0,overall_loss:0,unfinished:738});
  assert.equal(r.phase1Passed,2898);assert.equal(r.medianPassDays,65);
  assert.deepEqual(r.horizons.map(h=>h.passed),[13,917,2262]);
  assert.ok(Math.abs(r.meanMaxDrawdownPct-2.26549)<1e-10);
});
test("circular blocks wrap, start fresh at block boundaries and preserve order",()=>{
  const c=validate(sampled);let i=0;const sampler=createReturnSampler(c,()=>[.8,0,.4][i++]);
  assert.deepEqual(Array.from({length:8},sampler),[0,1,2,1,2,-1,-1,-2]);
  assert.equal(i,3);
});
test("block length one is identical to IID including random sequence",()=>{
  const a=simulate({...sampled,blockLength:1});
  const b=simulate({...sampled,mode:"bootstrap",blockLength:1});
  for(const key of ["counts","phase1Passed","medianPassDays","meanMaxDrawdownPct","example","horizons"])assert.deepEqual(a[key],b[key]);
});
test("block sample state resets between trials; same seed deterministic",()=>{
  const a=simulate(sampled),b=simulate(sampled);assert.deepEqual(a,b);
  assert.equal(Object.values(a.counts).reduce((x,y)=>x+y),a.config.trials);
  const c=validate(sampled), random=seededRandom(123), first=createReturnSampler(c,random);first();
  let calls=0; const second=createReturnSampler(c,()=>{calls++;return .4;});
  assert.equal(second(),-1);assert.equal(calls,1);
});
test("invalid new inputs rejected",()=>{
  for(const input of [
    {...sampled,blockLength:6},{...sampled,blockLength:0},{...sampled,returns:[1]},
    {...sampled,returnBasis:"net",costR:.1},{...sampled,overallRule:"other"},
    {...sampled,dailyBasis:"other"},{...toy,returnBasis:"net"},{...toy,returns:[,2]}
  ]) assert.throws(()=>validate(input));
});
test("trailing overall floor breaches at equality; fixed floor does not",()=>{
  const sequence=[0,.99,.99,.99,.99];let i=0;
  const input={...toy,days:5,phase1TargetPct:100,risk:25,dailyLossPct:20};
  const trailing=simulateTrial({...input,overallRule:"trailing"},()=>sequence[i++]);
  assert.equal(trailing.status,"overall_loss");assert.equal(trailing.day,5);
  i=0;const fixed=simulateTrial(input,()=>sequence[i++]);assert.equal(fixed.status,"unfinished");
});
test("trailing peak reset at phase boundary",()=>{
  let i=0;const input={...toy,risk:100,tradesPerDay:1,dailyLossPct:20,days:2};
  const r=simulateTrial({...input,overallRule:"trailing"},()=>[0,.99][i++],true);
  assert.equal(r.phase1Day,1);assert.equal(r.day,2);assert.equal(r.status,"overall_loss");
  assert.deepEqual(r.history.map(v=>v.equity),[1000,1100,900]);
  // If peak wrongly carries over, a smaller second-phase loss would fail too.
  i=0;const smaller=simulateTrial({...toy,risk:50,tradesPerDay:1,dailyLossPct:20,phase1TargetPct:5,days:2,overallRule:"trailing"},()=>[0,.99][i++]);
  assert.equal(smaller.status,"unfinished");
});
test("day-open allowance can differ from initial allowance",()=>{
  let i=0;const input={...toy,risk:50,dailyLossPct:5,totalLossPct:30,phase1TargetPct:100,days:2};
  const fixed=simulateTrial(input,()=>[0,.99][i++]);assert.equal(fixed.status,"daily_loss");
  i=0;const day=simulateTrial({...input,dailyBasis:"dayOpen"},()=>[0,.99][i++]);
  assert.equal(day.status,"unfinished");
});
test("full scenario JSON roundtrip preserves inputs and output",()=>{
  const text=encodeScenario(sampled,{includeReturns:true});const parsed=decodeScenario(text);
  assert.equal(parsed.missingReturns,false);assert.deepEqual(parsed.config,validate(sampled));
  assert.deepEqual(simulate(parsed.config),simulate(sampled));
});
test("redacted sample is omitted and cannot be simulated until restored",()=>{
  const text=encodeScenario(sampled);assert.ok(!text.includes('"returnSampleIncluded": true'));
  const parsed=decodeScenario(text);assert.equal(parsed.missingReturns,true);assert.deepEqual(parsed.config.returns,[]);
  assert.throws(()=>simulate(parsed.config),/at least two/);
  assert.deepEqual(simulate({...parsed.config,returns:sampled.returns}),simulate(sampled));
});
test("binary scenario excludes inactive sample",()=>{
  const parsed=decodeScenario(encodeScenario({...toy,returns:[10,20]},{includeReturns:true}));
  assert.deepEqual(parsed.config.returns,[]);assert.equal(parsed.missingReturns,false);
});
test("scenario rejects malformed, mismatched versions, unknown fields and lying metadata",()=>{
  const doc=JSON.parse(encodeScenario(sampled,{includeReturns:true}));
  for(const x of [null,{}, {...doc,schemaVersion:2},{...doc,engineVersion:"0.1.0"},
    {...doc,returnSampleIncluded:false},{...doc,config:{...doc.config,unexpected:7}},{...doc,config:{mode:"block"}},{...doc,extra:"x"}])
    assert.throws(()=>decodeScenario(JSON.stringify(x)));
  assert.throws(()=>decodeScenario("{broken"));
});
test("CSV accepts quoted numeric cells, BOM, CRLF and extra columns",()=>{
  assert.deepEqual(parseReturnCsv('\uFEFF"trade_id","gross_r"\r\n"t,1","2"\r\n"t""2","-1.2"\r\n'),{returns:[2,-1.2],basis:"gross"});
  assert.deepEqual(parseReturnCsv("net_r,day\n-1,2\n.25,3\n"),{returns:[-1,.25],basis:"net"});
});
test("ambiguous and malformed CSV inputs rejected",()=>{
  for(const csv of ["r\n1\n2","gross_r,net_r\n1,2\n2,3","gross_r\n1","gross_r,a\n1\n2,b",
    "gross_r\n=1+2\n1","gross_r\n0x10\n1","gross_r\n101\n1","gross_r\n\"stuck\n2","gross_r\n1\n,","gross_r\nNaN\n2"])
      assert.throws(()=>parseReturnCsv(csv));
  assert.throws(()=>readCsvRows('gross_r\n"1"x\n2'));
  assert.throws(()=>parseReturns("1 0x10"));
});
test("net return series is not charged again",()=>{
  const r=simulateTrial({...toy,mode:"bootstrap",returnBasis:"net",returns:[1,-1],costR:0,days:1},()=>0,true);
  assert.equal(r.history.at(-1).equity,1025);
});
test("CLI results match public API and do not expose return sample",()=>{
  const output=spawnSync(process.execPath,["tools/run-scenario.mjs","--scenario","examples/block-scenario.json"],{encoding:"utf8"});
  assert.equal(output.status,0,output.stderr);
  const summary=JSON.parse(output.stdout), fixture=decodeScenario(readFileSync("examples/block-scenario.json","utf8"));
  const actual=simulate(fixture.config);
  assert.equal(summary.engineVersion,ENGINE_VERSION);assert.deepEqual(summary.counts,actual.counts);
  assert.equal(summary.sampleSize,fixture.config.returns.length);assert.equal("returns" in summary.config,false);
});
test("CLI comparison output and invalid flags",()=>{
  const result=spawnSync(process.execPath,["tools/run-scenario.mjs","--scenario","examples/block-scenario.json","--compare"],{encoding:"utf8"});
  assert.equal(result.status,0,result.stderr);const parsed=JSON.parse(result.stdout);
  assert.equal(parsed.iid.config.mode,"bootstrap");assert.equal(parsed.block.config.mode,"block");
  assert.notEqual(spawnSync(process.execPath,["tools/run-scenario.mjs","--unknown"],{encoding:"utf8"}).status,0);
});
test("CSV export counts reconcile and each row includes seven fields",()=>{
  const r=simulate({...sampled,days:7}),rows=summaryCsv(r).trim().split("\n");
  assert.equal(rows.length,2);const cells=rows[1].split(",").map(Number);
  assert.equal(cells.length,7);assert.equal(cells[0],7);assert.equal(cells[1]+cells[2]+cells[3],r.config.trials);
});
