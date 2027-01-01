import {DEFAULTS, ENGINE_VERSION, validate, parseReturnNumber} from "./simulator.mjs";

export const SCENARIO_SCHEMA = 1;
const CONFIG_KEYS = Object.keys(DEFAULTS);
const MAX_FILE_BYTES = 5 * 1024 * 1024;

// Strict record selection guards against unknown keys and avoids hidden state.
function scenarioConfig(input, options) {
  if (!input || typeof input !== "object" || Array.isArray(input))
    throw new TypeError("Scenario config must be an object");
  for (const key of Object.keys(input)) {
    if (!CONFIG_KEYS.includes(key)) throw new RangeError("Unknown scenario field: " + key);
  }
  return validate(Object.fromEntries(CONFIG_KEYS.map(k => [k, Object.hasOwn(input,k) ? input[k] : DEFAULTS[k]])), options);
}

export function encodeScenario(input, {includeReturns = false} = {}) {
  const config = scenarioConfig(input);
  const sampleNeeded = config.mode !== "binary";
  const returnSampleIncluded = sampleNeeded && includeReturns;
  if (!returnSampleIncluded) config.returns = [];
  return JSON.stringify({schemaVersion: SCENARIO_SCHEMA, engineVersion: ENGINE_VERSION, returnSampleIncluded, config}, null, 2) + "\n";
}

export function decodeScenario(text) {
  if (typeof text !== "string" || text.length > MAX_FILE_BYTES) throw new RangeError("Scenario file exceeds 5 MiB");
  let doc;
  try { doc = JSON.parse(text); } catch { throw new SyntaxError("Invalid scenario JSON"); }
  if (!doc || typeof doc !== "object" || Array.isArray(doc) || doc.schemaVersion !== SCENARIO_SCHEMA)
    throw new RangeError("Unsupported scenario schema version");
  if (doc.engineVersion !== ENGINE_VERSION) throw new RangeError("Scenario engine version differs; use the matching release");
  if (typeof doc.returnSampleIncluded !== "boolean") throw new RangeError("Scenario must declare whether sample data is included");
  for (const key of Object.keys(doc)) if (!["schemaVersion","engineVersion","returnSampleIncluded","config"].includes(key))
    throw new RangeError("Unknown scenario metadata: " + key);
  if (!doc.config || CONFIG_KEYS.some(k => !Object.hasOwn(doc.config,k)))
    throw new RangeError("Scenario must include every configuration field");
  const sampleNeeded = doc.config.mode !== "binary";
  const missingReturns = sampleNeeded && !doc.returnSampleIncluded;
  const config = scenarioConfig(doc.config, {allowMissingReturns: missingReturns});
  if (!sampleNeeded && doc.returnSampleIncluded) throw new RangeError("Binary scenario cannot include a sampled return series");
  if (!doc.returnSampleIncluded && config.returns.length) throw new RangeError("Scenario declares omitted returns but contains data");
  return {config, missingReturns};
}

// Conventional comma-delimited CSV, optional quoted fields, CRLF and UTF-8 BOM.
// Only the named R column is used; all processing remains on the device.
export function readCsvRows(text) {
  if (typeof text !== "string" || text.length > MAX_FILE_BYTES) throw new RangeError("CSV exceeds 5 MiB");
  text = text.replace(/^\uFEFF/, "");
  const rows = [];
  let row = [], field = "", quoted = false, closedQuote = false;
  const push = () => { row.push(field); field = ""; closedQuote = false; };
  const endRow = () => {
    push();
    if (row.some(x => x.trim() !== "")) rows.push(row);
    row = [];
    if (rows.length > 100001) throw new RangeError("Maximum 100,000 data rows");
  };
  for (let i = 0; i < text.length; i++) {
    const x = text[i];
    if (quoted) {
      if (x === '"' && text[i+1] === '"') { field += '"'; i++; }
      else if (x === '"') { quoted = false; closedQuote = true; }
      else field += x;
    } else if (x === ',') push();
    else if (x === '\n' || x === '\r') { if (x === '\r' && text[i+1] === '\n') i++; endRow(); }
    else if (x === '"' && !field && !closedQuote) quoted = true;
    else if (closedQuote || x === '"') throw new SyntaxError("Malformed CSV quoting");
    else field += x;
  }
  if (quoted) throw new SyntaxError("Unclosed CSV quote");
  if (field || row.length || closedQuote) endRow();
  return rows;
}

export function parseReturnCsv(text) {
  const [header, ...rows] = readCsvRows(text);
  if (!header) throw new RangeError("CSV must contain a header and at least two returns");
  const names = header.map(x => x.trim().toLowerCase());
  const matched = names.map((name,j)=> ["gross_r","net_r"].includes(name) ? j : -1).filter(j=>j>=0);
  if (matched.length !== 1) throw new RangeError("CSV must contain exactly one gross_r or net_r column");
  const column = matched[0], basis = names[column] === "net_r" ? "net" : "gross";
  if (rows.length < 2) throw new RangeError("CSV must contain at least two returns");
  const returns = rows.map((row,i)=>{
    if (row.length !== header.length) throw new RangeError("Inconsistent CSV columns at data row " + (i+1));
    try { return parseReturnNumber(row[column]); }
    catch { throw new RangeError("Invalid return at data row " + (i+1)); }
  });
  return {returns, basis};
}
