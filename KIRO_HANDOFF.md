# FileSure Company Search — Kiro Handoff

Owner: P G Ayush Rai. Deadline: **Friday 1 Jan 2027, 11:59 PM IST**.
Submit only once. Do not submit anything without owner's final approval.

## What this is
FileSure AI Builder Internship take-home project: "Company search".
Build a web search page over 600 made-up Indian companies
(`companies.csv`: company_number, name, old_name, state, incorporated,
status, paid_up_capital_inr) that finds the right company even when people
do not type the registered name exactly. Design as if going live on
filesure.in tomorrow for CAs, lawyers and business owners.

It is a **web app page only**. Not an APK, not a package, not a mobile app.

## Requirements (must all work)
1. Find companies by name, old name, or company number (CIN), even with a
   spelling mistake (fuzzy / typo-tolerant search).
2. Show enough detail to tell two similar companies apart
   (CIN, state, status, incorporation date, paid-up capital).
3. Filter by state and status.
4. Clear empty state when nothing matches, with what to try next
   ("did you mean" suggestions).
5. Put the page online on a free host (GitHub Pages / Vercel / Netlify).
   Live link must open for anyone without signing in. Not localhost.

## Judging (100 marks) — build for this, nothing random
- AI steering: 35 — all AI chats submitted unedited; show prompting,
  checking, steering. Never create fake/cleaned chats.
- System architecture: 20 — clean separation, explainable decisions.
- Functionality: 20 — they test misspelt names, old names, near-twins.
- Presentation: 15 — 5-minute video, screen + face + voice, no script.
- Design: 10 — first-time user, no instructions; phone and laptop;
  empty, wrong and very long input handling.
- If shortlisted: 30-minute live call, add a small feature live with AI
  tools while they watch prompting, checking and explaining. Keep code
  simple enough for the owner to explain every part in simple words.

## Current state (29 Dec 2026)
Project folder on this PC: `C:\Users\Harish\Hack\filesure-company-search`
Zip with complete project: `C:\Users\Harish\Hack\filesure-company-search.zip`

IMPORTANT — current breakage: `app.js` returns 404 on this PC because the
zip was not extracted over the folder yet (the previous AI could not write
`.js` files directly to this PC). Fix first:
1. Extract `filesure-company-search.zip` into `C:\Users\Harish\Hack`,
   replace existing files.
2. Confirm these files exist in the folder: `index.html`, `styles.css`,
   `app.js`, `search.js`, `companies.csv`, `README.md`,
   `tests/search.test.mjs`, `ai-chats/README.md`, `KIRO_HANDOFF.md`.

Already built and tested before handoff:
- `search.js` — pure search engine, no DOM: exact CIN → partial CIN →
  exact name/old name → prefix → substring → token match with
  Damerau–Levenshtein typo tolerance (transposed letters cost 1) →
  trigram similarity. Ignores stop-words ("Private Limited"), understands
  "Pvt Ltd". Every result carries a human reason ("Matched old name",
  "Close spelling match") shown as a badge in the UI.
- `app.js` — UI only: loads `companies.csv`, renders result cards,
  state/status filters, sorting, empty state with suggestions, detail
  dialog, shareable URL state (`?q=...&state=...`), Indian capital format
  (₹1.42 Cr / ₹47.40 L / ₹50K).
- `tests/search.test.mjs` — covers exact name, misspelling, swapped
  letters, old name, old name with typo, exact/partial/lowercase CIN,
  near-twin companies, filters, gibberish, very long input, abbreviations.
  All tests passed: `node tests/search.test.mjs`
- Local git history exists in the original workspace copy (3 commits:
  search engine+tests, search page, docs). Owner will share the GitHub
  repo later; push there only after he shares it. Never ask for GitHub
  access/token; owner does GitHub actions himself.

## Run it (this PC has Node v24, no Python)
```cmd
cd C:\Users\Harish\Hack\filesure-company-search
npx --yes serve . -l 8000
```
Open the Local address it prints (port 8000 may be busy; use printed port).
Do NOT use `python -m http.server` here — Python is not installed.

Smoke tests in browser:
- `Kaveriya Tradng` → Kaveriya Trading results, spelling-match reason
- `Everline Foods` → Quillon Agro, "Matched old name"
- `U77625KA` → partial CIN match
- `Manthan Logistics` → several same-name companies, distinct CIN/state
- Gibberish → clear empty state with suggestions, no crash
- State + status filters together; mobile width layout

## Design direction (owner's past-work format)
Owner's projects: Evalify (real users, clean dashboard), CyberSentinel
(React/Node/TypeScript, search + data), Turbo ERP (serious business
screens, filters, status, tests). Follow that: serious FileSure-style
business page — clean white/navy, professional rows, CIN/state/status/
date/capital visible. No random colors, no game style, no decoration
that does not help search.

## Architecture decisions (keep, and be able to explain)
- Static site, no backend: 600 rows search instantly in the browser;
  a backend adds cost/failure with no benefit at this scale. `search.js`
  could move behind an API unchanged at larger scale.
- Custom ranking over a fuzzy-search library: every result is explainable
  (reason badge) and unit-tested; owner can defend each scoring step.
- Near-twins shown, not hidden: identical names all appear, distinguished
  by CIN, state, incorporation date, status, capital.

## Submission checklist (all four required, links tested on Send)
1. Live page link — public, no sign-in, not a file, not localhost.
2. GitHub repository link — public, all code pushed.
3. AI chats — share links (one per line, up to 10, via Share button, not
   browser-bar URL) AND each chat saved as Markdown in `ai-chats/` folder
   in the repo, unedited. Unreadable chat = not sent = not reviewed.
4. Video link — YouTube unlisted / Loom / Google Drive, anyone with link,
   about 5 minutes (10 max), screen + face + voice, no script reading:
   demo as a customer; trace one input → result and failure handling;
   decisions made/rejected; how AI was steered; one real example of AI
   being wrong and how it was noticed/fixed.
5. Optional note (600 chars max) + two required checkboxes.
6. Full link check in a private/incognito window before sending.
   Submission can be sent only once.

## Rules for Kiro
- Work only inside `C:\Users\Harish\Hack\filesure-company-search`.
- Do not break other projects/ports on this PC. Port 8000 may be busy;
  use the port the server prints.
- Write/run tests before calling anything done. Report proof: test output,
  exact page checked, each control tested. Never say "done/all" for
  unchecked items.
- Keep every button/control working; fix function without replacing the
  approved design.
- Match commands to the shell shown (this PC: cmd, backslash paths,
  one command per line).
- No fake AI chats, no edited chat exports, no invented facts about the
  owner. Owner details: P G Ayush Rai, AI/ML intern at Turbo, builder of
  Evalify (700 students, 16 mentors), VVCE B.E. CSE (AI & ML) 2027.
- Ask owner before: GitHub push, deployment account changes, final
  submission, anything with payment/signup.
