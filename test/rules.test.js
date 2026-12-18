// Phone-only TSV drafting rules. Run: node --test test/rules.test.js
// Made-up learners only (from data.js).
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const vm = require("vm");
const path = require("path");
const R = require("../rules.js");

const box = {}; vm.createContext(box);
vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "data.js"), "utf8") + ";this.SAMPLE = SAMPLE;", box);
const S = box.SAMPLE;
const VISIT = new Date(2026, 11, 17); // Thursday 17 December 2026
const draft = (id, t) => R.draftTSV(t, { learner: S.learners[id], event: S.events.find((e) => e.learnerId === id), staName: "Sample STA", visitDate: VISIT });
const sec = (d, k) => d.sections.find((s) => s.key === k).text;

test("sample transcripts: every unit status, section and staff note lands in the right place", () => {
  const a = draft("L1", S.sampleTranscripts.L1);
  assert.match(sec(a, "outcome"), /99021 - Colour correction \(sample\)\n   - Theory - HAS DONE\n   - Practical - IN FOR GRADING/);
  assert.match(sec(a, "outcome"), /99022 - Advanced cutting \(sample\) - IN PROGRESS/);
  assert.match(sec(a, "plan"), /TRAINING PLAN\n- Finish advanced cutting and start the consultation unit/);
  assert.match(sec(a, "review"), /TRAINING\n- Jamie went to the HITO colour workshop/);
  assert.strictEqual(a.visit[2][1], "Thursday 28 January 2027");
  assert.strictEqual(a.language.length, 1);

  const b = draft("L2", S.sampleTranscripts.L2);
  assert.match(sec(b, "outcome"), /99106 - Clipper fades \(sample\) - COMPLETED\n99107 - Beard design \(sample\) - IN PROGRESS/);
  assert.match(b.staffNote, /second job/);
  assert.match(b.staffNote, /supervise/);
  for (const s of b.sections) assert.doesNotMatch(s.text, /second job|hours|stressed|supervise/);

  const c = draft("L3", S.sampleTranscripts.L3);
  assert.match(sec(c, "outcome"), /99321 - Facial treatments \(sample\)\n   - Case study - HAS DONE\n   - Practical - NEEDS TO DO/);
  assert.match(sec(c, "outcome"), /99322 - Waxing \(sample\) - ATTESTATION FORM DONE/);
});

test("run-on speech with no full stops is split into the right sections", () => {
  const d = draft("L1", "okay so um unit 99 021 colour correction theory is done and the practical has been handed in and then advanced cutting she's started that practising on a mannequin twice a week on the floor she's doing about six colours a week and all the blow dries on a Saturday Pat said she's a bit lazy with cleaning down her station training wise she went to the HITO colour workshop in November the plan is to finish advanced cutting and start the consultation unit next visit on the 14th of January at 2");
  assert.match(sec(d, "outcome"), /99021 - Colour correction \(sample\)\n   - Theory - HAS DONE\n   - Practical - IN FOR GRADING/);
  assert.match(sec(d, "outcome"), /99022 - Advanced cutting \(sample\) - IN PROGRESS/);
  assert.match(sec(d, "review"), /IN SALON\n- She's doing about six colours a week/);
  assert.match(sec(d, "review"), /TRAINING\n- She went to the HITO colour workshop/);
  assert.match(sec(d, "plan"), /- Finish advanced cutting and start the consultation unit/);
  assert.strictEqual(d.visit[2][1], "Thursday 14 January 2027");
  assert.match(d.language[0].to, /still building the habit of cleaning down/);
  for (const s of d.sections) assert.doesNotMatch(s.text, /lazy|\bum\b/i);
});

test("spoken cue words steer the sections and stick until the next cue", () => {
  const d = draft("L3", "In salon. Booked for facials most days. Takes the brow and lash clients. Training. Went to the HITO skin workshop in October. Plan. Book the facial practical assessment. Finish final units before graduation. Staff note. Mentioned a falling out with the receptionist.");
  assert.strictEqual(sec(d, "review"), "IN SALON\n- Booked for facials most days\n- Takes the brow and lash clients\n\nTRAINING\n- Went to the HITO skin workshop in October");
  assert.match(sec(d, "plan"), /^TRAINING PLAN\n- Book the facial practical assessment\n- Finish final units before graduation\n\nIf you are booked/);
  assert.strictEqual(d.staffNote, "Mentioned a falling out with the receptionist");
});

test("spoken unit numbers, unknown units and two units in one breath", () => {
  const d = draft("L2", "Riley's finished unit nine nine one zero six clipper fades it's signed off beard design he's working on it practising Tuesdays also unit 99999 whatever");
  assert.match(sec(d, "outcome"), /99106 - Clipper fades \(sample\) - COMPLETED\n99107 - Beard design \(sample\) - IN PROGRESS/);
  assert.match(sec(d, "outcome"), /99999 - NOT FOUND in the current unit lists - check the number for a typo/);
  assert.ok(d.strengthen.some((s) => /99999/.test(s)));
});

test("judgements with no safe rewording are kept out and listed; nothing is silently dropped", () => {
  const d = draft("L3", "Her attitude has been a bit off lately. The weather was nice.");
  for (const s of d.sections) assert.doesNotMatch(s.text, /attitude|weather/);
  assert.ok(d.strengthen.some((s) => /attitude/.test(s)));
  assert.deepStrictEqual(d.unplaced, ["The weather was nice"]);
});

test("next visit phrasings resolve against the visit date", () => {
  const nv = (t) => R.nextVisit(R.normalise(t), VISIT);
  assert.strictEqual(nv("next visit in six weeks"), "Thursday 28 January 2027");
  assert.strictEqual(nv("see her again in a fortnight"), "Thursday 31 December 2026");
  assert.strictEqual(nv("next visit Thursday"), "Thursday 24 December 2026");
  assert.strictEqual(nv("next visit 3 February at 10.30am"), "Wednesday 3 February 2027");
  assert.strictEqual(nv("all good"), "");
});

test("fields stay within the ITOMIC limits and end with the practical assessment paragraph", () => {
  for (const id of ["L1", "L2", "L3"]) {
    const d = draft(id, S.sampleTranscripts[id]);
    for (const s of d.sections) assert.ok(s.text.length <= R.LIMITS[s.key]);
    assert.ok(sec(d, "plan").endsWith(R.PA_PARA));
  }
});

test("no recording: blank write-up in the ITOMIC layout, tidied before posting", () => {
  const d = R.blankTSV({ learner: S.learners.L1, event: S.events.find((e) => e.learnerId === "L1"), staName: "Sample STA", visitDate: VISIT });
  assert.strictEqual(d.source, "manual");
  assert.strictEqual(d.visit[0][1], "Studio Sample, 12 Example St, Petone");
  assert.strictEqual(d.visit[1][1], "Thursday 17 December 2026 - 9.30am");
  assert.strictEqual(d.visit[2][1], "");
  assert.strictEqual(sec(d, "outcome"), "Q3 - Phase 2 (sample phase line)\n99021 - Colour correction (sample) - \n99022 - Advanced cutting (sample) - \n99023 - Salon consultation (sample) - ");
  assert.ok(sec(d, "plan").endsWith(R.PA_PARA));
  // Nothing typed yet: all three fields reported empty.
  assert.deepStrictEqual(R.tidyManual(JSON.parse(JSON.stringify(d))), d.sections.map((s) => s.title));
  // Typed into two fields.
  d.sections[0].text = d.sections[0].text.replace("99021 - Colour correction (sample) - ", "99021 - Colour correction (sample) - IN FOR GRADING");
  d.sections[1].text = "IN SALON\n- Six colour clients a week\n\nTRAINING\n- ";
  const empty = R.tidyManual(d);
  assert.deepStrictEqual(empty, ["PLAN FOR THE COMING THREE MONTH PERIOD"]);
  assert.strictEqual(sec(d, "outcome"), "Q3 - Phase 2 (sample phase line)\n99021 - Colour correction (sample) - IN FOR GRADING\n99022 - Advanced cutting (sample)\n99023 - Salon consultation (sample)");
  assert.strictEqual(sec(d, "review"), "IN SALON\n- Six colour clients a week");
});
