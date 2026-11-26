# The town: design note

Owner: agent 3. Code: `src/lib/town/scenario.ts` (all data and copy), `src/lib/town/model.ts`
(pure logic, tested in `model.test.ts`), `src/components/town/**` (UI).

## The idea

The receipt shows what one answer costs. The town shows what happens when that cost is
visible and shared. In **Sweetgum Ford, Georgia** (fictional) in 2046, the town gets 100
illustrative compute credits a day and has to split them, the way towns ration water in a
drought. Requests add up to 160, so 60 credits' worth of help goes unfunded no matter what.

Course links: Sartre (choosing for yourself is choosing for everyone: here you literally choose
for 11,000 neighbors) and Stoic moderation (spend within a limit; control what you can).

## The 30-second read

1. **Headline (5 s):** "It's 2046. Sweetgum Ford gets 100 compute credits today. Demand is 160.
   You decide who gets what." A badge says the town and numbers are fictional.
2. **Starting state (10 s):** an even 25/25/25/25 split. Every group already has at least one
   use switched **OFF** (red, ✕, struck through, with what that means for people), and the
   budget bar shows **0 of 100 left**. The shortfall is visible before anyone touches a button.
3. **The key moment (15 s):** to give the hospital more, you must take from someone. Take 10 from
   personal chatbots and give 10 to the hospital:
   - the hospital card flags **Sepsis early warning — Just turned on**;
   - the chatbot card flags **Job applications — Just turned off**;
   - "Just now" (sidebar, or the phone sheet's peek) says what the last move did;
   - "What changed from the even split" lists every group that moved: `Hospital +10 → ✓ Nurses
     get a sepsis alert about 6 hours before a patient crashes` and `Personal chatbots −10 → ✕
     Job seekers write résumés and cover letters on their own today`.

Status never relies on color alone: every use has an ON/OFF text badge plus ✓/✕, and deltas
carry a +/− sign.

## Scenario table

Uses unlock in priority order. A use is on when the group's credits reach its threshold
(cumulative cost). Credits between thresholds are held but do nothing yet; the card says how
many more unlock the next use.

| Group | Use | Cost | On at | At the 25 start |
|---|---|---:|---:|---|
| 🏥 Hospital (40) | Overnight stroke-scan triage | 15 | 15 | ON |
| | Sepsis early warning | 15 | 30 | off |
| | Discharge papers translated | 10 | 40 | off |
| 📚 School (35) | Reading tutor | 15 | 15 | ON |
| | Math practice that adapts | 10 | 25 | ON |
| | Feedback on college essays | 10 | 35 | off |
| 🌾 Local farms (40) | Drought irrigation schedule (saves ~2M gallons) | 10 | 10 | ON |
| | Frost alerts | 5 | 15 | ON |
| | Crop-disease photo check | 10 | 25 | ON |
| | Harvest forecast for the co-op | 15 | 40 | off |
| 💬 Personal chatbots (45) | Homework help | 10 | 10 | ON |
| | Job applications | 10 | 20 | ON |
| | Everyday questions | 10 | 30 | off |
| | Entertainment and AI images | 15 | 45 | off |
| **Total demand** | | **160** | | budget 100 |

Note: the hospital starts with 10 "stranded" credits (25, but the next use needs 30). That is
deliberate: one +5 there is the cheapest visible win.

## Rules (enforced in `model.ts`, tested)

- Credits move in steps of 5: drag a group's slider, use its −5/+5 steppers (44px), or focus the
  slider and use the arrow keys (±5), Page Up/Down (±10), Home and End. One round; Reset returns
  to 25/25/25/25.
- Hard invariants: total ≤ 100, each group ≥ 0, each group ≤ its own demand, all multiples of 5.
  `adjust()` (steppers) and `setCredits()` (slider) clamp any input to keep them, and seeded
  20,000-step random walks in the tests check every state.
- "+" is disabled at 0 left and when a group is fully funded; "−" is disabled at 0. Disabled
  buttons point to the reason with `aria-describedby`.

## Controls and motion (redesign, docs/REDESIGN.md §5)

- **Budget bar:** one bar of 100 split into the four group colors plus a hatched "unspent"
  stretch, with "N of 100 left" and Reset at its end. Sticky under the header. Segments resize on
  `springs.move`. It shares `ViewTransition name="budget-bar"` with the mini bar on the Ask page.
- **Credit slider:** 1:1 drag that keeps the grab offset, 10px hysteresis so phones still scroll,
  live snapping to 5 (cards, bar and "What changed" update during the drag). On release, Apple's
  momentum projection (rate 0.99) picks the step and `springs.snap` settles with the release
  velocity. Ticks mark where each use switches on.
- **The budget pushes back:** dragging past what's left (or past full, or below 0) rubber-bands,
  the "left" number pulses, and a caution line shows for 4 seconds; on release the thumb springs
  back. Android gets a 10ms buzz at the wall and when a use turns off. Nothing else buzzes.
- **Use rows:** the ON/OFF pill (always ✓/✕ plus text) pops 0.9 → 1 the moment the slider crosses
  the tick.
- Reduced motion: springs become 150ms fades and the pulse becomes an opacity blink.

## Layout

- Phone (≥ 360px): headline, sticky budget bar, the four cards stacked, and a "What changed"
  bottom sheet with peek (last move and credits left), half, and full detents. Drag or flick the
  sheet's header; the header button toggles peek and full for keyboard users; Escape closes it.
- Laptop/projector (≥ 1024px): cards in a 2×2 grid; "What changed" in a sticky sidebar with the
  last move on top, no scrim. At ≥ 1280px the simulator widens past the site's `max-w-5xl`.

## Copy

Every user-facing string lives in `scenario.ts` (`GROUPS` and `COPY`) or `src/content/ui.ts` (`UI_COPY.town`), so the plain-language
pass can edit one file without touching components.
