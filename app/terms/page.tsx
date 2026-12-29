import Link from 'next/link';

export const metadata = {
  title: 'Terms of Service',
  description: 'Terms and conditions for using SmartInvoice.',
};

export default function TermsPage() {
  return (
    <main className="min-h-screen bg-[#08090a] text-zinc-200 py-16 px-6">
      <div className="max-w-3xl mx-auto space-y-6">
        <Link href="/" className="inline-flex items-center text-sm text-zinc-300 transition hover:text-white hover:underline underline-offset-4">
          &larr; Back to SmartInvoice
        </Link>
        <h1 className="text-3xl font-bold text-white">Terms of Service</h1>
        <p className="text-sm text-zinc-400">Last updated: December 10, 2026</p>
        <section className="space-y-3 text-sm leading-relaxed">
          <h2 className="text-lg font-semibold text-white">1. Service Scope</h2>
          <p>
            SmartInvoice provides invoicing, expense tracking, and reporting tools. Tax summaries and AI
            insights are provided for informational purposes only and do not constitute legal, accounting,
            or tax advice.
          </p>
          <h2 className="text-lg font-semibold text-white">2. Acceptable Use</h2>
          <p>
            You are responsible for the accuracy of your invoices, tax identifiers, and compliance with
            applicable local invoicing and retention regulations, and for not sending unsolicited spam.
          </p>
        </section>
      </div>
    </main>
  );
}
