'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowUpRight, Check } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { WORKSPACE_PLANS } from '@/lib/workspace-plans';
import './workspace-pricing.css';

export default function WorkspacePricing() {
  const { user } = useAuth();
  const router = useRouter();
  const [busyPlan, setBusyPlan] = useState<'solo' | 'team' | null>(null);
  const [error, setError] = useState('');

  async function startPolarCheckout(planId: 'solo' | 'team') {
    if (!user) {
      router.push('/auth/login?redirect=/dashboard/upgrade');
      return;
    }

    setBusyPlan(planId);
    setError('');
    try {
      const response = await fetch('/api/billing/polar/checkout', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planId }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Unable to start checkout. Please retry.');
      }
      if (typeof data.checkoutUrl !== 'string') {
        throw new Error('Checkout URL was not returned.');
      }
      const target=new URL(data.checkoutUrl);if(target.protocol!=='https:'||!['polar.sh','sandbox.polar.sh'].includes(target.hostname))throw new Error('Checkout URL could not be verified.');window.location.assign(target.href);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start checkout. Please retry.');
    } finally {
      setBusyPlan(null);
    }
  }

  return (
    <section id="pricing" className="sl-section sl-shell">
      <div className="sl-section-title is-centered">
        <h2>Choose your next step.</h2>
        <p>Free invoicing, with a seven-day workspace trial when you sign in.</p>
      </div>
      <div className="sl-pricing-grid">
        <article className="sl-price-card">
          <div className="sl-plan-label">
            Free<span>Available now</span>
          </div>
          <div className="sl-plan-body">
            <p className="sl-plan-price">
              $0<small>always free</small>
            </p>
            <p>Create and download invoices.</p>
            <ul>
              {[
                'Guest invoice creation',
                'Invoice design and logo',
                'Tax, discounts and currency settings',
                'PDF download',
              ].map((item) => (
                <li key={item}>
                  <Check />
                  {item}
                </li>
              ))}
            </ul>
            <Link href="/dashboard/create" className="sl-button sl-secondary">
              Start creating
              <ArrowUpRight />
            </Link>
          </div>
        </article>
        {WORKSPACE_PLANS.map((plan) => (
          <article className="sl-price-card is-featured" key={plan.id}>
            <div className="sl-plan-label">
              {plan.name}
              <span>{plan.users}</span>
            </div>
            <div className="sl-plan-body">
              <p className="sl-plan-price">
                ${plan.price}
                <small>USD / month</small>
              </p>
              <p>
                {plan.audience} · {plan.users}
              </p>
              <ul>
                {plan.features.map((item) => (
                  <li key={item}>
                    <Check />
                    {item}
                  </li>
                ))}
              </ul>
              <button
                type="button"
                className="sl-button sl-primary"
                disabled={busyPlan !== null}
                onClick={() => void startPolarCheckout(plan.id)}
              >
                {busyPlan === plan.id ? 'Redirecting…' : `Choose ${plan.name}`}
                <ArrowUpRight />
              </button>
            </div>
          </article>
        ))}
      </div>
      {error && (
        <p role="alert" className="sl-pricing-note" style={{ color: '#fca5a5' }}>
          {error}
        </p>
      )}
      <p className="sl-pricing-note">
        Secure checkout powered by Polar. Existing workspace data remains available to download after the trial.
      </p>
    </section>
  );
}
