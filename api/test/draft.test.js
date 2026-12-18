// Run from api/: npm test
const test = require("node:test");
const assert = require("node:assert");
const { draftTsv, modelInput } = require("../src/draft");
const { PA_PARA } = require("../src/prompt");

const body = { programme: "Commercial Hairdressing", visitDate: "2026-12-17", visitTime: "9.30am", location: "Studio Sample",
  units: [{ num: "99021", title: "Colour correction (sample)" }], transcript: "Unit 99021 theory done.", learnerName: "should not be sent" };

const reply = { visit: { location: "Studio Sample", when: "Thursday 17 December 2026 - 9.30am", next: "[TO CONFIRM]" },
  outcome: "99021 - Colour correction (sample)\n   - Theory - HAS DONE", review: "IN SALON\n- Colour clients — six a week",
  plan: "TRAINING PLAN\n- Finish colour correction", staffNote: "", language: [], strengthen: ["Next visit date"] };

test("sends only the fields the model needs", async () => {
  let sent;
  await draftTsv(body, async (m) => { sent = m; return JSON.stringify(reply); });
  const u = JSON.parse(sent[1].content);
  assert.strictEqual(u.learnerName, undefined);
  assert.deepStrictEqual(Object.keys(u).sort(), ["location", "programme", "transcript", "units", "visitDate", "visitTime"]);
  assert.match(sent[0].content, /POST VISIT OUTCOME/);
});

test("adds the practical assessment paragraph and removes em dashes", async () => {
  const d = await draftTsv(body, async () => JSON.stringify(reply));
  assert.ok(d.plan.endsWith(PA_PARA));
  assert.strictEqual(d.plan.split(PA_PARA).length, 2);
  assert.doesNotMatch(d.review, /\u2014/);
  assert.deepStrictEqual(d.over, []);
});

test("rejects a missing transcript without calling the model", async () => {
  let called = false;
  await assert.rejects(draftTsv({ programme: "Beauty", transcript: " " }, async () => { called = true; }), /transcript is required/);
  assert.strictEqual(called, false);
});

test("follow-up passes the previous draft and answers", () => {
  const u = modelInput(Object.assign({}, body, { previousDraft: { outcome: "x" }, answers: "Next visit 14 January 2pm" }));
  assert.strictEqual(u.answers, "Next visit 14 January 2pm");
  assert.deepStrictEqual(u.previousDraft, { outcome: "x" });
});
