# CLAUDE.md — AZ-802 Study Buddy

Course on the MSCourseTemplate engine. Course-owned: `course.config.js` (except `templateVersion`), `content/src/`
(meta, ch1–ch7, terms, acronyms, manifest), `tests/course/`, README, this file. Everything else is engine: never edit it
here; change it in `H:\COURSES\Microsoft\MSCourseTemplate` and sync with
`node scripts/sync-template.js "<this course folder>" --apply` run from the template.

- Content is original, grounded in Microsoft Learn. Keep every fact checkable there; cite with `learnLinks` / numbers `source`.
- After editing content: `node scripts/build-content.js && npm run check:question-sync && npm test`.
- Never change `storagePrefix` ('az802') once learners use the site.
- No provided question set: `content/study-spa/quiz_data_full.js` is intentionally empty.
