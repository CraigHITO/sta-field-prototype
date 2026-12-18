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

## v4 phone-only drafting for user testing (18 December 2026)
Decision (Craig, 18 December 2026): test with STAs using phone-only drafting (no AI) to understand the need; plan AI drafting in HITO's Azure if STAs engage with it.
- Drafting rules moved to `rules.js` and tested (`node --test test/rules.test.js`, made-up transcripts including run-on speech with no full stops).
- Copes with loose speech: filler words removed, spoken unit numbers joined ("nine nine zero two one", "99 021"), run-on speech split at cue words, two units in one breath split apart, "Pat said ..." starts a new point.
- Spoken cue words steer the draft and stick until the next cue: "In salon", "Training", "Plan", "Next visit", "Staff note". A tip on the record screen tells the STA this.
- Next visit understood as "in six weeks", "in a fortnight", "Thursday", "14th of January at 2".
- Judgement words with no safe rewording are kept out of the fields and listed to check. Anything the rules cannot place is shown under "Not placed", never dropped.
- No recording: "Type the write-up instead" on the learner card (for when the STA prefers not to record or there is no consent). Opens the same check and post screen with the three ITOMIC fields laid out and the learner's units listed; the STA adds statuses and bullets. Empty bullets are tidied before posting, and the STA is warned if a field has nothing written.
- Next visit date is date only (Craig, 18 December 2026).

## Parked: AI drafting in HITO's Azure
Built and kept in the repo, switched off and hidden (open the app with `?ai=1` to see its settings). Format rules in `api/src/prompt.js`, Azure Function in `api/`, app side in `ai.js`, setup in SETUP-AI.md. Not tested against a real model.
