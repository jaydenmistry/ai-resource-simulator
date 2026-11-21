import ChatPanel from "@/components/chat/ChatPanel";
import PageTransition from "@/components/shell/PageTransition";

export default function Home() {
  return (
    <PageTransition>
      <div className="flex flex-col gap-8">
        <section className="max-w-3xl">
          <h1 className="text-display text-balance">Ask anything. Get the receipt.</h1>
          <p className="mt-4 text-body text-muted">
            This is a real AI chatbot. Every answer comes from a data center that draws electricity and water,
            running on chips made from mined minerals. After each answer you get a receipt.
          </p>
        </section>
        <ChatPanel />
      </div>
    </PageTransition>
  );
}
