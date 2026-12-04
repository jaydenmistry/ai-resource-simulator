import ChatPanel from "@/components/chat/ChatPanel";
import PageTransition from "@/components/shell/PageTransition";
import { readConfig } from "@/lib/server/config";

export default function Home() {
  // No key on the server means the project is archived: the page says so up front
  // instead of letting someone type a question that can only fail.
  const live = Boolean(readConfig().apiKey);
  return (
    <PageTransition>
      <div className="flex flex-col gap-8">
        <section className="max-w-3xl">
          <h1 className="text-display text-balance">{live ? "Ask anything. Get the receipt." : "Every answer came with a receipt."}</h1>
          <p className="mt-4 text-body text-muted">
            {live
              ? "This is a real AI chatbot. Every answer comes from a data center that draws electricity and water, running on chips made from mined minerals. After each answer you get a receipt."
              : "This was a real AI chatbot. Every answer came from a data center that draws electricity and water, running on chips made from mined minerals."}
          </p>
        </section>
        <ChatPanel live={live} />
      </div>
    </PageTransition>
  );
}
