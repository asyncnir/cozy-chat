import { fileToAttachment, bus, type Attachment } from "@/lib/chat-bus";
import { ImageIcon, Paperclip, Send, Smile, X } from "lucide-react";
import { useRef, useState, type DragEvent, type KeyboardEvent } from "react";

const EMOJIS = ["😀", "😂", "😍", "🤔", "😎", "🥳", "😭", "🙏", "👍", "👎", "❤️", "🔥", "🎉", "✨", "💯", "🚀", "👀", "🙌", "💀", "🤯"];

export function MessageInput({ dragActive }: { dragActive: boolean }) {
  const [text, setText] = useState("");
  const [pending, setPending] = useState<Attachment[]>([]);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const imageRef = useRef<HTMLInputElement>(null);

  async function addFiles(files: FileList | File[]) {
    const arr = Array.from(files);
    const atts = await Promise.all(arr.map(fileToAttachment));
    setPending((p) => [...p, ...atts]);
  }

  function submit() {
    const t = text.trim();
    if (!t && pending.length === 0) return;
    bus.sendText(t, pending);
    setText("");
    setPending([]);
    bus.setTyping(false);
  }

  function onKey(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    if (e.dataTransfer.files?.length) addFiles(e.dataTransfer.files);
  }

  return (
    <div
      onDragOver={(e) => e.preventDefault()}
      onDrop={onDrop}
      className={`neu-raised relative p-3 transition-all ${dragActive ? "ring-2 ring-primary/50" : ""}`}
    >
      {pending.length > 0 && (
        <div className="mb-3 flex flex-wrap gap-2">
          {pending.map((a) => (
            <div key={a.id} className="neu-inset relative flex items-center gap-2 p-2 pr-8">
              {a.kind === "image" ? (
                <img src={a.dataUrl} alt="" className="h-10 w-10 rounded-md object-cover" />
              ) : a.kind === "video" ? (
                <div className="grid h-10 w-10 place-items-center rounded-md bg-black/10 text-xs">▶</div>
              ) : (
                <Paperclip className="h-5 w-5" />
              )}
              <div className="max-w-[140px] truncate text-xs">{a.name}</div>
              <button
                onClick={() => setPending((p) => p.filter((x) => x.id !== a.id))}
                className="absolute right-1 top-1 grid h-5 w-5 place-items-center rounded-full hover:bg-black/10"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="flex items-end gap-2">
        <div className="flex gap-1.5">
          <IconBtn onClick={() => imageRef.current?.click()} title="Image / video">
            <ImageIcon className="h-4 w-4" />
          </IconBtn>
          <IconBtn onClick={() => fileRef.current?.click()} title="File">
            <Paperclip className="h-4 w-4" />
          </IconBtn>
          <div className="relative">
            <IconBtn onClick={() => setEmojiOpen((v) => !v)} title="Emoji">
              <Smile className="h-4 w-4" />
            </IconBtn>
            {emojiOpen && (
              <div className="neu-raised animate-msg-in absolute bottom-full left-0 z-10 mb-2 grid w-64 grid-cols-8 gap-1 p-3">
                {EMOJIS.map((e) => (
                  <button
                    key={e}
                    onClick={() => {
                      setText((t) => t + e);
                      setEmojiOpen(false);
                    }}
                    className="neu-pressable hover:neu-pressable-hover active:neu-pressable-active grid h-8 w-8 place-items-center text-base"
                  >
                    {e}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="neu-inset flex-1 px-4 py-2">
          <textarea
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              bus.setTyping(e.target.value.length > 0);
            }}
            onKeyDown={onKey}
            placeholder="Message the room…"
            rows={1}
            className="max-h-32 w-full resize-none bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            style={{ minHeight: "1.5rem" }}
          />
        </div>

        <button
          onClick={submit}
          disabled={!text.trim() && pending.length === 0}
          className="neu-pressable hover:neu-pressable-hover active:neu-pressable-active grid h-11 w-11 shrink-0 place-items-center text-primary disabled:opacity-40"
        >
          <Send className="h-4 w-4" />
        </button>
      </div>

      <input
        ref={imageRef}
        type="file"
        accept="image/*,video/*"
        multiple
        hidden
        onChange={(e) => e.target.files && addFiles(e.target.files)}
      />
      <input
        ref={fileRef}
        type="file"
        multiple
        hidden
        onChange={(e) => e.target.files && addFiles(e.target.files)}
      />
    </div>
  );
}

function IconBtn({ children, onClick, title }: { children: React.ReactNode; onClick: () => void; title: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className="neu-pressable hover:neu-pressable-hover active:neu-pressable-active grid h-11 w-11 place-items-center text-muted-foreground"
    >
      {children}
    </button>
  );
}
