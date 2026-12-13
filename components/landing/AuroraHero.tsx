'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Menu, Star, X } from 'lucide-react';
import Logo from '@/components/Logo';
import './aurora-hero.css';

export default function AuroraHero() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [compact, setCompact] = useState(false);

  useEffect(() => {
    const onScroll = () => setCompact(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') setMenuOpen(false); };
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, [menuOpen]);

  return <section className="aurora-hero" aria-labelledby="landing-hero-title">
    <div className="aurora-hero-art" aria-hidden="true" />
    <div className="aurora-hero-shade" aria-hidden="true" />

    <header className={`aurora-navigation${compact ? ' is-compact' : ''}`}>
      <div className="aurora-navigation-row">
        <Link href="/" aria-label="SmartInvoice home" className="aurora-brand-link"><Logo variant="full" size="md" className="aurora-brand" /></Link>
        <nav className="aurora-desktop-links" aria-label="Main navigation">
          <a href="#features">Features</a>
          <a href="#faq">FAQ</a>
        </nav>
        <div className="aurora-desktop-actions">
          <Link href="/auth/login" className="aurora-sign-in">Sign in</Link>
          <Link href="/dashboard/create" className="aurora-button aurora-primary aurora-nav-cta">Create free invoice<ArrowRight aria-hidden="true" /></Link>
        </div>
        <button type="button" className="aurora-menu-toggle" aria-expanded={menuOpen} aria-controls="aurora-mobile-navigation" aria-label={menuOpen ? 'Close navigation' : 'Open navigation'} onClick={() => setMenuOpen(open => !open)}>
          {menuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
        </button>
      </div>
      {menuOpen && <nav id="aurora-mobile-navigation" className="aurora-mobile-navigation" aria-label="Mobile navigation">
        <a href="#features" onClick={() => setMenuOpen(false)}>Features</a>
        <a href="#faq" onClick={() => setMenuOpen(false)}>FAQ</a>
        <Link href="/auth/login" onClick={() => setMenuOpen(false)}>Sign in</Link>
        <Link href="/dashboard/create" className="aurora-button aurora-primary" onClick={() => setMenuOpen(false)}>Create free invoice<ArrowRight aria-hidden="true" /></Link>
      </nav>}
    </header>

    <div className="aurora-hero-content">
      <h1 id="landing-hero-title">Invoice smarter.<span>Get paid faster.</span></h1>
      <p className="aurora-hero-description">Create and download stunning PDF invoices instantly as a guest. No credit card, password, or registration needed.</p>
      <div className="aurora-hero-actions">
        <Link href="/dashboard/create" className="aurora-button aurora-primary">Create free invoice<ArrowRight aria-hidden="true" /></Link>
        <Link href="/auth/signup" className="aurora-button aurora-secondary">Create account<ArrowRight aria-hidden="true" /></Link>
      </div>
      <p className="aurora-hero-assurance"><span>Instant PDF download</span><i aria-hidden="true">•</i><span>No sign up required</span><i aria-hidden="true">•</i><span>100% Free</span></p>
      <div className="aurora-social-proof">
        <div className="aurora-professionals"><div className="aurora-avatars" aria-hidden="true">{['JS','MC','ER','AK'].map(initials => <span key={initials}>{initials}</span>)}</div><span>10,000+ professionals</span></div>
        <div className="aurora-rating"><span className="aurora-rating-stars" aria-label="5 stars">{Array.from({length:5}, (_,index) => <Star key={index} aria-hidden="true" />)}</span><span>4.9/5</span></div>
      </div>
    </div>
  </section>;
}
