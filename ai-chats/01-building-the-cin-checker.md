# AI chat 1 — Building the CIN checker

Tool: Muse (Meta AI assistant). Date: 29 December 2026.
Candidate: D. Kameshwaran.

Note on language: the first part of this conversation was in Thanglish
(Tamil written in English letters). At the candidate's request, this export
is presented entirely in English, with his messages translated faithfully.
From that point on, the conversation itself continued in English.

---

**Kamesh:** I need to do the project. All the details are in this link:
https://careers.filesure.in/project

**Assistant:** Opened the link. It only showed "Open your link again — use the
link in your email", because the project page needs the personalised
application link. Offered three options: send a screenshot, paste the project
text, or let the assistant check his email for the FileSure link.

**Kamesh:** Check my mail for the FileSure link.

**Assistant:** Searched his Gmail for "filesure". Found three mails from
FileSure Careers that morning; the latest (11:14 AM) was titled "You're
through: your FileSure project": a CIN checker, about 3 hours, any AI tools
allowed, 72 hours, submit by Friday 1 January at 11:59 PM India time. Opened
the personalised link from that mail and read the full project brief and the
submission page without changing anything. Key requirements extracted:

- Single page: enter/paste a CIN, get a clear verdict plus a plain-language
  breakdown of its parts. Example valid CIN: `L17110MH1973PLC019786`.
- Invalid input must explain the specific reason (length/characters,
  unrecognised state or company-type code, implausible/future year).
- Recognise an LLPIN like `AAA-1234` as a different identifier, not a bad CIN.
- Handle messy pasting: surrounding spaces, lowercase, empty/too short/too long.
- Clear hierarchy, unmissable verdict, mobile-friendly, accessible (labels,
  focus states, contrast, not colour alone), trustworthy look.
- Public live page + public GitHub repo; AI chats submitted as share links and
  as Markdown files in an `ai-chats` folder; ~5-minute video (screen, face,
  voice) explaining decisions and how the AI was steered, including a real
  example of what the AI got wrong. Submission is one-time only.
- Scoring: steering the AI 35, architecture 20, functionality 20,
  presentation 15, design 10.

**Assistant (research):** Researched the CIN format before writing code, since
the brief says to research the codes yourself. Findings used:

- 21 characters, six blocks: L/U listing status, 5-digit NIC industry code,
  2-letter state code, 4-digit incorporation year, 3-letter company type,
  6-digit registration number.
- Company-type codes: PTC, PLC, OPC, NPL, FTC, GOI, SGC, GAP, GAT, ULL, ULT, FLC.
- State codes table, including legacy spellings still seen on older CINs
  (TS/UA/OD/CG) alongside the usual TG/UR/OR/CT.
- LLPIN format: three letters, hyphen, four digits; it encodes nothing else.
- MCA does not publish a formal CIN specification, so rules follow the format
  as issued, cross-checked across sources.

**Assistant (build decisions, recorded in README):**

- Pure validation module (`src/cin.js`, no DOM) + thin UI (`src/app.js`), so
  rules are unit-testable without a browser.
- Report every problem at once in plain words, except wrong length (blocks
  don't line up, so a breakdown would mislead).
- Industry explained at NIC-section level rather than decoding all five
  digits, because older CINs carry codes from earlier NIC versions.
- Year bounds: future years and pre-1850 rejected.
- Cross-checks: listed + private type doesn't add up; OPC before 2014 doesn't
  add up. Legacy state codes accepted with a warning.
- Verdict honestly states a format check doesn't prove the company exists or
  is active, and points to MCA master data.
- Extra: PAN/GSTIN shapes recognised; cleaned-up paste is shown back to the
  user; copyable breakdown; `?cin=` link parameter.

**What the AI got wrong (found by running the tests):** the first test run
failed with `MODULE_NOT_FOUND` — the ES-module code needed `"type": "module"`
in `package.json`, which the assistant had not created yet. Added
`package.json` with the test/start scripts; all 13 tests then passed.

**Tests:** 13 tests in `tests/cin.test.mjs` — valid example, messy paste,
empty, too short/long, LLPIN, PAN/GSTIN, bad listing/state/type codes, future
and implausible years, letter-O-in-year, listed+private, legacy state code,
`000000` registration number. All passing.

**Assistant:** Reported the build complete with a project zip, summarised what
was built, listed the four submission links still needed (live page, public
GitHub repo, AI chat share link, video), and asked whether Kamesh has a
GitHub account.

**Kamesh:** Show me a preview of the page you made.

**Assistant:** Provided an interactive in-chat preview of the actual page
(working input, example chips) plus a single-file HTML version he could open
full-screen, and asked whether the design was acceptable or needed changes.

**Kamesh:** We can make it more professional. It looks too simple.

**Assistant (design iteration):** Reworked the presentation without touching
the validation logic or its tests: dark navy header and hero with the checker
card overlapping it, a live six-block strip under the input that fills in as
you type (so the CIN's structure is visible before you even check), numbered
anatomy list, a common company-type codes table, and a proper footer.
Accessibility (labels, focus states, icon+words verdicts) kept; all 13 tests
still passing. Sent the updated preview.

**Kamesh:** Give me a valid CIN for checking.

**Assistant:** Gave three copy-paste examples: FileSure's own real CIN
`U62013MH2023PTC411571`, the brief's example `L17110MH1973PLC019786`, and a
Tamil Nadu private-company sample `U72900TN2015PTC123456`, with the expected
verdict for the first.

**Kamesh:** I have clicked the Check CIN button but it does not do anything.
Solve that.

**Assistant (fix):** The check was running, but the verdict renders below the
example chips — on a phone it landed off-screen, so the button looked dead.
Fixed three ways: the result now scrolls into view when you check, the button
uses its own click handler instead of relying on form submission (which some
embedded previews block), and pasting a complete 21-character CIN (or an
LLPIN) auto-checks immediately. Tests still 13/13. Sent the updated preview.

**Kamesh:** Give me a valid LLPIN.

**Assistant:** `AAA-1234` (and `AAB-5678` as another) — three letters, a
hyphen, four digits. The page should respond "That's an LLPIN, not a CIN".

**Kamesh:** Change our whole conversation to English, because we have to send
this also.

**Assistant:** Rewrote this chat export entirely in English (noting the
translation at the top) and switched the conversation to English from here
on, since the export is part of the submission.

**Kamesh:** We can make the website modern, a 3D realistic website.

**Assistant (3D modern layer):** Added depth without changing the logic or
tests: a floating glass "company identity" card in the hero showing a decoded
CIN, tilted in 3D with orbit rings and floating chips; a subtle grid backdrop;
the checker card tilts gently toward the mouse (mouse-only, disabled for
reduced-motion); completed segment blocks lift with shadow; breakdown and
anatomy cards lift on hover; the verdict animates in. The 3D hero visual is
hidden on small screens so the phone layout stays clean and fast.

**Kamesh:** Let's go for the next step, I have a GitHub account.

**Assistant:** Tried GitHub CLI device sign-in first; the token endpoint kept
failing from this machine, so I switched to signing in through the browser
(secure password card, then a device-verification code — the first code was
rejected, a fresh one was re-sent and accepted). Created the public repo
github.com/Kamesh298/cin-checker, uploaded all 9 files preserving folders,
enabled GitHub Pages, and verified both the repo and
kamesh298.github.io/cin-checker open without sign-in.

**Kamesh:** (quoting the brief) "Design it as if it were going live on
filesure.in tomorrow, for CAs, lawyers and business owners... How clear and
pleasant it is to use, the first time, with no instructions; layout,
typography, spacing and colour; how it looks and works on a phone as well as
on a laptop; what it shows when the input is empty, wrong, or very long."
We have to make a better one, it is simple, so make a different one.

**Assistant (full redesign, v3):** Rebuilt the page as a professional product
for that audience rather than a demo: warm ivory + deep green + amber palette,
serif display type, sticky header with section nav, hero that speaks to CAs,
lawyers and owners with the checker card beside the headline (usable with no
instructions, above the fold), audience/use-case rows, trust stats, a dark
trust bar, anatomy cards, company-type codes with plain notes, an honest
"can and can't tell you" panel, FAQ, and a closing call-to-action. Same
validation logic and 13 tests; empty/wrong/very-long inputs keep their
specific verdicts, and the layout stacks cleanly on a phone.

**Kamesh:** Header bar does not work — Checker, How to read a CIN, Type codes, FAQ.

**Assistant:** The anchor links relied on the browser's default jump, which the
embedded preview blocks. Fixed by handling nav clicks in JavaScript with an
explicit smooth scroll (respecting reduced-motion) and adding scroll margin so
sections clear the sticky header. The GitHub upload of the redesign also needs
Kamesh to approve the file-upload prompt, which was declined the first time.

**Kamesh:** I say that in the preview itself it's not working.

**Assistant:** Checked the preview file: links and target sections are present
and the fix was in the regenerated file, but the open panel was still showing
the older copy, and inside the chat preview the page is stretched with no
page-scroll, so header links can look dead there. Sent a fresh preview copy and
said the real test is the live site after upload.

**Kamesh:** Ok, let's push to GitHub.

**Assistant:** Pushed — but the upload approval had been recorded as "denied for
this task" on the first attempt, so retries in that browser task were blocked
automatically with no new prompt reaching Kamesh. Started a fresh upload task;
Kamesh approved the new prompts. All files committed: index.html + styles.css
(redesign), src/app.js (nav fix), and this chat export. Verified live at
kamesh298.github.io/cin-checker: new headline "Verify the company behind the
CIN.", the FAQ header link scrolls to the FAQ section, and FileSure's own CIN
U62013MH2023PTC411571 gives "Valid CIN format" — unlisted private limited,
Maharashtra, 2023.

**Kamesh:** Create a new chat .md and push to GitHub.

**Assistant:** Updated this export with the full conversation so far and pushed
it to the ai-chats folder in the repo.

**Kamesh:** Give me AI share link.

**Assistant:** Muse has no public chat share button like ChatGPT, so the share
link for submission is the public GitHub page of this export:
github.com/Kamesh298/cin-checker/blob/main/ai-chats/01-building-the-cin-checker.md
(verified open without sign-in), with a one-line explanation planned for the
optional note field.

**Kamesh:** Export the chat.

**Assistant:** Exported the updated chat Markdown and shared the file.

**Kamesh:** Let's do the video.

**Assistant:** Gave recording setup (Loom) and a 5-minute flow: demo, architecture,
decisions, steering the AI, and the package.json mistake — talking points, not a
script.

**Kamesh:** Fill the details. (on the FileSure submission page)

**Assistant:** Filled live page, GitHub repo, AI chat export link and the note
explaining Muse has no public chat share link. Left video empty, checkboxes
unticked, did not send.

**Kamesh:** Video link: Google Drive link to his recorded video.

**Assistant:** Verified the Drive video opens without sign-in, filled the Video
field; all four items showed "Added". Offered a final export push before sending.

**Kamesh:** Sent the project himself, then asked to update the information.

**Assistant:** Confirmation page read: "We've received your project", sent
Tuesday 29 December at 1:17 pm IST, with live page, repo, 1 AI chat link and
video listed. Next: FileSure reviews and emails the result; shortlisted
candidates get a 30-minute video call.

**Still to do after this chat:** publish the repo publicly on the candidate's
GitHub, deploy the live page, verify both links open without sign-in, record
the video, then submit once with all four links.
