/**
 * Long-form explainer content for /sources ("How we know"). Owner: agent 4.
 * Each section renders as a heading + paragraphs. Keep plain language.
 * Style: no em dashes, contractions, plain verbs (Jayden's voice).
 */
export interface ExplainerSection {
  id: string;
  heading: string;
  paragraphs: string[];
  sourceIds?: string[];
}

export const EXPLAINER: ExplainerSection[] = [
  {
    id: "invisible",
    heading: "Why you can't see what an answer costs",
    paragraphs: [
      "When you type into a chatbot the answer seems to come from nowhere, or from “the cloud.” Kate Crawford argues in Atlas of AI that the word is doing a lot of work. Specifically, it makes AI sound weightless when it really depends on mines, power plants, water and huge buildings full of hardware. She calls AI an extractive industry, and her first chapter, “Earth,” starts with the minerals pulled out of the ground to make the chips.",
      "The receipt in this app tries to put that physical side back in front of you, the way a nutrition label shows what's in a snack you'd otherwise just eat.",
    ],
    sourceIds: ["crawford-2021-atlas", "weston-2007-creativity"],
  },
  {
    id: "compute",
    heading: "Why AI needs so much computing",
    paragraphs: [
      "Models like Gemini aren't programmed with rules. They pick up patterns through an enormous number of trial-and-error adjustments over a huge pile of text, and that takes a huge amount of computing. That's training.",
      "Answering you is a separate cost. The model writes its answer one token at a time, where a token is a word or a piece of a word, and every token means another full pass through the model. So longer answers use more electricity, and that's why the receipt counts tokens.",
    ],
    sourceIds: ["shane-2019-weirdness", "riedl-llm-intro", "boden-ai-course"],
  },
  {
    id: "georgia",
    heading: "Why Georgia",
    paragraphs: [
      "Georgia Power expects about 8,500 megawatts of new demand over six years, mostly from planned data centers, and the Public Service Commission approved its plan in July 2025. PSC staff questioned whether all of that demand will actually show up, but both sides agreed it'd be significant.",
      "Most of Georgia's electricity comes from natural gas, nuclear and coal plants (about 88% in 2024), and those plants are cooled with water that evaporates. So for a data center in Georgia, more water is probably used at the power plant than at the data center itself. Google's per-prompt water figure only counts the data center part.",
    ],
    sourceIds: ["georgia-power-2025-irp", "ajc-2025-psc-irp", "eia-2024-georgia-electricity-profile", "macknick-2012-water-factors", "li-2025-making-ai-less-thirsty"],
  },
  {
    id: "method",
    heading: "How the receipt is calculated",
    paragraphs: [
      "Only one number on the receipt is measured for your answer, the token count, which Google's API reports back. Everything else is an estimate built from published figures, and each estimate shows a low–high range.",
      "Electricity: in August 2025 Google published that its median Gemini Apps text prompt used 0.24 Wh. Google didn't say how many tokens that prompt produced, so we assume somewhere from 300 to 1,000. That gives roughly 0.0001 to 0.0008 Wh per generated token, and we multiply that by the tokens in your answer.",
      "Cooling water (on-site): Google's figures work out to about 1.08 mL of evaporated cooling water per Wh, so we multiply your energy estimate by that.",
      "Power-plant water (off-site): we took Georgia's 2024 mix of power sources from the U.S. Energy Information Administration and the amount of water each kind of plant consumes from a national lab study. That works out to about 1.6 mL per Wh, with a range of 1.3 to 2.3.",
      "Minerals: nobody publishes a defensible number for one answer, so the receipt explains it in words.",
    ],
    sourceIds: ["google-2025-gemini-footprint", "eia-2024-georgia-electricity-profile", "macknick-2012-water-factors", "li-2025-making-ai-less-thirsty"],
  },
  {
    id: "faq-water",
    heading: "“How do you know my question used that much water?”",
    paragraphs: [
      "Honestly, we don't know it exactly, and nobody outside Google can. What we know is how many tokens your answer used, because Google's API told us. What Google has published is an average for its own app, not for your question. What we added is the math connecting the two, plus Georgia's power plants.",
      "So the right way to read the receipt is “an answer like this probably used something in this range,” not “your question used exactly this.” The range is wide on purpose. Even at the high end, a typical answer here comes to less than a milliliter of water, about a dozen drops. That's small, but it isn't zero, and it adds up across everyone using these tools every day.",
    ],
    sourceIds: ["google-2025-gemini-footprint"],
  },
  {
    id: "limits",
    heading: "What this leaves out",
    paragraphs: [
      "We don't know which data center served your answer, so the Georgia water numbers are an illustration, not a fact about your question. Google's figures are its own and haven't been independently audited. They also don't count training the model, the network, or your phone or laptop.",
      "The per-token number rests on our assumption about how long Google's median answer was. Water used to make chips and mine minerals isn't in the totals at all, even though researchers say it's a real part of AI's water footprint. The town part of this app is fiction, and its credits and consequences are made up to illustrate a choice, not to predict anything.",
    ],
    sourceIds: ["google-2025-gemini-footprint", "tahmid-upaul-2026-water-policy"],
  },
  {
    id: "town",
    heading: "Why a town that rations computing",
    paragraphs: [
      "The town flips the problem around. Specifically, it makes the cost visible by default, like a drought where everyone can see the reservoir. Splitting 100 credits between a hospital, a school, farms and chatbots means choosing for other people. Sartre argues that when we choose, we're choosing for everyone, because each choice says what we think people in general should do.",
      "The Stoics add two things. One is moderation, so we take what we need and not more. The other is knowing what's in our control, which is our own use and our vote, not the whole grid. Researchers also point out that AI's burden falls unevenly across regions, which is why a local, shared decision makes sense.",
    ],
    sourceIds: ["weston-2007-creativity", "sartre-1946-existentialism", "epictetus-enchiridion", "crovato-rosania-2026-epe"],
  },
];
