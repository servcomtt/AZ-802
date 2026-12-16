# Study Buddy course template

`MSCourseTemplate` is the master copy of the code every Microsoft Study Buddy app shares (the **engine**). Each course
folder (AI-103, SC-200, …) holds its own **content and settings** and gets the engine by syncing from here.

## What is engine and what is course

| Engine (synced from the template, never edited in a course) | Course-owned (never overwritten by a sync) |
|---|---|
| `server.js`, `routes/`, `middleware/` | `course.config.js` (except its `templateVersion` line) |
| `scripts/build-content.js`, `check-question-sync.js`, `run-tests.js`, verification scripts, `sync-template.js`, `template-lib.js` | `content/src/` (meta, chapters, terms, acronyms, manifest) |
| `tests/*.test.js` (top level) | `tests/course/` (course-specific regression tests) |
| `content/study-spa/index.html` (outside generated regions), `labs.js` (engine part), `db-client.js`, `assets/` | `content/study-spa/quiz_data_full.js`, `quiz_images/`, `content/private/`, `materials/` |
| `db/schema.*.sql`, `db/seeds.sql` (outside the content block) | `scripts/import-private-qa.py` (domain keywords differ per exam) |
| `Dockerfile.lms`, `docker-compose.yml`, `.github/workflows/`, `.env.example`, `.dockerignore`, `.gitignore` | `README.md`, `CLAUDE.md`, course docs |
| `package.json` keys `main`, `scripts`, `engines`, `dependencies`, `optionalDependencies`, `devDependencies`; `package-lock.json` | `package.json` `name`, `description`, `version` |

The full list is `ENGINE` in `scripts/template-lib.js`. Generated files (`quiz_data.js`, `explanations.js`,
`question_images.js`, `content/question-bank/questions.json`, the generated regions of `index.html`, the LABS data in
`labs.js`, the content block of `seeds.sql`) are rebuilt from the course's own content by `build-content.js`.

## Course settings

Everything that names or sizes a course lives in `course.config.js`: slug, storage prefix, names, exam code, exam
length and question cap, practice pass line, AI topic area, code-lab runtime (Skulpt, which also widens the CSP), seed ids, outline counts and content minimums for the
tests, and bank-quality allowlists. Domains, weights, objectives and chapters live in `content/src/meta.js`.
`build-content.js` writes them into `index.html` (`window.COURSE`, sidebar brand, exam constants, `data-course`
text) and `routes/ai.js` reads them for the server-side AI prompts.

Never change `storagePrefix` after learners have used a course: their saved progress is keyed by it.

## Start a new course

1. Copy this folder, delete `.git`, `node_modules`, and replace `course.config.js` values and `content/src/` with the course's own.
2. `node scripts/build-content.js`, `npm run check:question-sync`, `npm test`.

## Change the engine

1. Make the change here, in `CourseTemplate`, with tests. The sample course must still build and pass.
2. Bump `templateVersion` in this folder's `course.config.js` (for example `template-v2`), run
   `node scripts/sync-template.js --write-manifest`, commit and tag.
3. For each course: `node scripts/sync-template.js ../<Course>` (dry run), then `--apply`, then in the course
   `npm run check:question-sync && npm test`, review the diff, commit.

`tests/template-drift.test.js` fails in a course whose engine files no longer match the template version it records,
so an edit made directly in a course is caught. Move that edit into the template instead.

## ms-template-v2

Every field below is optional. A course without it shows nothing new. `build-content.js` reads them; the shapes are checked
by `tests/content-integrity.test.js` and the engine behaviour by `tests/ms-v2-features.test.js`.

- **Knowledge checks**: `content/src/chN.js` may export `knowledgeChecks`, an array indexed like the chapter's `topics`.
  Each entry is an array of items `{ q, opts: [['A', 'text'], ...], ans: 'B', explain }`; `ans` may be an array of letters
  (`['A', 'C']`) for a multi-answer item. Text is plain (escaped, no HTML). Built into the generated
  `KNOWLEDGE_CHECKS` region of `index.html` (one array per topic; chapters without items are left out). Each topic with
  items ends with a "Check your understanding" block: single-answer items grade on pick, multi-answer items have a
  "Check answer" button; right/wrong, the key and `explain` are announced in a live region, and "Try again" resets.
- **Numbers to know**: a chapter may export `numbers: [{ concept, value, meaning, exam, caveat, source }]` (`caveat`
  optional, `source` an https URL, learn.microsoft.com preferred). Rendered as a "Numbers to know" table on the
  chapter's Topics tab and, for all chapters together, at the end of the Exam Domains page.
- **Microsoft Learn links**: a topic may have `learnLinks: [{ title, url }]` (https only). Rendered under the topic as
  "Read on Microsoft Learn" links that open in a new tab (`rel="noopener noreferrer"`).
- **Scoring**: `course.config.js` `exam.scoring: 'scaled'` (default `'percent'`, the v1 wording) with `passScaled: 700`
  and `maxScaled: 1000` (those are the defaults). The exam result screen then shows the percent correct plus a note that
  Microsoft reports a scaled score from 1 to `maxScaled` with `passScaled` to pass, and that the PASS/NOT YET line
  (`passPct`) is only a practice readiness line, not a predicted score.
- **Vocabulary**: `course.config.js` `vocab: { domain: 'Skill area', objective: 'Skill' }` (defaults `'Domain'` /
  `'Objective'`; plurals add "s" unless `domains` / `objectives` are given). Used for the user-visible labels in the
  generated regions, the `data-course="vocab…"` spans and `VOCAB` in the page script.
- **Progress carry-over**: `course.config.js` `legacyStorage: [{ from: 'oldKey', to: 'state' }]`. On first load, for each
  pair, if `${storagePrefix}_${to}` is absent and `from` exists, the value is copied (the old key is never deleted); then
  `${storagePrefix}_migrated = '1'` is set so it runs once. Use it when a course moves to a new `storagePrefix`.

`sync-template.js` does not write `course.config.js` (except `templateVersion`), so a course adds `scoring`, `vocab` and
`legacyStorage` itself.

## ms-template-v3

Every field below is optional and back-compatible: a course without it builds and looks exactly as on ms-template-v2.
Shapes are checked by `tests/content-integrity.test.js`, behaviour and markup by `tests/ms-v3-features.test.js`.

- **Provided-set bank quality** (`tests/bank-quality.test.js`): for the provided set (`quiz_data_full.js`, nums >= 1000,
  third-party questions published as-is) these checks are console warnings that list the question numbers: per-option
  explanations, multi-select stem count ("Choose two"), one answer letter above 40% in a domain, a repeated
  explanation sentence (e.g. a generic wrong-option line), and PDF hyphen-space splits ("non- authorized"). They fail
  only when `course.config.js` `bankQuality.strictProvided: true` (the v2 name `strictProvidedExplanations: true` is still
  accepted and now covers all five). Original practice questions (nums < 1000, from `content/src`) are always strict;
  OCR tokens, entities, duplicate options and the other scans stay strict for everything.
- **legacyStorage to an absolute key**: `legacyStorage: [{ from: 'oldKey', toKey: 'fullKey' }]` copies to `fullKey`
  as is (no `${storagePrefix}_`), alongside the v2 form `{ from, to }`. `toKey` wins when both are given. Same rules:
  only when the target is absent and the old key exists; the old key is kept; runs once. The engine's display-settings
  key is **`sx_settings`** (not prefixed; `SETTINGS_KEY` in `index.html`), so a legacy settings key maps with
  `{ from: 'old_settings', toKey: 'sx_settings' }`. Progress is `${storagePrefix}_state`, practice stats
  `${storagePrefix}_pq_stats`.
- **Weight ranges**: a domain in `meta.js` may have `range: '25–30%'` (a `%` is added if missing). Learners see the range
  instead of `pct` on the Exam domains page (bars keep `pct` widths), the overview-chapter objective list, the
  `weightsSummary` text and the practice-exam result breakdown (`PQ_DOMAIN_WEIGHT_LABELS`). `pct` still drives the exam
  deck (`PQ_DOMAIN_WEIGHTS`) and must lie inside the range; weights must still sum to 100.
- **Seed lab titles**: `db/seeds.sql` drops a leading emoji/pictograph from a lab title ('🎯 Match the ports' ->
  'Match the ports'); a title that does not start with one is kept whole (v2 always dropped the first word).
- **Question images**: course-owned `content/src/question-images.json` `{ "<num>": ["file.png", ...] }` (keys starting
  with `_` are comments) is written into the generated `question_images.js`. A bare file name is served from
  `quiz_images/`; a relative path (`quiz_images/x.png`, `diagrams/x.svg`) is kept. Absolute paths, URLs and `..` fail the
  build. A `quiz_data_full.js` that adds its own entries to `QUESTION_IMAGES` at load keeps working (it wins for the same
  number).
- **Chapter-quiz rebalance switch**: `course.config.js` `quiz: { rebalanceOptions: false }` keeps chapter-quiz options in
  their authored order. Default (absent or true) is the v2 behaviour: when one position holds more than 40% of a
  chapter's single-answer items the options are moved. Set it to false when porting a course whose learners have saved
  per-answer choices. (Practice-bank items in `content/src` are still rebalanced.)
- **Topic block pass-through**: a topic paragraph that starts with `<ul>`, `<ol>`, `<figure>`, `<table>`, `<div>`,
  `<pre>`, `<h4>`, `<h5>` or `<blockquote>` is rendered as is; anything else is wrapped in `<p>`.
- **Code samples**: a topic may have `code` (string), `codeLang` (default `'python'`; e.g. `'csharp'`, `'bash'`,
  `'powershell'`, `'json'`) and `codeExplain`: either `[{ line, text }]` (line = 1-based line number, optional) or
  `[string]` (one entry per code line, in order: entry i is line i + 1). Rendered after the paragraphs as an escaped,
  monospace, horizontally scrolling, keyboard-focusable block with a language label and a Copy button, then (with
  `codeExplain`) a "Walk through the code" list. Text is plain; `` `x` `` is shown as code. A porter that showed code
  as a `<figure class="topic-code">` paragraph can drop that paragraph.
- **Hands-on on Microsoft Learn**: a chapter may export `learnLabs: [{ title, url, minutes? }]` (https only). Rendered as
  a card after the chapter's Practice Labs, links open in a new tab, `minutes` shows as "(about N min)".
- **Rich flashcard backs**: a flashcard may have `notes` (plain text) and `learnModule: { title, url }` (https only), shown
  under the definition on the back (the back scrolls when needed). Chapters without them keep the v2 markup.
- **Commonly confused numbers**: a chapter may export `numbersConfused: [{ a, b, tip }]`, and/or the course may keep a
  course-level `content/src/numbers_confused.js` exporting `[{ ch: ['ch1', 'ch4'], a, b, tip }]` (`ch` = known chapter
  ids). Rendered as a "Commonly confused" table (This / Not to be confused with / How to tell them apart) on each listed
  chapter's Numbers to know card and, with a Chapter column, under the combined "Numbers to know — all chapters" section.

The sample course shows a range (domain 1.0), an `<h4>` and a `<blockquote>` paragraph plus a Python code sample with a
walkthrough (ch2 topic 2), a `learnLabs` card, a rich DNS flashcard and one `numbersConfused` pair (ch1). `sync-template.js`
does not write `course.config.js` (except `templateVersion`) or `content/src/`, so a course adds these itself.

## ms-template-v4

- Pages deploy writes a small redirect page at `content/study-spa/index.html`, so links to the old Study Buddy
  address (`<site>/content/study-spa/index.html#...`) open the app at the site root, keeping the hash.
- Pages deploy copies a course-owned `CNAME` from the repo root into the site (custom domains such as
  az104.servcomtt.net).
- Engine tests no longer assume the sample's settings: the branding check ignores the `legacyStorage` data in
  `window.COURSE`, and the v3 feature tests reset `quiz` and remove a course's `question-images.json` in their temp copies.

## ms-template-v5

- Chapter quiz: **Previous** and **Review answers** buttons. A question that was already answered (saved in
  `quizPerAnswer`) shows its recorded answer and is never scored twice, also after a reload mid-review.
- Lesson styles for `ul.topic-bullets`, `ol.topic-steps` and `figure.topic-example` / `.topic-example-label`
  (the "Example" callouts that the AI-103/SC-200 lessons use).
- `.gitignore` and the Pages leak guard also exclude `.tmp-pdf-extract/`, `qa-*.txt`, Office temp files
  (`~$*`, `*[Autosaved]*`) and `Claude outputs/`.

## ms-template-v6

- Fix: the v5 `.gitignore` line for Office autosave files used `[Autosaved]` unescaped, which git reads as a
  character class and so ignored almost every file. It is now `*\[Autosaved\]*`, with a test that engine and content
  files are not ignored.

## ms-template-v7

- `tests/ai-foundry.test.js` "last turn gets a smaller output cap" sizes the chat budget from the real system-prompt
  estimate instead of a fixed 9700, so it passes for courses whose prompt is longer than the sample (AZ-802).

## ms-template-v8

- Dependency updates (from Dependabot): Express 5.3, uuid 14, better-sqlite3 13.2, form-data 4.0.7, pg 8.23 in the
  root `package.json`, and Express 5.3, uuid 14, canvas 3.2.5 in `question-importer/`. The engine uses no Express 4-only
  APIs (no `*` route wildcards, `req.param()` or `res.send(status)`); `inputSanitizer` now shadows the read-only Express 5 `req.query` getter with `Object.defineProperty` instead of assigning it. The root `package.json` is course-owned: apply
  the same bumps in each course when it syncs to v8.
- Workflows: actions/checkout v7, actions/cache v6, configure-pages v6, upload-pages-artifact v5, deploy-pages v5.

## ms-template-v9

- Practice quiz: for an interactive item (`type` dropdown / match / order / hotspot / sim) the explanation no longer
  starts with "The correct answer is: A. I worked through this scenario…". That text is only the plain-choice
  fallback (`opts`/`ans`) that every bank item carries; the real key is shown in the controls after submitting.

## ms-template-v10

Fixes from the December 2026 engine review (plan: Claude Doc "Course apps engine review and improvement plan").

**Study app (`content/study-spa/index.html`)**
- Saved progress goes through one safe store (`sbCreateStore`): a full or blocked localStorage no longer throws, damaged
  JSON is repaired with defaults instead of wiping progress, old per-question history is pruned. Reset clears every key
  of the course prefix.
- Accessibility: labels and `aria-pressed` on controls, a live region for quiz feedback, focus moves to the page heading
  on navigation and back to the opener when a dialog closes, keyboard handling for clickable cards, a skip link, lazy
  images with alt text, a `timer` role. axe reports 0 violations in light, dark and high-contrast themes.
- Auto theme follows the system, `prefers-reduced-motion` is respected, print styles, `document.title` per page,
  a warning before leaving a running exam. Exam mode: Next no longer skips a question after a review.
- Data scripts carry a content hash (`quiz_data_full.js?v=<hash>`), written by `build-content.js`, so a new question set
  reaches learners without a hard refresh.

**Server (`server.js`, `routes/`, `middleware/`, schemas)**
- Sessions can be revoked: `users.token_version` (bumped by a trigger on password, role or active changes) is checked on
  every request. Lookups are cached for `AUTH_USER_CACHE_MS` (default 15000, 0 = off). A password change returns a new
  token. Tokens from before v10 keep working until the version changes.
- Certificates need a passing recorded quiz attempt (409 `quiz_not_passed`); the server computes the score.
- GitHub sign-in never links to an account that has a password or is not a student (`#sb_gh_error=password_account`).
- Login lockout is keyed on email and IP. Lab saves accept learner fields only. Settings are capped at 64 KB.
  Pagination is clamped. Unknown `/api/*` paths return JSON 404, CORS rejections 403, upload errors 413/400.
- `GET /ready` checks the database (use it for container health checks; `/health` stays a liveness check).
- Graceful shutdown on SIGTERM/SIGINT: open requests finish for up to `SHUTDOWN_GRACE_MS` (default 10000).

**Build and CI**
- Pages deploys only after CI passes on a push to main (`workflow_run`), or by hand (workflow_dispatch).
- The Pages leak guard checks folders and file types (private/, materials/, exhibits/, PDFs, databases, keys, .env,
  held-back sets) instead of words in file names, so a lesson image named `...private...png` deploys.
- CI: job timeouts, `npm ci`, invalid JSON fails the lint job, the test runner passes `--test-force-exit`.
- `.gitattributes` stores text with LF endings.
- `nodemon` is a dev dependency; the package name is `ms-course-template`.
- Sync removes `.github/dependabot.yml` from courses (`RETIRED` in `scripts/template-lib.js`). Dependabot runs on the
  template only; courses get the updates with a sync.

## ms-template-v11

- CI secret scan: a value must have no spaces to count as a possible secret, so UI messages such as
  `password_account: 'An account with this email…'` no longer fail the Lint job.
- actions/setup-node v7 in CI and Pages (from Dependabot on the template).

## ms-template-v12

Smaller sites, with the readable sources unchanged.

- `scripts/build-dist.js` builds the GitHub Pages site (it replaces the copy step in `pages.yml`; run it locally with
  `npm ci && node scripts/build-dist.js`, output in `dist/`, which git ignores):
  - copies the same explicit allowlist as before, plus `topic_images/` (Server+ lesson figures were missing on Pages);
  - moves the generated course data out of `index.html` into `course-data.js`, the engine scripts into `app-N.js` and
    the styles into `app.css`, all minified and versioned with a content hash, so browsers cache engine and course
    content separately and a change to one does not re-download the other;
  - minifies the data scripts and drops HTML comments;
  - converts PNG/JPEG/GIF lesson and question images to WebP (max 1600 px wide) when that saves at least 15 %, and
    rewrites every reference. Typical result: AZ-802 9.3 MB to 3.7 MB, Server+ 7.5 MB to 3.9 MB.
- New dev dependencies `esbuild` and `sharp` (prebuilt binaries, installed with `npm ci --ignore-scripts` in Pages).
- Server: `compression` (gzip; streamed AI routes are excluded) and a cache policy for the study app: HTML
  `no-cache`, scripts/styles with `?v=<hash>` one year `immutable`, everything else one hour.
- Tests: `tests/build-dist.test.js` (skips without esbuild/sharp), `tests/ms-v12-server-static.test.js`; the Pages
  guard test now checks the allowlist in `build-dist.js`.

## ms-template-v13

- Security: `overrides: { minimatch: '^11.0.13' }` in the root and `question-importer` package.json (nodemon pulled
  minimatch 10, open Dependabot alerts GHSA-g3hv-75wg-m249 and GHSA-c859-jr93-m5j4). `overrides` is now one of the
  package.json keys a sync merges into courses. After syncing, run `npm install` in the course so its lock file
  picks the patched versions (this also lifts `qs` past 6.16.0 where an older lock still held it).
- Test: `tests/ms-v13-deps.test.js`.

## ms-template-v14

- Chapter pages get a **Tips** tab, shown after Scenarios in the tab bar and the sidebar. It holds the chapter's
  "Numbers to know" and "Commonly confused" card (chapter `numbers` / `numbersConfused`), which used to sit at the end of
  the Topics tab. A chapter without them shows a short "No tips" card. Tab indices stay stable for saved state and
  URLs: Tips is index 6 (slug `tips`) and `CH_TAB_ORDER` sets the display order; tab buttons and sidebar links carry
  `data-tab`. Same change as isc2-template-v3 in ISC2CourseTemplate.
