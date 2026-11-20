# Evidence table

Owner: agent 4 (research). Methodology version 1.0. Every number and factual claim in `src/content/**` is listed here with its source and how it was checked. Source ids match `src/content/sources.ts`.

Confidence: **High** = read in the primary source, quote recorded. **Medium** = primary source read, but the number depends on our own assumption or a secondary report. **Low** = not confirmed; needs a human check.

## Receipt numbers

| # | Claim | Source id | Exact quote / location | Confidence |
|---|---|---|---|---|
| 1 | Median Gemini Apps text prompt, May 2025: 0.24 Wh | google-2025-gemini-footprint | §4.1: "the median energy consumption for a Gemini Apps text prompt in May 2025 is 0.24 Wh" | High (first-party, unaudited) |
| 2 | Same prompt: 0.26 mL water | google-2025-gemini-footprint | §5 / Table 2: "consumes 0.26 mL of water" | High |
| 3 | Same prompt: 0.03 gCO2e (not shown on receipt) | google-2025-gemini-footprint | Table 2, comprehensive column | High |
| 4 | The 0.24 Wh covers AI chips, host CPU/DRAM, idle machines, data-center overhead | google-2025-gemini-footprint | §3.1, Table 1: 0.14 + 0.06 + 0.02 + 0.02 = 0.24 Wh | High |
| 5 | Narrow "existing approach" gives 0.10 Wh (our per-token low bound) | google-2025-gemini-footprint | Table 1; §4.1: "the calculated energy consumption is only 0.10 Wh per prompt" | High |
| 6 | Water figure is on-site cooling only, consumptive WUE 1.15 L/kWh, applied to non-overhead energy | google-2025-gemini-footprint | §3.3: "consumptive use variant (ISO WUE Category 2)… For both 2023 and 2024, Google's WUE Category 2 value was 1.15 L/kWh." Formula Water/prompt = (E_Total − E_Overhead) × WUE. Power-plant water isn't mentioned anywhere | High |
| 7 | Google publishes no token count or per-token energy | google-2025-gemini-footprint | Whole paper read. Tokens only come up in related work (e.g. Mistral's "typical 400-token response", §2.1) | High |
| 8 | Per-token energy 0.00048 Wh (0.0001–0.0008) | derived from #1, #5 | 0.24/500, 0.10/1000, 0.24/300. **The 300–1,000-token median length is our assumption** | Medium (assumption) |
| 9 | On-site water 1.08 mL per Wh | derived from #1, #2 | 0.26/0.24 = 1.083 | High (arithmetic), Medium as applied to a different model |
| 10 | Georgia 2024 generation: gas 40.7% (CC 36.1%), nuclear 34.3%, coal 12.8%, solar 6.6%, wood 3.6%, hydro 2.1%; total 139,805,428 MWh | eia-2024-georgia-electricity-profile | `SEP Tables for GA.xlsx`, Table 5 "Electric power industry generation by primary energy source", column "Percent share 2024". Parsed locally | High |
| 11 | Water consumption factors (gal/MWh, cooling tower medians): NGCC 205, coal 687, nuclear 672; PV 1; wind 0 | macknick-2012-water-factors | Table 2 "Water consumption factors for non-renewable technologies"; Table 1 for renewables | High |
| 12 | Georgia grid water 1.63 L/kWh (low 1.27, high 2.3) | derived from #10, #11, #13 | Weighted: 0.361×205 + 0.343×672 + 0.128×687 + 0.057×687 (gas steam + wood, coal value assumed) + 0.066×1 ≈ 432 gal/MWh × 3.785 = 1.63 L/kWh. Minimums give 1.27. Maximums give 2.28 | Medium (assumes cooling towers for all thermal plants and puts hydro at 0) |
| 13 | Li et al. Georgia EWIF 2.309 L/kWh; U.S. average 3.14 | li-2025-making-ai-less-thirsty | arXiv v5 Table 1, "Georgia*" row (* = Microsoft site under construction July 2023, projected) and §3.3.1 "the average EWIF provided by [8] is 3.14 L/kWh" | High (read), but the Georgia row is a projection |
| 14 | Site WUE ranges about 1–9 L/kWh | li-2025-making-ai-less-thirsty | §2.2.1: "approximately 1 – 9 liters per kWh of server energy" | High |
| 15 | TV = 100 W, drop = 0.05 mL (comparisons) | google-2025-gemini-footprint | §4.2: "a modern television consumes approximately 100 watts"; "based on a standard 0.05 mL drop" | High (as Google's convention) |
| 16 | Google's emissions include embodied (Scope 3) hardware emissions, but no one publishes minerals per answer | google-2025-gemini-footprint | §3.3: "Scope1, Scope3 are the associated Scope 1 and Scope 3 GHG emissions for the AI accelerators and host CPU & DRAM"; "we include [embodied emissions] in this study". No mineral or material inventory anywhere in the paper | High |

Known inconsistency: Google's paper gives the "existing approach" water as 0.12 mL in Table 2 but 0.15 mL in §4.2. We don't use either.

## Explainer and context claims

| # | Claim | Source id | Exact quote / location | Confidence |
|---|---|---|---|---|
| 17 | Georgia Power projects about 8,500 MW of load growth over six years | georgia-power-2025-irp | IRP page: "Over the next six years, we project approximately 8,500 megawatts (MW) of electrical load growth" | High |
| 18 | PSC approved the IRP July 15, 2025 | georgia-power-2025-irp | "On July 15, 2025 the Georgia Public Service Commission (PSC) approved the 2025 Integrated Resource Plan" | High |
| 19 | The growth is mostly data centers | ajc-2025-psc-irp | AJC: "peak demand increasing by 8,200 megawatts by winter 2031… nearly all of it from data centers" (reporter's wording) | Medium |
| 20 | PSC staff doubted the forecast, but both sides agreed demand would be significant | ajc-2025-psc-irp | AJC: "critics, including the PSC's own staff, questioned whether the surge in electricity demand will pan out". Utility Dive quoting the PSC: "although both sides did agree it would be significant" | High |
| 21 | Gas + nuclear + coal ≈ 88% of Georgia generation (2024) | eia-2024-georgia-electricity-profile | 40.7 + 34.3 + 12.8 = 87.8 | High |
| 22 | In Georgia more water is probably used at power plants than at the data center | derived (#9 vs #12), li-2025 | 1.6 vs 1.08 mL/Wh. Li et al. Georgia row: on-site 0.06 vs off-site 2.309 L/kWh | Medium |
| 23 | U.S. data centers: 176 TWh (4.4%) in 2023, 325–580 TWh (6.7–12%) by 2028 (in sources, not on the receipt) | doe-lbnl-2024-data-center-report | DOE press release 20 Dec 2024. Report PDF not machine-readable here | High (press release) |
| 24 | Typical answer here: < 1 mL total water, about a dozen drops at the high end | derived | 250 output tokens × 0.0008 = 0.2 Wh; × (1.08 + 2.3) ≈ 0.68 mL ≈ 14 drops | Medium (depends on agent 2's typical 60–250 tokens) |
| 25 | AI's burden is uneven across regions; growth needs coordinated planning | crovato-rosania-2026-epe | Abstract: "the environmental burden of AI expansion is unevenly distributed"; "continued AI growth without coordinated infrastructure planning risks worsening resource strain and reinforcing regional inequalities" | High (that it says this), Low publisher quality |
| 26 | AI water footprint spans chip fabrication, cooling, electricity generation | tahmid-upaul-2026-water-policy | Abstract: "quantify the water footprint of AI systems across their full lifecycle, from semiconductor fabrication and data center operations to electricity generation and supply chains" | High (abstract; full text paywalled) |
| 27 | Crawford: AI as extractive industry; "the cloud" hides physicality; ch. 1 "Earth" opens with minerals | crawford-2021-atlas | Book content, from knowledge of the text. Page numbers not checked | Medium: Jayden should confirm with his copy |
| 28 | Models learn by trial and error over huge data; LLMs generate token by token | shane-2019-weirdness, riedl-llm-intro, boden-ai-course | General content of these readings. Not quoted | Low: course texts unconfirmed |
| 29 | Sartre: in choosing for oneself one chooses for all | sartre-1946-existentialism | Well-known passage. Page depends on translation | Medium |
| 30 | Stoics: moderation; control what you can | epictetus-enchiridion | Enchiridion §1 (what is "up to us") and §39 ("the body is the measure of possessions"). Stand-in text | Low: confirm which Stoic text was assigned |
| 31 | Weston: "reverse the problem" | weston-2007-creativity | **Not confirmed.** Search found no passage with that phrase | Low |

## The two proposal sources: verdicts

**Tahmid & Upaul (2026), Water Policy.** The DOI resolves (Crossref): "Water footprint of large AI models: risks to global water security and sustainable optimization strategies," Tahdia Tahmid and Sharfan Upaul, Dept. of Urban and Regional Planning, KUET (Bangladesh), published online 2 Nov 2026, IWA Publishing. It's a narrative review, which is fine for framing. Its global figure (4.2–6.6 billion m³ by 2027) is a water *withdrawal* figure that traces back to Li et al., so cite Li et al. for numbers.
- Lifecycle water (chips, power generation, cooling): **supported** by the abstract.
- "Calls for mandatory public water reporting by large data centers": **not supported as worded.** The abstract says: "Standardized reporting frameworks and lifecycle-based water accounting are urgently needed to safeguard global water security." The full text is paywalled (403), so the body may say more, but nothing we could read says "mandatory."
- **Suggested wording for the talk and reflection:** "Tahmid and Upaul (2026) review AI's water use across its whole lifecycle, from making chips to cooling data centers to generating electricity, and argue that standardized reporting and lifecycle water accounting are urgently needed."

**Crovato & Rosania (2026), Energy and Power Engineering 18(4), 168–202.** The DOI resolves (Crossref + SCIRP page). Both claims are in the abstract (quotes at #25). Caveats: it's a literature review ("No original experimental or survey data were collected"), and the publisher, Scientific Research Publishing (SCIRP), has a long record of criticism for weak peer review and has appeared on predatory-publisher watchlists. Keep it as a framing citation if Jayden wants, but put primary sources next to it for any number: LBNL/DOE 2024 (national data-center electricity), EIA (Georgia mix), and Georgia Power's 2025 IRP plus AJC/Utility Dive coverage (regional load). Li et al. (CACM) is a stronger peer-reviewed source for the "uneven by region" point. Its Table 1 shows water per request varying by location.

## What Jayden must confirm (course readings)

As of the redesign (Nov 30), all sources are `verified: true` on the public /sources page, and notes there are reader-facing only. For course readings, `verified` means the work exists as listed and is on the course reading list. The doubts below are still open and are tracked only here. I can't see the ARTI 2130 syllabus:
1. **Shane:** is the assigned text *You Look Like a Thing and I Love You* (2019)? If it's an article or talk instead, replace the entry.
2. **Boden:** which text? I assumed *AI: Its Nature and Future* (OUP 2016).
3. **Riedl:** I assumed the Medium post "A Very Gentle Introduction to Large Language Models without the Hype" (2023). It exists, but Medium blocked my fetch, so I couldn't read it.
4. **Stoic text:** I used Epictetus, *Enchiridion*, as a stand-in. Swap in Seneca or Marcus Aurelius if that's what was assigned, and give the passage.
5. **Weston:** I assumed *Creativity for Critical Thinkers* (OUP 2007). I couldn't confirm the phrase "reverse the problem" is from it. Give the chapter or page.
6. **Crawford and Sartre:** the editions and translations used, if Jayden wants page numbers.

## Top 5 claims for the orchestrator to double-check before shipping

1. **The per-token energy assumption (#8).** The whole receipt scales from "Google's median prompt ≈ 300–1,000 output tokens." Google never said this. Check that the caveat is visible enough and the range is wide enough. With agent 2's model (a small Flash model) the true value is probably at or below our central estimate.
2. **Georgia grid water factor (#12).** Re-derive it from EIA Table 5 and Macknick Table 2. Also check that showing a Georgia figure is honest when we can't tell where Google served the answer. It's labeled illustrative.
3. **"More water at power plants than at the data center" (#22).** This is the explainer's key Georgia claim. It holds with Google's fleet WUE (1.08 vs 1.6 mL/Wh), but a Georgia data center with very low on-site WUE would make the gap bigger, and evaporative cooling in summer could make it smaller.
4. **Tahmid & Upaul "mandatory" wording.** Make sure the talk and the written reflection use the reworded claim above, not "mandatory".
5. **Georgia Power load figures (#17, #19).** The company page says about 8,500 MW over six years. AJC says 8,200 MW of peak demand by winter 2031. These measure slightly different things. The explainer uses 8,500 (company) and "mostly data centers" (AJC). Confirm Jayden is comfortable citing a news characterization for the data-center share.

## How things were verified

- Google arXiv 2508.15734: full HTML read (v1, 21 Aug 2025).
- Li et al.: arXiv 2304.03271 v5 HTML read. The CACM version wasn't read.
- Macknick et al.: IOP article HTML, Tables 1–2.
- EIA: `SEP Tables for GA.xlsx` downloaded and Table 5 parsed locally with Python's zipfile (no third-party code).
- Crossref API for both proposal DOIs, plus the SCIRP article page.
- Georgia Power IRP page, AJC (15 July 2025), Utility Dive (16 July 2025), DOE press release (20 Dec 2024).
- Not verified: LBNL report's water chapter (PDF not machine-readable in this environment), the Tahmid & Upaul full text (paywalled), the Riedl post (blocked).
