import type { ChatMessage } from "@/lib/chat-bus";
import { bus } from "@/lib/chat-bus";
import { Download, FileText, Smile } from "lucide-react";
import { useState } from "react";

const QUICK_EMOJI = ["❤️", "😂", "🔥", "👍", "🎉", "😮", "👀", "🙌"];

function formatSize(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

function formatTime(t: number) {
  return new Date(t).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function Message({ msg, mine }: { msg: ChatMessage; mine: boolean }) {
  const [showEmoji, setShowEmoji] = useState(false);

  return (
    <div className={`animate-msg-in flex gap-3 ${mine ? "flex-row-reverse" : ""}`}>
      <div
        className="neu-raised-sm grid h-10 w-10 shrink-0 place-items-center text-xs font-bold"
        style={{ color: msg.color }}
      >
        {msg.username.slice(0, 2).toUpperCase()}
      </div>

      <div className={`flex max-w-[78%] min-w-0 flex-col gap-1 ${mine ? "items-end" : "items-start"}`}>
        <div className="flex items-center gap-2 px-1 text-xs text-muted-foreground">
          <span className="font-semibold" style={{ color: msg.color }}>
            {msg.username}
          </span>
          <span>·</span>
          <span>{formatTime(msg.createdAt)}</span>
        </div>

        <div className="group relative">
          <div
            className={`neu-raised-sm px-4 py-2.5 text-sm leading-relaxed ${
              mine ? "rounded-br-md" : "rounded-bl-md"
            }`}
          >
            {msg.text && <div className="whitespace-pre-wrap break-words">{msg.text}</div>}
            {msg.attachments.length > 0 && (
              <div className={`flex flex-col gap-2 ${msg.text ? "mt-3" : ""}`}>
                {msg.attachments.map((a) => (
                  <Attachment key={a.id} a={a} />
                ))}
              </div>
            )}
          </div>

          <button
            onClick={() => setShowEmoji((v) => !v)}
            className={`neu-raised-sm hover:neu-pressable-hover absolute -top-3 grid h-7 w-7 place-items-center opacity-0 transition-opacity group-hover:opacity-100 ${
              mine ? "-left-3" : "-right-3"
            }`}
          >
            <Smile className="h-3.5 w-3.5" />
          </button>

          {showEmoji && (
            <div
              className={`neu-raised animate-msg-in absolute top-full z-10 mt-2 flex gap-1 p-2 ${
                mine ? "right-0" : "left-0"
              }`}
            >
              {QUICK_EMOJI.map((e) => (
                <button
                  key={e}
                  onClick={() => {
                    bus.react(msg.id, e);
                    setShowEmoji(false);
                  }}
                  className="neu-pressable hover:neu-pressable-hover active:neu-pressable-active grid h-9 w-9 place-items-center text-lg"
                >
                  {e}
                </button>
              ))}
            </div>
          )}
        </div>

        {Object.keys(msg.reactions).length > 0 && (
          <div className={`flex flex-wrap gap-1 px-1 ${mine ? "justify-end" : ""}`}>
            {Object.entries(msg.reactions).map(([emoji, users]) => (
              <button
                key={emoji}
                onClick={() => bus.react(msg.id, emoji)}
                className="neu-pressable hover:neu-pressable-hover active:neu-pressable-active flex items-center gap-1 px-2 py-0.5 text-xs"
              >
                <span>{emoji}</span>
                <span className="font-semibold">{users.length}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function Attachment({ a }: { a: ReturnType<typeof Object> & import("@/lib/chat-bus").Attachment }) {
  if (a.kind === "image") {
    return (
      <a href={a.dataUrl} target="_blank" rel="noreferrer" className="block">
        <img
          src={a.dataUrl}
          alt={a.name}
          className="neu-inset max-h-72 w-full max-w-sm rounded-xl object-cover"
        />
      </a>
    );
  }
  if (a.kind === "video") {
    return (
      <video
        src={a.dataUrl}
        controls
        className="neu-inset max-h-72 w-full max-w-sm rounded-xl"
      />
    );
  }
  return (
    <a
      href={a.dataUrl}
      download={a.name}
      className="neu-pressable hover:neu-pressable-hover flex items-center gap-3 p-3"
    >
      <div className="neu-raised-sm grid h-10 w-10 place-items-center">
        <FileText className="h-4 w-4" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-medium">{a.name}</div>
        <div className="text-xs text-muted-foreground">{formatSize(a.size)}</div>
      </div>
      <Download className="h-4 w-4 text-muted-foreground" />
    </a>
  );
}
