#!/usr/bin/env node
import {readFileSync, statSync} from "node:fs";
import {decodeScenario, parseReturnCsv} from "../src/scenario.mjs";
import {ENGINE_VERSION, simulate, validate, summaryCsv} from "../src/simulator.mjs";
const usage="Usage: node tools/run-scenario.mjs --scenario FILE [--returns FILE.csv] [--format json|csv] [--compare]";
function readLocal(path){
  if(statSync(path).size>5*1024*1024) throw Error("Input file exceeds 5 MiB");
  return readFileSync(path,"utf8");
}
function summary(r){
  const {returns,...config}=r.config;
  return {engineVersion:ENGINE_VERSION, config, sampleSize:returns.length,
    counts:r.counts,phase1Passed:r.phase1Passed,medianPassDays:r.medianPassDays,
    meanMaxDrawdownPct:r.meanMaxDrawdownPct,horizons:r.horizons};
}
try{
  const args=process.argv.slice(2), opts={format:"json",compare:false};
  if(args.includes("--help")) { console.log(usage); process.exit(0); }
  for(let i=0;i<args.length;i++){
    const key=args[i];
    if(key==="--compare")opts.compare=true;
    else if(["--scenario","--returns","--format"].includes(key)){
      if(!args[i+1]||args[i+1].startsWith("--"))throw Error("Missing value for "+key);
      opts[key.slice(2)]=args[++i];
    }else throw Error("Unknown argument: "+key);
  }
  if(!opts.scenario||!["json","csv"].includes(opts.format))throw Error(usage);
  if(opts.compare&&opts.format==="csv")throw Error("Use JSON format for model comparisons");
  const {config,missingReturns}=decodeScenario(readLocal(opts.scenario));
  if(opts.returns){
    if(config.mode==="binary")throw Error("A binary scenario cannot accept a return CSV");
    if(!missingReturns)throw Error("Scenario already contains its sample; omit --returns to avoid replacing it");
    const sample=parseReturnCsv(readLocal(opts.returns));
    if(sample.basis!==config.returnBasis)throw Error("CSV return basis does not match the saved scenario");
    config.returns=sample.returns;
  }else if(missingReturns)throw Error("Supply the same return sample using --returns FILE.csv");
  validate(config);
  if(opts.compare){
    if(config.mode==="binary")throw Error("Model comparison requires supplied returns");
    validate({...config,mode:"block"});
    console.log(JSON.stringify({iid:summary(simulate({...config,mode:"bootstrap"})),block:summary(simulate({...config,mode:"block"}))},null,2));
  }else{
    const r=simulate(config);
    console.log(opts.format==="csv"?summaryCsv(r).trimEnd():JSON.stringify(summary(r),null,2));
  }
}catch(err){console.error("Error: "+err.message);process.exitCode=1;}
