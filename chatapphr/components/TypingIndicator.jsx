export default function TypingIndicator() {
  return (
    <div className="message-fade-in inline-flex items-center gap-1 rounded-lg bg-aiBubble px-3 py-2 text-sm text-ink/80 shadow-sm">
      <span className="text-xs font-medium">Chanakya is thinking</span>
      <span className="inline-flex gap-1">
        <span className="h-1.5 w-1.5 animate-pulseDots rounded-full bg-accent" />
        <span className="h-1.5 w-1.5 animate-pulseDots rounded-full bg-accent [animation-delay:0.15s]" />
        <span className="h-1.5 w-1.5 animate-pulseDots rounded-full bg-accent [animation-delay:0.3s]" />
      </span>
    </div>
  );
}
