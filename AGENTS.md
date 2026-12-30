# AGENTS.md — HP Topp

Read this before every task. If anything here conflicts with a task request, STOP and ask.

## 1. Non-negotiable rules (never break these)
1. **UHR's verbal questions are never shown to users.** Verbal UHR material (ORD, LÄS, MEK, ELF) is used only as a model
   for writing new questions. Never remove, weaken, or route around the database block (constraint
   `questions_provfraga_publicering`, migration 0040). Every new query, API route or view that reads questions must keep it.
   The one exception (Oscar, 2026-11-11): UHR has given permission for the **quantitative** questions (XYZ, KVA, NOG, DTK),
   recorded in `docs/juridik/uhr-tillstand-kvant.md`. They may be published after the usual checks and a human spot check,
   always show their source (`QuestionSource`), and are picked before our own questions (`docs/uhr-fragor/plan.md`).
   Verbal UHR questions stay blocked until permission is saved in `docs/juridik/`.
2. **Staff-only stays staff-only.** The Studiehjälp pilot (expert applications, reviews, expert profiles, admin, audit log)
   must only be reachable by users with the staff/admin role. Check access on the server and in RLS, not only in the UI.
3. **Expert documents are private.** Only admins can read uploaded application documents. Never make the storage bucket public
   and never create public or long-lived URLs for these files.
4. **No secrets in client code.** The Supabase service-role key and other secrets must never be imported into a client component
   or a `NEXT_PUBLIC_*` variable.
5. **The app works without an account.** Guest data lives in the browser and syncs after login. Never make a core study feature
   require login unless the task explicitly says so. Practice, results and the per-delprov priorities stay open. Exceptions:
   the multiplayer mode "Alla mot alla" requires an account and a connection (Oscar, 2026-11-07, `docs/alla-mot-alla/spec.md`),
   and the AI-lärare at `/larare` requires an account (Oscar, 2026-12-19). The lärare's gate and its daily cap are checked on
   the server (`api/larare`, migration 0044), not only in the UI. The old veckoplan and the nivåtest were removed on 2026-12-19;
   Sherpan's studieplan replaces the veckoplan (Oscar, 2026-12-25).
6. **Don't change database security silently.** Any change to RLS policies, roles or storage rules goes in a migration,
   gets called out in your summary, and gets a test.
7. **Every audit-logged action stays audit-logged.** Admin and review actions write to the audit log.

## 2. Out of scope right now (do NOT build, even though the v2.0 spec mentions them)
- Payments and payouts (waiting for the company to be registered)
- Video / Creator Studio (no provider chosen yet)
- Subscription tiers and ads (decision pending). The AI-lärare is meant to become a subscriber-only feature (Oscar,
  2026-12-19); when subscriptions leave this list, `api/larare` must also check the subscription on the server. Until then
  it only requires an account and has the same daily cap for everyone (rule 5).
If a task seems to need one of these, stop and ask.

## 3. Stack
- Next.js 16 (App Router), React 19, TypeScript (strict), Tailwind CSS
- Supabase: Postgres, Auth, Storage, RLS
- Hosted on **Cloudflare Workers** (Oscar, 2026-12-19; Vercel is no longer used). The Worker is built with vinext
  (`vite.config.ts`, `cloudflare.config.ts`, `src/worker.ts`) and deployed with `npm run deploy:vinext`. `next build` is still
  run as a check, so both builds must keep working. Secrets (`SUPABASE_SERVICE_ROLE_KEY`, `ANTHROPIC_API_KEY`,
  `REVIEW_ALLOWED_EMAILS`, `CRON_SECRET`) are Worker secrets; plain variables such as `LARARE_DAGLIGT_TAK` are in
  `cloudflare.config.ts`.
  The public address is `https://hp-lift.mangeolennart.workers.dev` (Oscar, 2026-12-19) until a custom domain is chosen; it is
  no longer behind Cloudflare Access, so staff-only access rests on the server checks and RLS (rule 2). The Worker is on the
  Cloudflare account `58e8028bb8cdf1db81e9b64a57efb25c`: `cf` sees two accounts, so deploy with
  `CLOUDFLARE_ACCOUNT_ID=58e8028bb8cdf1db81e9b64a57efb25c npm run deploy:vinext`. The build needs `NEXT_PUBLIC_SUPABASE_URL`
  and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in `.env.local` (public values, not committed).
- iPhone app (prototype, Marcus, 2026-12-27): React Native 0.88 with **Expo SDK 58** in `apps/mobile/`, with its own
  `package.json` and lockfile. Plan and pass/fail criteria: `docs/ios-app/plan.md`. How it works: `apps/mobile/README.md`.
- Name: **HP Topp** (Oscar, 2026-11-21; it was called HP Lift, a name another app already uses). Keys and ids keep the old
  name on purpose: the localStorage keys `hp-lift-*`, the auth storage key `hp-lift-auth` and the IndexedDB `hp-lift`
  (renaming them logs users out and loses guest data), and the Cloudflare Worker `hp-lift` until the domain switch.
- UI language: **Swedish**. Code, comments and commit messages: comments and commits in **Swedish**
  (commits as `<type>(<scope>): …`, e.g. `feat(fragebank): …`); names in code in English, keeping Swedish domain words
  such as `delprov`, `larare`, `kunskapskarta` and `prov`.

## 4. Commands
- Dev server: `npm run dev` (http://127.0.0.1:43123)
- Build: `npm run build`; `npm run start` serves the built app on the same port
- Type check: `npx tsc --noEmit` (there is no `typecheck` script)
- Lint: `npm run lint`
- Cloudflare Workers (vinext): `npm run dev:vinext` (port 43124), `npm run build:vinext`, and `npm run start:vinext` to run
  the built Worker locally. `npm run typecheck:cloudflare` type-checks `src/worker.ts` and
  `src/lib/avatar/reencode.workers.ts` and `src/lib/larare/load-figure.workers.ts`, which `tsconfig.json` excludes because they need the generated Workers types.
  `vite.config.ts` swaps `@/lib/avatar/reencode` (sharp) for the Workers variant (Cloudflare Images); sharp cannot run on
  Workers. Scheduled jobs are Cron Triggers in `cloudflare.config.ts`, run by the `scheduled()` handler in `src/worker.ts`. vinext
  overwrites `.next/types/routes.d.ts` with its own version, which breaks `npx tsc --noEmit`; `build:vinext` runs
  `next typegen` afterwards to restore it, and after `dev:vinext` run `npx next typegen` yourself.
- iPhone app: run in `apps/mobile/`: `npm ci`, `npm start` (Expo), `npm run web` (preview, port 43125), `npm run typecheck`,
  `npm run lint`, `npm test`, `npm run bundle:ios`. A change in `src/lib` must pass the checks in both places.
- Tests: Vitest. `npm test` runs all tests once; `npm run test:watch` watches. Test files are `*.test.ts` next to the code
  they test, and shared helpers live in `src/test/` (an in-memory Supabase and simulated devices for sync tests). Tests run
  in the `node` environment. Type check, lint, `npm test` and `npm run build` are the checks, and your summary must say which
  tests you ran and whether they passed.
- CI: GitHub Actions (`.github/workflows/ci.yml`) runs the checks on Node 22, 24 and 26 for every pull request, every push to
  `main` and every Monday: `npm ci`, lint, `npx next typegen` before `tsc` (a fresh checkout has no `.next/types` or
  `next-env.d.ts`), `npm test`, `npm run build` and `npm run build:vinext`, without secrets. A separate job runs `npm audit`: moderate or worse in
  production dependencies fails it, and the full audit (dev included) only reports.
- DB migrations: add a new file `supabase/migrations/NNNN_<name>.sql` by hand, numbered after the highest one
  (not `supabase migration new`, which names files by timestamp). Never edit a migration that is already applied.
  Dry run: `npm run db:dry`. Apply: `npm run db:push`. See what is applied: `npm run db -- migration list`.
  These pass their arguments to the Supabase CLI through `scripts/db.ts`, which needs:
  - The Supabase CLI. It is not an npm dependency: install it (the script looks on `PATH` and in `~/.local/bin`) or set
    `SUPABASE_CLI` to its path.
  - `SUPABASE_DB_PASSWORD` in `.env.local`; the script stops without it. `SUPABASE_POOLER_URL` (optional) makes the CLI use
    the IPv4 pooler instead of the IPv6-only direct connection. Neither variable is in `.env.local.example`.
  - On a fresh clone, a one-time link: `npm run db -- link --project-ref <ref>`. The ref is in the comment at the top of
    `scripts/db.ts`, and `link` also needs `SUPABASE_ACCESS_TOKEN` in `.env.local`.
- Logo files: `npm run logga` (see section 7).
- Question bank: `npm run fragebank:validate` → `fragebank:kontroll` → `fragebank:upload` (as drafts) → `fragebank:export`
  (rewrites the offline copy); `fragebank:aldre` and `fragebank:balansera` handle the older questions. Code in `scripts/fragebank/`, steps in `README.md`.
- UHR's quantitative questions: `scripts/uhr/prepare.ts` (pages + facit) → an AI transcribes, solves without the key and explains
  (`scripts/uhr/AVSKRIFT.md`) → `scripts/uhr/figur.ts` (figures to `public/uhr/`) → `scripts/uhr/kontroll.ts --write <pass>` →
  `npm run fragebank:upload -- --uhr` (as drafts). Steps in `scripts/uhr/README.md`.

## 5. Project map
- `src/app/` — routes and pages, with Swedish route names (`/larare`, `/ova`, `/prov`, `/resultat`, `/duell`, `/forum`, `/profil`, …).
  `/larare` is the AI-lärare, called **Sherpan** in the UI (Oscar, 2026-12-25; code, route and storage keys keep `larare`; always say
  somewhere on the page that it is an AI-lärare, and never caricature a person). It sees question figures: the client sends only the path and the server attaches the image
  (`src/lib/larare/figures.ts`; never accept images from the client). Files: `src/components/larare/`, `src/lib/larare/`; `api/larare` calls Claude Haiku 5.5 with
  `ANTHROPIC_API_KEY` and counts a daily cap per user, `LARARE_DAGLIGT_TAK`, default 60, migration 0044. Its behaviour is modelled
  on Learn Harness (probe → plan → teach, predict and check questions with confidence, practice with a hint ladder, a knowledge
  map), but the code and Swedish prompts are our own: Learn Harness is AGPL, so never copy its code or prompts.
  Sherpan explains with pictures through the `rita_*` tools (geometry, graph, number line, parts, chart/table; Oscar, 2026-12-25):
  the model only sends values, `src/lib/larare/drawings.ts` checks them (measures must match the coordinates, otherwise the model
  gets the reason back) and `drawing-card.tsx` draws them. Never render SVG, HTML or code from the model; formulas go through the
  parser in `expression.ts`, never `eval`.
  A lesson shows **one step at a time** (Marcus, 2026-12-27; it replaced the long chat with the question in the chat box): how the last
  answer went, a short text and one question whole in its own card (`open-question.tsx`), with earlier steps behind a button. What a step
  is, is decided in `steps.ts`. The student picks an answer and then "Gissar", "Tror det" or "Säker" (`confidence.ts`), which sends it.
  "Vet inte, hjälp mig" asks for a hint: the tool call gets its result, the question stays on the screen, and the later answer is sent as
  text that starts with "[Svar på fråga" and is never shown as a bubble. The start page suggests one thing to do (`suggestion.ts`).
  `AppShell` drops the footer and hills there when logged in, and opened lessons stay mounted so a running answer survives switching.
  The mode Planera makes a studieplan (tool `studieplan`): two weeks of passes from the student's results, saved only when the student
  approves it. The rules (missed passes move forward, when to suggest a review, sync merge) are pure functions in `plan.ts`; storage is in
  `plan-store.ts` (key `hp-lift-larare-plan-v1`, synced). Sherpan never changes a saved plan without the student's yes.
  `/alla-mot-alla` is the multiplayer game (migration 0038, `ama_*` RPCs; the server owns timing and scoring),
  `/review` is where questions are spot-checked and published (and moved between practice and the game pool), `/studiehjalp` is the staff-only pilot, and
  `api/cron/studiehjalp-purge` is its cleanup job (a Cron Trigger in `cloudflare.config.ts`). `api/profilbild` uploads profile pictures
  (re-encoded with `sharp`, checked by Claude Opus 5.5 in `src/lib/avatar/moderation.ts`, needs `ANTHROPIC_API_KEY` on the server)
  and `/admin/profilbilder` is the staff review queue (admin/moderator roles, migration 0039, `docs/profilbild/plan.md`).
- `src/components/` — shared UI. `ui/` holds the shadcn primitives; `app-shell.tsx` is the sidebar (desktop) and tab bar (mobile).
  A question is always drawn with `question-view.tsx`, its options with `quiz/quiz-options.tsx`, the marking with `answer-feedback.tsx` and
  a finished session with `question-review.tsx`; `math-text.tsx` draws fractions and roots (Marcus, 2026-12-27). Don't write a new variant.
  Feature folders: `auth/`, `duel/`, `alla-mot-alla/`, `forum/`, `gamification/`, `quiz/`, `studiehjalp/`, `feedback/`.
- `src/lib/` — Supabase clients, scoring, plan logic:
  - `supabase/` — `client.ts` (browser client and the typed `Database`), `server.ts` (server-only, service-role key), `auth-context.tsx`
  - `content/` — question loading (`questions-provider.ts`), the offline copy `fallback-bank.json` (generated by `npm run fragebank:export`),
    DTK tables, charts and maps (`dtk-figures.ts`)
  - `sync/storage-sync.ts` — guest data in `localStorage`, merged into Supabase on login
  - `subtests.ts` — the eight delprov; `study-plan.ts` (shared types) + `score-profile.ts` — per-delprov priorities from the entered scores; `hp-scores.ts` + `progress-history.ts` —
    scores and forecast; `error-srs.ts` — error cards for "Dagens repetition"
  - `studiehjalp/`, `duel/`, `alla-mot-alla/`, `gamification/`, `feedback/` — feature logic; `pool-time.ts` — game-pool delprov and time per question
- `apps/mobile/` — the iPhone app. `app/` holds the screens (expo-router), `src/components/` its own UI and `src/shims/` the
  app's versions of the modules that differ from the web (`platform`, `supabase/config`, `content/bank-source`,
  `content/bank-cache`). `@/` is the shared `src/`, `~/` is the app's own `src/`. Logic belongs in `src/lib` and is shared; only
  screens and drawing are written twice. A new feature needs a decision on whether the app gets it too.
  The app shows only our own questions, never UHR's, until UHR has answered in writing about apps (`docs/ios-app/plan.md`).
  Sherpan asks for consent before the first message there (`src/lib/sherpan-consent.ts`).
- `supabase/migrations/` — schema and RLS
- `supabase/manual/` — rollback and verification SQL run by hand, not migrations. `supabase/combined_migrations.sql` is an old copy of
  0001–0009 that is already applied; don't run it.
- `scripts/` — `db.ts` (Supabase CLI wrapper), `fragebank/` (question-bank pipeline), `import-prov/` (downloads and parses UHR exams),
  `uhr/` (transcription pipeline for UHR's quantitative questions), `forklaringar/` (splits explanations into parts for the app)
- `content/ovningsfragor/` — new practice questions per delprov (JSON) before upload; `content/aldre-fragor/` — second check of the older questions;
  `content/uhr/` — transcribed UHR passes (`<examId>-p<N>.json`) and UHR's facit (`facit.json`); their figures are in `public/uhr/`;
  `content/forklaringar/` — our own questions' explanations with part markers, used by the app and the website (`src/lib/explanation.ts`,
  on the web through `content/explanation-splits.ts`). The words must
  equal the question's `explain`; if a question changes, its split stops matching and the plain text is shown
- `docs/` — `studiehjalp/` (v2.0 spec and phase docs), `juridik/` (privacy policy, DPIA), `agents/` (issue tracker, labels, domain docs),
  `logga/` (logo files and rules), `KNOWN_ISSUES.md` (open problems); `GLOSSARY.md` is at the root
- `future-changes/` — deferred follow-up work (mostly duels); `anteckningar/` — project notes; `.agents/agents/` — agent definitions;
  `.superdesign/` — drafts of the earlier look Lugn (history)
- Question bank: lives in the database (8 subtests: ORD, LÄS, MEK, ELF, XYZ, KVA, NOG, DTK). Since 2026-11-12 about 3,360 published
  practice questions, of which 1,948 are quantitative UHR questions (52 passes, 2012–2024; 132 more wait for review on /review,
  `docs/uhr-fragor/plan.md`), plus the closed game pool: 40 ORD questions (the 120 own XYZ/KVA/NOG pool questions moved back
  to practice with migration 0041, the 40 MEK with 0043). `src/lib/uhr.ts` holds the shared UHR rules

## 6. Domain rules
- Full test: 40 questions in 55 min (80 min with extended time). Quick test: 24 questions in 20 min.
- Practice never has a time limit (Marcus, 2026-12-30): the 55 and 80 minutes belong to a full test. A practice session can have a timer that
  counts up and stands still while the marking is read (`use-answer-timer.ts`); the result shows the average per question next to the
  delprov's test pace. The question counts are in `questionCounts()` (`practice-options.ts`), shared by the website and the iPhone app.
- Every question has an explanation. DTK questions have real tables, charts and maps.
- New questions: automatic checks → solved by a second AI without the key → saved as **draft** → published only after a human spot check.
  Never publish questions directly. One exception (Oscar, 2026-11-12): the 1,948 UHR questions where the AI matched UHR's facit
  and the transcription had no note were published in one go (`fragebank:upload -- --uhr --publicera`); the rest go through /review.
- Missed questions become error cards in "Dagens repetition" (also quantitative UHR questions; verbal UHR ids are always dropped).
- UHR questions first: in practice, prov and the AI-lärare's practice questions `buildQuiz` puts UHR questions before our own within each tier (unseen before
  seen). In the games, XYZ, KVA and NOG come only from the published UHR questions (`pool_pick_questions`, migration 0041; our own
  questions only as long as a delprov has no published UHR question), and ORD from the closed pool. A duel has 2 ORD and 8 UHR
  questions (3, 3 and 2 of XYZ, KVA and NOG; `duel_ensure_questions`, migration 0043).
- Score forecast / normerad poäng: the conversion is in `src/lib/progress-history.ts`. `estimateNormFromPercent()` turns % correct into a
  rough 0,0–2,0 (not UHR's official normering table) and `prognosisFromExercises()` builds the forecast (a delprov counts from 10 answers);
  rounding and limits are in `clampNorm()` in `src/lib/hp-scores.ts`. Don't change this logic without being asked.
- "Börja om mätningen" (Marcus, 2026-12-27): a student who has studied elsewhere can restart the forecast and Sherpan's picture, for
  everything or only kvant or verbal. **Nothing is deleted**, so it can be undone: `restart.ts` stores, per block, from when history,
  knowledge and error cards count, and which mastered questions are reset (they have no date). Read results through `loadCountedHistory`, `loadCountedKnowledge`,
  `loadCountedSrs` and `loadMasteredQuestionIds`; the uncounted loaders are only for writing. Entered HP scores, XP, streaks and seen
  questions are not affected. The start page asks after 30 days without practice.
- Practice answers are public by design (offline/guest). Anything competitive or paid must never depend on secrets that exist in the public bank, bundle or localStorage.
- Duel answers are graded only on the server. Duel-pool questions never reach the client with correct_index.
  Competitive questions live in the closed question pool (`questions.pool = 'spel'`, ADR `docs/adr/0001-stangd-fragepool.md`):
  no client can read it, it is not in the offline copy, and the server picks, times and grades every answer
  (`duel_next_question` / `duel_submit_answer`, migration 0037). Duels and Alla mot alla use ORD, XYZ, KVA and NOG (Oscar, 2026-11-19: no MEK, LÄS or ELF); time per question
  follows the delprov (`src/lib/pool-time.ts` must match `pool_time_limit_ms`). Pool questions never become error cards.
  Exception (Oscar, 2026-11-11/12, ADR 0001 updates): the games' XYZ, KVA and NOG are the published UHR questions, and the closed pool
  only holds ORD (`CLOSED_POOL_KINDS`). UHR answers are public (practice bank and UHR's own facit), which Oscar accepted;
  the server still picks, times and grades them.

## 7. Design system: "Fjäll"
Every page uses **Fjäll**, a drawn mountain look with day and night (2026-12-26; it began on the start page 2026-12-22 and replaced the
flat look Lugn). Full reference: `DESIGN.md`; product context in `PRODUCT.md`. The start page (`/`) is the reference look.
- The class `.fjall` in `src/app/fjall.css` sits on `<body>` and sets the theme variables; every new tone gets a light and a dark value
  there. `globals.css` holds Tailwind's theme and the base values it overrides.
- Use the shared classes, never a hand-written copy: `.kort` for cards (22px), `.fjall-btn` with `-primary`, `-danger`, `-sm` and
  `-icon` for buttons, `.fjall-input` for fields. Boxes inside a card are `rounded-lg`; never a card in a card.
- One accent colour: blue `--brand` (`#2566d8` light, `#8db6ff` dark), Tailwind token `primary`. The shadcn `accent` token is only the
  pale tint `--accent-soft`. There is at most one solid blue button per view.
- Green and red are used **only** for right and wrong answers. Exceptions: the per-delprov priority badges ("Kritiskt" red, "Styrka"
  green; Oscar, 2026-11-06), and the red outline of buttons that delete, reject or report. Gold marks progress along the trail.
- Fonts: Fredoka for headings (h1–h3 get it by themselves) and Nunito for text, both in `src/app/fonts/`.
- Drawings are in `src/components/fjall/`: `goat.tsx` (the companion, Oscar, 2026-12-25: a clearly cartoonish mountain goat in
  profile that lifts its head and a foreleg on a right answer and lowers its head on a wrong one; its horns and beard keep it
  grown-up), `landscape.tsx` and `summit-trail.tsx` (the trail on the start page). The big landscape stays on the start page.
  The other pages where a visit starts have the sky behind their title (`page-top.tsx`), `/ova` shows the delprov as two trails, and a
  finished session ends at the summit with the goat (`result-scene.tsx`; Marcus, 2026-12-27). Never scenery next to a question, a test or
  a long text. All pages have the snowy hills (`Valley`) at the bottom, behind the content (2026-12-26; they replaced the climber on K2). Cards use opaque `bg-card` so text never sits on them. Sherpan's chat has no hills.
- Motion stops under `prefers-reduced-motion`.
- Logo: the mountain goat's head on a blue square (Marcus, 2026-12-27; it replaced the mountaineer on K2 from 2026-11-20). In the app it
  is `LogoMark` (`src/components/logo-mark.tsx`) and follows the theme. All logo files and icons (`docs/logga/`, `src/app/icon.svg`,
  `favicon.ico`, `apple-icon.png`) are written from the same drawing by `npm run logga`; run it after changing the goat or its colours,
  a test fails otherwise. The iPhone app's icon is still the mountaineer.
- Sidebar on desktop, tab bar on mobile. Every screen must work in both light and dark mode.

## 8. How to work
1. For anything bigger than a small fix: read the relevant files and **propose a plan first. Don't write code until I approve.**
2. Keep changes small and focused on the task. No drive-by refactors.
3. Reuse existing components and helpers before writing new ones: search for one first, and don't add a near copy.
4. Ask instead of guessing when requirements are unclear.
5. No comments that excuse or justify a shortcut: the next agent takes them as the way things are done here and copies them.
   Fix the cause, or write it down in `docs/KNOWN_ISSUES.md`. Lint stops the usual words (`no-warning-comments`).
6. Comment only when the code can't show why, and keep it short. When you change code, correct or remove the comment next to it.
7. A bug fix has a test that fails without it.

## 9. Definition of done
A task is done only when all of these hold:
- [ ] Type check, lint and tests pass
- [ ] New logic has tests; any security change has a test that tries to break it
- [ ] Works on a mobile width and in dark mode
- [ ] No rule in section 1 is weakened
- [ ] You give a short summary: what changed, which files, any migration or RLS changes, and what I should check by hand

## 10. Keep this file current
When a decision changes (for example, a feature leaves "out of scope"), update this file in the same change.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
