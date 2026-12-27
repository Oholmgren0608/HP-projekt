# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

An iPhone app is being prototyped in React Native with Expo (`apps/mobile/`, plan in `docs/ios-app/plan.md`). It shares the
study logic in `src/lib` with the website but has its own screens, in the Fjäll look. Offline practice is a core requirement
for it.

## Users

Everyone preparing for Högskoleprovet (HP), with no single primary group (Oscar, 2026-11-06): first-time takers in
upper secondary school as well as people retaking the test to raise their score, often alongside school or work and
often on a phone. Experts in the Studiehjälp pilot (18+, staff-gated) are a secondary audience. Younger students may
contact experts, so age and guardian questions matter there (`docs/juridik/`).

## Product Purpose

HP Topp is a study tool for HP: the user enters their level (scores), sees which delprov to prioritise, learns with
the AI-lärare and practises with original questions, error cards ("Dagens repetition"), mock
tests and a score forecast. Success is a user who knows what to do today and raises their normerad poäng.

## Positioning

Confirmed differentiators against hpguiden, HP-appen and similar:

- **Sherpan, an AI-lärare** (renamed by Oscar, 2026-12-25; a knowledgeable guide, never drawn or written as a caricature of a person) that maps what the user already knows, then teaches one step at a time with a question before and
  after each step, and remembers what it saw in a knowledge map. Requires an account; meant to become a subscriber feature.
- **Free without an account:** practice, results and forecast work for guests; data syncs after login. The AI-lärare
  requires an account (later a subscription).
- **Community and experts:** duels with ELO, a question forum, and Studiehjälp with verified experts.
- **"Alla mot alla":** a Kahoot-style live quiz on HP questions for 2–30 players, in private rooms or a random
  lobby (`docs/alla-mot-alla/spec.md`, built 2026-11-07).

## Operating Context

- Short sessions on a phone and longer ones on a computer; the sidebar (desktop) and tab bar (mobile) are the main
  navigation.
- The calendar is anchored to the official test dates (spring and autumn, from UHR); the plan covers at most the last
  16 weeks before the test.
- Questions go through automatic checks, a blind second-AI solve and a human spot check before publishing.

## Capabilities and Constraints

- Eight delprov in two block (verbal: ORD, LÄS, MEK, ELF; kvantitativ: KVA, DTK, XYZ, NOG). Full provpass: 40 questions
  in 55 minutes (80 with extended time). See `GLOSSARY.md` for terminology.
- UHR's quantitative questions (XYZ, KVA, NOG, DTK) are shown first, with their source, since UHR gave permission (2026-11-11);
  our own questions are the backup. UHR's verbal questions are never shown; they are only models for writing new ones (AGENTS.md §1).
- The forecast is a rough estimate, not UHR's normering; it must not be presented as official.
- Practice answers are public by design; anything competitive or paid must be enforced on the server.
- Out of scope until decided: payments and payouts, subscription tiers and ads, video/Creator Studio (AGENTS.md §2).
- Undecided: the subscription model and how plans longer than 16 weeks should start.

## Brand Commitments

- Name: **HP Topp** (Oscar, 2026-11-21; it replaced HP Lift, a name another app already uses). UI language Swedish.
- Logo (Oscar, 2026-11-20, replacing the hiker from 2026-11-10 and the cable car from 2026-11-08): a mountaineer in
  profile with two ice axes climbing the ridge of a K2-like mountain, white on a Skymningsblå square, next to
  "HP Topp" in IBM Plex Sans SemiBold. Files and rules in `docs/logga/`.
- Background scene (Oscar, 2026-11-09; climber on K2, 2026-11-20): the same mountaineer seen from the side,
  front-pointing up an ice step with ice axes and crampons, roped to an ice screw, with a K2-like mountain behind
  (summit snowfield, serac, Bottleneck, Shoulder) as flat sunlit and shadowed planes, muted at the bottom of every page except the start page.
- Voice: calm and matter-of-fact ("lugn och saklig", confirmed 2026-11-06). Direct, no guilt or hype, e.g. "Veckan har
  krympt så att dagarna inte blir för tunga".
- The start page and the menus use the new look "Fjäll" (2026-12-22, AGENTS.md §7): a drawn mountain with day and night, and
  a clearly cartoonish mountain goat as companion (Oscar, 2026-12-25). The other pages follow later.
- The existing visual system is "Lugn" (`.superdesign/design-system.md`, AGENTS.md §7); green and red mean right and
  wrong answers only.

## Evidence on Hand

- About 1,600 published original questions with explanations: about 1,400 for practice (about 160–200 per
  delprov) and 200 in the closed game pool for duels and Alla mot alla.
- Official HP test dates for 2027 (10 April, 24 October), confirmed by Oscar.
- No testimonials, user numbers, score-improvement data or press exist; future work must not invent them.

## Product Principles

1. The user should always know what to do today, and the plan adapts instead of piling up guilt.
2. Core practice stays free and works without an account and offline.
3. Honest numbers: estimates are labelled as estimates, and nothing competitive relies on data the client controls.
4. Trust through review: questions and experts are checked before anyone sees them.
5. Calm over hype: the tone and the interface lower stress during a stressful test period.

## Accessibility & Inclusion

- Every screen works in light and dark mode and at mobile width (AGENTS.md §9).
- Extended test time (80 minutes, e.g. for dyslexia) is supported in timed practice.
