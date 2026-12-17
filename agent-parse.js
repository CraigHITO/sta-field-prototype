/* Reads the TSV Write-up agent's reply (plain text or Markdown) into the app's draft shape.
   Pure functions, no network. Used in the browser (window.TSVParse) and by test/parse.test.js. */
(function (root) {
  "use strict";

  const SECTIONS = [
    { key: "outcome", title: "POST VISIT OUTCOME", re: /^POST VISIT OUTCOME\b/i },
    { key: "review", title: "REVIEW OF PREVIOUS THREE MONTHS", re: /^REVIEW OF (THE )?PREVIOUS (THREE|3) MONTHS?\b/i },
    { key: "plan", title: "PLAN FOR THE COMING THREE MONTH PERIOD", re: /^PLAN FOR THE COMING (THREE|3) MONTH PERIOD\b/i }
  ];
  const OTHER = [
    { key: "visit", re: /^VISIT DETAILS\b/i },
    { key: "staff", re: /^STAFF NOTE\b/i },
    { key: "language", re: /^LANGUAGE NOTE\b/i },
    { key: "strengthen", re: /^(TO STRENGTHEN|STRENGTHEN|WHAT WOULD (MOST )?STRENGTHEN|TO MAKE THIS STRONGER)\b/i }
  ];

  // Strip Markdown decoration so headings can be recognised however the agent formats them.
  function bare(line) {
    return line.replace(/^\s*#{1,6}\s*/, "").replace(/\*\*|__/g, "").replace(/^\s*\d+\.\s+(?=[A-Z]{4})/, "").replace(/^[\s>*_`]+|[\s*_`:]+$/g, "").trim();
  }
  function tidy(line) {
    return line.replace(/\*\*|__/g, "").replace(/^(\s*)[*•]\s+/, "$1- ").replace(/\s+$/, "");
  }
  const isDivider = (l) => /^\s*([-_=*]\s*){3,}$/.test(l);

  function headingOf(line) {
    const b = bare(line);
    if (!b || b.length > 120) return null;
    for (const s of SECTIONS) if (s.re.test(b)) return s.key;
    for (const s of OTHER) if (s.re.test(b)) return s.key;
    return null;
  }

  function split(text) {
    const blocks = { pre: [] };
    let cur = "pre";
    String(text || "").replace(/\r/g, "").split("\n").forEach((line) => {
      const h = headingOf(line);
      if (h) {
        cur = h; blocks[cur] = blocks[cur] || [];
        // Keep any text after the heading on the same line (for example "STAFF NOTE - NOT FOR THE TSV. For the ITOMIC Notes section").
        return;
      }
      if (isDivider(line)) return;
      (blocks[cur] = blocks[cur] || []).push(tidy(line));
    });
    Object.keys(blocks).forEach((k) => {
      const l = blocks[k];
      while (l.length && !l[0].trim()) l.shift();
      while (l.length && !l[l.length - 1].trim()) l.pop();
    });
    return blocks;
  }

  // A trailing numbered list in the PLAN block (no heading) is the strengthen list.
  function pullTrailingList(lines) {
    let i = lines.length;
    while (i > 0 && (/^\s*\d+[.)]\s+/.test(lines[i - 1]) || !lines[i - 1].trim())) i--;
    if (i === lines.length) return [];
    // Only treat it as a gap list if an intro line asks about strengthening or confirming.
    const intro = i > 0 ? lines[i - 1] : "";
    if (!/strengthen|would help|to confirm|gaps?|could you|questions?/i.test(intro)) return [];
    const list = lines.splice(i - 1);
    return list.slice(1).filter((l) => /^\s*\d+[.)]\s+/.test(l));
  }

  function numbered(lines) {
    return (lines || []).filter((l) => /^\s*(\d+[.)]|-)\s+/.test(l)).map((l) => l.replace(/^\s*(\d+[.)]|-)\s+/, "").trim()).filter(Boolean);
  }

  function visitFields(lines) {
    const out = {};
    (lines || []).forEach((l) => {
      const m = l.replace(/^\s*-\s*/, "").match(/^([^:]{3,60}):\s*(.+)$/);
      if (!m) return;
      const k = m[1].toLowerCase(), v = m[2].trim();
      if (/next/.test(k)) out.next = v;
      else if (/location|where|salon/.test(k)) out.location = v;
      else if (/date|time|visit/.test(k)) out.when = v;
    });
    return out;
  }

  function languageItems(lines) {
    return (lines || []).map((l) => l.replace(/^\s*(-|\d+[.)])\s*/, "")).map((l) => {
      const m = l.split(/\s*(?:->|→|=>)\s*/);
      if (m.length < 2) return null;
      const q = (s) => s.trim().replace(/^["'“‘]+|["'”’]+$/g, "");
      return { from: q(m[0]), to: q(m.slice(1).join(" -> ")) };
    }).filter(Boolean);
  }

  function parseAgentReply(text) {
    const b = split(text);
    const sections = SECTIONS.filter((s) => b[s.key]).map((s) => ({ key: s.key, title: s.title, text: b[s.key].join("\n") }));
    let strengthen = numbered(b.strengthen);
    if (!b.strengthen) {
      const last = sections[sections.length - 1];
      if (last) {
        const lines = last.text.split("\n"); const got = pullTrailingList(lines);
        if (got.length) { strengthen = got.map((l) => l.replace(/^\s*\d+[.)]\s+/, "").trim()); last.text = lines.join("\n").replace(/\s+$/, ""); }
      }
    }
    return {
      found: sections.map((s) => s.key),
      sections,
      visit: visitFields(b.visit),
      staffNote: b.staff ? b.staff.join("\n").replace(/^[\s.]*(For the ITOMIC Notes section and your follow-up\.?)\s*/i, "").trim() : "",
      language: languageItems(b.language),
      strengthen: strengthen.slice(0, 8)
    };
  }

  const api = { parseAgentReply, SECTIONS };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.TSVParse = api;
})(typeof self !== "undefined" ? self : this);
