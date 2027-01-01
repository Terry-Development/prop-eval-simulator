import {test} from "node:test";
import assert from "node:assert/strict";
import {simulateTrial} from "../src/simulator.mjs";

// Independent small-integer ledger benchmark: all paths of eight binary events.
// The fixture's targets and allowances are exact whole dollars; this avoids
// duplicating floating rounding code from the production engine.
function reference(outcomes,{overallRule,dailyBasis}){
  let balance=100,peak=100,phase=1,phaseStart=0,used=0,phase1Day=null;
  for(let d=1;d<=4;d++){
    const dayOpen=balance;
    // Convert ten percent of day-open dollars to whole cents and back.
    const dailyLoss=dailyBasis==="dayOpen"?Math.round(dayOpen*10)/100:10;
    const dayFloor=dayOpen-dailyLoss;
    for(let k=0;k<2;k++){
      balance+=outcomes[used++]?5:-5;
      peak=Math.max(balance,peak);
      const overallFloor=(overallRule==="trailing"?peak:100)-15;
      if(balance<=overallFloor)return {status:"overall_loss",day:d,phase,phase1Day,trades:used};
      if(balance<=dayFloor)return {status:"daily_loss",day:d,phase,phase1Day,trades:used};
      if(balance>=105&&d-phaseStart>=1){
        if(phase===2)return {status:"passed",day:d,phase,phase1Day,trades:used};
        phase1Day=d;phase=2;phaseStart=d;balance=100;peak=100;break;
      }
    }
  }
  return {status:"unfinished",day:4,phase,phase1Day,trades:used};
}
test("independent exhaustive ledger matches 1,024 short paths across rule combinations",()=>{
  for(const overallRule of ["fixed","trailing"])for(const dailyBasis of ["initial","dayOpen"]){
    for(let mask=0;mask<256;mask++){
      const events=Array.from({length:8},(_,i)=>Boolean(mask&(1<<i)));let i=0;
      const input={capital:100,phase1TargetPct:5,phase2TargetPct:5,dailyLossPct:10,totalLossPct:15,
        minTradingDays:1,risk:5,riskMode:"fixed",rewardRisk:1,winRate:50,costR:0,days:4,tradesPerDay:2,overallRule,dailyBasis};
      const actual=simulateTrial(input,()=>events[i++]?.1:.9);
      const {status,day,phase,phase1Day,trades}=actual;
      assert.deepEqual({status,day,phase,phase1Day,trades},reference(events,{overallRule,dailyBasis}),JSON.stringify({mask,overallRule,dailyBasis}));
    }
  }
});
