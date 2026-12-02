import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col items-center justify-center rounded-2xl border border-dashed border-line px-6 py-12 text-center', className)}>
      <div className="relative mb-4">
        <div className="absolute inset-0 rounded-2xl bg-accent/30 blur-xl" />
        <div className="relative grid h-14 w-14 place-items-center rounded-2xl border border-accent/30 bg-surface-2 text-accent">{icon}</div>
      </div>
      <h3 className="font-display text-base font-semibold text-fg">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-sm text-muted">{description}</p>}
      {action && <div className="mt-5 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  );
}

export function Spinner({ size = 20, className }: { size?: number; className?: string }) {
  return (
    <span
      className={cn('inline-block rounded-full border-2 border-accent/25 border-t-accent animate-orbit', className)}
      style={{ width: size, height: size }}
      aria-label="Loading"
    />
  );
}

export function PageLoader() {
  return (
    <div className="space-y-6 animate-fade" aria-busy="true" aria-label="Loading page">
      <div className="space-y-3">
        <div className="skeleton h-4 w-28 rounded-full" />
        <div className="skeleton h-9 w-72 max-w-full rounded-xl" />
        <div className="skeleton h-4 w-96 max-w-full rounded-full" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="skeleton h-36 rounded-2xl" />
        ))}
      </div>
    </div>
  );
}

export function Notice({
  tone = 'info',
  icon,
  title,
  children,
  className,
}: {
  tone?: 'info' | 'warn' | 'good';
  icon?: ReactNode;
  title?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const t = {
    info: 'border-accent/25 bg-accent/[0.07] [&_.ic]:text-accent',
    warn: 'border-warn/30 bg-warn/[0.07] [&_.ic]:text-warn',
    good: 'border-good/30 bg-good/[0.07] [&_.ic]:text-good',
  }[tone];
  return (
    <div className={cn('flex gap-3 rounded-2xl border p-4 text-sm', t, className)}>
      {icon && <span className="ic mt-0.5 shrink-0">{icon}</span>}
      <div className="min-w-0 text-muted">
        {title && <p className="mb-0.5 font-medium text-fg">{title}</p>}
        {children}
      </div>
    </div>
  );
}
