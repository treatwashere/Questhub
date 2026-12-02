import { Link } from 'react-router-dom';
import { ArrowRight, Star, History, BookOpen, Sparkles, Search, ShieldCheck, LibraryBig, BatteryMedium, Wifi } from 'lucide-react';
import { HeadsetOverview } from '../components/headset/HeadsetOverview';
import { ToolCard } from '../components/ToolCard';
import { Card, CardHeader } from '../components/ui/Card';
import { EmptyState } from '../components/ui/States';
import { LogoMark } from '../components/ui/Logo';
import { TOOLS, TOOL_BY_ID } from '../data/tools';
import { GUIDES } from '../data/guides';
import { useStore } from '../lib/store';
import { batteryStore, libraryStore, recentStore, wifiStore } from '../lib/stores';
import { useDocumentTitle, useFavorites } from '../hooks/useTools';
import { timeAgo } from '../lib/format';

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

export default function Overview() {
  useDocumentTitle('');
  const { favorites } = useFavorites();
  const [recent] = useStore(recentStore);
  const [library] = useStore(libraryStore);
  const [battery] = useStore(batteryStore);
  const [wifi] = useStore(wifiStore);
  const quick = ['optimizer', 'storage', 'battery', 'mirror', 'guardian', 'wifi'].map((id) => TOOL_BY_ID[id]);
  const favTools = favorites.map((id) => TOOL_BY_ID[id]).filter(Boolean);
  const recentTools = recent.filter((r) => TOOL_BY_ID[r.id]).slice(0, 5);
  const lastSpeed = wifi[0];

  return (
    <div className="space-y-8">
      {/* Welcome */}
      <section className="relative overflow-hidden rounded-3xl border border-line bg-surface/70 p-6 sm:p-10">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(40rem_20rem_at_100%_0%,color-mix(in_oklab,var(--qh-accent)_28%,transparent),transparent_70%)]" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-cyan-400/10 blur-3xl" />
        <LogoMark size={260} className="pointer-events-none absolute -right-10 -top-8 hidden opacity-[0.08] lg:block" />
        <div className="relative max-w-2xl">
          <p className="inline-flex items-center gap-1.5 rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-xs font-medium text-accent">
            <Sparkles size={13} /> {greeting()} · Everything your Meta Quest needs.
          </p>
          <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-fg sm:text-5xl">
            Welcome to <span className="text-gradient">QuestHub</span>
          </h1>
          <p className="mt-3 text-base text-muted sm:text-lg">Your headset. Your settings. Your experience.</p>
          <div className="mt-6 flex flex-wrap gap-2">
            <Link to="/tools" className="inline-flex h-11 items-center gap-2 rounded-xl bg-gradient-accent px-5 text-sm font-medium text-accent-fg shadow-[0_8px_30px_-10px_var(--qh-accent)] transition hover:brightness-110">
              Explore tools <ArrowRight size={16} />
            </Link>
            <Link to="/guides" className="inline-flex h-11 items-center gap-2 rounded-xl border border-line bg-surface-2/60 px-5 text-sm font-medium text-fg transition hover:border-accent/40">
              <BookOpen size={16} /> Guides
            </Link>
          </div>
          <p className="mt-5 flex items-center gap-1.5 text-xs text-subtle">
            <ShieldCheck size={13} className="text-good" /> No account needed. Your data stays in this browser.
          </p>
        </div>
      </section>

      {/* Quick access */}
      <section>
        <div className="mb-4 flex items-end justify-between">
          <h2 className="font-display text-lg font-semibold text-fg">Quick access</h2>
          <Link to="/tools" className="text-sm font-medium text-accent hover:underline">
            All {TOOLS.length} tools
          </Link>
        </div>
        <div className="stagger grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
          {quick.map((t) => (
            <ToolCard key={t.id} tool={t} compact />
          ))}
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <HeadsetOverview />

        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-1">
          <Card>
            <CardHeader title="Favourite tools" icon={<Star size={16} />} subtitle="Star any tool to pin it here" />
            {favTools.length ? (
              <div className="space-y-1.5">
                {favTools.map((t) => (
                  <Link key={t.id} to={t.path} className="flex items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-fg/[0.05]">
                    <span className={`grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br text-white ${t.gradient}`}>
                      <t.icon size={15} />
                    </span>
                    <span className="text-sm font-medium text-fg">{t.name}</span>
                    <ArrowRight size={14} className="ml-auto text-subtle" />
                  </Link>
                ))}
              </div>
            ) : (
              <p className="py-4 text-center text-sm text-muted">No favourites yet.</p>
            )}
          </Card>
          <Card>
            <CardHeader title="Recently used" icon={<History size={16} />} />
            {recentTools.length ? (
              <div className="space-y-1.5">
                {recentTools.map((r) => {
                  const t = TOOL_BY_ID[r.id];
                  return (
                    <Link key={r.id} to={t.path} className="flex items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-fg/[0.05]">
                      <t.icon size={16} className="text-accent" />
                      <span className="text-sm text-fg">{t.name}</span>
                      <span className="ml-auto text-xs text-subtle">{timeAgo(r.at)}</span>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <EmptyState className="border-0 py-4" icon={<History size={20} />} title="Nothing yet" description="Tools you open will appear here." />
            )}
          </Card>
        </div>
      </div>

      {/* Your data at a glance */}
      <section className="grid grid-cols-3 gap-3 sm:gap-4">
        <Link to="/library" className="glow-hover rounded-2xl border border-line bg-surface/80 p-3.5 sm:p-5">
          <LibraryBig size={18} className="text-accent" />
          <p className="mt-3 font-display text-xl font-semibold text-fg sm:text-2xl">{library.apps.length}</p>
          <p className="text-xs text-muted sm:text-sm">apps in your library</p>
        </Link>
        <Link to="/battery" className="glow-hover rounded-2xl border border-line bg-surface/80 p-3.5 sm:p-5">
          <BatteryMedium size={18} className="text-accent" />
          <p className="mt-3 font-display text-xl font-semibold text-fg sm:text-2xl">{battery.length}</p>
          <p className="text-xs text-muted sm:text-sm">battery readings logged</p>
        </Link>
        <Link to="/wifi" className="glow-hover rounded-2xl border border-line bg-surface/80 p-3.5 sm:p-5">
          <Wifi size={18} className="text-accent" />
          <p className="mt-3 font-display text-xl font-semibold text-fg sm:text-2xl">{lastSpeed?.downMbps != null ? `${lastSpeed.downMbps.toFixed(0)} Mbps` : '—'}</p>
          <p className="text-xs text-muted sm:text-sm">{lastSpeed ? `last speed test · ${timeAgo(lastSpeed.at)}` : 'no speed test yet'}</p>
        </Link>
      </section>

      {/* Guides */}
      <section>
        <div className="mb-4 flex items-end justify-between">
          <h2 className="font-display text-lg font-semibold text-fg">Guides &amp; tutorials</h2>
          <Link to="/guides" className="text-sm font-medium text-accent hover:underline">
            View all
          </Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {GUIDES.slice(0, 4).map((g) => (
            <Link key={g.id} to={`/guides#${g.id}`} className="glow-hover rounded-2xl border border-line bg-surface/80 p-4">
              <g.icon size={18} className="text-accent" />
              <p className="mt-3 text-sm font-semibold text-fg">{g.title}</p>
              <p className="mt-1 text-xs text-muted">
                {g.minutes} min · {g.level}
              </p>
            </Link>
          ))}
        </div>
      </section>

      <p className="flex items-center justify-center gap-1.5 text-center text-xs text-subtle">
        <Search size={12} /> Press <kbd className="rounded border border-line px-1">/</kbd> anywhere to search QuestHub.
      </p>
    </div>
  );
}
