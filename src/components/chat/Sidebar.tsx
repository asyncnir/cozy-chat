import { useChat } from "@/hooks/use-chat";
import { bus } from "@/lib/chat-bus";
import { Circle, Pencil } from "lucide-react";
import { useState } from "react";

export function Sidebar({ onClose }: { onClose?: () => void }) {
  const { me, peers } = useChat();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(me?.username ?? "");

  return (
    <aside className="flex h-full w-full flex-col gap-5 p-5">
      <div className="neu-raised p-5">
        <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-muted-foreground">
          <span className="animate-float-slow">✦</span> One Room
        </div>
        <h1 className="mt-1 text-xl font-semibold">Neu Chat</h1>
        <p className="mt-1 text-xs text-muted-foreground">
          Ephemeral. When everyone leaves, it all disappears.
        </p>
      </div>

      <div className="neu-raised flex items-center gap-3 p-4">
        <div
          className="neu-raised-sm grid h-11 w-11 shrink-0 place-items-center text-sm font-bold"
          style={{ color: me?.color }}
        >
          {me?.username.slice(0, 2).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground">You</div>
          {editing ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (name.trim()) bus.renameMe(name.trim());
                setEditing(false);
              }}
            >
              <input
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                onBlur={() => setEditing(false)}
                className="neu-inset w-full bg-transparent px-3 py-1.5 text-sm outline-none"
              />
            </form>
          ) : (
            <button
              onClick={() => setEditing(true)}
              className="group flex items-center gap-1.5 text-sm font-medium"
            >
              <span className="truncate">{me?.username}</span>
              <Pencil className="h-3 w-3 opacity-0 transition-opacity group-hover:opacity-60" />
            </button>
          )}
        </div>
      </div>

      <div className="neu-raised flex min-h-0 flex-1 flex-col p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            Online
          </h2>
          <span className="neu-raised-sm px-2 py-0.5 text-xs font-semibold">{peers.length}</span>
        </div>
        <ul className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pr-1">
          {peers.map((p) => (
            <li
              key={p.userId}
              className="neu-pressable hover:neu-pressable-hover flex items-center gap-3 p-2.5"
            >
              <div className="relative">
                <div
                  className="neu-raised-sm grid h-9 w-9 place-items-center text-xs font-bold"
                  style={{ color: p.color }}
                >
                  {p.username.slice(0, 2).toUpperCase()}
                </div>
                <Circle
                  className="absolute -bottom-0.5 -right-0.5 h-3 w-3 fill-emerald-500 text-emerald-500"
                  strokeWidth={0}
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium">
                  {p.username}
                  {p.userId === me?.userId && (
                    <span className="ml-1 text-xs text-muted-foreground">(you)</span>
                  )}
                </div>
                {p.typing && (
                  <div className="text-[11px] italic text-muted-foreground">typing…</div>
                )}
              </div>
            </li>
          ))}
        </ul>
      </div>

      {onClose && (
        <button
          onClick={onClose}
          className="neu-pressable hover:neu-pressable-hover active:neu-pressable-active mt-auto p-3 text-sm font-medium lg:hidden"
        >
          Close
        </button>
      )}
    </aside>
  );
}
