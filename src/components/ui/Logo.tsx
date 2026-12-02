import { useId } from 'react';
import { cn } from '../../lib/cn';

/** QuestHub mark: a headset visor whose outline closes into a "Q" tail. */
export function LogoMark({ size = 36, className }: { size?: number; className?: string }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`g${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--qh-accent)" />
          <stop offset="0.55" stopColor="var(--qh-accent-2)" />
          <stop offset="1" stopColor="#22d3ee" />
        </linearGradient>
        <radialGradient id={`r${id}`} cx="0.5" cy="0.35" r="0.7">
          <stop offset="0" stopColor="var(--qh-accent)" stopOpacity="0.35" />
          <stop offset="1" stopColor="var(--qh-accent)" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="64" height="64" rx="18" fill="var(--qh-surface-2)" />
      <rect width="64" height="64" rx="18" fill={`url(#r${id})`} />
      <rect x="0.5" y="0.5" width="63" height="63" rx="17.5" fill="none" stroke="var(--qh-line)" />
      <path
        d="M14 25c0-4.4 3.6-8 8-8h20c4.4 0 8 3.6 8 8v9c0 4.4-3.6 8-8 8h-6l-4 4.5-4-4.5h-6c-4.4 0-8-3.6-8-8z"
        fill="none"
        stroke={`url(#g${id})`}
        strokeWidth="3.6"
        strokeLinejoin="round"
      />
      <circle cx="25" cy="29.5" r="3.4" fill={`url(#g${id})`} />
      <circle cx="39" cy="29.5" r="3.4" fill={`url(#g${id})`} />
      <path d="M40 44.5l7.5 7.5" stroke={`url(#g${id})`} strokeWidth="3.6" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ collapsed, className }: { collapsed?: boolean; className?: string }) {
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <LogoMark size={36} className="shrink-0 drop-shadow-[0_0_14px_color-mix(in_oklab,var(--qh-accent)_45%,transparent)]" />
      {!collapsed && (
        <div className="leading-none">
          <span className="font-display text-[17px] font-bold tracking-tight text-fg">
            Quest<span className="text-gradient">Hub</span>
          </span>
          <span className="mt-1 block text-[10px] font-medium uppercase tracking-[0.18em] text-subtle">VR Toolkit</span>
        </div>
      )}
    </div>
  );
}
