import React from 'react';

interface LogoProps {
  variant?: 'full' | 'mark' | 'wordmark';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const sizeConfig = {
  sm: { mark: 28, textSize: 'text-lg sm:text-[20px]', gap: 'gap-2' },
  md: { mark: 34, textSize: 'text-xl sm:text-[23px]', gap: 'gap-2.5' },
  lg: { mark: 48, textSize: 'text-3xl sm:text-4xl', gap: 'gap-3.5' },
  xl: { mark: 64, textSize: 'text-4xl sm:text-5xl', gap: 'gap-4' },
};

export default function Logo({
  variant = 'full',
  size = 'md',
  className = '',
}: LogoProps) {
  const s = sizeConfig[size] || sizeConfig.md;

  const LogoMark = () => (
    <img
      src="/brand/pixel-s.svg"
      alt="SmartInvoice Logo"
      width={s.mark}
      height={s.mark}
      style={{ width: s.mark, height: s.mark }}
      className="object-contain flex-shrink-0 transition-transform duration-200 hover:scale-105 select-none"
    />
  );

  const Wordmark = () => (
    <span
      className={`inline-flex items-center select-none ${s.textSize} leading-none transition-transform duration-200 group-hover:scale-[1.01]`}
      style={{
        fontFamily: "'Cormorant Garamond', 'Playfair Display', 'Cinzel', Georgia, serif",
        letterSpacing: '0.01em',
        color: '#ffffff',
      }}
    >
      <span className="font-semibold tracking-[0.01em] text-white whitespace-nowrap">
        SmartInvoice
      </span>
    </span>
  );

  if (variant === 'mark') {
    return <LogoMark />;
  }

  if (variant === 'wordmark') {
    return <Wordmark />;
  }

  return (
    <div className={`inline-flex items-center ${s.gap} ${className}`}>
      <LogoMark />
      <Wordmark />
    </div>
  );
}

export function LogoMarkOnly({ size = 32, className = '', tone = 'light' }: { size?: number; className?: string; tone?: 'light' | 'dark' }) {
  return (
    <img
      src={tone === 'dark' ? '/brand/pixel-s-dark.svg' : '/brand/pixel-s.svg'}
      alt="SmartInvoice"
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className={`object-contain flex-shrink-0 select-none ${className}`}
    />
  );
}
