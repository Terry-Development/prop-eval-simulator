import {DEFAULTS, simulate, parseReturns, summaryCsv} from "./simulator.mjs";
const form = document.querySelector("#settings"), byId = id => document.getElementById(id);
const pct = x => (100*x).toFixed(1) + "%";
const usd = new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"});
let lastResult = null;
for (const [key, value] of Object.entries(DEFAULTS)) {
  if (key !== "returns" && form.elements[key]) form.elements[key].value = value;
}
function toggleMode() {
  const bootstrap = form.elements.mode.value === "bootstrap";
  byId("bootstrap-controls").hidden = !bootstrap;
  byId("binary-controls").hidden = bootstrap;
  for (const key of ["winRate", "rewardRisk"]) form.elements[key].disabled = bootstrap;
  form.elements.returns.disabled = !bootstrap;
  byId("risk-label").textContent = form.elements.riskMode.value === "fixed" ? "Risk per trade (USD)" : "Risk per trade (% equity)";
}
form.addEventListener("change", toggleMode);
toggleMode();
function drawPath(result) {
  const canvas = byId("path");
  const ctx = canvas.getContext("2d");
  const points = result.example.history;
  const w = canvas.width, h = canvas.height;
  const p = {l:84,r:15,t:24,b:34};
  ctx.clearRect(0,0,w,h);
  const vals = points.map(x => x.equity);
  vals.push(result.config.capital);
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
  for (let i=0;i<=3;i++){
    const d=Math.round(i*result.config.days/3);ctx.fillText(String(d),sx(d),h-10);
  }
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
  canvas.setAttribute("aria-label", "Illustrative first trial, " + result.example.status + " at trading day " + result.example.day + ". Separated phase equity series.");
}
function render(r) {
  const n = r.config.trials, count = r.counts;
  byId("pass-metric").textContent = pct(count.passed / n);
  byId("fail-metric").textContent = pct((count.daily_loss + count.overall_loss) / n);
  byId("pending-metric").textContent = pct(count.unfinished / n);
  byId("time-metric").textContent = r.medianPassDays === null ? "—" : r.medianPassDays + " days";
  byId("summary").textContent = n.toLocaleString() + " trials · " + r.config.days + " trading days · seed " + r.config.seed;
  byId("phase1").textContent = pct(r.phase1Passed / n);
  byId("daily-fails").textContent = count.daily_loss.toLocaleString();
  byId("overall-fails").textContent = count.overall_loss.toLocaleString();
  byId("drawdown").textContent = r.meanMaxDrawdownPct.toFixed(2) + "%";
  for (const [key, cls] of [["passed","pass"],["daily_loss","daily"],["overall_loss","overall"],["unfinished","unfinished"]]) {
    const segment = byId("bar-"+cls);segment.style.width = pct(count[key]/n);
    segment.title = key + ": " + pct(count[key]/n);
  }
  byId("outcome-bar").setAttribute("aria-label", Object.entries(count).map(([k,v])=>k+" "+v).join(", "));
  const rows = byId("horizon-body");
  rows.replaceChildren();
  for (const h of r.horizons) {
    const tr = document.createElement("tr");
    for(const v of [h.day, pct(h.passProbability), h.passed, h.failed, h.unfinished, pct(h.interval[0])+" – "+pct(h.interval[1])]){
      const td=document.createElement("td"); td.textContent=v;tr.append(td);
    }
    rows.append(tr);
  }
  drawPath(r);
  byId("example-status").textContent = "First trial: " + r.example.status.replaceAll("_"," ") + " at trading day " + r.example.day;
}
function run() {
  byId("error").textContent = ""; byId("run").disabled = true; byId("run").textContent = "Running…";
  setTimeout(()=>{
    try {
      const config = {};
      for(const [key, defaultValue] of Object.entries(DEFAULTS)) {
        const field = form.elements[key];
        if(!field) continue;
        config[key] = key === "returns" ? parseReturns(field.value) : typeof defaultValue === "number" ? field.valueAsNumber : field.value;
      }
      const r = simulate(config);
      render(r); lastResult = r; byId("export").disabled = false;
    } catch (err) {
      byId("error").textContent = err.message; byId("summary").textContent = lastResult ? "Latest run failed; previous result shown" : "No successful simulation"; lastResult = null; byId("export").disabled = true;
    } finally { byId("run").disabled = false; byId("run").textContent = "Run simulation"; }
  }, 20);
}
form.addEventListener("submit", evt => {evt.preventDefault(); run();});
byId("export").addEventListener("click",()=>{
  if(!lastResult) return;
  const url=URL.createObjectURL(new Blob([summaryCsv(lastResult)],{type:"text/csv"}));
  const anchor=document.createElement("a");anchor.href=url;anchor.download="evaluation-results.csv";anchor.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
});
run();
