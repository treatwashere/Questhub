import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';

type Tone = 'neutral' | 'accent' | 'good' | 'warn' | 'bad';
const tones: Record<Tone, string> = {
  neutral: 'bg-fg/[0.06] text-muted ring-line',
  accent: 'bg-accent/12 text-accent ring-accent/25',
  good: 'bg-good/12 text-good ring-good/25',
  warn: 'bg-warn/12 text-warn ring-warn/25',
  bad: 'bg-bad/12 text-bad ring-bad/25',
};

export function Badge({ tone = 'neutral', children, className, icon }: { tone?: Tone; children: ReactNode; className?: string; icon?: ReactNode }) {
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset', tones[tone], className)}>
      {icon}
      {children}
    </span>
  );
}
