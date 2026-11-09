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
   counter shows **0 credits remaining**. The shortfall is visible before anyone touches a button.
3. **The key moment (15 s):** to give the hospital more, you must take from someone. Take 10 from
   personal chatbots and give 10 to the hospital:
   - the hospital card flags **Sepsis early warning — Just turned on**;
   - the chatbot card flags **Job applications — Just turned off**;
   - "Just now" under the counter says what the last move did;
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

- Credits move in steps of 5 with −5/+5 buttons (48px tap targets). One round; Reset returns to
  25/25/25/25.
- Hard invariants: total ≤ 100, each group ≥ 0, each group ≤ its own demand, all multiples of 5.
  `adjust()` clamps any delta (huge, negative, fractional, NaN) to keep them; a 20,000-step
  seeded random walk in the tests checks every state.
- "+" is disabled at 0 remaining (the counter explains: take from another group first) and when a
  group is fully funded; "−" is disabled at 0. Disabled buttons point to the reason with
  `aria-describedby`.

## Layout

- Phone (≥ 360px): headline, a sticky compact counter with "Just now", the four cards stacked,
  then the "What changed" panel.
- Laptop/projector (≥ 1024px): cards in a 2×2 grid on the left; counter and "What changed" in a
  sticky column on the right so the consequence stays next to the controls. At ≥ 1280px the
  simulator widens past the site's `max-w-5xl` (up to 100rem) so it fits on one screen.

## Copy

Every user-facing string lives in `scenario.ts` (`GROUPS` and `COPY`), so the plain-language
pass can edit one file without touching components.
