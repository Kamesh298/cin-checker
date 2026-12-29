# CIN Checker

A single web page that checks an Indian company's **CIN** (Corporate Identification
Number) and explains, in plain language, what each part means.

Paste a CIN like `L17110MH1973PLC019786` and you get:

- a clear verdict — valid format, or exactly which parts are wrong and why
- a breakdown of all six blocks: listing status, industry (NIC) code, state,
  year of incorporation, company type, registration number
- helpful handling of messy pasting (lowercase, stray spaces), empty/short/long
  input, and other identifiers people confuse with a CIN — an **LLPIN**
  (`AAA-1234`) is recognised as an LLP's number, not called invalid; PAN and
  GSTIN shapes are recognised too

Everything runs in the browser. No backend, no database, no data leaves the page.

## Run it

Any static host works (GitHub Pages, Netlify, …). Locally:

```sh
npm start          # serves on http://localhost:8000
npm test           # runs the validation tests (Node's built-in test runner)
```

No dependencies and no build step.

## How it's put together

| File | Job |
| --- | --- |
| `index.html` | Page structure and the "how to read a CIN" explainer |
| `styles.css` | All styling; responsive, visible focus states, verdicts never rely on colour alone (icon + words) |
| `src/cin.js` | Pure validation logic — no DOM access, so it runs identically in the browser and in tests |
| `src/app.js` | UI layer only: reads input, calls `checkCin()`, renders the result |
| `tests/cin.test.mjs` | 13 tests covering valid/messy/LLPIN/PAN/GSTIN/bad-code/future-year cases |

Keeping the rules in one pure module is the main architecture decision: the page
is a thin shell over `checkCin()`, so every rule can be tested without a browser,
and the same logic could be reused behind an API later.

## Decisions worth knowing

- **Format check, honestly labelled.** A well-formed CIN does not prove a company
  exists or is active. The page says so in the verdict itself, and points to MCA
  master data for the live record. Pretending otherwise would be the easiest way
  to mislead a customer.
- **All problems at once, in plain words.** Instead of failing on the first error,
  the checker reports every part that doesn't check out ("“XX” is not a state code
  used in CINs…"), because someone fixing a mistyped CIN wants the full list.
  The one exception is wrong length: with ≠21 characters the blocks don't line up,
  so a breakdown would mislead — length is reported alone.
- **State and company-type codes are table-driven**, including legacy spellings
  still seen on older CINs (e.g. `TS` for Telangana, `UA` for Uttarakhand).
  Legacy codes are accepted with a warning rather than rejected.
- **Industry code is explained at NIC-section level** (e.g. division 62 →
  "Information and communication"), not decoded to all five digits: older CINs
  carry codes from earlier NIC versions, so a precise five-digit decode would
  often be confidently wrong. Unrecognised divisions are rejected.
- **Year bounds:** future years and years before 1850 (India's first Companies
  Act) are rejected as implausible.
- **Cross-checks:** parts can be individually fine but impossible together —
  e.g. `L` (listed) with `PTC` (private), since private companies can't list;
  or an OPC dated before OPCs existed (Companies Act, 2013).
- **Messy input is cleaned, and the cleaning is shown** ("We tidied your paste
  first: converted lowercase…"), so the user can see exactly what was checked.

## Sources for the format rules

MCA does not publish a formal CIN specification, so the rules follow the format
as issued by the Registrar of Companies, cross-checked across published guides
(Companies Act, 2013 ss.7/12; LLP Act, 2008 for the LLPIN format). State codes,
company-type codes (PTC/PLC/OPC/NPL/FTC/GOI/SGC/GAP/GAT/ULL/ULT/FLC) and the
six-block structure are consistent across those sources.

## AI chats

This project was built with AI assistance, as the brief allows. The chat exports
are in [`ai-chats/`](ai-chats/).
