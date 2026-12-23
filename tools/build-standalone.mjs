// Produces a single offline-openable HTML page from the maintained modular sources.
import {readFile, writeFile} from "node:fs/promises";
const read = file => readFile(new URL("../"+file,import.meta.url),"utf8");
const [html,css,engine,app] = await Promise.all([
  read("index.html"),read("styles.css"),read("src/simulator.mjs"),read("src/app.mjs")
]);
const script = engine.replace(/^export /gm,"") + "\n" + app.replace(/^import .*;\n/m,"");
const out = html.replace('<link rel="stylesheet" href="./styles.css">',()=>"<style>\n"+css+"\n</style>")
  .replace('<script type="module" src="./src/app.mjs"></script>',()=>"<script type=\"module\">\n"+script+"\n</script>");
if (/<script[^>]+src=/.test(out) || /<link[^>]+rel="stylesheet"/.test(out) || /\bimport .* from /.test(script)) throw Error("Unexpected external dependency");
await writeFile(new URL("../standalone.html",import.meta.url),out);
console.log("Built standalone.html");
