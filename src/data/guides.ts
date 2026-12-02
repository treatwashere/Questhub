import type { LucideIcon } from 'lucide-react';
import { Camera, FolderDown, Zap, Sparkles, Glasses, Download, Wifi, Shield } from 'lucide-react';

export interface Guide {
  id: string;
  title: string;
  icon: LucideIcon;
  minutes: number;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  summary: string;
  steps: string[];
  tip?: string;
  relatedTool?: string;
}

/** Menu names on Quest change between software versions; steps describe where to look rather than exact labels where they vary. */
export const GUIDES: Guide[] = [
  {
    id: 'screenshot',
    title: 'Take screenshots and recordings',
    icon: Camera,
    minutes: 2,
    level: 'Beginner',
    summary: 'Capture what you see in the headset with the controllers or the Camera menu.',
    steps: [
      'With controllers: hold the Meta button on the right controller and press either trigger to take a screenshot.',
      'For video, open the universal menu, choose Camera, then select Record video. Select the red record indicator again to stop.',
      'Captures are saved to the headset and appear in the Camera / Files area of the universal menu.',
    ],
    tip: 'Turn on mic capture in the Camera settings if you want your voice in recordings.',
    relatedTool: 'screenshots',
  },
  {
    id: 'transfer',
    title: 'Copy captures to your computer',
    icon: FolderDown,
    minutes: 4,
    level: 'Beginner',
    summary: 'Move screenshots and videos off the headset with a USB-C cable.',
    steps: [
      'Connect the headset to your computer with a USB-C data cable and put it on.',
      'When the headset asks to allow access to data, select Allow.',
      'On Windows open File Explorer; on macOS use an MTP tool such as Android File Transfer or OpenMTP.',
      'Screenshots are in Oculus/Screenshots and videos are in Oculus/VideoShots.',
      'Copy the files, then upload them to the Screenshot Manager to organise them.',
    ],
    tip: 'Files keep their original names, which QuestHub reads to detect the app and capture time.',
    relatedTool: 'screenshots',
  },
  {
    id: 'airlink',
    title: 'Set up Air Link for PC VR',
    icon: Zap,
    minutes: 8,
    level: 'Intermediate',
    summary: 'Play PC VR games wirelessly with Meta Quest Link.',
    steps: [
      'Install the Meta Quest Link app on a Windows PC that meets Meta’s PC requirements and sign in.',
      'Connect the PC to your router with an Ethernet cable.',
      'Connect the headset to a 5 GHz or 6 GHz Wi-Fi network from the same router.',
      'In the headset, enable Link (Air Link) in Quick Settings and select your PC.',
      'Confirm the pairing code on the PC. Your PC VR library now appears in the headset.',
    ],
    tip: 'Keep the router in the same room with a clear line of sight to your play space for the best stability.',
    relatedTool: 'wifi',
  },
  {
    id: 'refresh',
    title: 'Change refresh rate',
    icon: Sparkles,
    minutes: 2,
    level: 'Beginner',
    summary: 'Use a higher refresh rate for smoother menus and supported apps.',
    steps: [
      'Open Settings on the headset.',
      'Find the display / graphics settings (the section name varies between software versions).',
      'Select your preferred refresh rate. Apps that set their own rate will continue to use it.',
    ],
    tip: 'Higher refresh rates use more battery. 90 Hz is a good balance for many people.',
    relatedTool: 'optimizer',
  },
  {
    id: 'lenses',
    title: 'Clean your lenses safely',
    icon: Glasses,
    minutes: 2,
    level: 'Beginner',
    summary: 'Keep the image sharp without scratching the lenses.',
    steps: [
      'Use a dry optical microfibre cloth only — no liquids, alcohol or wipes.',
      'Start at the centre and wipe in small circles outward.',
      'Never leave the headset where direct sunlight can reach the lenses: they can focus sunlight and permanently damage the displays.',
    ],
    tip: 'Store the headset in its case or face-down out of the sun.',
  },
  {
    id: 'updates',
    title: 'Check for software updates',
    icon: Download,
    minutes: 2,
    level: 'Beginner',
    summary: 'Make sure your headset is running the latest software.',
    steps: [
      'Charge the headset to at least 50% and connect to Wi-Fi.',
      'Open Settings and look for Software Update (under System or General depending on version).',
      'If an update is available, select it to download and install. The headset may restart.',
      'Record the new version in QuestHub’s Update Tracker to keep a history.',
    ],
    relatedTool: 'updates',
  },
  {
    id: 'wifi-vr',
    title: 'Optimise Wi-Fi for VR',
    icon: Wifi,
    minutes: 5,
    level: 'Intermediate',
    summary: 'Reduce stutter in streaming, casting and multiplayer.',
    steps: [
      'Use the 5 GHz or 6 GHz band; avoid 2.4 GHz for streaming.',
      'Place the router high and in or near the play room.',
      'Choose a less congested channel and an 80 MHz channel width on 5 GHz if your router allows.',
      'Disable VPNs on the PC when using Air Link or casting.',
      'Run the Wi-Fi Analyzer from Meta Quest Browser to test the headset’s own connection.',
    ],
    relatedTool: 'wifi',
  },
  {
    id: 'boundary',
    title: 'Set up a safe boundary',
    icon: Shield,
    minutes: 4,
    level: 'Beginner',
    summary: 'Create a play area that keeps you clear of walls and furniture.',
    steps: [
      'Clear the floor of objects, pets and trip hazards.',
      'Plan the space in the Guardian Planner, keeping at least 2 m × 2 m (6.5 ft × 6.5 ft) clear for roomscale.',
      'In the headset, open the boundary settings and choose roomscale or stationary.',
      'Trace the boundary slightly inside furniture, then confirm.',
    ],
    tip: 'Leave a margin of arm’s length from walls — controllers travel further than you expect.',
    relatedTool: 'guardian',
  },
];
