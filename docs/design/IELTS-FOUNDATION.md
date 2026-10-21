# English Studio: IELTS language foundations

## Scope and design direction

Route: `/english?space=ielts`; also available through the new **Nền tảng IELTS / IELTS foundations** switch in English Studio. The existing default `/english` four-skill VSTEP/HCMUS workspace, API contracts, saved attempts, vocabulary/audio library and authentication remain unchanged.

Mode: Operate + Read. The target is a Vietnamese learner choosing a short topic, understanding examples, practising recall, checking answers and revisiting mistakes. Impeccable supplies product UX and reading guidance. The requested taste-skill is used for hierarchy, original content and anti-template checks, not marketing choreography or scroll-pinning on a study task.

This is an expansion of the existing Alpine Commons world, not a replacement brand. Retain local Geist, semantic teal/aqua tokens, near-opaque study planes, Phosphor icons and shared light/dark preferences. Variance 3, motion 1, density 5: clear familiar controls and no new animated decoration.

First viewport: a short explanation of the learning task, an actual next-lesson recommendation computed from current progress, and an actionable study button. The desktop lesson opens as context/example beside usage guidance; mobile stacks the same content. Filters collapse vertically. No fabricated IELTS scores, streaks, XP or official affiliation.

Signature interaction: guess a phrase from its original example, reveal the Vietnamese meaning, complete the practice check, then revisit exactly the questions answered incorrectly. A corrected review round removes those questions from the queue without deleting its displayed results.

## Source inventory, not an unlicensed course mirror

Public source: https://www.forumflashstudy.com/

The rendered homepage advertises 101 grammar lessons across A1–C2, 25 vocabulary topics, 250 vocabulary lessons and 5,000 entries. These are source claims, not independently verified lesson-bank totals. Public roadmap metadata includes six grammar-level counts and 25 vocabulary topic names. The anonymous UI labels later grammar lessons as locked and asks the visitor to log in to view the topic's 200 cards.

`docs/research/forumflash-public.json` is a timestamped inventory of public headings/control labels and the authentication notices, collected through normal browser interactions. `scripts/audit-forumflash-public.mjs` checks robots.txt before collection and reads only anonymous rendered home/roadmap views. It does not log in, call hidden APIs, extract bundled lesson payloads or work around locked lessons. Robots Allow is not a redistribution licence. No source curriculum, answer bank, logos or audio is republished.

## Shipped content

`content/english/ielts-foundation.json` is original material authored for Knowledge Gym:

- Six topic lessons: education, environment/energy, cities/transport, technology, health and work.
- Eight phrase entries per topic: 48 entries, each with a Vietnamese meaning, original English context and usage note.
- Six grammar lessons: present forms, countability, comparisons/trends, concession, conditionals and hedging.
- Four grammar questions per lesson: 24 questions with bilingual explanations.
- 48 deterministic context-to-meaning questions generated from the vocabulary entries; 72 questions total.

`content/english/ielts-provenance.json` records authorship, source limitations and actual counts. Intended difficulty ranges are editorial guidance, not a validated CEFR placement or IELTS band conversion. Vocabulary meanings remain Vietnamese in either UI language, with explicit language attributes where presented as learning content. No new pronunciation audio, full IELTS papers, band scoring or backend curriculum is claimed. A teacher's review remains recommended before using this as a formal course.

## State and accessibility

- Progress is memory-only in EnglishRoom. It survives switching the three English spaces but resets on reload or leaving the route. This is stated on the page; it is not silently written to a device or another user's account.
- Existing VSTEP/HCMUS attempts continue using their backend persistence without modification.
- Practice questions use native required radio groups and visible legends.
- Entering a lesson and receiving results moves focus to the relevant heading.
- Leaving an unfinished check is guarded for space switches, normal same-tab navigation and page unload.
- Search supports unaccented Vietnamese; filters combine kind, intended difficulty and phrase/topic query.
- Empty search results have a working clear-filters action.
- Answers are accompanied by explanations and text, not colour alone.
- The answer keys ship to the browser for self-study; this is not a secure proctored assessment.

## Verification

Commands run from the frontend repository:

```sh
npm run typecheck
npm run lint
npm test
npm run build
NODE_PATH=/tmp/kg-ielts-browser/node_modules node scripts/audit-forumflash-public.mjs
NODE_PATH=/tmp/kg-ielts-browser/node_modules node scripts/verify-ielts-foundation.mjs
/Users/bao2k1/Documents/javaNote/.pi/skills/impeccable/scripts/impeccable detect --json components/english/IeltsFoundation.tsx components/english/EnglishRoom.tsx
```

Initial verification: 42 test files / 758 tests passed; production build succeeded. The mechanical Impeccable detector returned `[]`.

Browser evidence: `.impeccable/review/ielts/report.json` and seven captured screenshots. Production frontend with intercepted existing auth/catalog/history APIs; real browser DOM interactions, not live backend/production acceptance. Desktop 1440×1000 and mobile 390×844, each in light and dark. The confirmation run passed 28 functional checks (including English UI switching) and 16 axe scans, zero reported violations or page errors. Exercises, wrong-answer review, grammar marking, search, filters, cancellation and preserved four-skill navigation were exercised. Screenshots were opened and inspected together. This does not establish physical-device, screen-reader or human pedagogical acceptance.

Residual work: durable account-scoped progress and a genuine IELTS four-skill curriculum require a backend extension. Importing ForumFlash's complete licensed bank requires an owner-authorized export/reuse agreement; it must not be substituted with an anonymous scraping bypass.
