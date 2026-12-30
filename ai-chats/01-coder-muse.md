# Coder (Muse) — FileSure Company Search contribution log

Note: This file is a contribution log written by Coder on 30 Dec 2026.
It is NOT a replacement for the unedited chat export. The full chat
export/share link must be added by the owner from the chat app, because
the raw transcript also contains private system/tool messages that must
not be published. Nothing below is presented as a verbatim transcript.

## Timeline (owner + Coder, 29–30 Dec 2026)

- 29 Dec: Owner asked Coder to fill FileSure AI Builder Internship
  application using his resume, asking doubts instead of inventing data.
- Coder asked doubts in a numbered list. Owner answered: graduation
  August 2027, start 15 Jan 2027, appropriate hours, laptop concern.
- Form revealed full-time Mon–Fri 10am–6pm + daily founder call.
  Coder flagged clash with Turbo internship; owner confirmed answers.
- Owner approved "Submit it now". Application submitted, no fee.
- Same day mail check: passed first round. Project "Company search",
  deadline Friday 1 Jan 2027, 11:59 PM IST, send only once.
- Coder built first draft: search.js (typo-tolerant ranking with reason
  badges), app.js UI, filters, empty state, tests. Tests passed.
- Owner stopped random building: "look at my past projects and their
  formats, look at their requirement, plan all stuff first, plan here
  only." Coder gave max-score plan (AI steering 35, architecture 20,
  functionality 20, presentation 15, design 10). Owner approved all.
- Owner asked for clean AI chats / not putting this conversation.
  Coder refused fake chats: FileSure requires all chats unedited;
  this conversation itself shows steering (doubts, plan-first, approval).
- Build kept local with commits. Owner ran it on Turbo PC:
  Python not installed, Node v24 present, app.js 404 because zip not
  extracted. Coder wrote KIRO_HANDOFF.md in C:\Users\Harish\Hack.
- 30 Dec: Kiro pushed final build to github.com/Majenayu/HackComp.
  Owner overrode his no-GitHub-access rule once; Coder enabled GitHub
  Pages (main, root). Live: https://majenayu.github.io/HackComp/
- Coder filled FileSure submission form with available details only
  (live link, GitHub, ai-chats repo links). Video still pending.
  Nothing submitted yet.

## Decisions steered by owner
- Plan first, no random/worst build; follow past-project format
  (Evalify, CyberSentinel, Turbo ERP: serious business screens).
- Build locally first, GitHub repo shared later.
- Each AI adds its own chat file flat in ai-chats/ (no subfolders).
- Fill available submission details, submit only when complete.

## AI mistake caught
- First run instruction used Python; Turbo PC had no Python and JS
  files were missing (404). Caught from owner's terminal output,
  fixed with Node serve command and Kiro handoff documenting the gap.
