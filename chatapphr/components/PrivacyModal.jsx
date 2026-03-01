'use client';

function getTodayLabel() {
  return new Date().toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
}

export default function PrivacyModal({ onAgree, loading }) {
  const updatedAt = getTodayLabel();

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4">
      <div className="flex h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-card">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-xl font-bold text-ink">Chanakya</h2>
          <p className="text-sm text-ink/70">Privacy Policy & Terms of Use</p>
        </div>

        <div className="space-y-4 overflow-y-auto px-6 py-4 text-sm text-ink/90">
          <p className="italic">Last updated: {updatedAt}</p>
          <p>By using this platform, you acknowledge and agree to the following:</p>

          <p>
            <strong>1. Service Disclosure:</strong> __Chanakya__ is an internal HR assistant account operated
            by authorized personnel. It is a support channel and not a substitute for formal legal counsel.
          </p>
          <p>
            <strong>2. No Liability:</strong> The organization, platform operators, and developers of this
            application are not liable for any decisions made based on Chanakya&apos;s responses. Always
            consult qualified legal or HR professionals for compliance and legal matters.
          </p>
          <p>
            <strong>3. Conversation Storage:</strong> Your conversations with Chanakya are stored securely and
            automatically deleted after 30 days. Conversations may be reviewed by your organization&apos;s
            administrator.
          </p>
          <p>
            <strong>4. No Guarantees:</strong> Chanakya may make errors. Information provided is for general
            guidance only and should not be treated as legal, financial, or compliance advice.
          </p>
          <p>
            <strong>5. Data Use:</strong> Conversation data is used solely to provide the service and may be
            reviewed internally for quality and safety purposes.
          </p>
          <p>
            <strong>6. Prohibited Use:</strong> Do not share confidential third-party data, personally
            identifiable information of employees without consent, or use this platform for any unlawful
            purpose.
          </p>
          <p>
            By clicking <strong>I Agree</strong>, you confirm that you have read, understood, and accepted
            these terms.
          </p>
        </div>

        <div className="border-t border-slate-200 p-4">
          <button
            type="button"
            onClick={onAgree}
            disabled={loading}
            className="w-full rounded-lg bg-accent px-4 py-3 text-sm font-semibold text-white hover:bg-[#007ab8] disabled:cursor-not-allowed disabled:opacity-70"
          >
            {loading ? 'Saving...' : 'I Agree'}
          </button>
        </div>
      </div>
    </div>
  );
}
