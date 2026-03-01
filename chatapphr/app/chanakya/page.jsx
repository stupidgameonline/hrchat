'use client';

import { useState } from 'react';
import useSWR from 'swr';
import { useRouter } from 'next/navigation';
import ChanakyaAvatar from '@/components/ChanakyaAvatar';
import ChatBubble from '@/components/ChatBubble';

const fetcher = async (url) => {
  const response = await fetch(url, { credentials: 'include' });
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || 'Failed to load data.');
  }

  return data;
};

export default function ChanakyaPage() {
  const router = useRouter();
  const [selectedHrUserId, setSelectedHrUserId] = useState('');
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [inlineError, setInlineError] = useState('');

  const endpoint = selectedHrUserId
    ? `/api/chanakya/conversations?hrUserId=${encodeURIComponent(selectedHrUserId)}`
    : '/api/chanakya/conversations';

  const { data, error, mutate, isLoading } = useSWR(endpoint, fetcher, {
    revalidateOnFocus: false,
    refreshInterval: selectedHrUserId ? 4000 : 0
  });

  const hrUsers = data?.hrUsers || [];
  const messages = data?.messages || [];

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.replace('/login');
  }

  async function handleSend(event) {
    event.preventDefault();

    if (!selectedHrUserId || !draft.trim() || sending) {
      return;
    }

    setSending(true);
    setInlineError('');

    try {
      const response = await fetch('/api/chanakya/conversations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hrUserId: selectedHrUserId,
          content: draft.trim()
        })
      });

      const payload = await response.json();

      if (!response.ok) {
        setInlineError(payload.error || 'Failed to send reply.');
        return;
      }

      setDraft('');
      await mutate();
    } catch {
      setInlineError('Could not send reply.');
    } finally {
      setSending(false);
    }
  }

  return (
    <main className="h-screen w-full overflow-hidden p-2 sm:p-4">
      <div className="grid h-full grid-cols-1 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card md:grid-cols-[300px_1fr]">
        <aside className="h-full overflow-y-auto border-r border-slate-200 bg-panel p-4">
          <div className="flex items-center gap-3">
            <ChanakyaAvatar size={40} />
            <div>
              <h1 className="text-lg font-bold text-ink">Chanakya Console</h1>
              <p className="text-xs text-ink/65">ID: Alpha#6969</p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="mt-4 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-ink hover:bg-slate-100"
          >
            Logout
          </button>

          <div className="mt-5 space-y-2">
            {hrUsers.length === 0 ? (
              <p className="rounded-lg border border-slate-200 bg-white p-3 text-sm text-ink/65">
                No HR users created yet.
              </p>
            ) : (
              hrUsers.map((user) => (
                <button
                  key={user._id}
                  type="button"
                  onClick={() => setSelectedHrUserId(user.userId)}
                  className={`w-full rounded-lg border px-3 py-2 text-left ${
                    selectedHrUserId === user.userId
                      ? 'border-accent bg-accent/10'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <p className="text-sm font-semibold text-ink">{user.name}</p>
                  <p className="text-xs text-ink/60">{user.userId}</p>
                </button>
              ))
            )}
          </div>
        </aside>

        <section className="flex h-full min-h-0 flex-col bg-white">
          <header className="border-b border-slate-200 px-4 py-3 sm:px-6">
            <h2 className="text-sm font-semibold text-ink">
              {selectedHrUserId ? `Conversation: ${selectedHrUserId}` : 'Select an HR user'}
            </h2>
            <p className="text-xs text-ink/60">Manual human responses only. No Gemini API calls.</p>
          </header>

          <div className="min-h-0 flex-1 overflow-y-auto bg-slate-50/60 p-4">
            {error ? (
              <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {error.message}
              </div>
            ) : null}

            {!selectedHrUserId ? (
              <p className="text-sm text-ink/65">Choose a user from the left panel to start replying.</p>
            ) : isLoading ? (
              <p className="text-sm text-ink/65">Loading conversation...</p>
            ) : messages.length === 0 ? (
              <p className="text-sm text-ink/65">No messages yet.</p>
            ) : (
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
              </div>
            )}
          </div>

          <form onSubmit={handleSend} className="border-t border-slate-200 bg-white p-3 sm:p-4">
            {inlineError ? <p className="mb-2 text-xs text-red-600">{inlineError}</p> : null}

            <div className="flex items-end gap-2">
              <textarea
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                maxLength={2000}
                rows={1}
                placeholder={selectedHrUserId ? 'Type your response as Chanakya...' : 'Select an HR user first'}
                disabled={!selectedHrUserId || sending}
                className="min-h-[42px] flex-1 resize-none rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-ink outline-none focus:border-accent disabled:bg-slate-100"
              />
              <button
                type="submit"
                disabled={!selectedHrUserId || !draft.trim() || sending}
                className="h-[42px] rounded-lg bg-accent px-4 text-sm font-semibold text-white hover:bg-[#007ab8] disabled:cursor-not-allowed disabled:opacity-70"
              >
                {sending ? 'Sending...' : 'Send'}
              </button>
            </div>
          </form>
        </section>
      </div>
    </main>
  );
}
