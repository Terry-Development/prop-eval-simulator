import {DEFAULTS, ENGINE_VERSION, simulate, validate, parseReturns, summaryCsv} from "./simulator.mjs";
import {encodeScenario, decodeScenario, parseReturnCsv} from "./scenario.mjs";
const form = document.querySelector("#settings"), byId = id => document.getElementById(id);
const pct = x => (100*x).toFixed(1) + "%";
const usd = new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"});
let lastResult = null, busy = false, everRendered = false;
const modelLabel = {binary:"Independent binary", bootstrap:"Independent resampling", block:"Circular block bootstrap"};
const error = message => { byId("error").textContent = message; };
const notice = message => { byId("notice").textContent = message; };
function applyConfig(config) {
  for (const [key,value] of Object.entries({...DEFAULTS,...config})) {
    if (form.elements[key]) form.elements[key].value = key === "returns" ? value.join(", ") : value;
  }
  byId("include-returns").checked = false;
  toggleMode();
}
function readConfig() {
  const config = {};
  for (const [key,defaultValue] of Object.entries(DEFAULTS)) {
    const field = form.elements[key];
    if (!field) continue;
    config[key] = key === "returns" ? (form.elements.mode.value === "binary" ? [] : parseReturns(field.value)) :
      typeof defaultValue === "number" ? field.valueAsNumber : field.value;
  }
  if (config.mode === "binary") { config.returnBasis = "gross"; config.blockLength=DEFAULTS.blockLength; }
  else { if(!Number.isFinite(config.winRate))config.winRate=DEFAULTS.winRate; if(!Number.isFinite(config.rewardRisk))config.rewardRisk=DEFAULTS.rewardRisk; }
  return config;
}
function samplePreview() {
  const node = byId("sample-preview");
  if (form.elements.mode.value === "binary") { node.textContent = ""; return; }
  try {
    const v = parseReturns(form.elements.returns.value);
    const mean = v.length ? v.reduce((a,b)=>a+b,0)/v.length : 0;
    node.textContent = v.length ? v.length.toLocaleString()+" returns · mean "+mean.toFixed(3)+" R" : "No returns supplied.";
  } catch (err) { node.textContent = err.message; }
}
function toggleMode() {
  const sampled = form.elements.mode.value !== "binary";
  byId("bootstrap-controls").hidden = !sampled;
  byId("block-controls").hidden = !sampled;
  byId("binary-controls").hidden = sampled;
  for (const key of ["winRate", "rewardRisk"]) form.elements[key].disabled = sampled;
  form.elements.returns.disabled = !sampled;
  form.elements.blockLength.disabled = !sampled;
  form.elements.returnBasis.disabled = !sampled;
  if (!sampled) form.elements.returnBasis.value = "gross";
  const net = sampled && form.elements.returnBasis.value === "net";
  if (net) form.elements.costR.value = 0;
  form.elements.costR.readOnly = net;
  byId("compare").hidden = !sampled;
  byId("risk-label").textContent = form.elements.riskMode.value === "fixed" ? "Risk per trade (USD)" : "Risk per trade (% equity)";
  form.elements.risk.max = form.elements.riskMode.value === "fixed" ? 100000000 : 100;
  samplePreview();
}
function markStale() {
  if (lastResult) {
    byId("summary").textContent = "Settings changed; results below are from the previous run. Run again to update.";
    lastResult = null; byId("export").disabled = true;
  }
  byId("comparison-panel").hidden = true;
}
form.addEventListener("input", evt => {
  if (evt.target.type === "file" || evt.target.id === "include-returns") return;
  markStale(); if(evt.target.name === "returns") samplePreview();
});
form.addEventListener("change", evt => {
  if (!["scenario-file","return-file","include-returns"].includes(evt.target.id)) { markStale(); toggleMode(); }
});
applyConfig(DEFAULTS);
function drawPath(result) {
  const canvas = byId("path"), ctx = canvas.getContext("2d");
  const points = result.example.history;
  const w = canvas.width, h = canvas.height, p = {l:84,r:15,t:24,b:34};
  ctx.clearRect(0,0,w,h);
  const vals = points.map(x => x.equity); vals.push(result.config.capital);
  const min = Math.min(...vals), max = Math.max(...vals), pad = Math.max((max-min)*.12, 2);
  const lo = min-pad, hi = max+pad;
  const sx = d => p.l + d / Math.max(1,result.config.days) * (w-p.l-p.r);
  const sy = v => p.t + (hi-v)/(hi-lo)*(h-p.t-p.b);
  ctx.font = "13px system-ui"; ctx.textAlign="right";
  for(let i=0;i<5;i++){
    const val=lo+i*(hi-lo)/4, y=sy(val);
    ctx.strokeStyle="#d9e0e8"; ctx.beginPath(); ctx.moveTo(p.l,y);ctx.lineTo(w-p.r,y);ctx.stroke();
    ctx.fillStyle="#536477";ctx.fillText(usd.format(val),p.l-8,y+4);
  }
  ctx.textAlign="center";
  for (const d of new Set([0,1,2,3].map(i=>Math.round(i*result.config.days/3)))) ctx.fillText(String(d),sx(d),h-10);
  const colors=["#176c68","#7c48b3"];
  for (let phase=1;phase<=2;phase++){
    const segment=points.filter(v=>v.phase===phase);
    if (phase === 2 && segment.length) segment.unshift({day: result.example.phase1Day, equity: result.config.capital});
    if(!segment.length) continue;
    ctx.strokeStyle=colors[phase-1];ctx.fillStyle=colors[phase-1];ctx.lineWidth=3;ctx.beginPath();
    segment.forEach((v,i)=>i?ctx.lineTo(sx(v.day),sy(v.equity)):ctx.moveTo(sx(v.day),sy(v.equity)));
    ctx.stroke();
    segment.forEach(v=>{ctx.beginPath();ctx.arc(sx(v.day),sy(v.equity),2.4,0,Math.PI*2);ctx.fill();});
  }
  canvas.setAttribute("aria-label", "Illustrative first trial, " + result.example.status + " at trading day " + result.example.day + ". Separated phase equity series. Text table follows.");
}
function addRow(container,values) {
  const tr = document.createElement("tr");
  for (const value of values) {const td=document.createElement("td");td.textContent=String(value);tr.append(td);}
  container.append(tr);
}
function render(r) {
  const n = r.config.trials, count = r.counts;
  byId("pass-metric").textContent = pct(count.passed / n);
  byId("fail-metric").textContent = pct((count.daily_loss + count.overall_loss) / n);
  byId("pending-metric").textContent = pct(count.unfinished / n);
  byId("time-metric").textContent = r.medianPassDays === null ? "—" : r.medianPassDays + " days";
  byId("summary").textContent = n.toLocaleString() + " trials · " + r.config.days + " trading days · seed " + r.config.seed + " · " + modelLabel[r.config.mode];
  byId("phase1").textContent = pct(r.phase1Passed / n);
  byId("daily-fails").textContent = count.daily_loss.toLocaleString();
  byId("overall-fails").textContent = count.overall_loss.toLocaleString();
  byId("drawdown").textContent = r.meanMaxDrawdownPct.toFixed(2) + "%";
  for (const [key, cls] of [["passed","pass"],["daily_loss","daily"],["overall_loss","overall"],["unfinished","unfinished"]]) {
    const segment = byId("bar-"+cls);segment.style.width = pct(count[key]/n);
    segment.title = key + ": " + pct(count[key]/n);
  }
  byId("outcome-bar").setAttribute("aria-label", Object.entries(count).map(([k,v])=>k+" "+v).join(", "));
  const rows = byId("horizon-body");rows.replaceChildren();
  for(const h of r.horizons) addRow(rows,[h.day,pct(h.passProbability),h.passed,h.failed,h.unfinished,pct(h.interval[0])+" – "+pct(h.interval[1])]);
  drawPath(r);
  const path=byId("path-body");path.replaceChildren();
  for(const v of r.example.history) {
    addRow(path,[v.day,v.phase,usd.format(v.equity)]);
    if (r.example.phase1Day===v.day && v.phase===1) addRow(path,[v.day+" (reset)",2,usd.format(r.config.capital)]);
  }
  byId("example-status").textContent = "First trial: " + r.example.status.replaceAll("_"," ") + " at trading day " + r.example.day;
}
function lock(value) {
  busy = value;
  // Keep editable settings and result exports frozen during a synchronous simulation.
  for (const field of form.querySelectorAll("input,select,textarea,button")) field.disabled=value;
  if (!value) toggleMode();
  byId("run").textContent = value ? "Running…" : "Run simulation";
  byId("export").disabled = value || !lastResult;
}
function run(compare=false) {
  if(busy) return;
  error("");notice("");
  byId("comparison-panel").hidden=true;
  let config;
  try { config=validate(readConfig()); if(compare) validate({...config,mode:"block"}); }
  catch(err) { error(err.message); markStale(); return; }
  lock(true);
  setTimeout(()=>{
    try {
      const r=simulate(config);
      render(r);lastResult=r;everRendered=true;
      if(compare) {
        if(config.mode==="binary") throw Error("Supply a return sample first");
        const iid=config.mode==="bootstrap"?r:simulate({...config,mode:"bootstrap"});
        const blocks=config.mode==="block"?r:simulate({...config,mode:"block"});
        const body=byId("comparison-body");body.replaceChildren();
        for(const x of [iid,blocks]) {
          const h=x.horizons.at(-1);
          addRow(body,[modelLabel[x.config.mode]+(x.config.mode==="block"?" ("+config.blockLength+")":""),pct(h.passed/config.trials),pct(h.failed/config.trials),pct(h.unfinished/config.trials),pct(h.interval[0])+" – "+pct(h.interval[1])]);
        }
        byId("comparison-note").textContent="Same input returns, seed and rules; different sampling assumptions. Each model has "+config.trials.toLocaleString()+" trials.";
        byId("comparison-panel").hidden=false;
      }
    } catch (err) {
      error(err.message);byId("summary").textContent=everRendered?"Latest run failed; previous result shown":"No successful simulation";
      lastResult=null;
    } finally { lock(false); }
  },20);
}
function download(text,name,type) {
  const url=URL.createObjectURL(new Blob([text],{type}));
  const a=document.createElement("a");a.href=url;a.download=name;a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
async function readLocal(file) {
  if(file.size>5*1024*1024) throw Error("Maximum file size is 5 MiB");
  return file.text();
}
form.addEventListener("submit",evt=>{evt.preventDefault();run();});
byId("compare").addEventListener("click",()=>run(true));
byId("reset").addEventListener("click",()=>{markStale();applyConfig(DEFAULTS);run();});
byId("export").addEventListener("click",()=>{if(lastResult)download(summaryCsv(lastResult),"evaluation-results.csv","text/csv");});
byId("save-scenario").addEventListener("click",()=>{
  try {error("");download(encodeScenario(readConfig(),{includeReturns:byId("include-returns").checked}),"evaluation-scenario-v1.json","application/json");notice("Scenario exported from current settings. Supplied returns are included only if explicitly selected.");}
  catch(err){error(err.message);}
});
byId("scenario-file").addEventListener("change",async evt=>{
  const file=evt.target.files[0]; if(!file||busy)return;
  try{
    error("");const {config,missingReturns}=decodeScenario(await readLocal(file));
    markStale();applyConfig(config);
    notice(missingReturns?"Scenario loaded without private returns. Supply the same ordered sample before running.":"Scenario loaded. Select Run simulation to reproduce the results.");
  }catch(err){error(err.message);}
  finally{evt.target.value="";}
});
byId("return-file").addEventListener("change",async evt=>{
  const file=evt.target.files[0];if(!file||busy)return;
  try{
    error("");const {returns,basis}=parseReturnCsv(await readLocal(file));
    markStale();form.elements.returns.value=returns.join(", ");form.elements.returnBasis.value=basis;toggleMode();
    notice(returns.length.toLocaleString()+" "+basis+" R values loaded locally"+(basis==="net"?"; extra cost set to zero.":"."));
  }catch(err){error(err.message);}
  finally{evt.target.value="";}
});
run();
