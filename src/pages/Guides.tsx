import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { CheckCircle2, Circle, Clock, Search, ArrowRight, Lightbulb, BookOpen } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Input, Segmented } from '../components/ui/Form';
import { EmptyState } from '../components/ui/States';
import { ProgressBar } from '../components/ui/Meter';
import { GUIDES } from '../data/guides';
import { TOOL_BY_ID } from '../data/tools';
import { useStore } from '../lib/store';
import { guidesStore } from '../lib/stores';
import { cn } from '../lib/cn';

export default function Guides() {
  const [read, setRead] = useStore(guidesStore);
  const [q, setQ] = useState('');
  const [level, setLevel] = useState<'all' | 'Beginner' | 'Intermediate'>('all');
  const { hash } = useLocation();
  const [open, setOpen] = useState<string | null>(hash ? hash.slice(1) : null);

  useEffect(() => {
    if (!hash) return;
    const id = hash.slice(1);
    setOpen(id);
    setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
  }, [hash]);

  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return GUIDES.filter((g) => (level === 'all' || g.level === level) && (!t || [g.title, g.summary, ...g.steps].join(' ').toLowerCase().includes(t)));
  }, [q, level]);

  const toggleRead = (id: string) => setRead((r) => (r.includes(id) ? r.filter((x) => x !== id) : [...r, id]));

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Learn" title="Guides & tutorials" description="Short, practical walkthroughs for getting the most from your Meta Quest." />
      <Card className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex-1">
          <p className="text-sm font-medium text-fg">
            {read.filter((r) => GUIDES.some((g) => g.id === r)).length} of {GUIDES.length} guides completed
          </p>
          <ProgressBar className="mt-2" value={(read.filter((r) => GUIDES.some((g) => g.id === r)).length / GUIDES.length) * 100} />
        </div>
      </Card>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex-1 sm:max-w-sm">
          <Input leading={<Search size={16} />} placeholder="Search guides" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search guides" />
        </div>
        <Segmented
          size="sm"
          value={level}
          onChange={setLevel}
          options={[
            { value: 'all', label: 'All levels' },
            { value: 'Beginner', label: 'Beginner' },
            { value: 'Intermediate', label: 'Intermediate' },
          ]}
        />
      </div>
      {list.length === 0 ? (
        <EmptyState icon={<BookOpen size={22} />} title="No guides found" description="Try another search term." />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {list.map((g) => {
            const isOpen = open === g.id;
            const done = read.includes(g.id);
            const tool = g.relatedTool ? TOOL_BY_ID[g.relatedTool] : null;
            return (
              <Card key={g.id} id={g.id} className={cn('scroll-mt-24 transition-all', isOpen && 'border-accent/40')}>
                <button onClick={() => setOpen(isOpen ? null : g.id)} className="flex w-full items-start gap-4 text-left" aria-expanded={isOpen}>
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-accent/12 text-accent ring-1 ring-accent/20">
                    <g.icon size={20} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="font-display font-semibold text-fg">{g.title}</span>
                      {done && (
                        <Badge tone="good" icon={<CheckCircle2 size={11} />}>
                          Done
                        </Badge>
                      )}
                    </span>
                    <span className="mt-0.5 block text-sm text-muted">{g.summary}</span>
                    <span className="mt-2 flex gap-2">
                      <Badge icon={<Clock size={11} />}>{g.minutes} min</Badge>
                      <Badge>{g.level}</Badge>
                    </span>
                  </span>
                </button>
                {isOpen && (
                  <div className="mt-4 border-t border-line pt-4 animate-enter">
                    <ol className="space-y-2.5">
                      {g.steps.map((s, i) => (
                        <li key={i} className="flex gap-3 text-sm text-muted">
                          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-surface-2 text-xs font-bold text-accent">{i + 1}</span>
                          <span className="pt-0.5">{s}</span>
                        </li>
                      ))}
                    </ol>
                    {g.tip && (
                      <p className="mt-4 flex gap-2 rounded-xl bg-accent/[0.07] p-3 text-sm text-muted">
                        <Lightbulb size={16} className="mt-0.5 shrink-0 text-accent" /> {g.tip}
                      </p>
                    )}
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                      <button onClick={() => toggleRead(g.id)} className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-fg">
                        {done ? <CheckCircle2 size={16} className="text-good" /> : <Circle size={16} />} {done ? 'Completed' : 'Mark as done'}
                      </button>
                      {tool && (
                        <Link to={tool.path} className="inline-flex items-center gap-1 text-sm font-medium text-accent hover:underline">
                          Open {tool.name} <ArrowRight size={14} />
                        </Link>
                      )}
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
