import {
  LayoutDashboard,
  Boxes,
  Headset,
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
  BookOpen,
  Settings,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  label: string;
  path: string;
  icon: LucideIcon;
  toolId?: string;
}

export const NAV_MAIN: NavItem[] = [
  { label: 'Overview', path: '/', icon: LayoutDashboard },
  { label: 'All Tools', path: '/tools', icon: Boxes },
];

export const NAV_TOOLS: NavItem[] = [
  { label: 'Headset', path: '/headset', icon: Headset, toolId: 'headset' },
  { label: 'Optimizer', path: '/optimizer', icon: Gauge, toolId: 'optimizer' },
  { label: 'Storage', path: '/storage', icon: HardDrive, toolId: 'storage' },
  { label: 'Battery', path: '/battery', icon: BatteryCharging, toolId: 'battery' },
  { label: 'VR Mirror', path: '/mirror', icon: Cast, toolId: 'mirror' },
  { label: 'Guardian Planner', path: '/guardian', icon: Grid2x2, toolId: 'guardian' },
  { label: 'Screenshots', path: '/screenshots', icon: Images, toolId: 'screenshots' },
  { label: 'Wi-Fi Analyzer', path: '/wifi', icon: Wifi, toolId: 'wifi' },
  { label: 'Update Tracker', path: '/updates', icon: RefreshCw, toolId: 'updates' },
  { label: 'App Library', path: '/library', icon: LibraryBig, toolId: 'library' },
  { label: 'Sideloader', path: '/sideloader', icon: PackagePlus, toolId: 'sideloader' },
];

export const NAV_FOOTER: NavItem[] = [
  { label: 'Guides', path: '/guides', icon: BookOpen },
  { label: 'Settings', path: '/settings', icon: Settings },
];
