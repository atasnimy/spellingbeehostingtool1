# SpellWell

SpellWell is a React + TypeScript + Vite spelling bee platform with role-based dashboards, live judging, practice workflows, reports, and Supabase-ready authentication.

## What is included
- Administrator, Judge, Teacher, Parent, and Student dashboard routes
- Student practice, missed-word review, and progress tracking
- Competition creation, editing, start/pause/resume/completion, and results
- Live scoring, elimination, round progression, and winner determination
- Searchable/sortable word bank and participant/report surfaces
- Participant CSV export with status values: Active, Eliminated, Winner
- Supabase client integration with profile trigger and RLS foundation
- Local fallback persistence for demo and offline flows

## Authentication and password policy
- Supabase is the hosted production authentication path.
- Supabase hashes and manages passwords.
- Existing passwords are never visible or retrievable from the app.
- Password resets should be completed through Supabase Auth flows/dashboard.
- localStorage exists only as a fallback/demo mechanism and is not production security.

## Hosted demo email mapping
Use these hosted email accounts for role verification in Supabase-connected environments.

| Role | Display Name | Hosted Email |
|---|---|---|
| Administrator | Morgan Blake | admin@spellingbee.test |
| Judge | Jordan Lee | judge@spellingbee.test |
| Teacher | Taylor Rivera | teacher@spellingbee.test |
| Parent | Casey Morgan | parent@spellingbee.test |
| Student | Ava Chen | student1@spellingbee.supabase.co |
| Student | Noah Williams | student2@spellingbee.supabase.co |
| Student | Mia Patel | student3@spellingbee.supabase.co |
| Student | Leo Martin | student4@spellingbee.supabase.co |
| Student | Zoe Davis | student5@spellingbee.supabase.co |

No plaintext demo passwords are documented in this repository.

## Local development
```bash
npm install
npm run dev
```

## Build and test
```bash
npm run build
npm run preview
npm test
```

## GitHub Pages deployment
1. Create or rename the repository to `spellwell`.
2. In repository settings, set Pages Source to GitHub Actions.
3. Ensure [vite.config.ts](vite.config.ts) `base` matches the repository path.
4. Ensure [src/main.tsx](src/main.tsx) uses the router basename derived from `import.meta.env.BASE_URL`.
5. Keep [public/404.html](public/404.html) for deep-link fallback routing on refresh/direct navigation.
6. Push to `main` and verify [.github/workflows/deploy.yml](.github/workflows/deploy.yml) succeeds.

## Project architecture
- [src/context/AppContext.tsx](src/context/AppContext.tsx): authenticated app state and update flows
- [src/services/store.ts](src/services/store.ts): versioned localStorage fallback repository
- [src/utils/competitionEngine.ts](src/utils/competitionEngine.ts): competition source of truth
- [src/pages](src/pages): role-specific workflows and protected route targets
- [src/components/Layout.tsx](src/components/Layout.tsx): shell and navigation structure
- [supabase/schema.sql](supabase/schema.sql): hosted schema + RLS baseline
