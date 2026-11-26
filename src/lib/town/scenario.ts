/**
 * Town scenario: all data and copy for /town. Owner: agent 3.
 * The town, people, and numbers are fictional and illustrative.
 * Keep every user-facing string here so the plain-language copy pass can edit one file.
 */

export type GroupId = "hospital" | "school" | "farms" | "personal";

export interface TownUse {
  id: string;
  /** Short name of the use, e.g. "Sepsis early warning". */
  label: string;
  /** Credits this use needs on top of the uses before it in the same group. */
  cost: number;
  /** One-line human consequence while the use is funded. */
  onText: string;
  /** One-line human consequence while the use is not funded. */
  offText: string;
}

export interface TownGroup {
  id: GroupId;
  name: string;
  icon: string;
  /** Who this group serves, shown under the name. */
  who: string;
  /** Uses in priority order: the first unlocks first as credits rise. */
  uses: readonly TownUse[];
}

export const TOWN = {
  name: "Sweetgum Ford",
  state: "Georgia",
  year: 2046,
  population: "11,000",
} as const;

/** Daily budget in illustrative compute credits. */
export const BUDGET = 100;
/** Credits move in steps of this size. */
export const STEP = 5;

export const GROUPS: readonly TownGroup[] = [
  {
    id: "hospital",
    name: "Hospital",
    icon: "🏥",
    who: "Sweetgum Ford Regional, 60 beds",
    uses: [
      {
        id: "stroke-triage",
        label: "Overnight stroke-scan triage",
        cost: 15,
        onText: "Night stroke scans get flagged for the on-call doctor right away.",
        offText: "Night stroke scans wait hours for a radiologist to read them.",
      },
      {
        id: "sepsis-warning",
        label: "Sepsis early warning",
        cost: 15,
        onText: "Nurses get an early warning when a patient might be developing sepsis.",
        offText: "Sepsis is only caught at the next bedside check, which can be hours later.",
      },
      {
        id: "discharge-translation",
        label: "Discharge papers translated",
        cost: 10,
        onText: "Patients go home with care instructions in Spanish, Vietnamese, or Korean.",
        offText: "Patients who don't read English go home with an English-only printout.",
      },
    ],
  },
  {
    id: "school",
    name: "School",
    icon: "📚",
    who: "Sweetgum Ford K–12, 1,800 students",
    uses: [
      {
        id: "reading-tutor",
        label: "Reading tutor",
        cost: 15,
        onText: "140 kids reading below grade level get a tutor session today.",
        offText: "140 kids behind in reading skip their tutor session today.",
      },
      {
        id: "math-practice",
        label: "Math practice that adapts",
        cost: 10,
        onText: "Middle schoolers get math practice that slows down when they're stuck.",
        offText: "Every middle schooler gets the same math worksheet.",
      },
      {
        id: "essay-feedback",
        label: "Feedback on college essays",
        cost: 10,
        onText: "Juniors get notes on their college essays tonight.",
        offText: "College essays wait a week for one overworked English teacher.",
      },
    ],
  },
  {
    id: "farms",
    name: "Local farms",
    icon: "🌾",
    who: "42 family farms and peach orchards",
    uses: [
      {
        id: "drought-irrigation",
        label: "Drought irrigation schedule",
        cost: 10,
        onText: "Farms water only where the soil is dry, so less water gets used in the drought.",
        offText: "Farms water on a fixed timer and use more water than the crops need.",
      },
      {
        id: "frost-alerts",
        label: "Frost alerts",
        cost: 5,
        onText: "Peach growers get a text 4 hours before tonight's frost.",
        offText: "Peach growers find the frost when they see it on the blossoms.",
      },
      {
        id: "crop-disease",
        label: "Crop-disease photo check",
        cost: 10,
        onText: "Farmers photograph a leaf and learn in a minute if it's blight.",
        offText: "Leaf samples get mailed to the extension office, which means about a week of waiting.",
      },
      {
        id: "harvest-forecast",
        label: "Harvest forecast for the co-op",
        cost: 15,
        onText: "The farm co-op knows how big its harvest will be, so it can bargain for fair prices.",
        offText: "The co-op has to guess its harvest size when it bargains with buyers.",
      },
    ],
  },
  {
    id: "personal",
    name: "Personal chatbots",
    icon: "💬",
    who: "Everyone's own AI assistant",
    uses: [
      {
        id: "homework-help",
        label: "Homework help",
        cost: 10,
        onText: "2,000 residents can get homework help tonight.",
        offText: "Homework help is off tonight for 2,000 residents.",
      },
      {
        id: "job-applications",
        label: "Job applications",
        cost: 10,
        onText: "Job seekers get help with résumés and cover letters.",
        offText: "Job seekers write résumés and cover letters on their own today.",
      },
      {
        id: "everyday-questions",
        label: "Everyday questions",
        cost: 10,
        onText: "Anyone can ask for recipes, directions, and quick answers.",
        offText: "Everyday questions are paused; the library help desk is open.",
      },
      {
        id: "fun-and-images",
        label: "Entertainment and AI images",
        cost: 15,
        onText: "AI images, stories, and games are on for fun.",
        offText: "AI images, stories, and games are off today.",
      },
    ],
  },
];

/** Lowercase a label's first letter for mid-sentence use, but keep acronyms like "AI". */
function lowerFirst(label: string): string {
  return /^[A-Z]{2}/.test(label) ? label : label.charAt(0).toLowerCase() + label.slice(1);
}

/** UI copy for the simulator. */
export const COPY = {
  fictionalBadge: "Fictional town · made-up numbers for illustration",
  framing: (demand: number) =>
    `It's ${TOWN.year} in ${TOWN.name}, ${TOWN.state}. The town gets ${BUDGET} computing credits today, but requests add up to ${demand}. You decide who gets what.`,
  why: "In this imagined future, everyone can see what AI costs in power and water, so the town shares one daily budget, the same way towns ration water in a drought.",
  remainingLabel: `of ${BUDGET} left`,
  unspent: (n: number) => `${n} credits unspent. Nobody is using them.`,
  allSpent: "All spent. To give more, take from another group.",
  reset: "Reset",
  resetLabel: "Reset to even split",
  decrease: (group: string) => `Take ${STEP} credits from ${group}`,
  increase: (group: string) => `Give ${STEP} credits to ${group}`,
  blockedBudget: "No credits left. Take some from another group first.",
  blockedFull: "Fully funded. More credits would do nothing here.",
  blockedEmpty: "This group has nothing left to take.",
  creditsOf: (credits: number, demand: number) => `${credits} of ${demand} needed`,
  nextUnlock: (needed: number, label: string) => `${needed} more unlocks: ${label}`,
  allOn: "Everything this group asked for is funded.",
  on: "ON",
  off: "OFF",
  justOn: "Just turned on",
  justOff: "Just turned off",
  changesTitle: "What changed from the even split",
  changesEmpty: "Every group has 25 credits. Move some and see who gains and who loses.",
  noUseChanged: (needed: number, label: string) => `Nothing changes yet. ${needed} more unlocks: ${label}.`,
  noUseChangedLoss: "Nothing turned off yet.",
  lastMoveTitle: "Just now",
  lastMoveNone: (group: string, sign: string) => `${group} ${sign}${STEP}: nothing turned on or off.`,
  lastMoveNoneBy: (group: string, delta: number) =>
    `${group} ${delta > 0 ? "+" : "−"}${Math.abs(delta)}: nothing turned on or off.`,
  lastMoveNextOn: (needed: number, label: string) => `Add ${needed} more to turn on ${lowerFirst(label)}.`,
  lastMoveNextOff: (extra: number, label: string) => `Take ${extra} more and ${lowerFirst(label)} turns off.`,
  lastMoveNothingOn: "Nothing is left on here.",
  reflection: `Every credit you give one group is a credit someone else doesn't get. So you aren't just choosing for yourself, you're choosing for ${TOWN.population} neighbors.`,
  groupsLabel: "Town groups",
} as const;
