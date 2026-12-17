/* STA field app, phase 0 clickable prototype.
   Made-up data only. Nothing is sent to ITOMIC or Outlook: "send" is simulated and kept on this phone only. */

(function () {
  "use strict";

  const $app = document.getElementById("app");
  const $tabs = document.getElementById("tabs");
  const STORE_KEY = "sta-proto-records-v1";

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
              <div class="sub">${esc(L.employer)}</div>
              <div class="sub">${esc(e.location)}</div>${flag}</div>
            <div class="chev">&rsaquo;</div></button>`;
      }
      return `${travel}<div class="event outlook">
          <div class="time">${e.start}<br><span>${e.end}</span></div>
          <div class="body"><div class="src">Outlook</div><div class="title">${esc(e.title)}</div>
          <div class="sub">${esc(e.location)}</div></div></div>`;
    }).join("");
    $app.innerHTML = `
      <header class="hdr"><div class="hdr-sub">My day</div><h1>${todayLabel()}</h1>
        <div class="hdr-sub">${esc(SAMPLE.sta.name)} &middot; ${esc(SAMPLE.sta.region)}</div></header>
      <div class="legend"><span class="dot itomic"></span>ITOMIC visit <span class="dot outlook"></span>Outlook</div>
      <section class="list">${rows}</section>`;
    $app.querySelectorAll("[data-ev]").forEach((b) => b.onclick = () => {
      const ev = SAMPLE.events.find((x) => x.id === b.dataset.ev);
      state.eventId = ev.id; go("#learner/" + ev.learnerId);
    });
  }

  // ---------- Learner card ----------
  function viewLearner(id) {
    setTab("day");
    const L = SAMPLE.learners[id];
    if (!L) return go("#day");
    state.learnerId = id; state.mode = "TSV";
    const pct = Math.round((L.unitsDone / L.unitsTotal) * 100);
    $app.innerHTML = `
      <header class="hdr"><button class="back" data-back="#day">&lsaquo; My day</button>
        <h1>${esc(L.name)}</h1><div class="hdr-sub">${esc(L.programme)}</div></header>
      <section class="card">
        <div class="row"><span>Employer</span><b>${esc(L.employer)}</b></div>
        <div class="row"><span>Contact</span><b>${esc(L.employerContact)}</b></div>
        <div class="row"><span>Started</span><b>${esc(L.started)}</b></div>
      </section>
      <section class="card"><h2>Progress</h2>
        <div class="bar"><div style="width:${pct}%"></div></div>
        <div class="muted">${L.unitsDone} of ${L.unitsTotal} units complete</div>
        <h3>Units due</h3><ul>${L.unitsDue.map((u) => `<li>${esc(u)}</li>`).join("")}</ul></section>
      <section class="card"><h2>Last visit, ${esc(L.lastVisit.date)}</h2><p>${esc(L.lastVisit.notes)}</p></section>
      <section class="card"><h2>Open concerns</h2>${L.concerns.length ? `<ul>${L.concerns.map((c) => `<li class="warn-text">${esc(c)}</li>`).join("")}</ul>` : `<p class="muted">None</p>`}</section>
      <section class="card consent"><h2>Before recording</h2>
        <label><input type="checkbox" id="c1"> Learner has agreed to this visit being recorded</label>
        <label><input type="checkbox" id="c2"> Employer representative present has agreed (if joining)</label></section>
      <div class="actions"><button class="btn primary" id="start" disabled>Start TSV recording</button></div>`;
    const c1 = document.getElementById("c1"), c2 = document.getElementById("c2"), start = document.getElementById("start");
    const upd = () => { start.disabled = !c1.checked; };
    c1.onchange = upd; c2.onchange = upd;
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

  function resetCapture() { state.transcript = ""; state.seconds = 0; state.flags = []; state.draft = null; state.typed = false; finalText = ""; }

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
      state.transcript = finalText = SAMPLE.sampleTranscripts[isLead ? "LEAD" : "TSV"];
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

  function draftTSV(t) {
    const ss = sentences(t);
    const L = SAMPLE.learners[state.learnerId];
    const ev = SAMPLE.events.find((e) => e.id === state.eventId);
    const units = Array.from(new Set((t.match(/unit \d+/gi) || []).map((u) => u.replace(/^u/, "U"))));
    const done = units.filter((u) => new RegExp(u + "[^.]*?(finished|complete|passed|signed off)|(finished|completed|passed)[^.]*?" + u, "i").test(t));
    const weeks = (t.match(/(?:in|every) (\w+) weeks?/i) || [])[1];
    const numWords = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, eight: 8 };
    const w = weeks ? (numWords[weeks.toLowerCase()] || parseInt(weeks, 10) || 6) : 6;
    return {
      fields: [
        ["Learner", L.name, false],
        ["Employer", L.employer, false],
        ["Visit date", nzDate(new Date()), false],
        ["Visit type", "Training Support Visit (TSV)", false],
        ["Start time", ev ? ev.start : "", false],
        ["Duration (min)", String(Math.max(1, Math.round(state.seconds / 60))), true],
        ["Progress since last visit", pick(ss, /\b(unit|finish|complet|assess|practis|progress)/i).join(" "), true],
        ["Units completed this period", done.join(", ") || "None stated", true],
        ["Plan to next visit", pick(ss, /\b(next|agreed|plan|goal|will|a week|per week)\b/i).filter((s) => !/copy of this report/i.test(s)).join(" "), true],
        ["Learner wellbeing", pick(ss, FLAG_RULES[0].re).join(" ") || "No concerns raised", true],
        ["Employer comments", pick(ss, /\b(manager|employer|owner|boss|shop|salon)\b/i).filter((s) => !/copy of this report/i.test(s)).join(" "), true],
        ["Next visit due", nzDate(addDays(w * 7)), true],
        ["Recording consent", "Learner agreed before recording", false]
      ]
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
  function viewReview() {
    const isLead = state.mode === "LEAD";
    if (!state.transcript) return go(isLead ? "#lead" : "#day");
    setTab(isLead ? "lead" : "day");
    if (!state.draft) {
      state.draft = isLead ? draftLead(state.transcript) : draftTSV(state.transcript);
      state.flags = isLead ? [] : buildFlags(sentences(state.transcript));
    }
    const flagsHtml = isLead ? "" : `<section class="card"><h2>Concerns flagged (${state.flags.length})</h2>
        ${state.flags.length ? state.flags.map((f, i) => `<div class="flag ${f.keep ? "" : "off"}">
          <div class="flag-top"><b>${esc(f.cat)}</b>
          <label class="small"><input type="checkbox" data-flag="${i}" ${f.keep ? "checked" : ""}> Keep</label></div>
          <div class="quote">&ldquo;${esc(f.quote)}&rdquo;</div></div>`).join("") : `<p class="muted">No concerns found. Check the transcript before confirming.</p>`}
        <p class="muted small">Flags are suggestions. Untick any that are wrong. Kept flags go into the TSV as concerns.</p></section>`;
    $app.innerHTML = `
      <header class="hdr"><button class="back" data-back="#record">&lsaquo; Transcript</button>
        <h1>Check ${isLead ? "lead" : "TSV"} notes</h1><div class="hdr-sub">Drafted from the transcript. Edit anything that is wrong.</div></header>
      ${flagsHtml}
      <section class="card"><h2>${isLead ? "ITOMIC lead" : "ITOMIC TSV"} fields</h2>
        ${state.draft.fields.map((f, i) => `<label class="field"><span>${esc(f[0])}</span>
          ${f[2] ? `<textarea data-field="${i}" rows="${Math.min(8, Math.max(1, Math.ceil(String(f[1]).length / 34)))}">${esc(f[1])}</textarea>` : `<div class="fixed">${esc(f[1])}</div>`}</label>`).join("")}
        <p class="muted small">Field list is a placeholder until the ITOMIC ${isLead ? "lead" : "TSV"} schema is confirmed.</p></section>
      <div class="actions"><button class="btn primary" id="confirm">Confirm and send to ITOMIC</button>
        <p class="muted small center">Prototype: nothing is sent. You will see the record that would be loaded.</p></div>`;
    bindBack();
    $app.querySelectorAll("[data-flag]").forEach((c) => c.onchange = () => { state.flags[+c.dataset.flag].keep = c.checked; c.closest(".flag").classList.toggle("off", !c.checked); });
    $app.querySelectorAll("[data-field]").forEach((t) => t.oninput = () => { state.draft.fields[+t.dataset.field][1] = t.value; });
    document.getElementById("confirm").onclick = confirmSend;
  }

  function confirmSend() {
    const isLead = state.mode === "LEAD";
    const rec = {
      entity: isLead ? "lead (placeholder name)" : "tsv (placeholder name)",
      simulated: true,
      createdOn: new Date().toISOString(),
      createdBy: SAMPLE.sta.name,
      fields: Object.fromEntries(state.draft.fields.map((f) => [f[0], f[1]]))
    };
    if (!isLead) {
      rec.learnerId = state.learnerId;
      rec.concerns = state.flags.filter((f) => f.keep).map((f) => ({ category: f.cat, evidence: f.quote }));
      rec.employerCopy = "ITOMIC sends the employer a copy after processing";
    }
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
    $app.innerHTML = `
      <header class="hdr ok"><h1>Ready for ITOMIC</h1><div class="hdr-sub">Simulated. Nothing has been sent.</div></header>
      <section class="card"><h2>Record that would be loaded</h2>
        <pre>${esc(JSON.stringify(r, null, 2))}</pre></section>
      <div class="actions"><button class="btn primary" id="home">${isLead ? "New lead" : "Back to My day"}</button></div>`;
    document.getElementById("home").onclick = () => { resetCapture(); go(isLead ? "#lead" : "#day"); };
  }

  // ---------- Sent records ----------
  function viewRecords() {
    setTab("records");
    const all = loadRecords();
    $app.innerHTML = `
      <header class="hdr"><div class="hdr-sub">Sent records</div><h1>On this phone</h1>
        <div class="hdr-sub">Simulated sends, kept on this phone only</div></header>
      <section class="list">${all.length ? all.map((r, i) => `<details class="card rec"><summary>
          <b>${/^lead/.test(r.entity) ? esc(r.fields["Lead type"]) + ": " + esc(r.fields["Business name"] || "(no name)") : "TSV: " + esc(r.fields.Learner)}</b>
          <span class="muted small">${new Date(r.createdOn).toLocaleString("en-NZ")}${r.concerns && r.concerns.length ? " &middot; " + r.concerns.length + " concern(s)" : ""}</span></summary>
          <pre>${esc(JSON.stringify(r, null, 2))}</pre></details>`).join("") : `<p class="muted center pad">No records yet.</p>`}</section>
      ${all.length ? `<div class="actions"><button class="btn" id="clear">Clear demo records</button></div>` : ""}`;
    const c = document.getElementById("clear");
    if (c) c.onclick = () => { if (confirm("Clear all demo records on this phone?")) { saveRecords([]); viewRecords(); } };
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
      default: return viewDay();
    }
  }

  $tabs.querySelectorAll("button").forEach((b) => b.onclick = () => go("#" + b.dataset.tab));
  window.addEventListener("hashchange", route);
  route();

  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
})();
