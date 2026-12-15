'use strict';
// course.config.js — everything that makes this app ONE course. The engine (server, routes, scripts, tests,
// index.html outside generated regions) is shared by every course and synced from the CourseTemplate folder;
// this file and content/src/ are never overwritten by a sync.
//
// The values below describe the template's SAMPLE course ("Example+"). A real course replaces them.
// Microsoft exams: score 700 of 1000 to pass (scaled, so passPct is only this app's practice readiness line).
// After editing, run: node scripts/build-content.js
module.exports = {
  // Template version this course's engine files were last synced from (written by scripts/sync-template.js).
  templateVersion: 'ms-template-v13',

  // Identity
  slug: 'az802',                 // lowercase; db course slug, window.SB_COURSE, docker names
  storagePrefix: 'az802',        // localStorage key prefix (<prefix>_state, <prefix>_pq_stats, ...). Never change it
                                   // after learners have used the app, or their saved progress is orphaned.
  name: 'Microsoft Certified: Windows Server Administrator Associate (AZ-802)',   // full name, e.g. 'CompTIA SecurityX'
  shortName: 'AZ-802',           // short name, e.g. 'SecurityX'
  examCode: 'AZ-802',
  vendor: 'Microsoft',
  description: 'Study Buddy for Exam AZ-802: Administering Windows Server — AD DS, hybrid management with Azure Arc, Hyper-V and Azure VMs, DNS and DHCP, storage and file services, security and troubleshooting.',

  // Practice exam simulation
  exam: {
    maxQuestions: 50,  // questions in an exam-mode deck
    minutes: 100,      // exam-mode countdown
    passPct: 75,       // practice readiness line for the PASS/NOT YET verdict
    // ms-template-v2: 'scaled' shows Microsoft's 1-1000 scaled-score note (passScaled to pass) on the exam result screen.
    // Default 'percent' keeps the older wording. passPct stays the app's practice readiness line either way.
    scoring: 'scaled',
    passScaled: 700,
    maxScaled: 1000,
  },

  // ms-template-v2: user-visible names for "Domain" and "Objective" (defaults 'Domain' / 'Objective'; plurals add "s"
  // unless `domains` / `objectives` are given). Microsoft skills outlines say "Skill area" and "Skill".
  vocab: { domain: 'Skill area', objective: 'Skill' },

  // ms-template-v2 (optional): carry saved progress over from older localStorage keys on first load. `to` is appended to
  // `${storagePrefix}_`. Copied only when the new key is absent and the old key exists; old keys are never deleted.
  // ms-template-v3: `toKey` names a full key instead, e.g. the engine's display settings key 'sx_settings' (not prefixed).
  // legacyStorage: [{ from: 'oldcourse_state', to: 'state' }, { from: 'oldcourse_pq_stats', to: 'pq_stats' }, { from: 'old_settings', toKey: 'sx_settings' }],

  // ms-template-v3 (optional): rebalanceOptions: false keeps chapter-quiz options in their authored order (default true:
  // build-content.js moves keys when one position holds more than 40%). Turn it off when porting a course whose learners
  // have saved per-answer quiz choices.
  // quiz: { rebalanceOptions: false },

  // Code labs (lab type 'code-lab') run Python in the browser with Skulpt from jsDelivr. true adds that origin to the CSP.
  codeLabs: { skulpt: false },

  // Study Buddy AI: the subject area the tutor may discuss besides the exam itself ("related <topicArea>").
  ai: { topicArea: 'Windows Server and Azure hybrid administration' },

  // Optional: domain name -> chapter ids. Default: derived from each chapter's `domain` in content/src/meta.js.
  // domainChapters: { 'Domain name': ['ch1', 'ch2'] },

  // Database seed (db/seeds.sql content block)
  seed: {
    courseId: 'c-az802-0000-0000-000000000001',
    version: '2026',
    passingScore: 70,
  },

  // Content gates used by tests/content-integrity.test.js. A real course raises these.
  outline: { chapters: 7, domains: 7, objectives: 18 },
  contentMinimums: { topics: 6, scenarios: 4, labs: 3, flashcards: 12, quiz: 8, practiceBank: 120 },

  // Optional allowlists for tests/bank-quality.test.js (question numbers with intentional exceptions).
  // strictProvided: true = the provided set (quiz_data_full.js, nums >= 1000) must pass the explanation, multi-select stem
  // count, answer-letter spread, repeated-sentence and hyphen-space checks (else each is a CI warning listing the numbers).
  // The older name strictProvidedExplanations is still accepted. Original practice questions are always strict.
  // The provided set (Library AZ-800/801 items) has one explanation per question, not per option: warnings only.
  bankQuality: { strictProvided: false, bestAnswer: [], duplicateSentence: [], duplicateOption: [], hyphenSpace: [] },
};
