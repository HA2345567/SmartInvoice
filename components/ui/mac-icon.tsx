'use client';

import React from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

type MacTint = 'blue' | 'indigo' | 'purple' | 'green' | 'amber' | 'slate';

interface MacIconProps {
  icon: LucideIcon;
  tint?: MacTint;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const MacIcon: React.FC<MacIconProps> = ({
  icon: Icon,
  size = 'md',
  className,
}) => {
  const sizeCls =
    size === 'sm'
      ? 'w-7 h-7'
      : size === 'lg'
        ? 'w-10 h-10'
        : 'w-8 h-8';

  const iconCls = size === 'sm' ? 'w-3.5 h-3.5' : size === 'lg' ? 'w-5 h-5' : 'w-4 h-4';

  return (
    <span
      className={cn(
        'inline-flex items-center justify-center shrink-0 text-zinc-300',
        sizeCls,
        className
      )}
    >
      <Icon className={iconCls} strokeWidth={1.75} />
    </span>
  );
};
