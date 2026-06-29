import { useChat } from "@/hooks/use-chat";

export function TypingIndicator() {
  const { me, peers } = useChat();
  const typers = peers.filter((p) => p.typing && p.userId !== me?.userId);
  if (typers.length === 0) return <div className="h-5" />;
  const names = typers.slice(0, 3).map((p) => p.username).join(", ");
  return (
    <div className="flex h-5 items-center gap-2 px-1 text-xs text-muted-foreground">
      <span className="flex gap-0.5">
        <Dot delay={0} />
        <Dot delay={0.15} />
        <Dot delay={0.3} />
      </span>
      <span>
        {names} {typers.length === 1 ? "is" : "are"} typing…
      </span>
    </div>
  );
}

function Dot({ delay }: { delay: number }) {
  return (
    <span
      className="inline-block h-1.5 w-1.5 rounded-full bg-muted-foreground"
      style={{ animation: `typing-bounce 1.2s ease-in-out ${delay}s infinite` }}
    />
  );
}
