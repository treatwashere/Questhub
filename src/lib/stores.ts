import { createStore } from './store';
import type { HeadsetId } from '../data/headsets';

/* ---------- Preferences ---------- */
export type ThemeId = 'void' | 'midnight' | 'light';
export type AccentId = 'violet' | 'blue' | 'cyan' | 'emerald' | 'rose' | 'amber';
export type Units = 'metric' | 'imperial';

export interface Preferences {
  theme: ThemeId;
  accent: AccentId;
  preferredHeadset: HeadsetId;
  units: Units;
  clock24h: boolean;
  reduceMotion: boolean;
  sidebarCollapsed: boolean;
}

export const prefsStore = createStore<Preferences>('prefs', {
  theme: 'void',
  accent: 'violet',
  preferredHeadset: 'quest3',
  units: 'metric',
  clock24h: true,
  reduceMotion: false,
  sidebarCollapsed: false,
});

/* ---------- Headset profile (manually entered) ---------- */
export type WifiStatus = 'unknown' | 'connected' | 'disconnected';
export interface HeadsetProfile {
  model: HeadsetId | null;
  nickname: string;
  batteryPercent: number | null;
  storageTotalGB: number | null;
  storageUsedGB: number | null;
  softwareVersion: string;
  wifiStatus: WifiStatus;
  wifiBand: '' | '2.4 GHz' | '5 GHz' | '6 GHz';
  lastUpdated: number | null;
}

export const headsetStore = createStore<HeadsetProfile>('headset', {
  model: null,
  nickname: '',
  batteryPercent: null,
  storageTotalGB: null,
  storageUsedGB: null,
  softwareVersion: '',
  wifiStatus: 'unknown',
  wifiBand: '',
  lastUpdated: null,
});

/* ---------- Tool favourites & recents ---------- */
export const favoritesStore = createStore<string[]>('favorites', ['guardian', 'wifi', 'storage']);
export const recentStore = createStore<{ id: string; at: number }[]>('recent', []);

/* ---------- Battery log ---------- */
export type BatteryActivity = 'idle' | 'media' | 'gaming' | 'mixed-reality' | 'pc-link' | 'charging';
export interface BatteryEntry {
  id: string;
  at: number;
  percent: number;
  activity: BatteryActivity;
  note?: string;
}
export const batteryStore = createStore<BatteryEntry[]>('battery-log', []);

/* ---------- App library ---------- */
export interface AppEntry {
  id: string;
  name: string;
  category: string;
  sizeGB: number | null;
  installed: boolean;
  favorite: boolean;
  lists: string[];
  lastPlayed: number | null;
  addedAt: number;
  notes: string;
}
export interface LibraryState {
  apps: AppEntry[];
  categories: string[];
  lists: { id: string; name: string }[];
}
export const libraryStore = createStore<LibraryState>('library', {
  apps: [],
  categories: ['Action', 'Fitness', 'Rhythm', 'Social', 'Puzzle', 'Simulation', 'Media', 'Productivity', 'Education'],
  lists: [{ id: 'play-next', name: 'Play next' }],
});

/* ---------- Storage manager ---------- */
export interface StorageState {
  capacityGB: number | null;
  mediaGB: number;
  systemGB: number;
  otherGB: number;
}
export const storageStore = createStore<StorageState>('storage', {
  capacityGB: null,
  mediaGB: 0,
  systemGB: 0,
  otherGB: 0,
});

/* ---------- Guardian planner ---------- */
export interface Point { x: number; y: number }
export interface Obstacle { id: string; x: number; y: number; w: number; h: number; label: string }
export interface GuardianLayout {
  id: string;
  name: string;
  roomW: number; // metres
  roomH: number; // metres
  points: Point[]; // metres
  obstacles: Obstacle[];
  updatedAt: number;
}
export const guardianStore = createStore<{ layouts: GuardianLayout[]; activeId: string | null }>('guardian', {
  layouts: [],
  activeId: null,
});

/* ---------- Wi-Fi tests ---------- */
export interface SpeedResult {
  id: string;
  at: number;
  downMbps: number | null;
  upMbps: number | null;
  pingMs: number | null;
  jitterMs: number | null;
  device: string;
  label: string;
}
export const wifiStore = createStore<SpeedResult[]>('wifi-results', []);

/* ---------- Update tracker (user-recorded history) ---------- */
export interface UserUpdateEntry {
  id: string;
  version: string;
  installedAt: number;
  notes: string;
}
export const updatesStore = createStore<{ entries: UserUpdateEntry[]; latestSeen: string; latestSeenAt: number | null }>('updates', {
  entries: [],
  latestSeen: '',
  latestSeenAt: null,
});

/* ---------- Screenshot categories (files themselves live in IndexedDB) ---------- */
export const mediaCategoriesStore = createStore<string[]>('media-categories', ['Gameplay', 'Mixed reality', 'Social', 'Highlights']);

/* ---------- Guides progress ---------- */
export const guidesStore = createStore<string[]>('guides-read', []);
