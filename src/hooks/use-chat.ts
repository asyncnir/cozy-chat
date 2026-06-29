import { useEffect, useSyncExternalStore } from "react";
import { bus } from "@/lib/chat-bus";

export function useChat() {
  useEffect(() => {
    bus.start();
    return () => {
      // don't fully stop on unmount in dev (HMR); rely on beforeunload
    };
  }, []);

  return useSyncExternalStore(
    (l) => bus.subscribe(l),
    () => snapshot(),
    () => snapshot(),
  );
}

let cache: ReturnType<typeof build> | null = null;
let lastSig = "";

function build() {
  return {
    me: bus.me,
    messages: bus.messages,
    peers: Array.from(bus.peers.values()).sort((a, b) => a.username.localeCompare(b.username)),
  };
}

function snapshot() {
  const sig = `${bus.messages.length}|${bus.peers.size}|${Array.from(bus.peers.values())
    .map((p) => `${p.userId}:${p.typing ? 1 : 0}:${p.username}`)
    .join(",")}|${bus.messages.map((m) => m.id + Object.keys(m.reactions).length + Object.values(m.reactions).reduce((a, b) => a + b.length, 0)).join(",")}`;
  if (sig !== lastSig || !cache) {
    cache = build();
    lastSig = sig;
  }
  return cache;
}
