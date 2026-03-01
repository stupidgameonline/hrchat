const MENU_ITEMS = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'manage', label: 'Manage HRs' },
  { id: 'conversations', label: 'All Conversations' }
];

export default function AdminSidebar({ selected, onSelect, onLogout }) {
  return (
    <aside className="flex h-full w-full flex-col border-r border-slate-200 bg-panel p-4">
      <div className="mb-6">
        <h1 className="text-lg font-bold text-ink">Chanakya</h1>
        <p className="text-xs text-ink/60">Admin Console</p>
      </div>

      <nav className="space-y-2">
        {MENU_ITEMS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelect(item.id)}
            className={`w-full rounded-lg px-3 py-2 text-left text-sm font-medium ${
              selected === item.id
                ? 'bg-accent text-white shadow-sm'
                : 'bg-white text-ink hover:bg-slate-100'
            }`}
          >
            {item.label}
          </button>
        ))}
      </nav>

      <div className="mt-auto">
        <button
          type="button"
          onClick={onLogout}
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-ink hover:bg-slate-100"
        >
          Logout
        </button>
      </div>
    </aside>
  );
}
