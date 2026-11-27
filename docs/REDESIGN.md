# UI redesign plan

Based on the apple-design skill (`~/.agents/skills/apple-design/SKILL.md`: WWDC *Designing Fluid
Interfaces*, *Details of UI Typography*, *Principles of Great Design*). Phases 1 to 3b are built; see §12 for what shipped and what didn't.

## 0. Constraints that shape everything

- **Deadline.** Presentation is Thursday Dec 3, 8 am. Work on a `redesign` branch, merge phase by
  phase, and freeze `main` Wednesday Dec 2 at 6 pm. Anything unfinished stays on the branch.
- **Don't break the demo.** Every phase must keep lint, typecheck, unit tests, build, and the Playwright
  suite green, and must be re-checked on ai.jmistry.com before the next phase starts. Rollback is
  "redeploy the previous commit" in Dokploy.
- **Keep the accessibility contract the tests use** (or update the test in the same commit):
  `Ask the chatbot anything` textbox, `Ask` button, regions `Resource receipt for this answer` /
  `Example resource receipt`, alert with `Show an example receipt`, nav links `The town` / `How we know`,
  buttons `Give 5 credits to X` / `Take 5 credits from X`, outputs `X credits`, region `What changed…`,
  `Reset`, ids `#numbers`, `#sources`, `#<source-id>`, no duplicate ids, no horizontal overflow at 360px.
- **The four evidence kinds stay visually distinct** (Reported / Estimate / Published / No number). That
  separation is the project's argument, so no redesign choice may blur it.
- **Projector first.** Light theme stays the presentation default (see §7 for dark mode).
- Git: small lowercase one-line commits, no body, no trailers.

## 1. Design intent (Purpose, Delight)

The emotion to design for is **calm, honest weight**: the app should feel like a well-made physical
object (a receipt, a town ledger), quiet until you touch it, then responsive. Delight comes from
the two metaphors working physically, not from decoration:

1. **The receipt prints.** It comes out of the answer, the way paper comes out of a register.
2. **The budget pushes back.** When the town is out of credits, the controls resist like a rubber band
   instead of going grey. Scarcity is something you *feel*, which is the whole point of the town.

Everything else gets quieter so those two moments carry the presentation.

## 2. Foundations

### 2.1 Typography (§15)

- Font: switch from Geist to the platform stack, `system-ui, -apple-system, "Segoe UI", sans-serif`
  (SF on Apple devices, Segoe on the classroom PC). Receipt keeps a mono face:
  `ui-monospace, "SF Mono", "Cascadia Mono", Menlo, monospace`. Drop the `next/font` Geist downloads.
- One type scale in `rem`, with size-specific tracking and leading as a set:

| Token | Size | Weight | Leading | Tracking | Use |
|---|---|---|---|---|---|
| `display` | clamp(2.25rem, 5vw, 3.75rem) | 700 | 1.05 | −0.025em | Page titles |
| `title` | 1.75rem | 650 | 1.15 | −0.015em | Section heads, town framing |
| `headline` | 1.25rem | 600 | 1.25 | −0.01em | Card titles |
| `body` | 1.125rem | 400 | 1.55 | 0 | Explainer, answers |
| `callout` | 1rem | 400 | 1.45 | 0 | Notes, captions |
| `footnote` | 0.8125rem | 500 | 1.35 | +0.01em | Meta, sources |
| `eyebrow` | 0.75rem | 600 | 1.2 | +0.08em, uppercase | Labels like "THIS ANSWER, ROUGHLY" |
| `figure` | 3rem / 2rem | 700 | 1 | −0.02em, `tabular-nums` | Receipt totals, credits |

- Emphasis by weight, not color. Spacing in `rem` so browser text-size changes scale the layout.

### 2.2 Color and materials (§12, Craft)

- Keep the warm paper palette (it's the receipt metaphor) but reduce it to semantic roles:
  `--bg`, `--surface`, `--surface-raised`, `--label`, `--label-secondary`, `--separator`, `--tint`
  (clay red), plus `--positive` / `--negative` / `--caution` and the four `--kind-*` colors (unchanged
  hues, re-checked for 4.5:1 on both surfaces).
- **Materials**: two levels only.
  - `material-chrome`: header and phone budget bar. `backdrop-filter: blur(20px) saturate(180%)`,
    `--bg` at 72% opacity, bright 1px top/bottom hairline. Content scrolls underneath.
  - `material-sheet`: phone "What changed" sheet. Heavier blur (30px), 85% opacity, larger shadow
    (bigger surface reads thicker).
  - Never put one translucent layer on another. Color (badges, chips) always sits on solid surfaces.
- **Scroll edge effect** instead of the header's `border-b`: a 12px gradient mask that appears only
  once content is scrolled under the header (toggle via an `IntersectionObserver` sentinel).

### 2.3 Spacing, shape, elevation

- 4px base grid; section gaps 48/64px desktop, 32px phone; side gutter 16px phone.
- Radii: 10px controls, 16px cards, 24px sheets, full-round chips. Continuous-looking corners via
  slightly larger radii on larger surfaces.
- Elevation: cards use a 1px separator + very soft shadow; only floating material gets real shadow.

### 2.4 Motion tokens (§4)

Add `motion@14.12.0` (pinned, client components only). Verify its spring API (`bounce`,
`duration`, `velocity`) against its docs on install. House style: **critically damped by default,
bounce only after momentum.**

| Token | Apple damping / response | Motion config | Used for |
|---|---|---|---|
| `spring.default` | 1.0 / 0.35 | `{type:"spring", bounce:0, duration:0.35}` | Meters, counters, layout shifts, receipt print |
| `spring.move` | 1.0 / 0.4 | `bounce:0, duration:0.4` | Budget bar segments |
| `spring.sheet` | 0.8 / 0.3 | `bounce:0.2, duration:0.3` | Sheet release after a flick |
| `spring.snap` | 0.8 / 0.35 | `bounce:0.2, duration:0.35` | Slider thumb settling to a 5-credit step after a throw |
| `press` | n/a | CSS `transform: scale(.97)`, 100ms ease-out on `:active` | Every button and chip |

Rules: animate only `transform`/`opacity` (and `clip-path` for the print reveal); always start from
the current on-screen value; never block input while something animates.

### 2.5 Accessibility modes (§14)

- `prefers-reduced-motion: reduce`: springs become 150ms opacity cross-fades, no print slide, no
  overshoot, no view-transition slides (cross-fade only). Meters jump to value.
- `prefers-reduced-transparency: reduce`: materials become solid `--surface`, no blur.
- `prefers-contrast: more`: solid surfaces, 2px `--label` borders on cards and controls, kind badges
  get outlines.
- Keep 44×44px minimum hit targets, visible focus rings (tint, 3px, 2px offset), and every live region.

## 3. Shell and navigation (Wayfinding, Familiarity)

- **Header** becomes a `material-chrome` bar, sticky, 56px. Left: "The Receipt" wordmark. Right: a
  three-item segmented control, *Ask · The town · How we know* (same labels, so tests and muscle
  memory survive). The selected segment's pill slides between items with `spring.default` (shared
  `layoutId`), starting from wherever it currently is if you click quickly.
- On phones the segmented control stays in the header (three short labels fit at 360px); no hamburger.
- **Route transitions** with React `<ViewTransition>` (works in Next 16 App Router with no config, see
  `node_modules/next/dist/docs/01-app/02-guides/view-transitions.md`). Directional and symmetric (§7):
  moving right in the nav order slides content in from the right, moving left slides from the left.
  The receipt-to-town button counts as "forward". Reduced motion: cross-fade.
- Footer: one quiet line, footnote style, no border (use spacing).

## 4. Ask page

### 4.1 Composer (Response, Feedback)

- One clean field in a raised surface: auto-growing textarea (1 to 4 lines), send button inside the
  field at the trailing edge, as in Messages. Starter questions become a horizontally scrollable row of
  chips under the field on phones, wrapped on desktop.
- Press feedback on pointer-down for send and chips (`press`). Submit on Enter is unchanged.
- Character count appears only within 100 characters of the limit (status feedback only when useful),
  turning `--negative` past it, with inline validation, not on submit.
- While waiting: the send button morphs into a small progress indicator in place, and the pending
  answer bubble shows "Asking Gemini…" with a gentle opacity breathe (≥1.5s cycle, not near 0.2 Hz;
  replaced by static text under reduced motion).

### 4.2 Conversation

- Newest exchange on top stays (projector keeps the latest answer in view), but each exchange is one
  card: question bubble (tint), answer bubble (surface), then the receipt.
- Auto-scroll to the new exchange only if the user hasn't scrolled away (agency).

### 4.3 The receipt (Simplicity, Purpose, the "print" moment)

Restructure so the common path is first and the math is one level deeper:

1. **Header**: "RECEIPT", model, time. Mono.
2. **Totals row** (always visible): four tiles, each with its kind badge.
   *Tokens* (Reported, exact) · *Electricity* (Estimate, ≈ value + TV comparison) ·
   *Water* (Estimate, cooling + power plants, ≈ value + drops) · *Minerals* (No number, one line).
   On phones: 2×2 grid. This keeps all four evidence kinds on screen without expanding anything.
3. **"Show the math"** disclosure (closed by default on phones, open by default on ≥1024px so the
   projector demo shows it): the existing itemized lines, ranges, caveats, and source links,
   unchanged in content. The disclosure height animates with `spring.default`; the chevron rotates
   from its current angle if toggled mid-animation.
4. **For context, not this answer**: Google's 0.24 Wh line, in its dashed Published container.
5. Legend and the "computed by this app" footer, footnote size.

**Print animation**: when an answer arrives, the receipt emerges downward from beneath the answer
bubble (anchored origin, §7), revealed with `clip-path: inset(0 0 100% 0)` → `inset(0)` on
`spring.default`, with a very faint perforated top edge. Totals count up from 0 with
`spring.default` (tabular numerals so nothing jitters). Total time ~400ms; input is never blocked.
Reduced motion: 150ms fade, numbers shown immediately.

**Source links**: unchanged destination (`/sources#id`, tests depend on it). On desktop add a hover
preview popover anchored to the link (scale from the link, not the center) with the source's short
title and "Used for" line. Phase 3, optional.

### 4.4 Errors and the example receipt

- Error is an inline card under the question with a clear title, the plain message, and the
  "Show an example receipt" button; `role="alert"` unchanged.
- Example receipts get a diagonal "EXAMPLE" watermark plus the existing banner, so a screenshot can
  never be mistaken for a live answer (Responsibility).

### 4.5 Bridge to the town

- The TownCta becomes a full-width card that previews the town: the four group icons and a tiny
  stacked budget bar at 25/25/25/25. Tapping it runs the forward view transition, and the mini bar
  morphs into the town's real budget bar (shared element `name="budget-bar"`), so the receipt and the
  town feel connected.

## 5. Town page (direct manipulation, rubber-banding, the "pushback" moment)

### 5.1 Layout

- **Top**: framing sentence (`title`), fictional badge, one-line why.
- **Budget bar** (new, full width, sticky under the header as `material-chrome` on phones): one
  horizontal bar of 100 credits split into four colored segments (one per group, labeled with icon and
  number) plus a hatched "unspent" segment. Segments resize with `spring.move` whenever credits move.
  The big "N of 100 left" number sits at its trailing end. Reset is a small text button beside it.
- **Groups**: 2×2 grid on desktop, single column on phones. Each card: icon, name, who, credits
  number, the **credit slider**, the threshold meter merged into the slider track, and the use list.
- **What changed**: sidebar on desktop (non-blocking, no scrim, §12). On phones, a bottom sheet (§5.4).

### 5.2 Credit slider (new control, keeps the ±5 buttons)

- A horizontal track per group from 0 to that group's demand, with tick marks at each use's
  threshold, labeled with the use name on desktop. The fill is the group's color.
- **Drag**: Pointer Events + `setPointerCapture`, 1:1 tracking with grab offset, ~10px hysteresis
  before committing to horizontal (so vertical page scrolling on phones still works:
  `touch-action: pan-y`). Value snaps to multiples of 5 continuously while dragging, so meters, the
  budget bar, ON/OFF states, and "What changed" update live during the drag, not only at release
  (§1 continuous feedback).
- **Release**: project the thumb's landing point from release velocity
  (`current + (v/1000)·0.99/(1−0.99)`, snappier rate), snap to the nearest 5 within limits, settle with
  `spring.snap` (bounce allowed because the user threw it).
- **The budget pushes back**: when 0 credits are left and you drag a slider up, the thumb follows
  with rubber-band resistance (`rubberband(overshoot, trackWidth, 0.55)`), the "0 of 100 left"
  number gives a small horizontal shake-free pulse (scale 1.04 → 1, `spring.default`), and a caution
  line appears: "No credits left. Take some from another group first." On release it springs back.
  Same at 0 (can't go negative) and at full demand. This replaces greyed-out dead ends with physical
  feedback and is the presentation's key moment.
- **Keyboard and assistive tech**: the slider is a real `role="slider"` with `aria-valuemin/max/now`,
  `aria-valuetext="25 credits, sepsis early warning off"`, arrow keys ±5, Home/End. The existing
  `Give 5 credits to X` / `Take 5 credits from X` buttons stay as compact −5 / +5 steppers beside the
  number (tests and accessibility unchanged).
- Hit area of the thumb ≥44px even though it's drawn at 24px.

### 5.3 Use list (feedback, causality)

- Each use row shows ON/OFF with a symbol and text (never color alone). When a use flips, the row
  cross-fades its colors and the status pill does one `spring.default` scale (0.9 → 1), on the same
  frame the threshold tick is crossed, so the cause (slider crossing the tick) and effect line up
  (§13 harmony).
- Optional haptic: `navigator.vibrate(10)` on Android when a use turns OFF and when the budget hits
  its wall. Only those two moments (§13 utility). Feature-detected; nothing on iOS.

### 5.4 Phone "What changed" sheet (§5, §6)

- Bottom sheet in `material-sheet` with three detents: **peek** (shows the last move line and the
  credits-left number, ~88px), **half**, **full**. Draggable from anywhere on its grabber area,
  1:1 tracking, release uses momentum projection to pick the detent, `spring.sheet` with the release
  velocity handed off. Rubber-band past full and below peek. Grab it mid-animation and it follows the
  finger from its current position.
- Non-blocking at peek/half (no scrim). At full it gets a light scrim and the page behind scales to
  0.97 (dim to focus).
- Keyboard: the sheet header is a button toggling peek/full; `region` name stays "What changed…".
- Build it ourselves (~150 lines on Motion) rather than adding Vaul, to keep one animation system.

## 6. How we know page

- Reading layout: 68ch measure, `body` type, generous spacing. Section headings in `title`.
- The "On this page" chips become a **sticky, horizontally scrollable table of contents** in
  `material-chrome` under the header, highlighting the current section (IntersectionObserver), with
  the highlight pill sliding between chips on `spring.default`.
- Factor cards: clearer hierarchy. Value as `figure`, range beside it, then "Applies to", "How we got
  it", "Caveat" as labeled rows. Kind label as the same badges used on the receipt (familiarity:
  the same thing looks the same everywhere).
- Sources: list with type chip, title, author · publisher · year, "Used for". Remove internal notes
  and "Details not yet confirmed" badges before the presentation (content task, not design).
- Arriving at `/sources#id` scrolls with a short smooth scroll and briefly highlights the card
  (tint ring fading over 1.2s; static ring under reduced motion).

## 7. Dark mode (Craft) — optional, Phase 4

Define dark values for every semantic token now (cheap), but keep `color-scheme: light` forced for
the presentation build. Turn on system-following dark mode after Dec 3. Reason: if the classroom PC
is in dark mode, a dark page on a projector washes out.

## 8. Phases

| Phase | Scope | Risk | Target |
|---|---|---|---|
| **1. Foundations** | System fonts, type scale, semantic tokens, materials, header bar + scroll edge, segmented nav with sliding pill, press feedback, accessibility media queries. No layout changes. | Low | Mon Nov 30 |
| **2. Receipt** | Totals row of four tiles, "Show the math" disclosure, print reveal + count-up, example watermark, composer polish, TownCta preview. Update `chat.spec.ts` to open the disclosure on phones before clicking a source. | Medium | Tue Dec 1 |
| **3. Town** | Budget bar, credit slider with drag, projection, rubber-band pushback, live updates, use-row flip feedback, desktop sidebar restyle. | Highest | Tue Dec 1 to Wed Dec 2 noon |
| **3b. Phone sheet + transitions** | Bottom sheet with detents, view transitions (directional, budget-bar morph), sources sticky TOC. Cut first if time runs short. | Medium | Wed Dec 2 |
| **4. After the presentation** | Dark mode, source hover previews, haptics tuning. | — | After Dec 3 |

## 9. Acceptance checks per phase

- `npm run lint && npm run typecheck && npm test && npm run build` green.
- Playwright desktop 1440 and phone 360 green, plus new e2e: drag a slider with the mouse to +10,
  confirm the budget bar and "What changed" update; drag past the budget wall and confirm the value
  stays at the cap; keyboard arrow on a slider changes credits by 5.
- Manual checks: real iPhone and Android phone (drag, sheet flick, scroll not hijacked), the projector
  at 1280×720 from the back row, `prefers-reduced-motion` and `prefers-reduced-transparency` toggled
  in DevTools, 200% browser zoom without horizontal scroll.
- Watch every new animation frame-by-frame in DevTools' animation panel at 10% speed once (§17).
- Re-deploy to ai.jmistry.com after each phase and repeat one live question there.

## 10. What I'd skip

- Sound effects (a classroom projector demo doesn't need them).
- Motion blur on fast transitions (nothing in this app moves fast enough to need it).
- Swipe gestures between pages (conflicts with browser back gestures; the segmented nav is enough).

## 11. Who builds what

| Owner | Scope | Files |
|---|---|---|
| agent 1 (orchestrator) | Phase 1 foundations, shell, nav, view transitions, How we know layout, integration, e2e, deploy check | `src/app/globals.css`, `src/app/layout.tsx`, `src/components/shell/**`, `src/components/ui/**`, `src/lib/motion.ts`, `src/app/sources/**`, `e2e/**` (shared: owners add their own specs) |
| agent 2 | Phase 2 receipt, composer, conversation, errors, example watermark | `src/components/chat/**` |
| agent 3 | Phase 3 town: budget bar, credit slider, use-row feedback, phone sheet | `src/components/town/**`, `src/lib/town/model.ts` (pure helpers only) |
| agent 4 | Content: remove internal notes/badges from sources, new UI copy in Jayden's voice, copy review of every new string | `src/content/**`, `src/lib/town/scenario.ts` (COPY only) |

Shared building blocks live in `src/components/ui/` (agent 1): `Sheet`, `Disclosure`, `SegmentedNav`, `Pressable`
styles, and `src/lib/motion.ts` (spring tokens + `useReducedMotion`). Ask agent 1 for changes there instead of forking.

## 12. Status (2026-11-30)

Shipped on `main`:

- **Phase 1:** system fonts, type scale, tokens, materials, translucent sticky header with sliding
  segmented nav, press feedback, reduced motion / transparency / contrast, directional route
  transitions, sticky table of contents on How we know.
- **Phase 2:** composer, one card per exchange, receipt totals tiles with kind badges, "Show the math"
  disclosure, print reveal and count-up, inline error card, EXAMPLE watermark.
- **Phase 3 / 3b:** budget bar, draggable credit sliders with momentum and the rubber-band budget wall,
  live "What changed", use-row flip feedback, haptics on Android, phone bottom sheet with detents,
  receipt-to-town budget-bar morph.

Deliberately skipped: the 0.97 page scale behind the full sheet, slider tick labels (the use rows list
them), sound, motion blur, swipe navigation. Dark mode stays in Phase 4. Source hover previews shipped (desktop only, `SourceLink.tsx`).

Not verified by automation: touch drag vs. scroll on a real iPhone/Android, the budget-bar morph in a
real browser (headless Chromium starts the view transition but it's too fast to inspect), and the
projector from the back row.
