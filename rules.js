/* Phone-only TSV drafting (no AI). Turns an STA's spoken or typed notes into the ITOMIC layout:
   visit details, then POST VISIT OUTCOME, REVIEW OF PREVIOUS THREE MONTHS, PLAN FOR THE COMING THREE MONTH PERIOD,
   plus a staff note, language note, "not placed" list and "to strengthen" list.
   Pure functions, no network. Used by the app (window.TSVRules) and by test/rules.test.js (node --test test/rules.test.js).

   How it copes with loose speech:
   1. Clean-up: filler words removed, spoken unit numbers joined ("99 021", "nine nine zero two one" -> 99021).
   2. Run-on speech is cut into clauses at cue words ("on the floor", "training", "the plan", "next visit", "unit 99...").
   3. Spoken cue words steer what follows: "in salon", "training", "plan", "staff note". The section sticks until the
      next cue, so the STA can say "Training. Went to the colour workshop. Did a supplier session."
   4. Anything that cannot be placed is listed for the STA to place, never dropped. */
(function (root) {
  "use strict";

  const LIMITS = { outcome: 3900, review: 3850, plan: 3700 };
  const PA_PARA = "If you are booked into a Practical Assessment, you will receive a confirmation email with your venue, start time, equipment list, practical assessment guidelines and consultation forms.";
  const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
  const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
  const NUMW = { a: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, couple: 2, fortnight: 2 };
  const DIGW = { zero: 0, oh: 0, o: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9 };

  // Rule 3 (TSV write-up rules): employment and sensitive matters stay out of the TSV.
  const SENSITIVE = /\b(cut (my|his|her|their|the) hours|hours (were |got |have been )?(cut|reduced)|reduced hours|second job|pay(?! attention)|paid|wages?|disciplin\w*|(verbal|written|final) warning|warning|dismiss\w*|fired|sacked|let go|redundan\w*|grievance|performance (plan|management|improvement)|bull(y|ied|ying)|harass\w*|injur\w*|unsafe|incident|accident|stress(ed)?|anxious|anxiety|not coping|isn't always someone to supervise|no (one|supervisor) to supervise|no supervisor|unsupervised|argu(ed|ment)|fight|conflict with|falling out)\b/i;
  // Rules 1, 2, 4: reword known characterisations, keep the observation, list every change.
  const REWORD = [
    [/(\bis|\bwas|\bhas been|'s) (a bit |quite |very |pretty )?(lazy|slack) (with|about)\b/i, " is still building the habit of"],
    [/(\bis|\bwas|\bhas been|'s) (a bit |quite |very |pretty )?(lazy|slack)\b/i, " is less consistent"],
    [/\b(doesn't|does not|didn't) care about\b/i, "needs support to prioritise"],
    [/\b(is|was) (useless|hopeless|rubbish) at\b/i, "is still developing"],
    [/\b(can't|cannot) be bothered (to|with)\b/i, "has not yet"],
    [/\b(doesn't|does not) listen\b/i, "needs support to follow instructions"],
    [/\ba waste of time\b/i, "not yet effective"]
  ];
  // Other judgement words with no safe automatic rewording: kept out of the fields and listed for the STA (Rule 5).
  const JUDGEMENT = /\b(lazy|slack|useless|hopeless|thick|stupid|dumb|difficult|attitude|rude|waste of time|can't be bothered|doesn't care|rubbish|terrible|awful)\b/i;
  const STATUS = [
    [/\b(not (yet )?(started|done)|needs? to (do|be done|start)|still (to|needs)|to do|yet to)\b/i, "NEEDS TO DO"],
    [/\b(completed|complete|signed off|passed|achieved|ticked off)\b/i, "COMPLETED"],
    [/\b(in for (grading|marking)|handed in|submitted|sent (it )?in)\b/i, "IN FOR GRADING"],
    [/\battestation( form)? (is |was |has been )?(done|signed|completed)\b/i, "ATTESTATION FORM DONE"],
    [/\b(is|are|was|been|got|all) (done|finished)\b|\bfinished\b|\bdone\b/i, "HAS DONE"],
    [/\b(started|starting|practi[sc]ing|in progress|working on|underway|halfway|part way)\b/i, "IN PROGRESS"]
  ];
  const PART = /\b(theory|practical|portfolio|coe|case study|verification|attestation|written)\b/i;

  // Cue words. A clause starting with one switches the sticky section.
  const CUES = [
    { sec: "staff", re: /^(staff note|off the record|between us|confidential(ly)?|for staff|note for (the )?office)\b[\s,:.-]*/i },
    { sec: "outcome", re: /^(outcome|post visit outcome|unit standards?|units?( update)?)\b[\s,:.-]*(?=$|[a-z])/i },
    { sec: "salon", re: /^(in (the )?salon|on the floor|in the shop|on the shop floor|floor work)\b[\s,:.-]*/i },
    { sec: "training", re: /^(training( wise)?|workshops?|in-salon training|education)\b[\s,:.-]*/i },
    { sec: "plan", re: /^((the )?plan( for( the)? next (three|3) months)?( is)?( to)?|going forward|next (three|3) months|over the next (three|3) months|focus( is)?( on)?|goals?|we agreed( that)?|agreed( that)?)\b[\s,:.-]*/i }
  ];
  const SPLIT_BEFORE = /\s+(?=(?:and then|and also|also|plus|but|on the floor|in (?:the )?salon|training wise|training|the plan|plan is|plan for|going forward|next visit|next time|over the next|we agreed|staff note|off the record|unit \d{5})\b)/i;

  // Case-sensitive: a capitalised name followed by said/says starts a new clause ("... on a Saturday Pat said ...").
  const SPLIT_SPEAKER = /\s+(?=(?:[A-Z][a-z]+|[Hh]e|[Ss]he|[Tt]hey) (?:said|says|mentioned|reckons|told me)\b)|\s+(?=(?:[Hh]e|[Ss]he|[Tt]hey)(?:'s| is| are) (?:doing|booked|taking|handling|working|on the floor)\b)|\s+(?=(?:[Hh]e|[Ss]he|[Tt]hey) (?:handles|does|takes|works|went|did|attended)\b)/;
  const isTraining = (s) => /\b(training|workshop|session|education|course|class|seminar|webinar|mannequin|demo|educator|taught|shown how)\b/i.test(s);
  const isTrainingStrong = (s) => /\b(workshop|course|seminar|webinar|educator|education session|training session|brand session|supplier session)\b/i.test(s);
  const isSalon = (s) => /\b(floor|clients?|walk-?ins?|booked|services?|blow ?dr\w*|foils?|colou?rs?|cuts?|fades?|shaves?|facials?|wax\w*|brows?|lash\w*|nails?|reception|appointments?|regulars?|doing about|a (day|week)|per (day|week)|assist\w*|shampoo\w*)\b/i.test(s);
  const isPlan = (s) => /\b(plan|agreed|next (three|3) months|focus|will|going to|aim|goal|book(ed)? (in|into)|before graduation|by (the )?next visit|over the next)\b/i.test(s);
  const isNext = (s) => /\b(next visit|next time|see (him|her|them|you) (again|in|on|next)|back in \w+ weeks?|come back|follow[- ]up visit)\b/i.test(s);
  const isChatter = (s) => /^(kia ora|hi|hello|thanks|thank you|cheers|ok(ay)?|right|so yeah|yeah|that's (it|all)|visit with|this is|recording)\b/i.test(s) && s.split(" ").length < 12;

  function statusOf(s) { for (const [re, tag] of STATUS) if (re.test(s)) return tag; return ""; }
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const tidy = (s) => cap(s.replace(/^[\s,;:.-]+|[\s,;:.]+$/g, "").replace(/^((and|so|also|then|plus|but|um|well|okay|ok|right|yeah)[,]?\s+)+/i, "").replace(/\s{2,}/g, " "));

  function longDate(d) { return DAYS[d.getDay()].replace(/^./, (c) => c.toUpperCase()) + " " + d.getDate() + " " + cap(MONTHS[d.getMonth()]) + " " + d.getFullYear(); }
  function ampm(hhmm) { if (!hhmm) return ""; let [h, m] = hhmm.split(":").map(Number); const p = h >= 12 ? "pm" : "am"; h = h % 12 || 12; return h + "." + String(m).padStart(2, "0") + p; }

  // 1. Clean-up of speech-to-text.
  function normalise(t) {
    let s = " " + String(t || "").replace(/\s+/g, " ") + " ";
    s = s.replace(/\b(um+|uh+|erm+|ah+|you know|i mean|sort of|kind of)\b[,]?\s*/gi, "");
    // Spoken digits: "nine nine zero two one" -> 99021 (five or more digit words in a row).
    s = s.replace(/\b((?:zero|oh|one|two|three|four|five|six|seven|eight|nine)(?:[\s-]+(?:zero|oh|one|two|three|four|five|six|seven|eight|nine)){4,})\b/gi,
      (m) => m.toLowerCase().split(/[\s-]+/).map((w) => DIGW[w]).join(""));
    // "99 021", "990 21", "9 9 0 2 1" -> 99021
    s = s.replace(/\b(\d(?:\s?\d){4})\b/g, (m) => m.replace(/\s/g, ""));
    s = s.replace(/\bunit standard\b/gi, "unit");
    return s.replace(/\s{2,}/g, " ").trim();
  }

  // 2. Clauses.
  function clauses(t) {
    const out = [];
    t.split(/(?<=[.!?])\s+|\s*;\s*|\n+/).forEach((s) => {
      const bits = [];
      s.split(SPLIT_BEFORE).forEach((c) => c.split(SPLIT_SPEAKER).forEach((x) => { x = x.trim(); if (x && /[a-z0-9]/i.test(x)) bits.push(x); }));
      // "the | plan is to", "training is | in salon with Chris": a piece ending on a small word belongs with the next.
      for (let i = bits.length - 2; i >= 0; i--) if (/\b(the|a|an|is|was|and|with|to|of|on|so|that)$/i.test(bits[i]) && !(/^unit \d{5}/i.test(bits[i + 1]) && bits[i].split(" ").length > 8)) bits.splice(i, 2, bits[i] + " " + bits[i + 1]);
      // "Since last visit Riley has finished | unit 99106 ..." : keep a short lead-in with the unit it introduces.
      for (let i = 0; i < bits.length; i++) {
        if (i + 1 < bits.length && /^unit \d{5}/i.test(bits[i + 1]) && !/\d{5}/.test(bits[i]) && bits[i].split(" ").length <= 8) { bits[i + 1] = bits[i].replace(/[,\s]+$/, "") + " " + bits[i + 1]; continue; }
        out.push(bits[i]);
      }
    });
    return out;
  }

  // Next visit date from speech, resolved against the visit date.
  function nextVisit(text, visitDate) {
    const s = text.toLowerCase();
    // The ITOMIC next visit field is date only (Craig, 18 Dec 2026): any spoken time is ignored.
    const fmt = (d) => longDate(d);
    const m1 = s.match(/\b(?:next visit|see (?:him|her|them|you)|back|come back|next time)[^.]*?\bin (?:about |around )?(\w+) (weeks?|fortnight)/) || s.match(/\bin (?:about |around )?(\w+) (weeks?)'? time\b/);
    if (m1) { const n = m1[2] === "fortnight" ? 2 : (NUMW[m1[1]] || parseInt(m1[1], 10)); if (n) { const d = new Date(visitDate); d.setDate(d.getDate() + n * 7); return fmt(d, s.slice(m1.index)); } }
    if (/\b(next visit|see (?:him|her|them)|back)\b[^.]*\bin a fortnight\b/.test(s)) { const d = new Date(visitDate); d.setDate(d.getDate() + 14); return fmt(d, s); }
    const seg = (s.match(/\b(next visit|next time|see (?:him|her|them|you)|back|come back)\b(?:[^.]|\.(?=\d))*/) || [""])[0];
    if (seg) {
      const md = seg.match(new RegExp("\\b(\\d{1,2})(?:st|nd|rd|th)?(?: of)? (" + MONTHS.join("|") + ")\\b")) || seg.match(new RegExp("\\b(" + MONTHS.join("|") + ") (\\d{1,2})(?:st|nd|rd|th)?\\b"));
      if (md) {
        const day = /\d/.test(md[1]) ? +md[1] : +md[2], mon = MONTHS.indexOf(/\d/.test(md[1]) ? md[2] : md[1]);
        let y = visitDate.getFullYear(); const d = new Date(y, mon, day); if (d < visitDate) d.setFullYear(y + 1);
        return fmt(d, seg);
      }
      const wd = seg.match(new RegExp("\\b(next )?(" + DAYS.join("|") + ")\\b"));
      if (wd) { const d = new Date(visitDate); let add = (DAYS.indexOf(wd[2]) - d.getDay() + 7) % 7 || 7; if (wd[1]) add += add < 7 ? 7 : 0; d.setDate(d.getDate() + add); return fmt(d, seg); }
    }
    return "";
  }

  function reword(s, language) {
    let out = s;
    REWORD.forEach(([re, rp]) => { out = out.replace(re, rp); });
    if (out !== s) language.push({ from: s, to: tidy(out) });
    return out;
  }

  // ctx: { learner: {programme, programmeKey, phase, units:[{num,title,key}], employerContact, name}, event: {location,start}, staName, visitDate }
  function draftTSV(transcript, ctx) {
    const L = ctx.learner, ev = ctx.event, visitDate = ctx.visitDate || new Date();
    const strengthen = [], language = [], staff = [], unplaced = [];
    const salon = [], training = [], plan = [];
    const unitHits = new Map(); // num -> [clause]
    const unknownUnits = new Set();
    const text = normalise(transcript);
    let mode = null, lastUnit = null;

    // Units are recognised by number or by title words (title without "(sample)").
    const unitRe = L.units.map((u) => ({ u, re: new RegExp("\\b(unit )?(" + u.num + (u.title ? "|" + u.title.replace(/\s*\(.*?\)\s*/g, "").trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&") : "") + ")\\b", "i") }));
    const pieces = [];
    clauses(text).forEach((c) => {
      // Two units in one breath: split at the start of each later unit mention.
      const at = [];
      unitRe.forEach(({ re }) => { const m = c.match(re); if (m) at.push(m.index); });
      (c.match(/\b(unit )?\d{5}\b/gi) || []).forEach((n) => { const i = c.indexOf(n); if (!at.includes(i)) at.push(i); });
      at.sort((a, b) => a - b);
      const cuts = at.filter((i, k) => k > 0 && i - at[k - 1] > 12);
      let last = 0; cuts.forEach((i) => { pieces.push(c.slice(last, i)); last = i; }); pieces.push(c.slice(last));
    });

    pieces.forEach((raw) => {
      let c = raw;
      // Cue words switch the sticky section and are removed from the clause.
      for (const cue of CUES) {
        const m = c.match(cue.re);
        if (m && (m[0].length === c.length || cue.sec !== "outcome" || /\d{5}/.test(c))) {
          mode = cue.sec; lastUnit = null;
          // "Training is in-salon with Chris": the cue is part of the sentence, so keep the whole sentence.
          const rest = c.slice(m[0].length);
          if (!/^(is|was|has|had|have|went|were)\b/i.test(rest)) c = rest;
          break;
        }
      }
      if (!c.trim()) return;
      if (isChatter(c) || c.replace(/[^a-z ]/gi, "").trim().toLowerCase() === String(L.name || "").split(" ")[0].toLowerCase()) return;
      if (isNext(c)) { lastUnit = null; return; } // used for the visit details instead

      if (mode === "staff" || SENSITIVE.test(c)) { staff.push(tidy(c)); return; }

      // Units: a 5-digit number, or a known unit title word, opens a unit; short status-only clauses after it attach to it.
      const nums = c.match(/\b\d{5}\b/g) || [];
      const known = unitRe.filter(({ u, re }) => nums.includes(u.num) || re.test(c) || (u.key && u.key.test(c))).map((x) => x.u);
      nums.filter((n) => !L.units.some((u) => u.num === n)).forEach((n) => unknownUnits.add(n));
      if (known.length && !(mode === "plan" || (isPlan(c) && !statusOf(c)))) {
        known.forEach((u) => { if (!unitHits.has(u.num)) unitHits.set(u.num, []); unitHits.get(u.num).push(c); });
        lastUnit = known[known.length - 1].num; return;
      }
      if (nums.length) { lastUnit = null; return; }
      if (lastUnit && (PART.test(c) || statusOf(c)) && c.split(" ").length <= 14 && !isSalon(c.replace(PART, ""))) { unitHits.get(lastUnit).push(c); return; }
      lastUnit = null;

      if (JUDGEMENT.test(c)) {
        const r = reword(c, language);
        if (JUDGEMENT.test(r)) { strengthen.push("Check the wording before adding: \"" + tidy(c) + "\""); return; }
        c = r;
      }

      // Clear signals beat the sticky section; otherwise the last spoken cue decides; otherwise weaker word signals.
      const strong = isPlan(c) ? "plan" : isTrainingStrong(c) ? "training" : null;
      const sec = strong || (mode && mode !== "outcome" ? mode : null) || (isTraining(c) ? "training" : isSalon(c) ? "salon" : null);
      if (sec === "plan") plan.push(tidy(c));
      else if (sec === "training") training.push(tidy(c));
      else if (sec === "salon") salon.push(tidy(c));
      else unplaced.push(tidy(c));
    });

    // 1. POST VISIT OUTCOME
    const lines = [];
    if (L.programmeKey === "CHD" && L.phase) lines.push(L.phase);
    L.units.filter((u) => unitHits.has(u.num)).forEach((u) => {
      const said = unitHits.get(u.num);
      const parts = [];
      said.join(", ").split(/,| and |\. | but |(?=\b(?:theory|practical|portfolio|coe|case study|verification|attestation)\b)/i).forEach((chunk) => {
        const m = chunk.match(PART), st = statusOf(chunk);
        if (m && st) { const name = cap(m[0].toLowerCase().replace("coe", "COE")); if (!parts.some((p) => p.name === name)) parts.push({ name, st }); }
      });
      if (parts.length === 1 && parts[0].name === "Attestation") parts.length = 0, said.push("attestation form done");
      const st = parts.length ? "" : (/attestation/i.test(said.join(" ")) && statusOf(said.join(" ")) ? "ATTESTATION FORM DONE" : statusOf(said.join(" ")));
      lines.push(u.num + " - " + u.title + (st ? " - " + st : ""));
      parts.forEach((p) => lines.push("   - " + p.name + " - " + p.st));
    });
    unknownUnits.forEach((n) => {
      lines.push(n + " - NOT FOUND in the current unit lists - check the number for a typo");
      strengthen.push("Unit " + n + " is not in this learner's unit list. Check the number.");
    });
    if (!lines.some((l) => /COMPLETED/.test(l))) { lines.push("Unit standards completed since previous visit: [TO CONFIRM]"); strengthen.push("Unit standards completed since the previous visit"); }
    const outstanding = L.units.filter((u) => !unitHits.has(u.num));
    if (outstanding.length) {
      lines.push("", "Drawn from the programme guide - confirm with the learner.");
      outstanding.forEach((u) => lines.push(u.num + " - " + u.title));
    }

    // 2. REVIEW and 3. PLAN
    const b = (list) => list.map((x) => "- " + x).join("\n");
    const review = [];
    if (salon.length) review.push("IN SALON", b(salon)); else strengthen.push("What the learner is doing on the floor (IN SALON)");
    if (training.length) review.push((review.length ? "\n" : "") + "TRAINING", b(training)); else strengthen.push("Training or workshops done since the last visit");
    const planOut = [];
    if (plan.length) planOut.push("TRAINING PLAN", b(plan)); else strengthen.push("Training focus for the next three months");
    if (!/workshop|assessment/i.test(plan.join(" "))) strengthen.push("Upcoming HITO workshops or practical assessments (name, date, venue)");
    planOut.push("", PA_PARA);

    // Visit details: their own ITOMIC fields, never repeated inside the three fields.
    const next = nextVisit(text, visitDate);
    if (!next) strengthen.unshift("Next visit date");
    if (staff.length) strengthen.push("Check the staff note: it is kept out of the TSV");
    if (unplaced.length) strengthen.push("Place or delete the notes listed under \"Not placed\"");

    return {
      source: "rules",
      visit: [
        ["Location", ev && ev.location ? ev.location : "[TO CONFIRM]"],
        ["Visit date and time", longDate(visitDate) + " - " + (ev ? ampm(ev.start) : "[TO CONFIRM]")],
        ["Next visit date", next || "[TO CONFIRM]"]
      ],
      auto: [["Learner name", L.name], ["Training programme", L.programme], ["STA", ctx.staName || ""], ["Trainer/Employer", L.employerContact || ""], ["Finals cohort", "[AUTOPOPULATED]"]],
      sections: [
        { key: "outcome", title: "POST VISIT OUTCOME", text: lines.join("\n") },
        { key: "review", title: "REVIEW OF PREVIOUS THREE MONTHS", text: review.join("\n") },
        { key: "plan", title: "PLAN FOR THE COMING THREE MONTH PERIOD", text: planOut.join("\n") }
      ],
      staffNote: staff.join("\n"),
      language,
      unplaced,
      strengthen: strengthen.slice(0, 6)
    };
  }

  // No recording (STA's choice, or no consent): a blank write-up in the ITOMIC layout for the STA to type into.
  // Units come from the learner's programme so the STA only adds statuses.
  function blankTSV(ctx) {
    const L = ctx.learner, ev = ctx.event, visitDate = ctx.visitDate || new Date();
    const outcome = [];
    if (L.programmeKey === "CHD" && L.phase) outcome.push(L.phase);
    L.units.forEach((u) => outcome.push(u.num + " - " + u.title + " - "));
    return {
      source: "manual",
      phaseLine: L.programmeKey === "CHD" && L.phase ? L.phase : "",
      visit: [
        ["Location", ev && ev.location ? ev.location : ""],
        ["Visit date and time", longDate(visitDate) + " - " + (ev ? ampm(ev.start) : "")],
        ["Next visit date", ""]
      ],
      auto: [["Learner name", L.name], ["Training programme", L.programme], ["STA", ctx.staName || ""], ["Trainer/Employer", L.employerContact || ""], ["Finals cohort", "[AUTOPOPULATED]"]],
      sections: [
        { key: "outcome", title: "POST VISIT OUTCOME", text: outcome.join("\n") },
        { key: "review", title: "REVIEW OF PREVIOUS THREE MONTHS", text: "IN SALON\n- \n\nTRAINING\n- " },
        { key: "plan", title: "PLAN FOR THE COMING THREE MONTH PERIOD", text: "TRAINING PLAN\n- \n\n" + PA_PARA }
      ],
      staffNote: "", language: [], unplaced: [], strengthen: []
    };
  }

  // Before posting a typed write-up: drop empty bullets and the trailing " - " on unit lines left without a status,
  // and report which fields still have nothing of the STA's own in them.
  function tidyManual(d) {
    const empty = [];
    d.sections.forEach((sec) => {
      let lines = sec.text.split("\n").filter((l) => !/^\s*-\s*$/.test(l)).map((l) => l.replace(/\s+-\s*$/, "").replace(/\s+$/, ""));
      // A heading with nothing under it goes too.
      lines = lines.filter((l, i) => !(/^(IN SALON|TRAINING|TRAINING PLAN)$/.test(l.trim()) && !(lines[i + 1] || "").trim()));
      sec.text = lines.join("\n").replace(/\n{3,}/g, "\n\n").trim();
      const own = lines.filter((l) => l.trim() && !/^(IN SALON|TRAINING|TRAINING PLAN)$/.test(l.trim()) && l.trim() !== PA_PARA && !(d.phaseLine && l.trim() === d.phaseLine) && !/^\d{5} - [^-]+$/.test(l.trim()));
      if (!own.length) empty.push(sec.title);
    });
    return empty;
  }

  const STATUS_TAGS = ["NEEDS TO DO", "IN PROGRESS", "IN FOR GRADING", "ATTESTATION FORM DONE", "HAS DONE", "COMPLETED"];

  const api = { draftTSV, blankTSV, tidyManual, STATUS_TAGS, normalise, clauses, nextVisit, longDate, ampm, LIMITS, PA_PARA };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.TSVRules = api;
})(typeof self !== "undefined" ? self : this);
