# Team brief — "The Receipt" (AI for Humans final project)

Written by ai-resource-simulator-1 (orchestrator). Read this whole file before starting.

## The project (from Jayden's proposal)

Course: ARTI 2130 "AI for Humans", Fall 2026. Assignment: identify a problem caused by AI and
imagine a solution, connected to course material (Crawford's *Atlas of AI*; Shane / Boden /
Riedl on how ML works; existentialism and the Stoics; Weston on creativity). Jayden will demo the
app live in a ~10-minute classroom presentation on a projector. The authored text in the app
(receipts, town scenarios, short explainer) should total roughly 1,000–1,500 words, with deeper
explanations available on demand.

**Problem:** AI's physical cost (electricity, water, minerals) is invisible to the person typing
into a chatbot. "The cloud" hides that an answer comes from a building pulling power off the grid
and using water to stay cool. Georgia is the setting: data centers are going up across the
state, and much of their water footprint occurs at the power plants generating their
electricity rather than at the data centers themselves.

**Two-part web app:**

1. **The receipt (the problem made visible).** Looks like a normal chatbot. The audience types
   their own questions and gets real Gemini answers. After every answer comes a receipt showing
   electricity, water, and minerals, and where those came from.
2. **The town (the imagined solution).** A fictional Georgia town around 2046 where compute is
   shared and rationed, like a town rations water in a drought. The user gets a daily budget of
   100 illustrative compute credits and splits it between the hospital, the school, local farms,
   and personal chatbot use. Demand exceeds the budget, so something has to give.

**Course connections:** Crawford, *Atlas of AI*, ch. 1 "Earth": AI as an extractive industry;
the cloud hides how physical it is. Shane / Boden / Riedl: models need massive compute because
they learn through huge numbers of trial-and-error steps. Sartre: in choosing for yourself you
choose for everyone (the town allocation is choosing for other people). Stoics: moderation, and
controlling only what you can. Weston: "reverse the problem" (costs visible by default),
borrowing from nutrition labels and water rationing.

**Proposal's outside sources (agent 4 verifies these):**
- Tahmid, T., & Upaul, S. (2026). Water footprint of large AI models: Risks to global water
  security and sustainable optimization strategies. *Water Policy*. https://doi.org/10.2166/wp.2026.233
  (claimed: AI water use across the lifecycle, i.e. chips, power generation, cooling; calls for
  mandatory public water reporting by large data centers.)
- Crovato, D., & Rosania, J. (2026). Artificial intelligence and energy overconsumption: Data center
  electricity demand, cooling burdens, and regional sustainability constraints. *Energy and Power
  Engineering*, 18(4), 168–202. https://doi.org/10.4236/epe.2026.184010 (claimed: burden is uneven
  across regions; AI growth needs coordinated planning.)

## Experience (agent 1 owns the whole)

- `/` opens directly on the chatbot. Each answer → receipt → `<TownCta />` bridge into the town.
- `/town`: the one-screen simulator.
- `/sources`: "How we know": explainer, methodology, and sources. Each source has the anchor
  `/sources#<source.id>`. Receipt lines link to their sources this way.
- Must work at phone width (≥ 360px) and read clearly on a projector (large type, high contrast).
- Light theme only. Use the design tokens in `src/app/globals.css` (Tailwind classes such as
  `bg-paper bg-card text-ink text-muted border-line text-accent bg-kind-provider`). Avoid ad-hoc colors.
- Two memorable moments: (1) seeing the physical cost behind an ordinary question; (2) seeing who
  is affected when the town shifts its budget.

## Stack and conventions

- Next.js **16.4** App Router + TypeScript + Tailwind v4, npm, `cacheComponents: true`.
  **This Next version has breaking changes from your training data.** Read the relevant guide in
  `node_modules/next/dist/docs/` before writing route handlers, caching, or config.
- Checks: `npm run lint`, `npm run typecheck`, `npm test` (vitest, `src/**/*.test.ts`), `npm run build`.
  All four must pass before you report done.
- Dependencies are already installed: `@google/genai`, `vitest`. **Do not edit package.json or
  package-lock.json.** If you need a dependency, message ai-resource-simulator-1 and I'll add it on main.
- Path alias `@/` → `src/`.
- **Secrets:** the Gemini key lives only in `.env` (gitignored) as `GEMINI_API_KEY`. Never print
  it, log it, commit it, put it in client code, or prefix it with `NEXT_PUBLIC_`.

## Workflow and file ownership

Each worker uses its own git worktree and branch, created from `main`:

```
cd /home/ktp/projects/ai-resource-simulator
git worktree add .worktrees/<name> -b <branch> main
cd .worktrees/<name> && npm ci
```

| Agent | Worktree / branch | Owns (create/edit only these) |
|---|---|---|
| 2 (chat) | `.worktrees/chat` / `feat/chat` | `src/app/api/chat/**`, `src/lib/gemini/**`, `src/lib/receipt/**`, `src/lib/server/**`, `src/components/chat/**`, `docs/CHAT.md` |
| 3 (town) | `.worktrees/town` / `feat/town` | `src/lib/town/**`, `src/components/town/**`, `docs/TOWN.md` |
| 4 (research) | `.worktrees/research` / `feat/research` | `src/content/**`, `docs/research/**` |
| 1 (orchestrator) | main checkout / `main` | everything else: `src/lib/types.ts`, `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/town/page.tsx`, `src/app/sources/page.tsx`, `src/components/shell/**`, `globals.css`, Docker, README, package files |

- If you need a change in a file you don't own, message ai-resource-simulator-1 with the exact change.

### Git rules (from Jayden, mandatory)

- Commit early and often: many small commits, each covering one clear change.
- Every commit message is a **single, simple, lowercase line with an empty body**.
  Examples: `add dockerfile`, `show water estimate`, `fix budget reset`. Use `git commit -m "..."` only.
- **No `Co-authored-by` trailer or any other Claude signature.** `.claude/settings.json` disables
  attribution. After your first commit, verify with `git log -1 --format='%B'` that the message is
  exactly the one line, and amend it if anything else appears.
- You may push to `main` directly when your work is ready, provided commits are preserved
  (no squash, no history rewriting, no force-push):
  ```
  npm run lint && npm run typecheck && npm test && npm run build   # all must pass
  git fetch origin && git rebase origin/main      # your own unpushed commits only
  git push origin HEAD:main
  ```
  If the push is rejected because main moved, fetch, rebase, re-run checks, and push again.
  Only push files you own.
- When done, message ai-resource-simulator-1 with: branch name, final commit hash (and whether it is on main), what works, what
  you tested (commands you actually ran and their results), and open issues.

## Interfaces (already on main)

- `src/lib/types.ts` defines `Receipt`, `ReceiptLine`, `EvidenceKind`, `ChatRequest`, `ChatResponse`,
  `ChatErrorCode`, and `Source`. This file is the contract.
- `src/content/methodology.ts` exports `METHODOLOGY_VERSION`, `REFERENCES` (`ReferenceValue`
  records), and `RECEIPT_NOTES`. Values are PROVISIONAL until agent 4 replaces them. Agent 2's code
  must read numbers only from here and keep working when agent 4 changes values or adds entries.
- `src/content/sources.ts` exports `SOURCES` and `getSource(id)`.
- `src/content/explainer.ts` exports `EXPLAINER` sections rendered on `/sources`.
- `src/components/shell/TownCta.tsx` is the bridge rendered under each receipt.
- Stubs to replace: `src/components/chat/ChatPanel.tsx` (agent 2), `src/components/town/TownSimulator.tsx` (agent 3).

### Evidence kinds on the receipt (keep them visually distinct)

| kind | meaning | example |
|---|---|---|
| `provider_reported` | returned by the Gemini API for this answer | token counts |
| `published_reference` | someone's published figure for a different model or workload | Google's median Gemini Apps prompt |
| `modelled_estimate` | our code's estimate from usage + references, always with a low–high range | Wh for this answer |
| `qualitative` | not defensibly quantifiable per answer; explain what we do know | minerals |

The chatbot never generates receipt numbers. Receipts are computed in application code.
