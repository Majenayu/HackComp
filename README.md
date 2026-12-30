# Company Search · FileSure AI Builder project

A search page over 600 sample Indian companies. It finds the right company
even when the name is misspelt, a former name is used, or only part of the
company number (CIN) is known.

## Run it

No build step, no dependencies. Locally (Node 18+):

```cmd
npx --yes serve . -l 3005
```

Then open http://localhost:3005.

Tests:

```cmd
node tests/search.test.mjs
node tests/accuracy.mjs
```

`search.test.mjs` is the pass/fail unit suite. `accuracy.mjs` is a report: for
every one of the 600 rows it runs the kinds of queries real users type and
prints where the intended company ranks.

## Deploy

Static files only. Publish the folder root on GitHub Pages, Netlify, Vercel,
or Render **Static Site** (build command empty, publish directory `.`).
A Render Web Service is not needed.

## Files

- `search.js`: pure search engine, no DOM. Unit-tested.
- `app.js`: UI only. Loads `companies.csv`, renders results 10 per page with
  numbered pages, colour-coded status tabs and state filter with live counts,
  empty states, detail dialog, shareable URL (`?q=&state=&status=&sort=&page=`).
- `index.html`, `styles.css`, `favicon.svg`: the page.
- `companies.csv`: the provided dataset, unchanged.
- `tests/`: unit tests and accuracy report.

## Data analysis (companies.csv)

Checked every field of all 600 rows before designing the search:

| Field | Finding |
|---|---|
| `company_number` | 600 unique, all valid 21-char CIN format `U` + 5-digit industry code + state code + year + `PTC`/`PLC` + 6-digit serial. All unlisted (`U`). |
| CIN vs other fields | State code matches `state` in 600/600; CIN year matches `incorporated` year in 600/600; `PLC` ⇔ name ends "Limited" (not "Private Limited") in 600/600. |
| `name` | Only 424 unique names: **132 names are shared by 2–5 companies (308 rows)**, 26 of those groups even share a state. Near-twins are a core case. |
| `old_name` | 90 rows have one. **30 former names are the current name of a different company.** Some use "Pvt Ltd" while current names use "Private Limited". |
| `state` | 10 states, 45–70 companies each. |
| `status` | 4 values: Active 339, Amalgamated 91, Strike Off 85, Under Liquidation 85. |
| `incorporated` | All valid ISO dates, 1985-01-05 to 2024-12-17, none in the future. |
| `paid_up_capital_inr` | All whole numbers, ₹2,00,000 to ₹4,99,00,000. No zero, negative, or blank values. |
| File | UTF-8, no BOM, LF line endings, no quoted fields, no blank required fields. |

How the findings shaped the product:
- Shared names: every row shows CIN, state, date and capital; a note says
  "5 companies share this name"; the detail dialog lists the other companies
  with the same name.
- Former names that clash with current names: the detail dialog shows
  "Former name of another company" so a CA doesn't pick the wrong one.
- CIN structure: the detail dialog decodes the company type and listing from
  the CIN. A full CIN with 1–2 wrong characters still matches.

## Search accuracy (tests/accuracy.mjs, all 600 rows)

| Query type | Intended company in top 5 | Top 10 |
|---|---|---|
| Exact name | 100% | 100% |
| Name without "Private Limited" | 99.0% | 100% |
| One typo in the name | 99.0% | 100% |
| One typo, short name | 99.0% | 100% |
| Exact former name | 100% | 100% |
| Former name with a typo | 95.6% | 100% |
| Full / lowercase / partial / serial-only CIN | 100% | 100% |
| CIN with one wrong digit | 100% | 100% |
| Random gibberish (200 queries) | 0 false matches | |

Top-1 is lower for names (67% exact) because up to 5 companies have the
identical name; ranking can't pick between them, so all are shown together
with the details that tell them apart.

Speed: about 3–10 ms per search on a laptop, including 120-character input.

## How ranking works

Strongest first: exact CIN → CIN prefix → CIN substring → CIN within 2
characters → exact name/former name → prefix → substring → word-by-word
match with Damerau–Levenshtein typo tolerance (swapped letters cost 1) →
trigram similarity. Filler words ("Private", "Limited", "India", and
misspellings of them) are ignored for word matching; "Pvt Ltd" is understood.
Every result carries a plain reason ("Close spelling match (name)",
"Company number, 1 character different") shown under the row.

## Decisions

- **Static site, no backend.** 600 rows search in milliseconds in the
  browser; a server would add cost and failure points for no benefit.
  `search.js` has no DOM code, so it could move behind an API unchanged.
- **Own ranking instead of a fuzzy library.** Every result is explainable
  (the reason line) and every rule is unit-tested.
- **Show near-twins, don't hide them.** The data has 132 shared names, so the
  UI is built to tell them apart rather than guess one.
- **Design.** Plain registry-style layout modelled on public company search
  services (UK Companies House / GOV.UK Design System) and GitHub Primer:
  white surfaces, 1px borders, labelled fields, one brand colour, motion
  limited to hover, dialog fade and the loading skeleton. Honours
  "reduce motion".

## AI use

Built with AI assistance, as the brief expects. Full unedited AI chats are in
`ai-chats/` and linked in the submission.
