import {
  Gauge,
  HardDrive,
  BatteryCharging,
  Cast,
  Grid2x2,
  Images,
  Wifi,
  RefreshCw,
  LibraryBig,
  PackagePlus,
  Headset,
  type LucideIcon,
} from 'lucide-react';

export interface ToolDef {
  id: string;
  name: string;
  path: string;
  icon: LucideIcon;
  short: string;
  description: string;
  keywords: string[];
  gradient: string;
}

export const TOOLS: ToolDef[] = [
  {
    id: 'headset',
    name: 'Headset',
    path: '/headset',
    icon: Headset,
    short: 'Your headset profile & specs',
    description: 'Record your headset model, battery, storage, software version and Wi-Fi status, and compare official specs.',
    keywords: ['model', 'specs', 'profile', 'quest 2', 'quest 3', 'quest 3s', 'quest pro', 'version'],
    gradient: 'from-violet-500 to-blue-500',
  },
  {
    id: 'optimizer',
    name: 'Quest Optimizer',
    path: '/optimizer',
    icon: Gauge,
    short: 'Refresh rate, resolution & tuning',
    description: 'Understand refresh rates and resolution, check this device’s performance info, and get tailored optimisation steps.',
    keywords: ['performance', 'fps', 'refresh rate', 'hz', 'resolution', 'link', 'air link', 'stutter', 'optimise', 'optimize'],
    gradient: 'from-fuchsia-500 to-violet-500',
  },
  {
    id: 'storage',
    name: 'Storage Manager',
    path: '/storage',
    icon: HardDrive,
    short: 'Calculate & free up space',
    description: 'See what is using your storage, calculate what fits, and get recommendations for freeing up space.',
    keywords: ['space', 'gb', 'capacity', 'free up', 'delete', 'apps', 'size'],
    gradient: 'from-blue-500 to-cyan-400',
  },
  {
    id: 'battery',
    name: 'Battery Monitor',
    path: '/battery',
    icon: BatteryCharging,
    short: 'Track, estimate & care',
    description: 'Log battery levels, estimate remaining play time, learn charging times and battery care best practice.',
    keywords: ['charge', 'charging', 'power', 'runtime', 'drain', 'battery life'],
    gradient: 'from-emerald-400 to-cyan-400',
  },
  {
    id: 'mirror',
    name: 'VR Mirror',
    path: '/mirror',
    icon: Cast,
    short: 'Cast to phone, TV or PC',
    description: 'Every supported way to mirror your headset to another screen, with step-by-step setup and troubleshooting.',
    keywords: ['cast', 'casting', 'chromecast', 'tv', 'stream', 'scrcpy', 'phone', 'share screen'],
    gradient: 'from-cyan-400 to-blue-500',
  },
  {
    id: 'guardian',
    name: 'Guardian Planner',
    path: '/guardian',
    icon: Grid2x2,
    short: 'Plan your play area',
    description: 'Draw and edit a virtual boundary on a 2D room plan, add furniture and check your usable play area.',
    keywords: ['boundary', 'room', 'play area', 'roomscale', 'space', 'draw'],
    gradient: 'from-violet-500 to-fuchsia-500',
  },
  {
    id: 'screenshots',
    name: 'Screenshot Manager',
    path: '/screenshots',
    icon: Images,
    short: 'Organise captures',
    description: 'Upload, preview, categorise, download and delete your headset screenshots and recordings — stored only on this device.',
    keywords: ['images', 'photos', 'video', 'recordings', 'captures', 'gallery', 'media'],
    gradient: 'from-pink-500 to-violet-500',
  },
  {
    id: 'wifi',
    name: 'Wi-Fi Analyzer',
    path: '/wifi',
    icon: Wifi,
    short: 'Speed, ping & quality',
    description: 'Run a real speed and latency test from this browser, grade the connection for VR and troubleshoot Wi-Fi.',
    keywords: ['internet', 'speed test', 'ping', 'latency', 'jitter', 'router', 'air link', 'network'],
    gradient: 'from-blue-500 to-violet-500',
  },
  {
    id: 'updates',
    name: 'Update Tracker',
    path: '/updates',
    icon: RefreshCw,
    short: 'Versions & release notes',
    description: 'Reference timeline of Meta Quest software releases, links to official notes, and your own update history.',
    keywords: ['update', 'firmware', 'horizon os', 'version', 'release notes', 'changelog', 'patch'],
    gradient: 'from-amber-400 to-pink-500',
  },
  {
    id: 'library',
    name: 'App Library',
    path: '/library',
    icon: LibraryBig,
    short: 'Organise your games',
    description: 'Catalogue your apps and games into categories, search and filter them and build favourites lists.',
    keywords: ['games', 'apps', 'collection', 'favourites', 'favorites', 'categories', 'lists'],
    gradient: 'from-cyan-400 to-emerald-400',
  },
  {
    id: 'sideloader',
    name: 'App & Game Sideloader',
    path: '/sideloader',
    icon: PackagePlus,
    short: 'Install APKs from your computer',
    description: 'Sideload apps and games onto your headset with LoadQuestThings, embedded right inside QuestHub.',
    keywords: ['sideload', 'apk', 'install', 'adb', 'developer mode', 'questload', 'loadquestthings', 'usb', 'obb'],
    gradient: 'from-orange-400 to-pink-500',
  },
];

export const TOOL_BY_ID = Object.fromEntries(TOOLS.map((t) => [t.id, t])) as Record<string, ToolDef>;
export const toolForPath = (path: string) => TOOLS.find((t) => path === t.path || path.startsWith(t.path + '/'));
