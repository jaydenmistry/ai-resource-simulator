import type { GroupId } from "@/lib/town/scenario";

/**
 * Group color classes (tokens from globals.css). Written out in full so Tailwind sees them.
 * Group colors are never green or red, so they never read as ON/OFF.
 */
export const GROUP_TONE: Record<GroupId, { bg: string; text: string; border: string }> = {
  hospital: { bg: "bg-group-hospital", text: "text-group-hospital", border: "border-group-hospital" },
  school: { bg: "bg-group-school", text: "text-group-school", border: "border-group-school" },
  farms: { bg: "bg-group-farms", text: "text-group-farms", border: "border-group-farms" },
  personal: { bg: "bg-group-personal", text: "text-group-personal", border: "border-group-personal" },
};
