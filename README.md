# STA field app, phase 0 prototype (v1, 17 Dec 2026)

Installable web app (PWA). Made-up data only. Nothing is sent to ITOMIC or Outlook.

Files: index.html, styles.css, app.js (screens and logic), data.js (made-up calendar, learners, sample transcripts), manifest.webmanifest + sw.js (install and offline shell), icons/.

Flow tested in headless Chrome (17 Dec 2026, no errors): My day > learner card > consent > record (sample transcript) > concern flags + TSV fields > confirm > simulated ITOMIC record > Sent records. Lead/cold call flow the same.

Not yet tested: live microphone speech-to-text on the STA Android phone (needs HTTPS hosting).

Branding: HITO design system, internal mode (greyscale, Aptos, square corners). No logo file is in the design system yet, so none is shown.

v2 (18 Dec 2026 NZ): TSV write-up now follows the live "TSV write up" Copilot Studio agent. Visit details (location, visit date and time, next visit date) as their own fields, then exactly three ITOMIC fields with character counts against the 4,000 limit: POST VISIT OUTCOME (unit checklist with status tags), REVIEW OF PREVIOUS THREE MONTHS (IN SALON, TRAINING), PLAN FOR THE COMING THREE MONTH PERIOD (TRAINING PLAN plus the template practical assessment paragraph). Sensitive employment matters go to a separate staff note for the ITOMIC Notes section, reworded wording is listed in a language note, and gaps are listed under "To strengthen this draft" rather than printed in the fields. Each field has a copy button.

Learner screen follows the live "TSV Brief" agent: Learner (name, notes, finals cohort), Programme (status, units and credits remaining, Prepare for Finals and over-duration flags, last completed unit, next workshop), Tracker, Last TSV notes, Recent notes. Email and employer are never shown. The simulated record uses the Dataverse table oa_trainingsitevisit and columns oa_quarterlyprogress, oas_postvisitoutcome2, oas_previous3mthperiodreview, oas_planofthecoming3monthperiod2 (from the agent's instructions); location and next visit date columns are TBC. The STA picks the quarterly progress rating.

Known limits: drafting is keyword rules standing in for the AI step, so live speech gives rougher drafts than the samples. Unit numbers and titles are made up (99xxx). ITOMIC table and column names are still TBC. Lead fields are placeholders until the ITOMIC lead form is confirmed. Interface look is unchanged pending Craig's layout decision.

## v3 styling (18 December 2026)
- Warm neutral theme with rounder corners. Dark theme follows the phone's light or dark setting.
- Font: Nunito Sans, self-hosted in `fonts/` (SIL Open Font Licence, see `fonts/OFL.txt`) so it works offline.
- App icon: the HITO arc only, black on white. This is a new lock-up and needs Marketing's OK before any wider release.
- Flow is record, check the draft, Post to ITOMIC. No raw record data is shown to the STA. The post updates the scheduled visit and leaves it Scheduled: the STA checks it and marks it Completed in ITOMIC, which starts the flow to TEC (Craig, 18 December 2026: the final check is not automated).
- My day shows a Join in Teams button on Outlook meetings that have a Teams meeting ID. In the prototype it shows a message; the live version would open the meeting's Teams join link from Outlook, which opens the Teams app.

## v4 AI drafting (18 December 2026)
- TSV drafts come from HITO's Copilot Studio "TSV Write-up" agent once it is connected (see SETUP-AI.md). The STA signs in with their HITO Microsoft account. No secrets or HITO IDs are in this repository.
- The agent's reply is split into visit details, the three ITOMIC fields, staff note, language note and the strengthen list (agent-parse.js, tests in test/parse.test.js: `node --test test/parse.test.js`).
- The STA can answer the strengthen questions in the app and the agent redrafts.
- Fallback: the keyword-rule draft, with a notice saying why, when the agent is not set up, the STA is signed out, offline, or the agent fails.
- Vendored libraries in vendor/ (MSAL Browser 5.31.2, Copilot Studio client 1.10.2, MIT).
- Not yet tested against the live agent: needs the app registration and agent details from HITO.
