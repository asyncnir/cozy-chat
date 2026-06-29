// Single-browser realtime via BroadcastChannel.
// Tabs = "users". Messages live in memory; when all tabs close, everything dies naturally.

export type Attachment = {
  id: string;
  kind: "image" | "video" | "file";
  name: string;
  mime: string;
  size: number;
  dataUrl: string;
};

export type ChatMessage = {
  id: string;
  userId: string;
  username: string;
  color: string;
  text: string;
  attachments: Attachment[];
  reactions: Record<string, string[]>; // emoji -> userIds
  createdAt: number;
};

export type Peer = {
  userId: string;
  username: string;
  color: string;
  lastSeen: number;
  typing: boolean;
};

type Envelope =
  | { t: "hello"; peer: Peer }
  | { t: "heartbeat"; peer: Peer }
  | { t: "bye"; userId: string }
  | { t: "msg"; msg: ChatMessage }
  | { t: "react"; msgId: string; emoji: string; userId: string }
  | { t: "typing"; userId: string; typing: boolean }
  | { t: "snapshot-request"; from: string }
  | { t: "snapshot"; to: string; messages: ChatMessage[] };

const CHANNEL = "neu-chat-room-v1";
const STORAGE_USER = "neu-chat-user";
const HEARTBEAT_MS = 1500;
const PEER_TIMEOUT_MS = 4500;

const ADJ = ["Cosmic", "Silent", "Velvet", "Neon", "Drifting", "Lucid", "Glass", "Soft", "Bright", "Hidden", "Misty", "Echo", "Quantum", "Lunar", "Ember"];
const NOUN = ["Otter", "Falcon", "Tiger", "Comet", "Pixel", "Sparrow", "Wolf", "Phoenix", "Lynx", "Fox", "Hawk", "Koi", "Moth", "Crane", "Atlas"];
const COLORS = ["#6c8cff", "#ff7eb6", "#56c596", "#ffb35a", "#b48cff", "#5ec8e5", "#ff8a7a", "#7ed957"];

const rnd = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const uid = () => Math.random().toString(36).slice(2, 10);

function loadOrCreateUser() {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_USER);
    if (raw) return JSON.parse(raw) as { userId: string; username: string; color: string };
  } catch {}
  const u = { userId: uid(), username: `${rnd(ADJ)}${rnd(NOUN)}`, color: rnd(COLORS) };
  localStorage.setItem(STORAGE_USER, JSON.stringify(u));
  return u;
}

type Listener = () => void;

class ChatBus {
  me: { userId: string; username: string; color: string } | null = null;
  messages: ChatMessage[] = [];
  peers = new Map<string, Peer>();
  private ch: BroadcastChannel | null = null;
  private listeners = new Set<Listener>();
  private heartbeatTimer: ReturnType<typeof setInterval> | null = null;
  private gcTimer: ReturnType<typeof setInterval> | null = null;
  private typingTimer: ReturnType<typeof setTimeout> | null = null;
  private started = false;

  start() {
    if (this.started || typeof window === "undefined") return;
    this.started = true;
    this.me = loadOrCreateUser();
    if (!this.me) return;
    this.ch = new BroadcastChannel(CHANNEL);
    this.ch.onmessage = (e) => this.onMessage(e.data as Envelope);

    // Self in peers
    this.peers.set(this.me.userId, { ...this.me, lastSeen: Date.now(), typing: false });

    // Announce + request snapshot
    this.send({ t: "hello", peer: { ...this.me, lastSeen: Date.now(), typing: false } });
    this.send({ t: "snapshot-request", from: this.me.userId });

    this.heartbeatTimer = setInterval(() => {
      if (!this.me) return;
      this.send({ t: "heartbeat", peer: { ...this.me, lastSeen: Date.now(), typing: false } });
    }, HEARTBEAT_MS);

    this.gcTimer = setInterval(() => this.gcPeers(), 1000);

    window.addEventListener("beforeunload", this.stop);
    this.emit();
  }

  stop = () => {
    if (!this.started) return;
    if (this.me) this.send({ t: "bye", userId: this.me.userId });
    this.heartbeatTimer && clearInterval(this.heartbeatTimer);
    this.gcTimer && clearInterval(this.gcTimer);
    this.ch?.close();
    this.started = false;
  };

  private send(env: Envelope) {
    this.ch?.postMessage(env);
  }

  private emit() {
    this.listeners.forEach((l) => l());
  }

  subscribe(l: Listener) {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  }

  private gcPeers() {
    const now = Date.now();
    let changed = false;
    for (const [id, p] of this.peers) {
      if (id === this.me?.userId) continue;
      if (now - p.lastSeen > PEER_TIMEOUT_MS) {
        this.peers.delete(id);
        changed = true;
      }
    }
    if (changed) this.emit();
  }

  private onMessage(env: Envelope) {
    switch (env.t) {
      case "hello":
      case "heartbeat": {
        const existing = this.peers.get(env.peer.userId);
        this.peers.set(env.peer.userId, {
          ...env.peer,
          typing: existing?.typing ?? false,
          lastSeen: Date.now(),
        });
        // Reply to new hellos with a snapshot if we have history
        if (env.t === "hello" && this.me && env.peer.userId !== this.me.userId && this.messages.length) {
          this.send({ t: "snapshot", to: env.peer.userId, messages: this.messages });
        }
        this.emit();
        break;
      }
      case "bye":
        this.peers.delete(env.userId);
        this.emit();
        break;
      case "msg":
        if (!this.messages.find((m) => m.id === env.msg.id)) {
          this.messages = [...this.messages, env.msg];
          this.emit();
        }
        break;
      case "react": {
        const m = this.messages.find((x) => x.id === env.msgId);
        if (!m) return;
        const arr = m.reactions[env.emoji] ?? [];
        if (arr.includes(env.userId)) {
          m.reactions[env.emoji] = arr.filter((u) => u !== env.userId);
          if (m.reactions[env.emoji].length === 0) delete m.reactions[env.emoji];
        } else {
          m.reactions[env.emoji] = [...arr, env.userId];
        }
        this.messages = [...this.messages];
        this.emit();
        break;
      }
      case "typing": {
        const p = this.peers.get(env.userId);
        if (p) {
          this.peers.set(env.userId, { ...p, typing: env.typing });
          this.emit();
        }
        break;
      }
      case "snapshot-request":
        if (this.me && env.from !== this.me.userId && this.messages.length) {
          this.send({ t: "snapshot", to: env.from, messages: this.messages });
        }
        break;
      case "snapshot":
        if (this.me && env.to === this.me.userId && this.messages.length === 0) {
          this.messages = env.messages;
          this.emit();
        }
        break;
    }
  }

  // ----- public actions -----
  sendText(text: string, attachments: Attachment[] = []) {
    if (!this.me) return;
    const msg: ChatMessage = {
      id: uid(),
      userId: this.me.userId,
      username: this.me.username,
      color: this.me.color,
      text,
      attachments,
      reactions: {},
      createdAt: Date.now(),
    };
    this.messages = [...this.messages, msg];
    this.emit();
    this.send({ t: "msg", msg });
  }

  react(msgId: string, emoji: string) {
    if (!this.me) return;
    this.onMessage({ t: "react", msgId, emoji, userId: this.me.userId });
    this.send({ t: "react", msgId, emoji, userId: this.me.userId });
  }

  setTyping(typing: boolean) {
    if (!this.me) return;
    const p = this.peers.get(this.me.userId);
    if (p) this.peers.set(this.me.userId, { ...p, typing });
    this.send({ t: "typing", userId: this.me.userId, typing });
    if (typing) {
      if (this.typingTimer) clearTimeout(this.typingTimer);
      this.typingTimer = setTimeout(() => this.setTyping(false), 2500);
    }
  }

  renameMe(username: string) {
    if (!this.me) return;
    this.me = { ...this.me, username };
    localStorage.setItem(STORAGE_USER, JSON.stringify(this.me));
    this.peers.set(this.me.userId, { ...this.me, lastSeen: Date.now(), typing: false });
    this.send({ t: "hello", peer: { ...this.me, lastSeen: Date.now(), typing: false } });
    this.emit();
  }
}

export const bus = new ChatBus();

export function fileToAttachment(file: File): Promise<Attachment> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const kind: Attachment["kind"] = file.type.startsWith("image/")
        ? "image"
        : file.type.startsWith("video/")
          ? "video"
          : "file";
      resolve({
        id: Math.random().toString(36).slice(2, 10),
        kind,
        name: file.name,
        mime: file.type || "application/octet-stream",
        size: file.size,
        dataUrl: reader.result as string,
      });
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
