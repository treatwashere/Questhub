/**
 * Reference timeline of Meta Quest software milestones.
 *
 * QuestHub cannot query Meta's servers (there is no public update API and the
 * official pages block cross-origin requests), so this is a small, curated set of
 * well-documented milestones. Meta's official release notes are always the
 * source of truth — the UI links to them prominently and lets people record the
 * newest version they have confirmed there.
 *
 * To plug in a live feed later, implement `UpdateFeed` and swap `referenceFeed`.
 */
export const OFFICIAL_RELEASE_NOTES_URL = 'https://www.meta.com/help/quest/articles/whats-new/release-notes/';
export const OFFICIAL_UPDATE_HELP_URL = 'https://www.meta.com/help/quest/';
export const REFERENCE_REVIEWED = '2025-06';

export type TimelineKind = 'release' | 'hardware' | 'platform';
export interface TimelineEntry {
  id: string;
  date: string; // YYYY-MM
  kind: TimelineKind;
  title: string;
  version?: string;
  summary: string;
  highlights: string[];
  source: string;
}

export interface UpdateFeed {
  id: string;
  label: string;
  fetch: () => Promise<TimelineEntry[]>;
}

const ENTRIES: TimelineEntry[] = [
  {
    id: 'v67',
    date: '2024-07',
    kind: 'release',
    version: 'v67',
    title: 'Software v67',
    summary: 'A reworked window system for 2D apps and the browser.',
    highlights: ['New window layout that makes it easier to keep several 2D panels open side by side.'],
    source: OFFICIAL_RELEASE_NOTES_URL,
  },
  {
    id: 'horizon-os',
    date: '2024-04',
    kind: 'platform',
    title: 'Meta Horizon OS',
    summary: 'Meta named the operating system that powers Quest headsets "Meta Horizon OS".',
    highlights: ['Meta also announced plans to open Horizon OS to third-party headset makers.'],
    source: 'https://about.fb.com/news/',
  },
  {
    id: 'v62',
    date: '2024-02',
    kind: 'release',
    version: 'v62',
    title: 'Software v62',
    summary: 'Added support for watching spatial videos on Quest headsets.',
    highlights: ['Spatial video playback, including clips uploaded through the Meta Quest mobile app.'],
    source: OFFICIAL_RELEASE_NOTES_URL,
  },
  {
    id: 'quest3s',
    date: '2024-10',
    kind: 'hardware',
    title: 'Meta Quest 3S released',
    summary: 'Lower-priced headset with the Snapdragon XR2 Gen 2 chipset and Fresnel lenses.',
    highlights: ['Same processor as Quest 3, with 1832 × 1920 per-eye resolution.'],
    source: 'https://www.meta.com/quest/quest-3s/',
  },
  {
    id: 'quest3',
    date: '2023-10',
    kind: 'hardware',
    title: 'Meta Quest 3 released',
    summary: 'Pancake lenses, full-colour passthrough and the Snapdragon XR2 Gen 2.',
    highlights: ['2064 × 2208 per-eye resolution, depth sensor for mixed reality.'],
    source: 'https://www.meta.com/quest/quest-3/',
  },
  {
    id: 'questpro',
    date: '2022-10',
    kind: 'hardware',
    title: 'Meta Quest Pro released',
    summary: 'Premium headset with eye and face tracking and self-tracked controllers.',
    highlights: ['Snapdragon XR2+, 12 GB RAM, colour passthrough.'],
    source: 'https://www.meta.com/',
  },
  {
    id: 'quest2',
    date: '2020-10',
    kind: 'hardware',
    title: 'Oculus Quest 2 released',
    summary: 'Launched as Oculus Quest 2 and later renamed Meta Quest 2.',
    highlights: ['Snapdragon XR2, 6 GB RAM, 1832 × 1920 per eye.'],
    source: 'https://www.meta.com/',
  },
];

export const referenceFeed: UpdateFeed = {
  id: 'reference',
  label: 'QuestHub reference data',
  fetch: async () => [...ENTRIES].sort((a, b) => b.date.localeCompare(a.date)),
};

/** Compare "v72", "72.0.0.123", "v74.1" etc. Returns >0 when a is newer. */
export function compareVersions(a: string, b: string): number {
  const parse = (v: string) => v.replace(/^v/i, '').split(/[^\d]+/).filter(Boolean).map(Number);
  const pa = parse(a);
  const pb = parse(b);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d !== 0) return d;
  }
  return 0;
}
