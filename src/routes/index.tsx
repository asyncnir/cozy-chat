import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState, type DragEvent } from "react";
import { useChat } from "@/hooks/use-chat";
import { Sidebar } from "@/components/chat/Sidebar";
import { Message } from "@/components/chat/Message";
import { MessageInput } from "@/components/chat/MessageInput";
import { TypingIndicator } from "@/components/chat/TypingIndicator";
import { fileToAttachment, bus } from "@/lib/chat-bus";
import { Menu, Users } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Neu Chat — Anonymous Room" },
      { name: "description", content: "An ephemeral neumorphic anonymous chat room. No accounts. No database." },
      { property: "og:title", content: "Neu Chat" },
      { property: "og:description", content: "Anonymous, ephemeral, beautifully soft." },
    ],
  }),
  component: ChatPage,
});

function ChatPage() {
  const { me, messages, peers } = useChat();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const dragCounter = useRef(0);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages.length]);

  function onDragEnter(e: DragEvent) {
    e.preventDefault();
    dragCounter.current++;
    if (e.dataTransfer.types.includes("Files")) setDragActive(true);
  }
  function onDragLeave(e: DragEvent) {
    e.preventDefault();
    dragCounter.current--;
    if (dragCounter.current <= 0) {
      dragCounter.current = 0;
      setDragActive(false);
    }
  }
  async function onDrop(e: DragEvent) {
    e.preventDefault();
    dragCounter.current = 0;
    setDragActive(false);
    if (!e.dataTransfer.files?.length) return;
    const atts = await Promise.all(Array.from(e.dataTransfer.files).map(fileToAttachment));
    bus.sendText("", atts);
  }

  return (
    <div
      className="flex h-dvh w-full overflow-hidden"
      onDragEnter={onDragEnter}
      onDragLeave={onDragLeave}
      onDragOver={(e) => e.preventDefault()}
      onDrop={onDrop}
    >
      {/* Sidebar - desktop */}
      <div className="hidden w-80 shrink-0 lg:block">
        <Sidebar />
      </div>

      {/* Sidebar - mobile drawer */}
      {sidebarOpen && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/30 backdrop-blur-sm lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="animate-msg-in fixed inset-y-0 left-0 z-50 w-80 max-w-[85vw] lg:hidden">
            <Sidebar onClose={() => setSidebarOpen(false)} />
          </div>
        </>
      )}

      {/* Main */}
      <main className="flex min-w-0 flex-1 flex-col p-4 lg:p-5 lg:pl-0">
        {/* Header */}
        <header className="neu-raised mb-4 flex items-center justify-between p-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="neu-pressable hover:neu-pressable-hover active:neu-pressable-active grid h-10 w-10 place-items-center lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div>
              <h2 className="text-sm font-semibold">#global-room</h2>
              <p className="text-xs text-muted-foreground">
                {messages.length} message{messages.length === 1 ? "" : "s"} · ephemeral
              </p>
            </div>
          </div>
          <div className="neu-pressable flex items-center gap-2 px-3 py-2 text-xs font-medium">
            <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
            <Users className="h-3.5 w-3.5" />
            <span>{peers.length} online</span>
          </div>
        </header>

        {/* Messages */}
        <div className="neu-inset relative flex min-h-0 flex-1 flex-col overflow-hidden">
          <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto p-4 lg:p-6">
            {messages.length === 0 ? (
              <EmptyState />
            ) : (
              messages.map((m) => <Message key={m.id} msg={m} mine={m.userId === me?.userId} />)
            )}
          </div>

          {dragActive && (
            <div className="animate-msg-in pointer-events-none absolute inset-3 grid place-items-center rounded-2xl border-2 border-dashed border-primary/60 bg-primary/5 backdrop-blur-sm">
              <div className="neu-raised px-6 py-4 text-center">
                <div className="text-lg font-semibold">Drop to share</div>
                <div className="text-xs text-muted-foreground">Images, videos, files welcome</div>
              </div>
            </div>
          )}
        </div>

        <div className="mt-2 px-2">
          <TypingIndicator />
        </div>

        <div className="mt-2">
          <MessageInput dragActive={dragActive} />
        </div>
      </main>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="grid h-full place-items-center">
      <div className="text-center">
        <div className="neu-raised animate-float-slow mx-auto grid h-20 w-20 place-items-center text-3xl">
          ✨
        </div>
        <h3 className="mt-6 text-lg font-semibold">The room is quiet</h3>
        <p className="mt-1 max-w-xs text-sm text-muted-foreground">
          Say hi, drop a file, send an emoji. Open another tab to chat with yourself in realtime.
        </p>
      </div>
    </div>
  );
}
