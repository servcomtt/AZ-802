# CLAUDE.md — AZ-802 Study Buddy

Course on the MSCourseTemplate engine. Course-owned: `course.config.js` (except `templateVersion`), `content/src/`
(meta, ch1–ch7, terms, acronyms, manifest), `tests/course/`, README, this file. Everything else is engine: never edit it
here; change it in `H:\COURSES\Microsoft\MSCourseTemplate` and sync with
`node scripts/sync-template.js "<this course folder>" --apply` run from the template.

- Content is original, grounded in Microsoft Learn. Keep every fact checkable there; cite with `learnLinks` / numbers `source`.
- After editing content: `node scripts/build-content.js && npm run check:question-sync && npm test`.
- Never change `storagePrefix` ('az802') once learners use the site.
- Provided question set (nums 1000+): 278 third-party AZ-800/AZ-801 items from `H:\COURSES\Microsoft\Library\AZ-802`
  (reviewed against Microsoft Learn). `content/study-spa/quiz_data_full.js`, `content/src/question-images.json` and
  `content/study-spa/quiz_images/az802-*` are GENERATED: after the Library changes, rerun
  `python3 az802-bank.py <Library/AZ-802> <this folder>` (project files microsoft/az802/), then build. Never hand-edit
  them. 119 HOTSPOT/DRAG DROP items were recreated as dropdown/match/order/hotspot items from their figures (project
  files microsoft/az802/interactive/part-*.json); the converter merges them. Skipped items and the reasons are in
  `content/private/provided-bank-report.json` (git-ignored). Provided-set bank checks are warnings
  (`bankQuality.strictProvided: false`): the set has one explanation per question, not per option.
- VCEHome set (nums 2000+n): 105 reviewed AZ-802 choice questions appended to `quiz_data_full.js` between the
  `@@BEGIN VCEHOME` / `@@END VCEHOME` markers by `python H:\COURSES\Microsoft\Library\_tools\az802_vcehome_bank.py
  <Library/AZ-802> <this folder>`, which reads `Library/AZ-802/_questions_vcehome_items.json`. az802-bank.py rewrites
  the file and drops this block, so ALWAYS rerun the VCEHome script after it, then build. Skipped items (hotspot/drag-drop
  with no answer area, duplicates of 1000+ items, unresolved reviews) and why: `content/private/vcehome-bank-report.json`.
- Lesson diagrams live in `content/study-spa/quiz_images/learn/` (course-owned, referenced from the chapter topics).
