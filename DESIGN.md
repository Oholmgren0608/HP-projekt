---
name: HP Topp
description: A study plan and practice tool for Högskoleprovet, design system "Fjäll".
colors:
  fjallbla: "#2566d8"
  fjallbla-deep: "#1a4aa3"
  fjallbla-tint: "#e3eeff"
  fjallbla-dark: "#8db6ff"
  ink: "#22283a"
  ink-soft: "#4d5468"
  ink-muted: "#5e657a"
  paper: "#fffdf9"
  mist: "#f3f0e8"
  surface: "#ffffff"
  line: "#ebe5d8"
  line-strong: "#d9d1c0"
  night-paper: "#141a2c"
  night-surface: "#1d253b"
  night-ink: "#f2f4fb"
  correct: "#1b7a48"
  correct-soft: "#dff6e8"
  incorrect: "#b93a1f"
  incorrect-soft: "#ffe6dd"
  caution: "#8f5e00"
  caution-soft: "#fff1cc"
  gold: "#f0a400"
typography:
  display:
    fontFamily: "Fredoka, Nunito, ui-rounded, system-ui, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.01em"
  headline:
    fontFamily: "Fredoka, Nunito, ui-rounded, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: 1.33
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Fredoka, Nunito, ui-rounded, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: 1.45
  body:
    fontFamily: "Nunito, ui-rounded, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.43
  reading:
    fontFamily: "Nunito, ui-rounded, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.65
  label:
    fontFamily: "Nunito, ui-rounded, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 500
    lineHeight: 1.54
  caption:
    fontFamily: "Nunito, ui-rounded, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1.33
rounded:
  sm: "6px"
  md: "8px"
  lg: "10px"
  button-sm: "12px"
  button: "14px"
  card: "22px"
  full: "9999px"
spacing:
  1: "4px"
  2: "8px"
  3: "12px"
  4: "16px"
  5: "20px"
  6: "24px"
  10: "40px"
components:
  button-primary:
    backgroundColor: "{colors.fjallbla}"
    textColor: "{colors.surface}"
    rounded: "{rounded.button}"
    padding: "10px 20px"
    height: "48px"
  button-primary-hover:
    backgroundColor: "{colors.fjallbla-deep}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.button}"
    padding: "10px 20px"
    height: "48px"
  button-secondary-hover:
    backgroundColor: "{colors.mist}"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
    padding: "20px"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.button}"
    padding: "10px 14px"
    height: "48px"
  nav-item:
    textColor: "{colors.ink-soft}"
    typography: "{typography.body}"
    rounded: "{rounded.button}"
    padding: "0 12px"
    height: "44px"
  nav-item-active:
    backgroundColor: "{colors.fjallbla-tint}"
    textColor: "{colors.fjallbla}"
  chip:
    backgroundColor: "{colors.mist}"
    textColor: "{colors.ink-soft}"
    typography: "{typography.caption}"
    rounded: "{rounded.md}"
    padding: "2px 8px"
    height: "20px"
  answer-option:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "12px 16px"
---

# Design System: HP Topp

> Every page uses **Fjäll** since 2026-12-26. It replaced the flat look Lugn, which started the app; Lugn's drafts are kept in
> `.superdesign/` and its sidecar in `.impeccable/design.json`, both as history. The start page (`/`) is the reference: when a
> page and the start page disagree, the start page is right.

## Overview

A drawn mountain with day and night. The user is on the way up, and the start page shows the trail. The other pages share its
colours, fonts, cards and buttons, and stand on the same snowy hills. The pages where a visit starts (Öva, Prov, Poäng, Tips, …)
also have the sky and the mountain behind their title (Marcus, 2026-12-27). Questions, tests, long texts, threads and Sherpan's chat
have no scenery, so that the question or the text has the stage. Copy stays calm and matter-of-fact.

- One accent colour, blue, for direction: the primary action, links, active navigation, focus.
- Green and red exist only to say right or wrong (exceptions below).
- White cards with a 2px line on warm paper; raised buttons that sink when pressed.
- Fredoka for headings, Nunito for everything else.
- Sidebar on desktop, tab bar on mobile; every screen in light and dark mode.

## Where it lives

- `src/app/fjall.css`: the class `.fjall` sits on `<body>` and sets every token, with dark values in `.dark .fjall`. It also holds the
  shared classes `.kort`, `.fjall-btn*` and `.fjall-input`. These are in Tailwind's `components` layer, so a utility such as
  `w-full`, `hidden` or `border-dashed` can adjust one element.
- `src/app/globals.css`: Tailwind's theme and the base values that `.fjall` overrides, plus the figure colours `--viz-*`.
- `src/components/fjall/`: the drawings.

## Colors

- **Blue** (`--brand`, hover `--brand-deep`, tint `--accent-soft`): where to go next. The shadcn `accent` token is the tint.
- **Ink** (`--ink`, `--ink-soft`, `--ink-muted`): text, secondary text, captions.
- **Paper** (`--paper`): the page. **Card** (`--card`): cards, inputs, menus. **Mist** (`--mist`): hover, tracks, chips and filled
  boxes inside a card; paper on card is too faint to see in light mode.
- **Lines** (`--line` for cards and dividers, `--line-strong` for inputs and buttons).
- **Right / wrong** (`--success-ink`, `--coral-ink` / `--destructive`, with `-soft` fills). **Warning** (`--energy-ink`).
- **Gold and scene colours** (`--gold`, `--sun-field`, `--sky-*`, `--hill-*`, `--goat-*`): drawings and progress only, never text.
- **Figures** (`--viz-*`): DTK tables, charts and maps only. They are checked for colour blindness.

**One direction.** At most one solid blue button per view, plus active and selected states.

**Right or wrong.** Green and red are for answers and errors. Exceptions: the per-delprov priority badges (Oscar, 2026-11-06), and
the red outline on buttons that delete, reject or report (`.fjall-btn-danger`). Duel results also show wins and losses this way.

## Typography

h1–h3 get Fredoka by themselves; don't set a font on them. Sentence case, no uppercase labels above headings.

- **Page title:** `PageTop` on a page where a visit starts, otherwise `text-3xl font-semibold sm:text-4xl`; one per page. Only the start
  page's hero is larger.
- **Section:** 20–24px. **Card title:** 16–18px. **UI text:** 14px. **Reading:** 17px with 28px lines, about 68 characters wide.
- `tabular-nums` for timers, scores and stats; decimal comma in Swedish numbers.

## Layout

- 240px sidebar from `md`; below that a 56px top bar and a bottom tab bar. Both are solid and respect the safe area.
- Content is at most 1080px wide, 16px side padding on mobile and 32px from `sm`. Practice and reading narrow to about 720px.
- **Sky** (`PageTop` in `src/components/fjall/page-top.tsx`): the title and one or two sentences on a sky that fades into the paper.
  It lies behind the content and the first card overlaps it. The view renders it, so it is gone while a session runs.
- The hills (`Valley`) lie at the bottom of the page behind the content, with the footer below. Sherpan's chat has neither.
- With the sidebar open, a 768px window leaves about 460px of content: give card grids their extra columns from `lg` or `xl`.

## Components

- **Card:** `.kort` (22px radius, 2px line) with 20px padding, 24px from `sm`. Add `overflow-hidden` if rows fill it to the edge.
  Never a card in a card: boxes inside one are `rounded-lg` (10px) with a 1px line.
- **Button:** `.fjall-btn` (secondary), plus `.fjall-btn-primary` or `.fjall-btn-danger`. `.fjall-btn-sm` (40px) in dense rows and
  dialogs, `.fjall-btn-icon` for icon-only buttons. Disabled is handled by the class.
- **Input:** `.fjall-input`, the same height and radius as a button.
- **Chip and filter:** `rounded-lg`; the selected one has the tint and a blue line.
- **Answer option:** a full-width row, `rounded-lg`, with the letter in a circle. Selected: tint and blue. After answering: the right
  row green, a wrong choice red, with "Rätt svar" and "Ditt svar" in words. The only place where green and red appear at full strength.
  Always `QuizOptions`.
- **Question:** `QuestionView` orders the parts per delprov. KVA has its two quantities in boxes side by side, NOG its two statements in
  rows with "Tillräcklig information …" right above the options, DTK the question above the figure, LÄS and ELF the text beside the
  question from `xl`. UHR's words and the source line are always unchanged.
- **NOG in plain words:** in Sherpan's lessons each NOG option has a plain label ("Bara (1) räcker") with the exam's own words always
  under it (`plainOptions`). The practice pages and tests show the exam's words alone.
- **Sherpan's lesson:** one step on the screen. Gold segments at the top show the way, the last answer is one closed row, and the question
  has a card of its own. No solid blue button in the lesson: the choice of how sure you are sends the answer.
- **Answer:** `AnswerFeedback` says right or wrong, writes out both answers and then explains in reading size on the plain card. The colour
  stays in the heading. For NOG the answer key decides "Räcker" and "Räcker inte", never the wording of the explanation.
- **Review list:** `QuestionReviewList`, one closed row per question, starting with the mistakes.
- **Maths:** `MathText` draws `(15 + x)/2` and `√(5/9)` as a fraction and a root. The stored text stays as it is, also for screen readers.
- **Figure:** `FigureZoom` enlarges UHR's figures on the page.
- **Trail:** `/ova` shows the delprov as two trails with four stops each. A delprov in focus says "Fokus".
- **Forum:** one card with search, filters and the discussions as rows. The box to the left counts the answers and is gold while a question
  waits for its first one. In a discussion the question comes first, then the best answer with a blue line; replies are indented in the
  same card. "Svara" is blue and the other actions are quiet text buttons.
- **Result:** `ResultScene` ends a session at the summit with the goat. It cheers from half right and otherwise stands calmly; it never
  hangs its head over a result.
- **Menu and dialog:** the only things with a soft shadow (`shadow-pop`).
- **Icons:** lucide-react, muted at rest.

## Motion

A 160ms fade between views and the button's press. All motion stops under `prefers-reduced-motion`. No confetti, no bouncing.

## Don't

- Don't write a new button, card or input by hand; use the shared classes.
- Don't use a colour that is not a token, or a new tone without both a light and a dark value.
- Don't put the sky, a landscape or the goat next to a question; they compete with it. The goat in Dagens repetition is the exception.
- Don't use emoji, glows, frosted glass or pill-shaped buttons.
