import { cn } from '../../lib/cn';

export function ProgressBar({ value, className, tone }: { value: number; className?: string; tone?: 'accent' | 'good' | 'warn' | 'bad' }) {
  const v = Math.max(0, Math.min(100, value));
  const t = tone ?? 'accent';
  const fill = t === 'accent' ? 'bg-gradient-accent' : t === 'good' ? 'bg-good' : t === 'warn' ? 'bg-warn' : 'bg-bad';
  return (
    <div className={cn('h-2 w-full overflow-hidden rounded-full bg-fg/[0.08]', className)} role="progressbar" aria-valuenow={Math.round(v)} aria-valuemin={0} aria-valuemax={100}>
      <div className={cn('h-full rounded-full transition-[width] duration-700 ease-out', fill)} style={{ width: `${v}%` }} />
    </div>
  );
}

export function Ring({ value, size = 120, stroke = 10, children, tone }: { value: number | null; size?: number; stroke?: number; children?: React.ReactNode; tone?: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = value == null ? 0 : Math.max(0, Math.min(100, value));
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id="qh-ring" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="var(--qh-accent)" />
            <stop offset="1" stopColor="var(--qh-accent-2)" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} stroke="currentColor" strokeWidth={stroke} fill="none" className="text-fg/[0.08]" />
        {value != null && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={tone ?? 'url(#qh-ring)'}
            strokeWidth={stroke}
            strokeLinecap="round"
            fill="none"
            strokeDasharray={c}
            strokeDashoffset={c - (v / 100) * c}
            style={{ transition: 'stroke-dashoffset 0.9s cubic-bezier(.2,.7,.2,1)' }}
          />
        )}
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  );
}

export function StatTile({ label, value, sub, icon, className }: { label: string; value: React.ReactNode; sub?: React.ReactNode; icon?: React.ReactNode; className?: string }) {
  return (
    <div className={cn('rounded-2xl border border-line bg-surface-2/50 p-4', className)}>
      <div className="flex items-center gap-2 text-xs font-medium text-muted">
        {icon && <span className="text-accent">{icon}</span>}
        {label}
      </div>
      <div className="mt-2 font-display text-2xl font-semibold tracking-tight text-fg">{value}</div>
      {sub && <div className="mt-0.5 text-xs text-subtle">{sub}</div>}
    </div>
  );
}
