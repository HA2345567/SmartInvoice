'use client';

import {useEffect,useState,type ReactNode} from 'react';
import Link from 'next/link';
import GoogleIcon from '@/components/icons/GoogleIcon';
import { LogoMarkOnly } from '@/components/Logo';
import './auth-split.css';

interface AuthSplitShellProps {
  eyebrow: string;
  title: string;
  googleLabel: string;
  googleHref: string;
  switchPrompt: string;
  switchLabel: string;
  switchHref: string;
  videoSrc?:string;
  fixedViewport?:boolean;
  children: ReactNode;
}

export function AuthSplitShell({
  eyebrow,
  title,
  googleLabel,
  googleHref,
  switchPrompt,
  switchLabel,
  switchHref,
  videoSrc,
  fixedViewport=false,
  children,
}: AuthSplitShellProps) {
  const [motion,setMotion]=useState(false);
  useEffect(()=>{
    const preference=window.matchMedia('(prefers-reduced-motion: reduce)');
    const update=()=>setMotion(!preference.matches);
    update();preference.addEventListener('change',update);
    return()=>preference.removeEventListener('change',update);
  },[]);
  return (
    <div className={`auth-shell ${fixedViewport?'auth-shell-fixed':''} relative flex min-h-screen items-center justify-center bg-[#050607] p-4 text-zinc-100 sm:p-6`}>
      {/* Subtle ambient backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.03),transparent_60%)]"
      />

      <div className="auth-card relative z-10 grid w-full max-w-[960px] overflow-hidden rounded-[22px] border border-white/[0.08] bg-[#090a0c] shadow-[0_32px_100px_rgba(0,0,0,0.85)] md:min-h-[590px] md:grid-cols-[1.08fr_1fr]">
        {/* Left Visual Panel */}
        <div className={`auth-visual relative hidden overflow-hidden bg-[#090a0c] md:flex md:flex-col md:justify-between ${videoSrc?'auth-visual-video':''}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/auth/auth-orb.png"
            alt=""
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
          {videoSrc&&motion&&<video className="auth-visual-media" src={videoSrc} autoPlay muted loop playsInline preload="metadata" aria-hidden="true"/>}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/15 via-transparent to-[#090a0c]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/35 via-transparent to-black/40"
          />

          <div className="relative z-10 p-7">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 text-[15px] font-semibold tracking-tight text-white/95 transition hover:text-white"
            >
              <LogoMarkOnly size={22} />
              <span>SmartInvoice</span>
            </Link>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="auth-form flex flex-col justify-center bg-[#090a0c] px-6 py-10 sm:px-10 sm:py-12">
          <div className="auth-form-content mx-auto w-full max-w-[330px]">
            <div className="auth-mobile-brand mb-6 flex justify-center md:hidden">
              <Link
                href="/"
                aria-label="SmartInvoice home"
                className="inline-flex items-center gap-2 text-sm font-semibold tracking-tight text-white"
              >
                <LogoMarkOnly size={fixedViewport?48:22} className={fixedViewport?'auth-login-mark':''} />
                {!fixedViewport&&<span>SmartInvoice</span>}
              </Link>
            </div>

            <p className="auth-eyebrow text-center text-xs font-normal text-zinc-400">{eyebrow}</p>
            <h1 className="auth-heading mt-1.5 text-center text-[25px] font-semibold tracking-tight text-white">
              {title}
            </h1>

            <div className="auth-google mt-6">
              <a
                href={googleHref}
                className="flex h-11 w-full items-center justify-center gap-2.5 rounded-xl border border-white/[0.12] bg-transparent text-xs font-medium text-zinc-100 transition hover:border-white/25 hover:bg-white/[0.04]"
              >
                <GoogleIcon className="h-4 w-4" />
                <span>{googleLabel}</span>
              </a>
            </div>

            <div className="auth-divider my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-white/[0.08]" />
              <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-zinc-500">
                OR
              </span>
              <div className="h-px flex-1 bg-white/[0.08]" />
            </div>

            {children}

            <p className="auth-switch mt-5 text-center text-xs text-zinc-400">
              {switchPrompt}{' '}
              <Link
                href={switchHref}
                className="font-medium text-white underline-offset-4 transition hover:underline"
              >
                {switchLabel}
              </Link>
            </p>

            <p className="auth-legal mt-6 text-center text-[11px] leading-relaxed text-zinc-500">
              By continuing, you agree to our{' '}
              <Link href="/terms" className="text-zinc-300 transition hover:text-white">
                Terms
              </Link>{' '}
              and{' '}
              <Link href="/privacy" className="text-zinc-300 transition hover:text-white">
                Privacy Policy
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
