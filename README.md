# AZ-802 Study Buddy

Exam prep for **Microsoft Exam AZ-802: Administering Windows Server** (Microsoft Certified: Windows Server
Administrator Associate). Seven chapters follow the official skills outline from the
[AZ-802 study guide](https://learn.microsoft.com/credentials/certifications/resources/study-guides/az-802):

| Skill area | Weight | Chapter |
|---|---|---|
| Deploy and manage AD DS | 20–25% | ch1 |
| Manage Windows Server instances and workloads in a hybrid environment | 10–15% | ch2 |
| Manage virtual machines | 10–15% | ch3 |
| Implement and manage an on-premises and hybrid networking infrastructure | 10–15% | ch4 |
| Manage storage and file services | 15–20% | ch5 |
| Secure Windows Server infrastructure | 10–15% | ch6 |
| Monitor and troubleshoot Windows Server environments | 15–20% | ch7 |

Each chapter has lessons with Microsoft Learn links and PowerShell walkthroughs, knowledge checks, Numbers to know,
scenarios, labs, flashcards, a chapter quiz and original practice questions with an explanation for every option.
All lesson content and the original practice questions were written for this app and checked against Microsoft Learn.
The practice quiz also includes a provided set of 278 third-party AZ-800/AZ-801 questions adapted to AZ-802 skills and
reviewed against Microsoft Learn (numbers 1000 and up; corrected answer keys are marked in their explanations).
Microsoft reports a scaled score of 1–1000 with 700 to pass; this app's PASS/NOT YET line is only a practice
readiness line.

Runs on the shared **MSCourseTemplate** engine (see `docs/TEMPLATE.md`).

```bash
npm install
node scripts/build-content.js && npm run check:question-sync && npm test
npm run dev   # http://localhost:3001
```
