# SpellMaster Bee

A complete local spelling bee competition and training management platform built with React, TypeScript, Vite, Tailwind CSS, React Router, Zod, and localStorage persistence.

## Features
- Role-based Admin, Judge, Teacher, Parent, and Student experiences
- Persistent demo authentication and versioned local storage
- Participant, word bank, competition, result, teacher, and parent management
- Interactive practice sessions with exact spelling validation and missed-word review
- Live competition engine with round turns, elimination, unused-word selection, pauses, and championship rules
- CSV exports and printable result views
- Browser SpeechSynthesis support in modern browsers

## Run
```bash
npm install
npm run dev
```
Open the URL printed by Vite, normally `http://localhost:5173`.

Production build:
```bash
npm run build
npm run preview
```

Tests:
```bash
npm test
```

## Demo credentials
| Role | Email | Password |
|---|---|---|
| Administrator | admin@spellingbee.test | admin123 |
| Judge | judge@spellingbee.test | judge123 |
| Teacher | teacher@spellingbee.test | teacher123 |
| Parent | parent@spellingbee.test | parent123 |
| Student | student1@spellingbee.test | student123 |

Additional student demo accounts are `student2@spellingbee.test` through `student5@spellingbee.test` with password `student123`.

## Roles
Administrators manage participants, words, competitions, accounts, and reports. Judges conduct live rounds. Teachers access only assigned students. Parents access only linked children. Students access only their own linked participant records and practice history.

## Architecture
- `src/context` — authenticated application state
- `src/services/store.ts` — centralized versioned localStorage repository
- `src/data/seed.ts` — idempotent fictional seed data
- `src/utils/competitionEngine.ts` — authoritative competition turn, word, elimination, and winner logic
- `src/pages` — role-specific workflows
- `src/components/Layout.tsx` — role-aware responsive shell

## Competition rules
Elimination defaults to one incorrect answer. Each eligible participant receives a turn in registration order; eliminated participants are skipped and each round advances only after eligible participants complete their turns. Words are selected from the competition pool and added to `usedWordIds`; practice usage does not consume competition words. Final confirmation and sudden-death rules are stored in competition configuration and cannot silently reuse words or choose an answer.

## Known limitation
This is a browser-only demo. Authentication credentials are stored locally and are not production security. No real addresses or sensitive student dates of birth are collected. The final confirmation winner behavior is explicitly persisted and presented through the live/paused state rather than declaring a champion prematurely.

## Implemented requirement areas
P0: authentication, role protection, dashboards, participant management, word bank, practice, competition engine, live judging, pauses, attempts, results, privacy boundaries, and persistence.
P1: search/filter-ready tables, CSV exports, missed-word review, exhausted-pool alerts, round history, and reports.
P2: rule-based recommendations, achievement state, printable/browser reporting surfaces, and responsive UI; SpeechSynthesis can be used from supported browsers.
