// Core logic, separate from the Functions runtime so it can be tested without Azure.
const { SYSTEM, SCHEMA, PA_PARA } = require("./prompt");

const LIMITS = { outcome: 3900, review: 3850, plan: 3700 };
const MAX_TRANSCRIPT = 20000;

function validateInput(b) {
  if (!b || typeof b !== "object") return "Body must be JSON.";
  if (typeof b.transcript !== "string" || !b.transcript.trim()) return "transcript is required.";
  if (b.transcript.length > MAX_TRANSCRIPT) return "transcript is too long.";
  if (typeof b.programme !== "string" || !b.programme.trim()) return "programme is required.";
  if (b.units && !Array.isArray(b.units)) return "units must be a list.";
  return null;
}

// Only the fields the model needs are passed on. Nothing else in the request is forwarded.
function modelInput(b) {
  const pick = { programme: b.programme, visitDate: b.visitDate || "", visitTime: b.visitTime || "", location: b.location || "",
    units: (b.units || []).map((u) => ({ num: String(u.num), title: String(u.title) })), transcript: b.transcript };
  if (b.phaseLine) pick.phaseLine = b.phaseLine;
  if (b.previousDraft) pick.previousDraft = b.previousDraft;
  if (b.answers) pick.answers = String(b.answers).slice(0, 4000);
  return pick;
}

function checkOutput(d) {
  for (const k of ["outcome", "review", "plan"]) if (typeof d[k] !== "string") throw new Error("Model reply is missing " + k);
  // The practical assessment paragraph is fixed text: make sure it is there exactly once.
  if (!d.plan.includes(PA_PARA)) d.plan = (d.plan.replace(/\s+$/, "") + "\n\n" + PA_PARA).trim();
  // House style: no em or en dashes in prose.
  for (const k of ["outcome", "review", "plan", "staffNote"]) d[k] = (d[k] || "").replace(/\s*[\u2014\u2013]\s*/g, " - ");
  // The ITOMIC next visit field is date only.
  if (d.visit && d.visit.next) d.visit.next = d.visit.next.replace(/\s*-\s*(\d{1,2}[.:]\d{2}\s*[ap]m|time.*)$/i, "");
  d.over = Object.keys(LIMITS).filter((k) => d[k].length > LIMITS[k]);
  return d;
}

// callModel(messages, schema) -> string (the model's JSON). Injected so tests and providers can swap it.
async function draftTsv(body, callModel) {
  const err = validateInput(body);
  if (err) { const e = new Error(err); e.status = 400; throw e; }
  const text = await callModel([{ role: "system", content: SYSTEM }, { role: "user", content: JSON.stringify(modelInput(body)) }], SCHEMA);
  let d;
  try { d = JSON.parse(text); } catch (e) { throw new Error("Model reply was not JSON"); }
  return checkOutput(d);
}

module.exports = { draftTsv, validateInput, modelInput, checkOutput, LIMITS };
