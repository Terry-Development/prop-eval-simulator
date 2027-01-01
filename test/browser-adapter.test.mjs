import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";

// Execute the generated inline script in a deliberately limited DOM adapter.
// Tests event/data wiring, not actual browser rendering, accessibility, or layout.
test("standalone script completes default, import, compare, stale and reset flows in DOM adapter",async()=>{
  const html=readFileSync(new URL("../standalone.html",import.meta.url),"utf8");
  const script=html.match(/<script type="module">([\s\S]*)<\/script>/)[1];
  const fields=[], nodes=new Map(), timers=[],downloads=[];
  const canvas=new Proxy({}, {get:()=>()=>{},set:()=>true});
  class Element {
    constructor(){this.handlers={};this.children=[];this.style={};this.attributes={};this.hidden=false;this.disabled=false;this.checked=false;this.value="";this.textContent="";this.files=[];this.type="";}
    get valueAsNumber(){return this.value===""?NaN:Number(this.value);}
    addEventListener(name,fn){this.handlers[name]=fn;}
    setAttribute(name,v){this.attributes[name]=String(v);}
    replaceChildren(){this.children=[];}
    append(x){this.children.push(x);}
    getContext(){return canvas;}
    click(){if(this.download)downloads.push({name:this.download,url:this.href});}
    querySelectorAll(){return fields;}
  }
  for(const id of html.matchAll(/\bid="([^"]+)"/g)){assert.ok(!nodes.has(id[1]));nodes.set(id[1],new Element());}
  const form=nodes.get("settings");form.elements={};
  for(const field of html.matchAll(/<(?:input|select|textarea)\b[^>]*\bname="([^"]+)"[^>]*>/g)){
    const e=new Element();e.name=field[1];e.type=(field[0].match(/\btype="([^"]+)"/)||[])[1]||"";
    form.elements[e.name]=e;fields.push(e);
  }
  for(const field of nodes.values())fields.push(field);
  const document={querySelector:s=>nodes.get(s.slice(1)),getElementById:id=>nodes.get(id),createElement:()=>new Element()};
  const blobs=new Map();let index=0;
  const context=vm.createContext({document,Intl,Blob,URL:{createObjectURL:blob=>{const url="blob:"+index++;blobs.set(url,blob);return url;},revokeObjectURL:()=>{}},console,setTimeout:fn=>timers.push(fn)});
  const flush=()=>{while(timers.length)timers.shift()();};
  const e=id=>nodes.get(id);
  vm.runInContext(script,context);flush();
  assert.equal(e("pass-metric").textContent,"75.4%");
  assert.equal(e("export").disabled,false);
  assert.ok(e("path-body").children.length>3);
  form.elements.seed.value="2402";form.handlers.input({target:form.elements.seed});
  assert.equal(e("export").disabled,true);
  assert.match(e("summary").textContent,/Settings changed/);
  await e("scenario-file").handlers.change({target:{files:[{size:500,text:async()=>readFileSync(new URL("../examples/block-scenario.json",import.meta.url),"utf8")}],value:"x"}});
  assert.match(e("notice").textContent,/Scenario loaded/);
  e("compare").handlers.click();flush();
  assert.equal(e("comparison-panel").hidden,false);assert.equal(e("comparison-body").children.length,2);
  await e("save-scenario").handlers.click();flush();
  const redacted=JSON.parse(await blobs.get(downloads.at(-1).url).text());assert.equal(redacted.returnSampleIncluded,false);assert.deepEqual(redacted.config.returns,[]);
  e("include-returns").checked=true;e("save-scenario").handlers.click();flush();
  const full=JSON.parse(await blobs.get(downloads.at(-1).url).text());assert.equal(full.config.returns.length,8);
  await e("return-file").handlers.change({target:{files:[{size:30,text:async()=>"net_r\n-1\n2\n-1\n"}],value:"x"}});
  assert.equal(form.elements.returnBasis.value,"net");assert.equal(form.elements.costR.value,0);
  form.elements.returns.value="0x10,2";form.handlers.input({target:form.elements.returns});
  form.handlers.submit({preventDefault(){}});flush();assert.match(e("error").textContent,/Invalid decimal/);
  e("reset").handlers.click();flush();assert.equal(e("pass-metric").textContent,"75.4%");
  e("export").handlers.click();flush();assert.match(await blobs.get(downloads.at(-1).url).text(),/^trading_days,passed,failed,unfinished/);
});
