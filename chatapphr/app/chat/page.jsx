'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import useSWR from 'swr';
import { FixedSizeList as VirtualList } from 'react-window';
import { useRouter } from 'next/navigation';
import ChanakyaAvatar from '@/components/ChanakyaAvatar';
import ChatBubble from '@/components/ChatBubble';

const fetcher = async (url) => {
  const response = await fetch(url, { credentials: 'include' });
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || 'Failed to load chat.');
  }

  return data;
};

function useDebouncedValue(value, delay = 120) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [delay, value]);

  return debounced;
}

function SendIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="h-4 w-4">
      <path
        d="M3.4 11.4L20.3 3.8C20.9 3.5 21.5 4.1 21.2 4.7L13.6 21.6C13.3 22.3 12.3 22.2 12.1 21.5L10.2 14.2L2.9 12.3C2.2 12.1 2.1 11.1 2.8 10.8L3.4 11.4Z"
        fill="currentColor"
      />
    </svg>
  );
}

export default function ChatPage() {
  const router = useRouter();
  const [draft, setDraft] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [inlineError, setInlineError] = useState('');
  const listContainerRef = useRef(null);
  const bottomRef = useRef(null);
  const virtualListRef = useRef(null);

  const { data, error, mutate } = useSWR('/api/messages', fetcher, {
    revalidateOnFocus: false,
    dedupingInterval: 2000,
    refreshInterval: 4000
  });

  const messages = data?.messages || [];
  const debouncedDraft = useDebouncedValue(draft, 100);
  const shouldVirtualize = messages.length > 200;
  const draftLength = debouncedDraft.length;
  const awaitingChanakyaReply =
    messages.length > 0 && messages[messages.length - 1].sender === 'hr';

  useEffect(() => {
    // Screenshot prevention is best-effort on web - full enforcement is not possible without native app wrappers.
    function onKeyUp(event) {
      if (event.key === 'PrintScreen') {
        document.body.style.filter = 'blur(10px)';
        setTimeout(() => {
          document.body.style.filter = '';
        }, 2000);
      }
    }

    function onContextMenu(event) {
      event.preventDefault();
    }

    document.body.classList.add('hr-session');
    document.addEventListener('keyup', onKeyUp);
    document.addEventListener('contextmenu', onContextMenu);

    return () => {
      document.body.classList.remove('hr-session');
      document.body.style.filter = '';
      document.removeEventListener('keyup', onKeyUp);
      document.removeEventListener('contextmenu', onContextMenu);
    };
  }, []);

  useEffect(() => {
    if (!messages.length) {
      return;
    }

    if (shouldVirtualize && virtualListRef.current) {
      virtualListRef.current.scrollToItem(messages.length - 1, 'end');
      return;
    }

    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, shouldVirtualize]);

  const onChangeInput = useCallback((event) => {
    setDraft(event.target.value);
  }, []);

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.replace('/login');
  }

  async function handleSendMessage(event) {
    event?.preventDefault();

    const content = draft.trim();

    if (!content || isSending) {
      return;
    }

    setInlineError('');
    setIsSending(true);

    const tempId = `temp-${Date.now()}`;
    const optimisticMessage = {
      _id: tempId,
      sender: 'hr',
      content,
      timestamp: new Date().toISOString()
    };

    setDraft('');

    mutate(
      (current) => ({
        ...(current || {}),
        messages: [...(current?.messages || []), optimisticMessage]
      }),
      false
    );

    try {
      const response = await fetch('/api/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ content })
      });

      const payload = await response.json();

      if (!response.ok) {
        const fallbackError = payload.error || 'Failed to send message.';
        setInlineError(fallbackError);

        mutate(
          (current) => ({
            ...(current || {}),
            messages: (current?.messages || []).filter((msg) => msg._id !== tempId)
          }),
          false
        );

        return;
      }

      mutate(
        (current) => {
          const withoutTemp = (current?.messages || []).filter((msg) => msg._id !== tempId);
          return {
            ...(current || {}),
            messages: [...withoutTemp, payload.userMessage]
          };
        },
        false
      );
    } catch {
      setInlineError('Could not reach the server. Please try again.');
      mutate(
        (current) => ({
          ...(current || {}),
          messages: (current?.messages || []).filter((msg) => msg._id !== tempId)
        }),
        false
      );
    } finally {
      setIsSending(false);
    }
  }

  function renderVirtualRow({ index, style }) {
    const message = messages[index];
    const previous = messages[index - 1];
    const showChanakyaName = message.sender === 'chanakya' && (!previous || previous.sender !== 'chanakya');

    return (
      <div style={{ ...style, padding: '8px 12px' }}>
        <ChatBubble message={message} showChanakyaName={showChanakyaName} />
      </div>
    );
  }

  const contactName = useMemo(() => '__Chanakya__', []);

  return (
    <main className="chat-container h-screen w-full overflow-hidden p-2 sm:p-4">
      <div className="grid h-full grid-cols-1 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card md:grid-cols-[280px_1fr]">
        <aside className="border-r border-slate-200 bg-panel p-4">
          <h1 className="text-lg font-bold text-ink">Chanakya</h1>
          <p className="text-xs text-ink/65">Private HR AI Chat</p>

          <div className="mt-6 rounded-xl border border-slate-200 bg-white p-3">
            <div className="flex items-center gap-3">
              <ChanakyaAvatar size={40} />
              <div>
                <p className="text-sm font-semibold text-ink">{contactName}</p>
                <p className="text-xs text-ink/60">Assistant Account</p>
                <p className="text-[11px] text-ink/50">ID: Alpha#6969</p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="mt-6 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-ink hover:bg-slate-100"
          >
            Logout
          </button>
        </aside>

        <section className="flex h-full min-h-0 flex-col bg-white">
          <header className="border-b border-slate-200 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-3">
              <ChanakyaAvatar size={32} />
              <div>
                <h2 className="text-sm font-semibold text-ink">__Chanakya__</h2>
                <p className="text-xs text-ink/60">HR assistant</p>
              </div>
            </div>
          </header>

          <div ref={listContainerRef} className="min-h-0 flex-1 overflow-y-auto bg-slate-50/60 px-2 py-3 sm:px-4 sm:py-4">
            {error ? (
              <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {error.message}
              </div>
            ) : null}

            {!shouldVirtualize ? (
              <div className="space-y-3">
                {messages.map((message, index) => {
                  const previous = messages[index - 1];
                  const showChanakyaName =
                    message.sender === 'chanakya' && (!previous || previous.sender !== 'chanakya');

                  return (
                    <ChatBubble
                      key={message._id || `${message.sender}-${index}`}
                      message={message}
                      showChanakyaName={showChanakyaName}
                    />
                  );
                })}
                {awaitingChanakyaReply ? (
                  <p className="text-xs text-ink/55">
                    Waiting for Chanakya response...
                  </p>
                ) : null}

                <div ref={bottomRef} />
              </div>
            ) : (
              <VirtualList
                ref={virtualListRef}
                width="100%"
                height={Math.max(300, (listContainerRef.current?.clientHeight || 520) - 10)}
                itemCount={messages.length}
                itemSize={110}
              >
                {renderVirtualRow}
              </VirtualList>
            )}
          </div>

          <form onSubmit={handleSendMessage} className="border-t border-slate-200 bg-white p-3 sm:p-4">
            {inlineError ? <p className="mb-2 text-xs text-red-600">{inlineError}</p> : null}
            <p className="mb-2 text-right text-[11px] text-ink/55">{draftLength}/2000</p>

            <div className="flex items-end gap-2">
              <textarea
                value={draft}
                onChange={onChangeInput}
                maxLength={2000}
                rows={1}
                placeholder="Type your HR question..."
                className="min-h-[42px] flex-1 resize-none rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-ink outline-none focus:border-accent"
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault();
                    handleSendMessage();
                  }
                }}
              />
              <button
                type="submit"
                disabled={isSending}
                className="inline-flex h-[42px] w-[42px] items-center justify-center rounded-full bg-accent text-white hover:bg-[#007ab8] disabled:cursor-not-allowed disabled:opacity-70"
                aria-label="Send message"
              >
                <SendIcon />
              </button>
            </div>
          </form>
        </section>
      </div>
    </main>
  );
}
