/**
 * Source registry. Owner: agent 4 (research).
 * Every receipt line's sourceIds must resolve here. `verified: true` means agent 4 read the
 * source (or its official metadata) and confirmed it supports the `supports` sentence.
 * Evidence table with exact quotes: docs/research/EVIDENCE.md.
 */
import type { Source } from "@/lib/types";

export const SOURCES: Source[] = [
  // ---- Evidence behind the receipt ----
  {
    id: "google-2025-gemini-footprint",
    short: "Google (2025)",
    title: "Measuring the environmental impact of delivering AI at Google Scale",
    authors: "Elsworth, C., Huang, K., Patterson, D., et al. (12 Google authors)",
    year: 2025,
    publisher: "arXiv:2508.15734 (Google technical paper, 21 Aug 2025)",
    url: "https://arxiv.org/abs/2508.15734",
    type: "primary_disclosure",
    supports:
      "The median Gemini Apps text prompt in May 2025 used 0.24 Wh of electricity and 0.26 mL of data-center cooling water. We use it as the anchor for our per-token energy estimate and on-site water ratio.",
    verified: true,
    notes:
      "First-party, not independently audited. The water figure covers data-center cooling only (consumptive WUE 1.15 L/kWh) and leaves out water used at power plants. The paper gives no token counts. A narrower 'existing approach' (AI chips only, top-10% most efficient data centers) gives 0.10 Wh. Google's companion blog: https://cloud.google.com/blog/products/infrastructure/measuring-the-environmental-impact-of-ai-inference",
  },
  {
    id: "li-2025-making-ai-less-thirsty",
    short: "Li et al. (2025)",
    title:
      "Making AI Less \"Thirsty\": Uncovering and Addressing the Secret Water Footprint of AI Models",
    authors: "Li, P., Yang, J., Islam, M. A., & Ren, S.",
    year: 2025,
    publisher: "Communications of the ACM (arXiv:2304.03271 v5)",
    url: "https://arxiv.org/abs/2304.03271",
    type: "peer_reviewed",
    supports:
      "AI's water footprint includes on-site cooling water plus water consumed generating its electricity. Their Georgia factor (2.309 L/kWh) sets the high end of our off-site water range.",
    verified: true,
    notes:
      "Read via arXiv v5 (accepted by CACM); the CACM page numbers weren't checked. The Georgia row (Table 1) is a Microsoft data center that was under construction in July 2023, with projected values. The off-site factor comes from WRI (Reig et al. 2020) and includes hydropower evaporation.",
  },
  {
    id: "macknick-2012-water-factors",
    short: "Macknick et al. (2012)",
    title:
      "Operational water consumption and withdrawal factors for electricity generating technologies: a review of existing literature",
    authors: "Macknick, J., Newmark, R., Heath, G., & Hallett, K. C. (NREL)",
    year: 2012,
    publisher: "Environmental Research Letters 7, 045802",
    url: "https://doi.org/10.1088/1748-9326/7/4/045802",
    type: "peer_reviewed",
    supports:
      "Water consumed per MWh by each type of power plant (e.g. cooling-tower nuclear 672 gal/MWh, coal 687, gas combined-cycle 205, solar PV about 1), used to build our Georgia grid water factor.",
    verified: true,
    notes:
      "Factors are national medians that don't depend on location. The paper says cooling-tower plants can differ by about 17% depending on where they are.",
  },
  {
    id: "eia-2024-georgia-electricity-profile",
    short: "EIA (2025)",
    title: "Georgia Electricity Profile 2024 (State Electricity Profiles, Table 5: net generation by source)",
    authors: "U.S. Energy Information Administration",
    year: 2025,
    publisher: "U.S. Energy Information Administration (released 10 Nov 2025)",
    url: "https://www.eia.gov/electricity/state/georgia/",
    type: "primary_disclosure",
    supports:
      "In 2024 Georgia generated 139.8 million MWh: natural gas 40.7%, nuclear 34.3%, coal 12.8%, solar 6.6%, wood 3.6%, hydro 2.1%.",
    verified: true,
    notes: "Shares are from the state tables spreadsheet (SEP Tables for GA.xlsx, Table 5).",
  },
  {
    id: "doe-lbnl-2024-data-center-report",
    short: "LBNL / DOE (2024)",
    title: "2024 United States Data Center Energy Usage Report",
    authors: "Shehabi, A., et al. (Lawrence Berkeley National Laboratory)",
    year: 2024,
    publisher: "Lawrence Berkeley National Laboratory, LBNL-2001637, for the U.S. Department of Energy",
    url: "https://www.energy.gov/articles/doe-releases-new-report-evaluating-increase-electricity-demand-data-centers",
    type: "report",
    supports:
      "U.S. data centers used about 176 TWh (4.4% of U.S. electricity) in 2023, which could rise to 325–580 TWh (6.7–12%) by 2028.",
    verified: true,
    notes:
      "Figures checked against DOE's 20 Dec 2024 press release. The report PDF's water chapter wasn't machine-readable, so we use no water numbers from it.",
  },
  {
    id: "georgia-power-2025-irp",
    short: "Georgia Power (2025)",
    title: "2025 Integrated Resource Plan",
    authors: "Georgia Power",
    year: 2025,
    publisher: "Georgia Power / Georgia Public Service Commission (Docket 56002)",
    url: "https://www.georgiapower.com/about/company/filings/irp.html",
    type: "primary_disclosure",
    supports:
      "Georgia Power projects about 8,500 MW of load growth over six years, and the PSC approved the plan on July 15, 2025.",
    verified: true,
    notes:
      "Company page. The page doesn't say how much of the growth is data centers, so we don't put a number on that.",
  },

  {
    id: "ajc-2025-psc-irp",
    short: "AJC (2025)",
    title: "PSC OKs energy plan for Georgia Power, locking in reliance on fossil fuels",
    authors: "Kann, D.",
    year: 2025,
    publisher: "The Atlanta Journal-Constitution, 15 July 2025",
    url: "https://www.ajc.com/business/2025/07/psc-oks-energy-plan-for-georgia-power-locking-in-reliance-on-fossil-fuels",
    type: "news",
    supports:
      "Georgia Power's forecast of 8,200 MW of new peak demand by winter 2031 is 'nearly all of it from data centers', and PSC staff questioned whether that demand will materialize.",
    verified: true,
    notes:
      "News report. The 'nearly all from data centers' wording is the reporter's. Utility Dive (Walton, 16 July 2025, https://www.utilitydive.com/news/georgia-power-irp-coal-gas-plants-data-centers/753170/) quotes the PSC: staff and the company 'disagreed over the amount of new energy large load customers were expected to consume', 'although both sides did agree it would be significant.'",
  },

  // ---- Sources from Jayden's proposal ----
  {
    id: "tahmid-upaul-2026-water-policy",
    short: "Tahmid & Upaul (2026)",
    title:
      "Water footprint of large AI models: risks to global water security and sustainable optimization strategies",
    authors: "Tahmid, T., & Upaul, S. (Khulna University of Engineering & Technology)",
    year: 2026,
    publisher: "Water Policy (IWA Publishing), published online 2 Nov 2026",
    url: "https://doi.org/10.2166/wp.2026.233",
    type: "peer_reviewed",
    supports:
      "AI's water footprint spans its whole lifecycle: chip fabrication, data-center cooling and electricity generation.",
    verified: true,
    notes:
      "Narrative review, verified from Crossref metadata and the abstract (full text paywalled). The abstract calls for 'standardized reporting frameworks and lifecycle-based water accounting'. It does not say 'mandatory' public reporting, so describe it as calling for standardized reporting.",
  },
  {
    id: "crovato-rosania-2026-epe",
    short: "Crovato & Rosania (2026)",
    title:
      "Artificial Intelligence and Energy Overconsumption: Data Center Electricity Demand, Cooling Burdens, and Regional Sustainability Constraints",
    authors: "Crovato, D., & Rosania, J.",
    year: 2026,
    publisher: "Energy and Power Engineering 18(4), 168–202 (Scientific Research Publishing)",
    url: "https://doi.org/10.4236/epe.2026.184010",
    type: "peer_reviewed",
    supports:
      "The environmental burden of AI expansion is unevenly distributed across regions, and AI growth without coordinated infrastructure planning risks worsening resource strain.",
    verified: true,
    notes:
      "Literature review with no original data. Published by SCIRP, a publisher often criticized for weak peer review. Fine for framing, but numbers should come from primary sources (LBNL/DOE, EIA, Georgia Power).",
  },

  // ---- Course readings ----
  {
    id: "crawford-2021-atlas",
    short: "Crawford (2021)",
    title: "Atlas of AI: Power, Politics, and the Planetary Costs of Artificial Intelligence (ch. 1, \"Earth\")",
    authors: "Crawford, K.",
    year: 2021,
    publisher: "Yale University Press",
    url: "https://yalebooks.yale.edu/book/9780300264630/atlas-of-ai/",
    type: "course",
    supports:
      "AI is an extractive industry built from minerals, energy and water, and the language of 'the cloud' hides how physical it is.",
    verified: true,
    notes: "Course reading. ISBN in the URL is the paperback edition; page numbers depend on edition.",
  },
  {
    id: "shane-2019-weirdness",
    short: "Shane (2019)",
    title: "You Look Like a Thing and I Love You: How Artificial Intelligence Works and Why It's Making the World a Weirder Place",
    authors: "Shane, J.",
    year: 2019,
    publisher: "Voracious / Little, Brown and Company",
    url: "https://www.janelleshane.com/book-you-look-like-a-thing",
    type: "course",
    supports:
      "Machine learning models learn by trial and error over huge numbers of examples, which is why they need so much computing.",
    verified: false,
    notes: "Book exists. Not confirmed this is the specific Shane text assigned in ARTI 2130. Jayden should check.",
  },
  {
    id: "boden-ai-course",
    short: "Boden",
    title: "AI: Its Nature and Future",
    authors: "Boden, M. A.",
    year: 2016,
    publisher: "Oxford University Press",
    url: "https://global.oup.com/academic/product/ai-9780198777984",
    type: "course",
    supports: "Background on how AI systems are built and what they can and can't do.",
    verified: false,
    notes: "Assumed to be the assigned Boden text. Jayden should confirm the title and edition.",
  },
  {
    id: "riedl-llm-intro",
    short: "Riedl (2023)",
    title: "A Very Gentle Introduction to Large Language Models without the Hype",
    authors: "Riedl, M.",
    year: 2023,
    publisher: "Medium",
    url: "https://mark-riedl.medium.com/a-very-gentle-introduction-to-large-language-models-without-the-hype-5f67941fa59e",
    type: "course",
    supports:
      "Large language models generate text one token at a time, so each word of an answer costs computation.",
    verified: false,
    notes: "Assumed to be the assigned Riedl reading. Jayden should confirm. URL not checked.",
  },
  {
    id: "sartre-1946-existentialism",
    short: "Sartre (1946)",
    title: "Existentialism Is a Humanism",
    authors: "Sartre, J.-P. (trans. C. Macomber)",
    year: 1946,
    publisher: "Lecture 1945, published 1946; English translation Yale University Press, 2007",
    url: "https://yalebooks.yale.edu/book/9780300115468/existentialism-is-a-humanism/",
    type: "course",
    supports:
      "In choosing for ourselves we choose for all people, so a choice about how to share a resource is a choice about what kind of community we want.",
    verified: true,
    notes: "Course reading. The translation the course used isn't confirmed.",
  },
  {
    id: "epictetus-enchiridion",
    short: "Epictetus, Enchiridion",
    title: "Enchiridion (Handbook)",
    authors: "Epictetus (recorded by Arrian)",
    year: 125,
    publisher: "c. 125 CE; many translations",
    url: "https://classics.mit.edu/Epictetus/epicench.html",
    type: "course",
    supports:
      "Stoic teaching that some things are within our control and others aren't, and that we should want only what we need.",
    verified: false,
    notes:
      "Stand-in for 'a Stoic text'. The course may have assigned Seneca or Marcus Aurelius instead, so Jayden should swap in the right one. Year is approximate.",
  },
  {
    id: "weston-2007-creativity",
    short: "Weston (2007)",
    title: "Creativity for Critical Thinkers",
    authors: "Weston, A.",
    year: 2007,
    publisher: "Oxford University Press",
    url: "https://global.oup.com/ushe/product/creativity-for-critical-thinkers-9780195306200",
    type: "course",
    supports:
      "Creative problem-solving moves such as 'reverse the problem' and borrowing ideas from other fields (nutrition labels, water rationing).",
    verified: false,
    notes: "Book exists. Not confirmed it's the assigned Weston text, or the exact chapter for 'reverse the problem'.",
  },
];

export function getSource(id: string): Source | undefined {
  return SOURCES.find((s) => s.id === id);
}
