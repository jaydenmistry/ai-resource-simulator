import { connection } from "next/server";
import { chatLimits, handleChat } from "@/lib/server/handleChat";

export const runtime = "nodejs";

/** Live Gemini answer + computed resource receipt. See docs/CHAT.md. */
export async function POST(request: Request) {
  return handleChat(request);
}

/** Client-visible limits, read from env at request time (not at build). */
export async function GET() {
  await connection();
  return Response.json(chatLimits(), { headers: { "Cache-Control": "no-store" } });
}
