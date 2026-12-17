/* STA field app, phase 0 clickable prototype.
   Made-up data only. Nothing is sent to ITOMIC or Outlook: "send" is simulated and kept on this phone only. */

(function () {
  "use strict";

  const $app = document.getElementById("app");
  const $tabs = document.getElementById("tabs");
  const STORE_KEY = "sta-proto-records-v2";

  const state = {
    mode: "TSV",          // "TSV" or "LEAD"
    leadKind: "Cold call",
    eventId: null,
    learnerId: null,
    transcript: "",
    seconds: 0,
    flags: [],
    draft: null,
    lastRecord: null
  };

  // ---------- helpers ----------
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const todayLabel = () => new Date().toLocaleDateString("en-NZ", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const isoDate = (d) => { const z = d || new Date(); return z.getFullYear() + "-" + String(z.getMonth() + 1).padStart(2, "0") + "-" + String(z.getDate()).padStart(2, "0"); };
  const addDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d; };
  const nzDate = (d) => d.toLocaleDateString("en-NZ", { day: "numeric", month: "short", year: "numeric" });
  const mmss = (s) => String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
  const sentences = (t) => (t || "").replace(/\s+/g, " ").split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);
  const loadRecords = () => { try { return JSON.parse(localStorage.getItem(STORE_KEY)) || []; } catch (e) { return []; } };
  const saveRecords = (r) => localStorage.setItem(STORE_KEY, JSON.stringify(r));
  const go = (hash) => { if (location.hash === hash) route(); else location.hash = hash; };

  function setTab(name) {
    $tabs.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b.dataset.tab === name));
  }

  // ---------- My day ----------
  function viewDay() {
    setTab("day");
    const rows = SAMPLE.events.map((e) => {
      const travel = e.travelMins ? `<div class="travel">Travel about ${e.travelMins} min</div>` : "";
      if (e.source === "itomic") {
        const L = SAMPLE.learners[e.learnerId];
        const flag = L.concerns.length ? `<span class="pill warn">${L.concerns.length} open concern${L.concerns.length>1?"s":""}</span>` : "";
        return `${travel}<button class="event itomic" data-ev="${e.id}">
            <div class="time">${e.start}<br><span>${e.end}</span></div>
            <div class="body"><div class="src">ITOMIC &middot; ${e.type}</div>
              <div class="title">${esc(L.name)}</div>
              <div class="sub">${esc(e.location)}</div>${flag}</div>
            <div class="chev">&rsaquo;</div></button>`;
      }
      return `${travel}<div class="event outlook">
          <div class="time">${e.start}<br><span>${e.end}</span></div>
          <div class="body"><div class="src">Outlook</div><div class="title">${esc(e.title)}</div>
          <div class="sub">${esc(e.location)}</div>
          ${e.teamsMeetingId ? `<div class="small muted">Meeting ID ${esc(e.teamsMeetingId)}</div><button class="teams" data-teams="${e.id}">Join in Teams</button>` : ""}</div></div>`;
    }).join("");
    $app.innerHTML = `
      <header class="hdr"><img class="logo" src="icons/logo-white.png" alt="HITO"><div class="hdr-sub">My day</div><h1>${todayLabel()}</h1>
        <div class="hdr-sub">${esc(SAMPLE.sta.name)} &middot; ${esc(SAMPLE.sta.region)}</div></header>
      <div class="legend"><span class="dot itomic"></span>ITOMIC visit <span class="dot outlook"></span>Outlook</div>
      <section class="list">${rows}</section>`;
    $app.querySelectorAll("[data-ev]").forEach((b) => b.onclick = () => {
      const ev = SAMPLE.events.find((x) => x.id === b.dataset.ev);
      state.eventId = ev.id; go("#learner/" + ev.learnerId);
    });
    // Live version: open the meeting's Teams join link from Outlook (Graph onlineMeeting.joinUrl), which opens the Teams app.
    $app.querySelectorAll("[data-teams]").forEach((b) => b.onclick = () => {
      const ev = SAMPLE.events.find((x) => x.id === b.dataset.teams);
      alert("Prototype: this would open the Teams app and join meeting ID " + ev.teamsMeetingId + ".");
    });
  }

  // ---------- Learner card ----------
  // Pre-visit brief follows the live "TSV Brief" Copilot Studio agent (Craig, 18 Dec 2026).
  // Never shows the learner's email or employer.
  function viewLearner(id) {
    setTab("day");
    const L = SAMPLE.learners[id];
    if (!L) return go("#day");
    state.learnerId = id; state.mode = "TSV";
    const B = L.brief, P = B.programme;
    const over = P.status === "Continuing" && new Date(P.expectedEnd) < new Date();
    const row = (k, v) => v ? `<div class="row"><span>${esc(k)}</span><b>${esc(v)}</b></div>` : "";
    $app.innerHTML = `
      <header class="hdr"><button class="back" data-back="#day">&lsaquo; My day</button>
        <div class="hdr-sub">Learner TSV prep</div><h1>${esc(L.name)}</h1></header>
      <section class="card"><h2>Learner</h2>
        ${row("Name", L.name)}${row("Notes", B.notes)}${row("Finals cohort", B.finalsCohort)}</section>
      <section class="card"><h2>Programme</h2>
        ${row("Programme", P.name)}${row("Start date", P.start)}${row("Status", P.status)}
        ${row("Units remaining", String(P.unitsRemaining))}${row("Credits remaining", String(P.creditsRemaining))}
        ${P.unitsRemaining < 5 ? `<p class="flagline">Flag: fewer than 5 units. Prepare for Finals.</p>` : ""}
        ${over ? `<p class="flagline">Over duration. Expected completion was ${esc(P.expectedEnd)}.</p>` : ""}
        <p class="small">Last completed unit: ${B.lastCompleted ? esc(B.lastCompleted.name + " (" + B.lastCompleted.credits + " credits) - reported " + B.lastCompleted.reported) : "none reported"}</p>
        ${B.workshop ? `<p class="small">Upcoming workshop: ${esc(B.workshop)}</p>` : ""}</section>
      <section class="card"><h2>Tracker</h2>
        <p class="small">${B.tracker ? "Latest element: " + esc(B.tracker.element + " - " + B.tracker.outcome + " - " + B.tracker.date) : "No completed element on record"}</p></section>
      <section class="card"><h2>Last TSV notes</h2>
        ${B.lastTSV ? `<p class="small"><b>${esc(B.lastTSV.date)}</b> &middot; ${esc(B.lastTSV.rating)}</p><p>${esc(B.lastTSV.summary)}</p>` : `<p class="muted">None on record</p>`}</section>
      <section class="card"><h2>Recent notes</h2>
        ${B.recent.length ? `<ul>${B.recent.map((n) => `<li>${esc(n[0])} - ${esc(n[1])}: ${esc(n[2])}</li>`).join("")}</ul>` : `<p class="muted small">No notes in the last 90 days</p>`}
        ${B.older.length ? `<h3>Older (last 12 months)</h3><ul>${B.older.map((o) => `<li>${esc(o)}</li>`).join("")}</ul>` : ""}</section>
      <section class="card consent"><h2>Before recording</h2>
        <label><input type="checkbox" id="c1"> Learner has agreed to this visit being recorded</label>
        <label><input type="checkbox" id="c2"> Trainer or employer present has agreed (if joining)</label></section>
      <div class="actions"><button class="btn primary" id="start" disabled>Start TSV recording</button></div>`;
    const c1 = document.getElementById("c1"), start = document.getElementById("start");
    c1.onchange = () => { start.disabled = !c1.checked; };
    start.onclick = () => { resetCapture(); go("#record"); };
    bindBack();
  }

  // ---------- Lead / cold call start ----------
  function viewLead() {
    setTab("lead");
    state.mode = "LEAD"; state.learnerId = null;
    $app.innerHTML = `
      <header class="hdr"><div class="hdr-sub">New lead</div><h1>Cold call or lead</h1>
        <div class="hdr-sub">Notes go to the leads area in ITOMIC (simulated)</div></header>
      <section class="card"><h2>Type</h2>
        <div class="seg">${["Cold call", "Lead"].map((k) => `<button data-kind="${k}" class="${state.leadKind === k ? "on" : ""}">${k}</button>`).join("")}</div>
        <p class="muted small">Cold call: you visited or phoned unannounced. Lead: a business or person who has shown interest.</p></section>
      <section class="card consent"><h2>Before recording</h2>
        <label><input type="checkbox" id="c1"> I am recording my own notes, or the other person has agreed to be recorded</label></section>
      <div class="actions">
        <button class="btn primary" id="rec" disabled>Record notes</button>
        <button class="btn" id="type">Type notes instead</button></div>`;
    $app.querySelectorAll("[data-kind]").forEach((b) => b.onclick = () => { state.leadKind = b.dataset.kind; viewLead(); });
    const c1 = document.getElementById("c1");
    c1.onchange = () => { document.getElementById("rec").disabled = !c1.checked; };
    document.getElementById("rec").onclick = () => { resetCapture(); go("#record"); };
    document.getElementById("type").onclick = () => { resetCapture(); state.typed = true; go("#record"); };
  }

  // ---------- Record ----------
  let rec = null, timer = null, finalText = "";

  function resetCapture() { state.transcript = ""; state.seconds = 0; state.flags = []; state.draft = null; state.typed = false; state.agentBusy = false; finalText = ""; }

  function speechSupported() { return "webkitSpeechRecognition" in window || "SpeechRecognition" in window; }

  function viewRecord() {
    const isLead = state.mode === "LEAD";
    if (!isLead && !state.learnerId) return go("#day");
    setTab(isLead ? "lead" : "day");
    const who = isLead ? state.leadKind : SAMPLE.learners[state.learnerId].name + " &middot; TSV";
    const backTo = isLead ? "#lead" : "#learner/" + state.learnerId;
    const live = speechSupported() && !state.typed;
    $app.innerHTML = `
      <header class="hdr"><button class="back" data-back="${backTo}">&lsaquo; Back</button>
        <h1>${state.typed ? "Type notes" : "Recording"}</h1><div class="hdr-sub">${who}</div></header>
      ${state.typed ? "" : `<section class="recbox">
        <div class="timer" id="timer">${mmss(state.seconds)}</div>
        <button class="mic" id="mic" aria-label="Start or stop recording"><span></span></button>
        <div class="muted small" id="recstatus">${live ? "Tap the microphone to start" : "Live speech-to-text is not available in this browser. Use the sample or type."}</div>
      </section>`}
      <section class="card"><h2>Transcript</h2>
        <textarea id="tx" rows="9" placeholder="${state.typed ? "Type your notes here" : "Words appear here as you speak. You can correct them."}">${esc(state.transcript)}</textarea>
        <button class="link" id="sample">Use sample ${isLead ? "lead" : "TSV"} transcript</button>
        <p class="muted small">Prototype: speech-to-text uses the phone browser's built-in service. Role-play only, never a real visit.</p></section>
      <div class="actions"><button class="btn primary" id="next">Draft ${isLead ? "lead" : "TSV"} notes</button></div>`;
    bindBack(stopRec);
    const tx = document.getElementById("tx");
    tx.oninput = () => { state.transcript = tx.value; finalText = tx.value; };
    document.getElementById("sample").onclick = () => {
      stopRec();
      state.transcript = finalText = SAMPLE.sampleTranscripts[isLead ? "LEAD" : state.learnerId];
      tx.value = state.transcript;
      if (!state.seconds) state.seconds = isLead ? 74 : 1260;
      const t = document.getElementById("timer"); if (t) t.textContent = mmss(state.seconds);
    };
    document.getElementById("next").onclick = () => {
      stopRec();
      state.transcript = tx.value.trim();
      state.draft = null;
      if (!state.transcript) { alert("There is no transcript yet. Record, type, or use the sample."); return; }
      go("#review");
    };
    const mic = document.getElementById("mic");
    if (mic) mic.onclick = () => (rec ? stopRec() : startRec());
  }

  function startRec() {
    if (!speechSupported()) { alert("Live speech-to-text is not available here. Use the sample or type."); return; }
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    rec = new SR();
    rec.lang = "en-NZ"; rec.continuous = true; rec.interimResults = true;
    finalText = state.transcript ? state.transcript.trim() + " " : "";
    rec.onresult = (ev) => {
      let interim = "";
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        const r = ev.results[i];
        if (r.isFinal) finalText += r[0].transcript.trim() + ". "; else interim += r[0].transcript;
      }
      state.transcript = (finalText + interim).trim();
      const tx = document.getElementById("tx"); if (tx) tx.value = state.transcript;
    };
    rec.onerror = (e) => { setStatus("Microphone error: " + e.error + ". Check the microphone permission, or use the sample."); };
    rec.onend = () => { if (rec) { try { rec.start(); } catch (e) { /* Chrome stops after silence; restart */ } } };
    try { rec.start(); } catch (e) { setStatus("Could not start the microphone."); rec = null; return; }
    document.getElementById("mic").classList.add("on");
    setStatus("Recording. Tap again to stop.");
    timer = setInterval(() => { state.seconds++; const t = document.getElementById("timer"); if (t) t.textContent = mmss(state.seconds); }, 1000);
  }

  function stopRec() {
    if (rec) { const r = rec; rec = null; try { r.stop(); } catch (e) {} }
    if (timer) { clearInterval(timer); timer = null; }
    const m = document.getElementById("mic"); if (m) m.classList.remove("on");
    setStatus("Stopped. Tap to continue recording.");
  }
  function setStatus(t) { const s = document.getElementById("recstatus"); if (s) s.textContent = t; }

  // ---------- Drafting (rule-based stand-in for the AI step) ----------
  const FLAG_RULES = [
    { cat: "Wellbeing", re: /\b(stress(ed|ful)?|anxious|anxiety|tired|exhausted|worried|not coping|struggling|upset|depress\w*|overwhelm\w*)\b/i },
    { cat: "Employment and hours", re: /\b(cut (my|our|the) hours|hours (were |got )?cut|reduced hours|second job|not (being )?paid|unpaid|lost (my|the) job|redundan\w*)\b/i },
    { cat: "Supervision", re: /(no(t always)? (one|someone|anyone)|isn't always someone|nobody|no supervisor|without (a )?supervis\w*|unsupervised)[^.]*supervis|unsupervised|no supervisor/i },
    { cat: "Progress", re: /\b(behind|stuck|falling back|haven't started|not started|no progress|missed (my|the) assessment)\b/i },
    { cat: "Health and safety", re: /\b(unsafe|injur\w*|burn(t|ed)?|harass\w*|bull(y|ied|ying)|chemical (burn|reaction))\b/i }
  ];
  const pick = (ss, re) => ss.filter((s) => re.test(s));

  function buildFlags(ss) {
    const out = [];
    ss.forEach((s) => FLAG_RULES.forEach((r) => {
      if (r.re.test(s) && !out.some((f) => f.cat === r.cat)) out.push({ cat: r.cat, quote: s, keep: true });
    }));
    return out;
  }

  // TSV write-up follows the live "TSV write up" Copilot Studio agent (Craig, 18 Dec 2026):
  // visit details (3 own fields) + exactly three ITOMIC memo fields, 4,000 characters max each.
  const LIMITS = { outcome: 3900, review: 3850, plan: 3700 };
  const PA_PARA = "If you are booked into a Practical Assessment, you will receive a confirmation email with your venue, start time, equipment list, practical assessment guidelines and consultation forms.";
  // Rule 3: sensitive employment matters stay out of the TSV and go to a staff note.
  const SENSITIVE = /\b(cut (my|his|her|their|the) hours|hours (were |got )?cut|reduced hours|second job|pay|paid|wages?|disciplin\w*|warning|dismiss\w*|redundan\w*|grievance|bull(y|ied|ying)|harass\w*|injur\w*|unsafe|incident|stress(ed)?|anxious|not coping|isn't always someone to supervise|no supervisor|unsupervised)\b/i;
  // Rule 1 and 2: reword characterisations, keep the observation, flag every change.
  const REWORD = [
    [/\b(is|was) a bit lazy with\b/i, "$1 still building the habit of"],
    [/\b(is|was) lazy\b/i, "$1 less consistent"],
    [/\bdoesn't care about\b/i, "needs support to prioritise"],
    [/\b(useless|hopeless) at\b/i, "still developing"],
    [/\ba waste of time\b/i, "not yet effective"]
  ];
  const STATUS = [
    [/\b(completed|signed off|finished|passed)\b/i, "COMPLETED"],
    [/\bin for grading|handed in|submitted\b/i, "IN FOR GRADING"],
    [/\battestation form (is )?done\b/i, "ATTESTATION FORM DONE"],
    [/\b(needs to|still to|still needs|to do|next)\b/i, "NEEDS TO DO"],
    [/\b(is|are|was|been) done\b/i, "HAS DONE"],
    [/\b(started|practising|practicing|in progress|working on)\b/i, "IN PROGRESS"]
  ];
  const PARTS = /\b(theory|practical|portfolio|COE|case study|verification|assessment)\b/gi;
  const numWords = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, ten: 10, twelve: 12 };

  function longDate(d) { return d.toLocaleDateString("en-NZ", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).replace(/,/g, ""); }
  function ampm(hhmm) { if (!hhmm) return ""; let [h, m] = hhmm.split(":").map(Number); const p = h >= 12 ? "pm" : "am"; h = h % 12 || 12; return h + "." + String(m).padStart(2, "0") + p; }
  function statusOf(s) { for (const [re, tag] of STATUS) if (re.test(s)) return tag; return ""; }
  function bullets(list) { return list.map((x) => "- " + x).join("\n"); }

  function draftTSV(t) {
    const ss = sentences(t);
    const L = SAMPLE.learners[state.learnerId];
    const ev = SAMPLE.events.find((e) => e.id === state.eventId);
    const strengthen = [], language = [], staff = [];
    const used = new Set();

    // Rule 3 first: anything sensitive is taken out of the TSV.
    ss.forEach((s, i) => { if (SENSITIVE.test(s)) { staff.push(s); used.add(i); } });

    // Rule 1, 2, 4: reword and log.
    const clean = ss.map((s, i) => {
      if (used.has(i)) return s;
      let out = s;
      REWORD.forEach(([re, rp]) => { out = out.replace(re, rp); });
      if (out !== s) language.push({ from: s, to: out });
      return out;
    });

    const isPlan = (s) => /\b(plan|agreed|next (three|3) months|focus|will|book|next visit|before graduation)\b/i.test(s);
    // 1. POST VISIT OUTCOME: unit checklist.
    const lines = [];
    if (L.programmeKey === "CHD" && L.phase) lines.push(L.phase);
    const mentioned = [];
    L.units.forEach((u) => {
      const hits = clean.filter((s, i) => !used.has(i) && !isPlan(s) && (s.includes(u.num) || u.key.test(s)));
      if (!hits.length) return;
      mentioned.push(u.num);
      clean.forEach((s, i) => { if (hits.includes(s)) used.add(i); });
      const text = hits.join(" ");
      const parts = [];
      text.split(/,| and |\. /).forEach((chunk) => {
        const m = chunk.match(PARTS); const st = statusOf(chunk);
        if (m && st && !parts.some((p) => p.startsWith(m[0].toLowerCase()))) parts.push(m[0].toLowerCase() + " - " + st);
      });
      const st = parts.length ? "" : statusOf(text);
      lines.push(u.num + " - " + u.title + (st ? " - " + st : ""));
      parts.forEach((p) => lines.push("   - " + p.charAt(0).toUpperCase() + p.slice(1)));
    });
    const known = new Set(L.units.map((u) => u.num));
    Array.from(new Set(t.match(/\b\d{5}\b/g) || [])).filter((n) => !known.has(n)).forEach((n) => {
      lines.push(n + " - NOT FOUND in the current unit lists - check the number for a typo");
      strengthen.push("Unit " + n + " is not in the unit lists. Check the number.");
    });
    const completed = lines.some((l) => /COMPLETED/.test(l));
    if (!completed) { lines.push("Unit standards completed since previous visit: [TO CONFIRM]"); strengthen.push("Unit standards completed since the previous visit"); }
    const outstanding = L.units.filter((u) => !mentioned.includes(u.num));
    if (outstanding.length) {
      lines.push("", "Drawn from the programme guide - confirm with the learner.");
      outstanding.forEach((u) => lines.push(u.num + " - " + u.title + " - NEEDS TO DO"));
    }

    // 2. REVIEW and 3. PLAN.
    const free = clean.map((s, i) => (used.has(i) ? null : s)).filter(Boolean)
      .filter((s) => !/copy of this report|thanks for having me|^kia ora|^visit with/i.test(s));
    const isTraining = (s) => /\b(training|workshop|session|education|course|mannequin|model)\b/i.test(s);
    const isSalon = (s) => /\b(floor|clients?|walk-ins?|booked|services?|blow dr\w*|doing about|owner|manager|employer|trainer|said)\b/i.test(s);
    const plan = free.filter(isPlan).filter((s) => !/^next visit/i.test(s));
    const training = free.filter((s) => !isPlan(s) && isTraining(s));
    const salon = free.filter((s) => !isPlan(s) && !isTraining(s) && isSalon(s));
    const trim = (s) => s.replace(/\.$/, "");
    const review = [];
    if (salon.length) review.push("IN SALON", bullets(salon.map(trim))); else strengthen.push("What the learner is doing on the floor (IN SALON)");
    if (training.length) review.push((review.length ? "\n" : "") + "TRAINING", bullets(training.map(trim))); else strengthen.push("Training or workshops done since the last visit");
    const planOut = [];
    if (plan.length) planOut.push("TRAINING PLAN", bullets(plan.map(trim))); else strengthen.push("Training focus for the next three months");
    if (!/workshop/i.test(plan.join(" "))) strengthen.push("Upcoming HITO workshops (name, date, venue)");
    planOut.push("", PA_PARA);

    // Visit details: own ITOMIC fields, not repeated in the sections.
    const visitDate = new Date();
    const wk = (t.match(/next visit in (\w+) weeks?/i) || [])[1];
    const weeks = wk ? (numWords[wk.toLowerCase()] || parseInt(wk, 10)) : 0;
    let next = "[TO CONFIRM]";
    if (weeks) { const d = new Date(visitDate); d.setDate(d.getDate() + weeks * 7); next = longDate(d) + " - time [TO CONFIRM]"; }
    else strengthen.unshift("Next visit date");
    if (staff.length) strengthen.push("Check the staff note: it is kept out of the TSV");

    return {
      visit: [
        ["Location", ev ? ev.location : "[TO CONFIRM]"],
        ["Visit date and time", longDate(visitDate) + " - " + (ev ? ampm(ev.start) : "[TO CONFIRM]")],
        ["Next visit date", next]
      ],
      auto: [["Learner name", L.name], ["Training programme", L.programme], ["STA", SAMPLE.sta.name], ["Trainer/Employer", L.employerContact], ["Finals cohort", "[AUTOPOPULATED]"]],
      sections: [
        { key: "outcome", title: "POST VISIT OUTCOME", text: lines.join("\n") },
        { key: "review", title: "REVIEW OF PREVIOUS THREE MONTHS", text: review.join("\n") },
        { key: "plan", title: "PLAN FOR THE COMING THREE MONTH PERIOD", text: planOut.join("\n") }
      ],
      staffNote: staff.join(" "),
      language,
      strengthen: strengthen.slice(0, 6)
    };
  }

  function draftLead(t) {
    const ss = sentences(t);
    const phone = (t.match(/\b0\d[\d ]{6,12}\d\b/) || [""])[0];
    const email = (t.match(/[\w.+-]+@[\w-]+\.[\w.]+/) || [""])[0];
    const biz = (t.match(/(?:into|at|to|from) ((?:[A-Z][\w'&]*\s?){1,4}(?:\(sample\))?)/) || ["", ""])[1].trim();
    const contact = (t.match(/(?:[Ss]poke (?:to|with)|[Tt]alked to)(?: the \w+,)? ((?:[A-Z][a-z]+\s?){1,3})/) || ["", ""])[1].trim();
    const industry = /barber/i.test(t) ? "Barbering" : /beauty|nail|skin|makeup/i.test(t) ? "Beauty" : /salon|hair/i.test(t) ? "Hairdressing" : "";
    return {
      fields: [
        ["Lead type", state.leadKind, false],
        ["Date", nzDate(new Date()), false],
        ["Business name", biz, true],
        ["Contact name", contact, true],
        ["Phone", phone, true],
        ["Email", email, true],
        ["Industry", industry, true],
        ["Interest", pick(ss, /\b(interest\w*|want\w*|looking|need\w*|apprentic\w*|juniors?)\b/i).join(" "), true],
        ["Next step", pick(ss, /\b(follow up|call back|send|book|meeting|next week)\b/i).join(" "), true],
        ["Follow-up date", nzDate(addDays(7)), true],
        ["Notes", t, true]
      ]
    };
  }

  // ---------- Review ----------
  // ---------- AI drafting: TSV Write-up agent (Copilot Studio) ----------
  // The agent owns the write-up rules. The keyword rules above are only the fallback when the agent is not set up,
  // the STA is not signed in, the phone is offline, or the agent fails.
  const AGENT_PROGRAMME = { CHD: "Commercial Hairdressing", BAR: "Barbering", BEA: "Beauty", PST: "Professional Stylist (Hairdressing)" };

  function useAgent() { return !!(window.TSVAgent && TSVAgent.configured() && TSVAgent.userName() && navigator.onLine); }

  function pendingState() { return { mode: state.mode, eventId: state.eventId, learnerId: state.learnerId, transcript: state.transcript, seconds: state.seconds, hash: "#review" }; }

  // What is sent: programme, visit date, time and location, and the STA's notes. The app adds no learner identifiers
  // (name, ID, email): ITOMIC autopopulates those. Anything the STA says aloud is in the notes.
  function agentMessage() {
    const L = SAMPLE.learners[state.learnerId];
    const ev = SAMPLE.events.find((e) => e.id === state.eventId);
    return [
      "Programme: " + (AGENT_PROGRAMME[L.programmeKey] || L.programme),
      "Visit date and time: " + longDate(new Date()) + (ev ? " - " + ampm(ev.start) : ""),
      "Location: " + (ev && ev.location ? ev.location : "not given"),
      "",
      "My notes from the visit (dictated on my phone with speech-to-text, so a word may be misheard):",
      state.transcript,
      "",
      "Please draft the write-up now."
    ].join("\n");
  }

  function mergeAgent(base, p, reply) {
    const d = base;
    d.source = "agent";
    d.agentReply = reply;
    if (p.sections.length) d.sections = d.sections.map((s) => p.sections.find((x) => x.key === s.key) || s);
    if (p.visit.location) d.visit[0][1] = p.visit.location;
    if (p.visit.when) d.visit[1][1] = p.visit.when;
    if (p.visit.next) d.visit[2][1] = p.visit.next;
    d.staffNote = p.staffNote || "";
    d.language = p.language;
    d.strengthen = p.strengthen;
    return d;
  }

  function agentNotice(d) {
    if (d.notice) return `<section class="card note"><p class="small">${esc(d.notice)}</p>
      ${d.needSignIn ? `<button class="btn" id="agent-signin">Sign in with Microsoft</button>` : ""}
      ${d.unreadReply ? `<details><summary class="small">What the agent said</summary><p class="small" style="white-space:pre-wrap">${esc(d.unreadReply)}</p></details>` : ""}</section>`;
    return "";
  }

  function busyView(title, sub) {
    $app.innerHTML = `
      <header class="hdr"><h1>${esc(title)}</h1><div class="hdr-sub">${esc(sub)}</div></header>
      <section class="card center pad"><div class="spinner" aria-hidden="true"></div>
        <p>Your TSV Write-up agent is drafting the three ITOMIC fields.</p><p class="muted small">This usually takes under a minute.</p></section>`;
  }

  function fallback(reason, extra) {
    state.draft = Object.assign(draftTSV(state.transcript), { source: "rules", notice: reason + " This is the offline draft from keyword rules: check it closely." }, extra || {});
  }

  function draftWithAgent() {
    if (state.agentBusy) return;
    state.agentBusy = true;
    const startedFor = state.transcript;
    busyView("Drafting TSV write-up", SAMPLE.learners[state.learnerId].name);
    TSVAgent.draft(agentMessage()).then((reply) => {
      const p = TSVParse.parseAgentReply(reply);
      if (!p.found.length) fallback("The agent replied without a write-up (it may have asked a question).", { unreadReply: reply });
      else state.draft = mergeAgent(draftTSV(startedFor), p, reply);
    }).catch((e) => {
      if (e.code === "signin") fallback("Sign in again to draft with the TSV Write-up agent.", { needSignIn: true });
      else fallback("The TSV Write-up agent could not be reached (" + e.message + ").");
    }).then(() => {
      state.agentBusy = false;
      if (location.hash === "#review" && state.transcript === startedFor) viewReview();
    });
  }

  function redraftWithAgent(answers) {
    if (!answers) { alert("Type an answer first."); return; }
    const d = state.draft;
    const btn = document.getElementById("redraft"); btn.disabled = true; btn.textContent = "Redrafting...";
    TSVAgent.followUp(answers).then((reply) => {
      const p = TSVParse.parseAgentReply(reply);
      if (!p.found.length && !p.strengthen.length) { alert("The agent did not reissue any fields. Its reply:\n\n" + reply.slice(0, 600)); return; }
      p.sections.forEach((x) => { const i = d.sections.findIndex((s) => s.key === x.key); if (i >= 0) d.sections[i] = x; });
      if (p.visit.location) d.visit[0][1] = p.visit.location;
      if (p.visit.when) d.visit[1][1] = p.visit.when;
      if (p.visit.next) d.visit[2][1] = p.visit.next;
      if (p.staffNote) d.staffNote = p.staffNote;
      if (p.language.length) d.language = d.language.concat(p.language);
      d.strengthen = p.strengthen;
      viewReview();
    }).catch((e) => alert("Redraft failed: " + e.message)).then(() => { const b = document.getElementById("redraft"); if (b) { b.disabled = false; b.textContent = "Send answers and redraft"; } });
  }

  // ---------- Settings: connect the TSV Write-up agent ----------
  function viewSettings() {
    setTab("records");
    const c = TSVAgent.getConfig(), who = TSVAgent.userName();
    const labels = { tenantId: "Directory (tenant) ID", clientId: "Application (client) ID", environmentId: "Power Platform environment ID", agentIdentifier: "Agent schema name", directConnectUrl: "Or: agent connection string (Channels > Web app)" };
    $app.innerHTML = `
      <header class="hdr"><button class="back" data-back="#records">&lsaquo; Back</button><h1>AI drafting</h1>
        <div class="hdr-sub">Connect the TSV Write-up agent</div></header>
      <section class="card"><h2>Status</h2>
        <p>${!TSVAgent.configured() ? "Not set up. Drafts use the offline keyword rules." : who ? "Signed in as <b>" + esc(who) + "</b>. Drafts come from the agent." : "Set up, not signed in. Drafts use the offline keyword rules until you sign in."}</p>
        ${TSVAgent.configured() ? (who ? `<button class="btn" id="signout">Sign out</button>` : `<button class="btn primary" id="signin">Sign in with Microsoft</button>`) : ""}</section>
      <section class="card"><h2>Connection</h2>
        <p class="muted small">From HITO's Entra app registration and Copilot Studio (Settings > Advanced > Metadata). Kept on this phone only. None of these is a password.</p>
        ${TSVAgent.FIELDS.map((k) => `<label class="field"><span>${labels[k]}</span><input data-cfg="${k}" value="${esc(c[k] || "")}" autocomplete="off" spellcheck="false"></label>`).join("")}
        <button class="btn primary" id="save">Save</button> <button class="link" id="forget">Remove from this phone</button></section>
      <p class="muted small center pad">Prototype: made-up learners only. Do not dictate real learner details.</p>`;
    bindBack();
    document.getElementById("save").onclick = () => {
      const o = {}; $app.querySelectorAll("[data-cfg]").forEach((x) => { o[x.dataset.cfg] = x.value; });
      TSVAgent.setConfig(o); TSVAgent.init().then(viewSettings);
    };
    document.getElementById("forget").onclick = () => { if (confirm("Remove the agent connection from this phone?")) { TSVAgent.clearConfig(); viewSettings(); } };
    const si = document.getElementById("signin"); if (si) si.onclick = () => TSVAgent.signIn().catch((e) => alert("Sign-in could not start: " + e.message));
    const so = document.getElementById("signout"); if (so) so.onclick = () => TSVAgent.signOut();
  }

  function viewReview() {
    const isLead = state.mode === "LEAD";
    if (!state.transcript) return go(isLead ? "#lead" : "#day");
    setTab(isLead ? "lead" : "day");
    if (!state.draft && !isLead && useAgent()) return draftWithAgent();
    if (!state.draft) state.draft = isLead ? draftLead(state.transcript) : draftTSV(state.transcript);
    if (isLead) return viewReviewLead();
    const d = state.draft;
    const count = (k, txt) => `<span class="count ${txt.length > LIMITS[k] ? "over" : ""}" id="n-${k}">${txt.length} / ${LIMITS[k]}</span>`;
    $app.innerHTML = `
      <header class="hdr"><button class="back" data-back="#record">&lsaquo; Transcript</button>
        <h1>Check TSV write-up</h1><div class="hdr-sub">${esc(SAMPLE.learners[state.learnerId].name)} &middot; ${d.source === "agent" ? "drafted by the TSV Write-up agent" : "drafted from the transcript"}</div></header>
      ${agentNotice(d)}
      <section class="card"><h2>Visit details</h2><p class="muted small">Each is its own ITOMIC field.</p>
        ${d.visit.map((v, i) => `<label class="field"><span>${esc(v[0])}</span><input data-visit="${i}" value="${esc(v[1])}"></label>`).join("")}
      </section>
      <section class="card"><h2>Quarterly progress</h2>
        <div class="seg">${["At Expectations", "Below Expectations"].map((r) => `<button data-rate="${r}" class="${d.rating === r ? "on" : ""}">${r}</button>`).join("")}</div>
        <p class="muted small">Set by you. Not drafted from the transcript.</p></section>
      ${d.sections.map((sec, i) => `<section class="card">
        <div class="sec-top"><h2>${i + 1}. ${esc(sec.title)}</h2>${count(sec.key, sec.text)}</div>
        <textarea data-sec="${i}" rows="${Math.min(18, Math.max(4, sec.text.split("\n").reduce((n, l) => n + Math.max(1, Math.ceil(l.length / 36)), 0) + 1))}">${esc(sec.text)}</textarea>
        <button class="link" data-copy="${i}">Copy this field</button></section>`).join("")}
      ${d.staffNote ? `<section class="card staff"><h2>Staff note: not for the TSV</h2>
        <p class="muted small">For the ITOMIC Notes section and your follow-up. The TSV goes to the learner and the employer.</p>
        <textarea data-staff rows="4">${esc(d.staffNote)}</textarea></section>` : ""}
      ${d.language.length ? `<section class="card"><h2>Language note</h2><p class="muted small">Reworded. Check it still says what you meant.</p>
        <ul>${d.language.map((l) => `<li><s>${esc(l.from)}</s><br>${esc(l.to)}</li>`).join("")}</ul></section>` : ""}
      ${d.strengthen.length ? `<section class="card"><h2>To strengthen this draft</h2><ol>${d.strengthen.map((x) => `<li>${esc(x)}</li>`).join("")}</ol>
        ${d.source === "agent" ? `<label class="field"><span>Your answers</span><textarea id="answers" rows="4" placeholder="Answer any of these, by number or in your own words"></textarea></label>
        <button class="btn" id="redraft">Send answers and redraft</button>` : ""}</section>` : ""}
      <details class="card"><summary class="muted small">Filled automatically by ITOMIC</summary>
        ${d.auto.map((a) => `<div class="row"><span>${esc(a[0])}</span><b>${esc(a[1])}</b></div>`).join("")}</details>
      <div class="actions"><button class="btn primary" id="confirm">Post to ITOMIC</button>
        <p class="muted small center">Prototype: nothing is sent.</p></div>`;
    bindBack();
    $app.querySelectorAll("[data-visit]").forEach((x) => x.oninput = () => { d.visit[+x.dataset.visit][1] = x.value; });
    $app.querySelectorAll("[data-sec]").forEach((x) => x.oninput = () => {
      const sec = d.sections[+x.dataset.sec]; sec.text = x.value;
      const n = document.getElementById("n-" + sec.key); n.textContent = x.value.length + " / " + LIMITS[sec.key]; n.classList.toggle("over", x.value.length > LIMITS[sec.key]);
    });
    $app.querySelectorAll("[data-rate]").forEach((b) => b.onclick = () => { d.rating = b.dataset.rate; $app.querySelectorAll("[data-rate]").forEach((x) => x.classList.toggle("on", x === b)); });
    const st = $app.querySelector("[data-staff]"); if (st) st.oninput = () => { d.staffNote = st.value; };
    $app.querySelectorAll("[data-copy]").forEach((b) => b.onclick = () => {
      const txt = d.sections[+b.dataset.copy].text;
      (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => { b.textContent = "Copied"; }, () => { b.textContent = "Copy not available here"; });
    });
    const rd = document.getElementById("redraft");
    if (rd) rd.onclick = () => redraftWithAgent(document.getElementById("answers").value.trim());
    const si = document.getElementById("agent-signin");
    if (si) si.onclick = () => TSVAgent.signIn(pendingState()).catch((e) => alert("Sign-in could not start: " + e.message));
    document.getElementById("confirm").onclick = () => {
      const over = d.sections.filter((x) => x.text.length > LIMITS[x.key]);
      if (!d.rating) { alert("Choose the quarterly progress rating first."); return; }
      if (over.length && !confirm(over.map((x) => x.title).join(", ") + " is over the ITOMIC limit. Send anyway?")) return;
      confirmSend();
    };
  }

  function viewReviewLead() {
    $app.innerHTML = `
      <header class="hdr"><button class="back" data-back="#record">&lsaquo; Transcript</button>
        <h1>Check lead notes</h1><div class="hdr-sub">Drafted from the transcript. Edit anything that is wrong.</div></header>
      <section class="card"><h2>ITOMIC lead fields</h2>
        ${state.draft.fields.map((f, i) => `<label class="field"><span>${esc(f[0])}</span>
          ${f[2] ? `<textarea data-field="${i}" rows="${Math.min(8, Math.max(1, Math.ceil(String(f[1]).length / 34)))}">${esc(f[1])}</textarea>` : `<div class="fixed">${esc(f[1])}</div>`}</label>`).join("")}
        <p class="muted small">Lead field list is a placeholder until the ITOMIC lead form is confirmed.</p></section>
      <div class="actions"><button class="btn primary" id="confirm">Post to ITOMIC</button>
        <p class="muted small center">Prototype: nothing is sent.</p></div>`;
    bindBack();
    $app.querySelectorAll("[data-field]").forEach((t) => t.oninput = () => { state.draft.fields[+t.dataset.field][1] = t.value; });
    document.getElementById("confirm").onclick = confirmSend;
  }

  function confirmSend() {
    const isLead = state.mode === "LEAD";
    const d = state.draft;
    const rec = isLead ? {
      entity: "lead (ITOMIC table name TBC)",
      fields: Object.fromEntries(d.fields.map((f) => [f[0], f[1]]))
    } : {
      entity: "oa_trainingsitevisit",
      learner: SAMPLE.learners[state.learnerId].name,
      visitDetails: Object.fromEntries(d.visit),
      fields: {
        oa_quarterlyprogress: d.rating,
        oas_postvisitoutcome2: d.sections[0].text,
        oas_previous3mthperiodreview: d.sections[1].text,
        oas_planofthecoming3monthperiod2: d.sections[2].text
      },
      action: "Update the scheduled visit. Status stays Scheduled until the STA checks it and marks it Completed in ITOMIC, which starts the flow to TEC.",
      columnNamesTBC: "Location and next visit date columns",
      notes: d.staffNote || undefined,
      autopopulatedByITOMIC: d.auto.map((a) => a[0]),
      employerCopy: "ITOMIC sends the learner and employer a copy after processing"
    };
    rec.simulated = true;
    rec.createdOn = new Date().toISOString();
    rec.createdBy = SAMPLE.sta.name;
    rec.transcript = state.transcript;
    const all = loadRecords(); all.unshift(rec); saveRecords(all);
    state.lastRecord = rec;
    go("#done");
  }

  // ---------- Done ----------
  function viewDone() {
    const r = state.lastRecord;
    if (!r) return go("#day");
    const isLead = /^lead/.test(r.entity);
    setTab(isLead ? "lead" : "day");
    const next = isLead
      ? `<p>The lead is in the leads area in ITOMIC.</p>`
      : `<p>Your write-up is on <b>${esc(r.learner)}</b>'s scheduled visit in ITOMIC. It is not complete yet.</p>
         <h3>Next, in ITOMIC</h3>
         <ol><li>Open the scheduled visit.</li><li>Check the write-up.</li><li>Mark it <b>Completed</b>. This starts the flow that reports to TEC and sends the learner and employer their copy.</li></ol>`;
    $app.innerHTML = `
      <header class="hdr ok"><h1>Posted to ITOMIC</h1><div class="hdr-sub">Prototype: simulated, nothing has been sent.</div></header>
      <section class="card"><h2>What happens next</h2>${next}</section>
      <div class="actions"><button class="btn primary" id="home">${isLead ? "New lead" : "Back to My day"}</button></div>`;
    document.getElementById("home").onclick = () => { resetCapture(); go(isLead ? "#lead" : "#day"); };
  }

  // ---------- Sent records ----------
  function viewRecords() {
    setTab("records");
    const all = loadRecords();
    $app.innerHTML = `
      <header class="hdr"><div class="hdr-sub">Sent records</div><h1>On this phone</h1>
        <div class="hdr-sub">Posted to ITOMIC (simulated), kept on this phone only</div>
        <button class="link hdr-link" id="settings">AI drafting settings</button></header>
      <section class="list">${all.length ? all.map((r, i) => `<details class="card rec"><summary>
          <b>${/^lead/.test(r.entity) ? esc(r.fields["Lead type"]) + ": " + esc(r.fields["Business name"] || "(no name)") : "TSV: " + esc(r.learner || (r.fields && r.fields.Learner))}</b>
          <span class="muted small">${new Date(r.createdOn).toLocaleString("en-NZ")}${r.notes ? " &middot; staff note" : ""}</span></summary>
          ${recordBody(r)}</details>`).join("") : `<p class="muted center pad">No records yet.</p>`}</section>
      ${all.length ? `<div class="actions"><button class="btn" id="clear">Clear demo records</button></div>` : ""}`;
    document.getElementById("settings").onclick = () => go("#settings");
    const c = document.getElementById("clear");
    if (c) c.onclick = () => { if (confirm("Clear all demo records on this phone?")) { saveRecords([]); viewRecords(); } };
  }

  function recordBody(r) {
    if (/^lead/.test(r.entity)) return Object.entries(r.fields).map(([k, v]) => `<div class="row"><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join("");
    const f = r.fields, labels = [["Quarterly progress", f.oa_quarterlyprogress], ["Post visit outcome", f.oas_postvisitoutcome2], ["Review of previous three months", f.oas_previous3mthperiodreview], ["Plan for the coming three month period", f.oas_planofthecoming3monthperiod2]];
    return Object.entries(r.visitDetails || {}).map(([k, v]) => `<div class="row"><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join("")
      + labels.map(([k, v]) => `<h3>${k}</h3><p class="small" style="white-space:pre-wrap">${esc(v)}</p>`).join("")
      + (r.notes ? `<h3>Staff note (ITOMIC Notes)</h3><p class="small" style="white-space:pre-wrap">${esc(r.notes)}</p>` : "")
      + `<p class="muted small">Waiting for you to check and mark Completed in ITOMIC.</p>`;
  }

  // ---------- routing ----------
  function bindBack(before) {
    $app.querySelectorAll("[data-back]").forEach((b) => b.onclick = () => { if (before) before(); go(b.dataset.back); });
  }

  function route() {
    if (rec) stopRec();
    const h = location.hash || "#day";
    const [name, arg] = h.slice(1).split("/");
    window.scrollTo(0, 0);
    switch (name) {
      case "learner": return viewLearner(arg);
      case "lead": return viewLead();
      case "record": return viewRecord();
      case "review": return viewReview();
      case "done": return viewDone();
      case "records": return viewRecords();
      case "settings": return viewSettings();
      default: return viewDay();
    }
  }

  $tabs.querySelectorAll("button").forEach((b) => b.onclick = () => go("#" + b.dataset.tab));
  window.addEventListener("hashchange", route);
  // Finish any Microsoft sign-in redirect first, and restore the visit the STA was drafting before it.
  (window.TSVAgent ? TSVAgent.init() : Promise.resolve(null)).catch(() => null).then((p) => {
    if (p && p.transcript) { Object.assign(state, { mode: p.mode, eventId: p.eventId, learnerId: p.learnerId, transcript: p.transcript, seconds: p.seconds, draft: null }); if (location.hash !== p.hash) { location.hash = p.hash; return; } }
    route();
  });

  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
})();
