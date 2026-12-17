// Run: node --test test/parse.test.js
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const { parseAgentReply } = require("../agent-parse.js");

const reply = fs.readFileSync(path.join(__dirname, "sample-agent-reply.md"), "utf8");

test("splits the three ITOMIC fields", () => {
  const p = parseAgentReply(reply);
  assert.deepStrictEqual(p.found, ["outcome", "review", "plan"]);
  const [o, r, pl] = p.sections;
  assert.match(o.text, /^Q3 — Phase 1/);
  assert.match(o.text, /99002 - Sample unit: blow-dry - IN PROGRESS\n  - Theory - HAS DONE/);
  assert.match(r.text, /^IN SALON\n- Doing blow-dries on walk-ins/);
  assert.match(pl.text, /^TRAINING PLAN/);
  assert.match(pl.text, /consultation forms\.$/);
  for (const s of p.sections) assert.doesNotMatch(s.text, /-{5,}|\*\*|STAFF NOTE|hours were reduced/);
});

test("reads visit details, staff note, language note and strengthen list", () => {
  const p = parseAgentReply(reply);
  assert.strictEqual(p.visit.location, "Studio Sample, 12 Example St, Petone");
  assert.strictEqual(p.visit.when, "Thursday 17 December 2026 - 9.30am");
  assert.strictEqual(p.visit.next, "[TO CONFIRM]");
  assert.strictEqual(p.staffNote, "Learner said their hours were reduced last month. Follow up with the employer.");
  assert.deepStrictEqual(p.language, [{ from: "she's a bit lazy with tidying", to: "Agreed to complete the station tidy at the end of each day" }]);
  assert.deepStrictEqual(p.strengthen, ["Next visit date and time", "Unit standards completed since the previous visit", "Upcoming HITO workshops (name, date, venue)"]);
});

test("strengthen list without a heading after the plan is pulled out of the plan", () => {
  const p = parseAgentReply("PLAN FOR THE COMING THREE MONTH PERIOD\nTRAINING PLAN\n- Focus on colour\n\nA few things would strengthen this:\n1. Next visit date\n2. Workshops");
  assert.strictEqual(p.sections[0].text, "TRAINING PLAN\n- Focus on colour");
  assert.deepStrictEqual(p.strengthen, ["Next visit date", "Workshops"]);
});

test("a reply with no write-up is reported as not found", () => {
  const p = parseAgentReply("Which programme is this for: Barbering, Beauty, Commercial Hairdressing, or Professional Stylist?");
  assert.deepStrictEqual(p.found, []);
});

test("follow-up reissuing one section only returns that section", () => {
  const p = parseAgentReply("Updated:\n\n**REVIEW OF PREVIOUS THREE MONTHS**\nIN SALON\n- Colour on regulars");
  assert.deepStrictEqual(p.found, ["review"]);
});
