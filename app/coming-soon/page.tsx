import Link from 'next/link';
import { ArrowLeft, ArrowUpRight, Check, FileText, Layers } from 'lucide-react';
import '@/components/landing/smartinvoice-landing.css';
import '@/components/landing/landing-refinements.css';

export const metadata = {
  title: 'SmartInvoice V2 Coming Soon | SmartInvoice',
  description:
    'SmartInvoice V2 is coming soon. Create and download free invoices with our new designs—no sign-up required.',
};

export default function ComingSoonPage() {
  return (
    <div className="si-site" data-theme="dark">
      <header className="sl-navigation">
        <div className="sl-shell sl-navigation-inner">
          <Link href="/" className="sl-brand" aria-label="SmartInvoice home">
            <span>
              <img src="/brand/pixel-s.svg" alt="" width={21} height={21} />
            </span>
            SmartInvoice
          </Link>

          <div className="sl-navigation-actions">
            <Link href="/#templates" className="sl-sign-up">
              New invoices
            </Link>
            <Link href="/dashboard/create" className="sl-button sl-primary sl-nav-start">
              Create free invoice
              <ArrowUpRight />
            </Link>
          </div>
        </div>
      </header>

      <main id="main-content">
        <section className="sl-hero sl-shell" aria-labelledby="coming-soon-heading">
          <Link href="/#templates" className="sl-announcement">
            <span>New</span>
            SmartInvoice V2 is coming — view new invoices
            <ArrowUpRight />
          </Link>

          <h1 id="coming-soon-heading">
            SmartInvoice V2
            <br />
            is on the way.
          </h1>

          <p>
            We&apos;re working on this workspace feature for our V2 release. Right now, you can
            create and download unlimited free PDF invoices with our new designs—no account
            needed.
          </p>

          <div className="sl-hero-actions flex-wrap">
            <Link href="/#templates" className="sl-button sl-secondary">
              <Layers />
              See new invoices
            </Link>
            <Link href="/dashboard/create" className="sl-button sl-primary">
              <FileText />
              Create free invoice
              <ArrowUpRight />
            </Link>
          </div>

          <span className="sl-hero-footnote">
            Free PDF downloads available now. No sign-up or login required.
          </span>
        </section>

        <section className="sl-shell px-6 py-12 sm:px-8 border-t border-[var(--sl-line)]">
          <div className="mx-auto max-w-2xl rounded-3xl border border-[var(--sl-line)] bg-[var(--sl-surface)] p-6 sm:p-8">
            <span className="sl-eyebrow">What&apos;s available today</span>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2 text-xs text-[var(--sl-muted)]">
              {[
                'Instant guest invoice builder',
                'New SmartInvoice V2 templates',
                'Custom logo, tax & discounts',
                'Direct PDF download without login',
              ].map((item) => (
                <li key={item} className="flex items-center gap-2.5 text-[var(--sl-ink)]">
                  <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--sl-accent-soft)] text-[var(--sl-accent)]">
                    <Check className="h-3.5 w-3.5" />
                  </span>
                  {item}
                </li>
              ))}
            </ul>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--sl-line)] pt-5">
              <span className="text-xs text-[var(--sl-muted)]">
                Want to explore the landing page?
              </span>
              <Link href="/" className="sl-button sl-secondary">
                <ArrowLeft />
                Back to home
              </Link>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
