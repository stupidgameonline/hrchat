'use client';

import { useMemo, useState } from 'react';
import useSWR from 'swr';
import { useRouter } from 'next/navigation';
import AdminSidebar from '@/components/AdminSidebar';
import ChatBubble from '@/components/ChatBubble';

const fetcher = async (url) => {
  const response = await fetch(url, { credentials: 'include' });
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || 'Failed request');
  }

  return data;
};

function formatDate(value) {
  if (!value) return '-';

  try {
    return new Date(value).toLocaleString();
  } catch {
    return '-';
  }
}

export default function AdminPage() {
  const router = useRouter();
  const [selectedView, setSelectedView] = useState('dashboard');
  const [selectedHrUserId, setSelectedHrUserId] = useState('');
  const [form, setForm] = useState({ name: '', userId: '', password: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const {
    data: stats,
    mutate: mutateStats,
    error: statsError
  } = useSWR('/api/admin/stats', fetcher, {
    revalidateOnFocus: false,
    refreshInterval: 30000
  });

  const {
    data: usersData,
    mutate: mutateUsers,
    error: usersError
  } = useSWR('/api/hr', fetcher, {
    revalidateOnFocus: false
  });

  const {
    data: conversationData,
    error: conversationError,
    isLoading: conversationLoading
  } = useSWR(
    selectedHrUserId ? `/api/admin/conversations?hrUserId=${encodeURIComponent(selectedHrUserId)}` : null,
    fetcher,
    { revalidateOnFocus: false }
  );

  const users = usersData?.users || [];

  const activeErrors = useMemo(() => {
    return [statsError, usersError, conversationError].filter(Boolean).map((err) => err.message);
  }, [conversationError, statsError, usersError]);

  async function handleCreateHr(event) {
    event.preventDefault();
    setSaving(true);
    setError('');

    try {
      const response = await fetch('/api/hr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      });
      const data = await response.json();

      if (!response.ok) {
        setError(data.error || 'Could not create HR user.');
        return;
      }

      setForm({ name: '', userId: '', password: '' });
      await Promise.all([mutateUsers(), mutateStats()]);
    } catch {
      setError('Unable to create HR user.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteHr(userId) {
    const confirmed = window.confirm(`Delete HR account ${userId}? This also removes their chat history.`);

    if (!confirmed) {
      return;
    }

    setSaving(true);
    setError('');

    try {
      const response = await fetch('/api/hr', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId })
      });
      const data = await response.json();

      if (!response.ok) {
        setError(data.error || 'Could not delete HR user.');
        return;
      }

      if (selectedHrUserId === userId) {
        setSelectedHrUserId('');
      }

      await Promise.all([mutateUsers(), mutateStats()]);
    } catch {
      setError('Unable to delete HR user.');
    } finally {
      setSaving(false);
    }
  }

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.replace('/login');
  }

  return (
    <main className="h-screen w-full overflow-hidden p-3 sm:p-5">
      <div className="grid h-full grid-cols-1 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card md:grid-cols-[260px_1fr]">
        <AdminSidebar selected={selectedView} onSelect={setSelectedView} onLogout={handleLogout} />

        <section className="h-full overflow-y-auto bg-white p-4 sm:p-6">
          {activeErrors.length > 0 ? (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {activeErrors.join(' | ')}
            </div>
          ) : null}

          {error ? (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>
          ) : null}

          {selectedView === 'dashboard' ? (
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-ink">Dashboard</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <article className="rounded-xl border border-slate-200 bg-panel p-4">
                  <p className="text-sm text-ink/70">Active HR Users</p>
                  <p className="mt-2 text-3xl font-bold text-ink">{stats?.activeHrUsers ?? '-'}</p>
                </article>
                <article className="rounded-xl border border-slate-200 bg-panel p-4">
                  <p className="text-sm text-ink/70">Total Messages Today</p>
                  <p className="mt-2 text-3xl font-bold text-ink">{stats?.totalMessagesToday ?? '-'}</p>
                </article>
              </div>
            </div>
          ) : null}

          {selectedView === 'manage' ? (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-ink">Manage HRs</h2>
                <p className="text-sm text-ink/65">Create and remove HR user accounts.</p>
              </div>

              <form onSubmit={handleCreateHr} className="grid gap-3 rounded-xl border border-slate-200 bg-panel p-4 md:grid-cols-4">
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                  placeholder="HR Name"
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-accent"
                />
                <input
                  type="text"
                  required
                  value={form.userId}
                  onChange={(e) => setForm((prev) => ({ ...prev, userId: e.target.value }))}
                  placeholder="User ID"
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-accent"
                />
                <input
                  type="password"
                  required
                  value={form.password}
                  onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
                  placeholder="Password"
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-accent"
                />
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-[#007ab8] disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {saving ? 'Saving...' : 'Create HR'}
                </button>
              </form>

              <div className="overflow-hidden rounded-xl border border-slate-200">
                <table className="min-w-full divide-y divide-slate-200 text-sm">
                  <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-ink/70">
                    <tr>
                      <th className="px-4 py-3">Name</th>
                      <th className="px-4 py-3">User ID</th>
                      <th className="px-4 py-3">Created</th>
                      <th className="px-4 py-3">Terms</th>
                      <th className="px-4 py-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {users.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-4 text-center text-ink/60">
                          No HR users yet.
                        </td>
                      </tr>
                    ) : (
                      users.map((user) => (
                        <tr key={user._id}>
                          <td className="px-4 py-3 text-ink">{user.name}</td>
                          <td className="px-4 py-3 text-ink">{user.userId}</td>
                          <td className="px-4 py-3 text-ink/70">{formatDate(user.createdAt)}</td>
                          <td className="px-4 py-3 text-ink/70">{user.agreedToTerms ? 'Agreed' : 'Pending'}</td>
                          <td className="px-4 py-3">
                            <button
                              type="button"
                              onClick={() => handleDeleteHr(user.userId)}
                              className="rounded-md border border-red-300 px-3 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : null}

          {selectedView === 'conversations' ? (
            <div className="space-y-4">
              <div>
                <h2 className="text-xl font-bold text-ink">All Conversations</h2>
                <p className="text-sm text-ink/65">Read-only history by HR user.</p>
              </div>

              <select
                value={selectedHrUserId}
                onChange={(e) => setSelectedHrUserId(e.target.value)}
                className="w-full max-w-sm rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-accent"
              >
                <option value="">Select HR user</option>
                {users.map((user) => (
                  <option key={user._id} value={user.userId}>
                    {user.name} ({user.userId})
                  </option>
                ))}
              </select>

              <div className="h-[60vh] overflow-y-auto rounded-xl border border-slate-200 bg-panel p-4">
                {!selectedHrUserId ? (
                  <p className="text-sm text-ink/65">Select an HR user to view the conversation.</p>
                ) : conversationLoading ? (
                  <p className="text-sm text-ink/65">Loading conversation...</p>
                ) : (conversationData?.messages || []).length === 0 ? (
                  <p className="text-sm text-ink/65">No messages found for this HR user.</p>
                ) : (
                  <div className="space-y-3">
                    {conversationData.messages.map((message, index) => {
                      const prev = conversationData.messages[index - 1];
                      const showChanakyaName =
                        message.sender === 'chanakya' && (!prev || prev.sender !== 'chanakya');

                      return (
                        <ChatBubble
                          key={message._id}
                          message={message}
                          showChanakyaName={showChanakyaName}
                          readOnly
                        />
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </section>
      </div>
    </main>
  );
}
