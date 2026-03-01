function formatTime(timestamp) {
  if (!timestamp) return '';

  try {
    return new Date(timestamp).toLocaleString([], {
      hour: '2-digit',
      minute: '2-digit',
      month: 'short',
      day: 'numeric'
    });
  } catch {
    return '';
  }
}

export default function ChatBubble({ message, showChanakyaName = false, readOnly = false }) {
  const isHr = message.sender === 'hr';

  return (
    <div className={`message-fade-in flex ${isHr ? 'justify-end' : 'justify-start'}`}>
      <div className={`max-w-[80%] ${isHr ? 'items-end' : 'items-start'} flex flex-col`}>
        {!isHr && showChanakyaName ? (
          <span className="mb-1 px-1 text-xs font-semibold text-accent">__Chanakya__</span>
        ) : null}
        <div
          className={`rounded-lg px-3 py-2 text-sm leading-relaxed shadow-sm ${
            isHr ? 'bg-hrBubble text-ink' : 'bg-aiBubble text-ink'
          } ${readOnly ? 'opacity-95' : ''}`}
        >
          <p className="whitespace-pre-wrap break-words">{message.content}</p>
          <p className="mt-1 text-[10px] text-ink/55">{formatTime(message.timestamp)}</p>
        </div>
      </div>
    </div>
  );
}
