import ChatPanel from "@/components/chat/ChatPanel";

export default function Home() {
  return (
    <div className="flex flex-col gap-6">
      <section>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Ask anything. Get the receipt.</h1>
        <p className="mt-2 max-w-2xl text-lg text-muted">
          This is a real AI chatbot. Every answer comes from a data center that draws electricity and water,
          running on chips made from mined minerals. After each answer you get a receipt.
        </p>
      </section>
      <ChatPanel />
    </div>
  );
}
