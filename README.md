# STA field app, phase 0 prototype (v1, 17 Dec 2026)

Installable web app (PWA). Made-up data only. Nothing is sent to ITOMIC or Outlook.

Files: index.html, styles.css, app.js (screens and logic), data.js (made-up calendar, learners, sample transcripts), manifest.webmanifest + sw.js (install and offline shell), icons/.

Flow tested in headless Chrome (17 Dec 2026, no errors): My day > learner card > consent > record (sample transcript) > concern flags + TSV fields > confirm > simulated ITOMIC record > Sent records. Lead/cold call flow the same.

Not yet tested: live microphone speech-to-text on the STA Android phone (needs HTTPS hosting).

Branding: HITO design system, internal mode (greyscale, Aptos, square corners). No logo file is in the design system yet, so none is shown.

Known limits: concern flags and field drafting are keyword rules standing in for the AI step. ITOMIC field names are placeholders until the TSV and lead schemas are confirmed.
