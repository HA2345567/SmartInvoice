import Link from 'next/link';

export const metadata = {
  title: 'Privacy Policy | SmartInvoice',
  description: 'How SmartInvoice handles your account, invoicing, and AI processing data.',
};

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-[#08090a] text-zinc-200 py-16 px-6">
      <div className="max-w-3xl mx-auto space-y-6">
        <Link href="/" className="text-sm text-[#6e79e8] hover:underline">
          &larr; Back to SmartInvoice
        </Link>
        <h1 className="text-3xl font-bold text-white">Privacy Policy</h1>
        <p className="text-sm text-zinc-400">Last updated: December 10, 2026</p>
        <section className="space-y-3 text-sm leading-relaxed">
          <h2 className="text-lg font-semibold text-white">1. Data We Collect</h2>
          <p>
            SmartInvoice collects account profile details (name, email, company information), client records,
            invoices, proposals, and expenses you explicitly enter into the platform.
          </p>
          <h2 className="text-lg font-semibold text-white">2. Subprocessors &amp; Third-Party Services</h2>
          <p>
            Application data is stored on Neon PostgreSQL. Authentication supports Google OAuth.
            Email delivery uses configured SMTP or Resend providers. Optional AI features send prompt
            context to your configured AI provider (such as Google Gemini, OpenAI, or Anthropic).
          </p>
          <h2 className="text-lg font-semibold text-white">3. Data Retention &amp; Deletion</h2>
          <p>
            You may export your client and invoice records as CSV at any time from the dashboard.
            To request account or data deletion, contact support@smartinvoice.dev.
          </p>
        </section>
      </div>
    </main>
  );
}
