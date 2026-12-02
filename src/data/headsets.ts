/**
 * Reference specifications for supported Meta Quest headsets.
 * Values are taken from Meta's published spec sheets. Figures marked "approx." in the UI
 * (battery life, charge time, field of view) vary by content and firmware.
 */
export type HeadsetId = 'quest2' | 'quest3' | 'quest3s' | 'questpro';

export interface HeadsetSpec {
  id: HeadsetId;
  name: string;
  released: string;
  status: string;
  chipset: string;
  ramGB: number;
  resolutionPerEye: [number, number];
  displayType: string;
  lenses: string;
  refreshRates: number[];
  storageOptionsGB: number[];
  batteryLife: string;
  batteryHours: [number, number];
  chargeTime: string;
  wifi: string;
  passthrough: string;
  fov: string;
  notes: string[];
}

export const HEADSETS: Record<HeadsetId, HeadsetSpec> = {
  quest2: {
    id: 'quest2',
    name: 'Meta Quest 2',
    released: 'October 2020',
    status: 'Meta has ended new sales; existing headsets still receive software support.',
    chipset: 'Qualcomm Snapdragon XR2',
    ramGB: 6,
    resolutionPerEye: [1832, 1920],
    displayType: 'Single fast-switch LCD',
    lenses: 'Fresnel, 3 IPD positions (58 / 63 / 68 mm)',
    refreshRates: [60, 72, 90, 120],
    storageOptionsGB: [64, 128, 256],
    batteryLife: 'About 2–3 hours',
    batteryHours: [2, 3],
    chargeTime: 'About 2.5 hours with the included charger',
    wifi: 'Wi-Fi 6 (802.11ax)',
    passthrough: 'Black-and-white passthrough',
    fov: '≈ 97° horizontal',
    notes: ['120 Hz is opt-in under Settings and only used by apps that support it.'],
  },
  quest3: {
    id: 'quest3',
    name: 'Meta Quest 3',
    released: 'October 2023',
    status: 'Current headset.',
    chipset: 'Qualcomm Snapdragon XR2 Gen 2',
    ramGB: 8,
    resolutionPerEye: [2064, 2208],
    displayType: 'Dual LCD',
    lenses: 'Pancake, continuous IPD adjustment (53–75 mm)',
    refreshRates: [72, 80, 90, 120],
    storageOptionsGB: [128, 512],
    batteryLife: 'About 2.2 hours average',
    batteryHours: [1.5, 2.5],
    chargeTime: 'About 2.3 hours with the included 18 W charger',
    wifi: 'Wi-Fi 6E',
    passthrough: 'Full-colour, high-resolution passthrough with depth sensor',
    fov: '≈ 110° horizontal, 96° vertical',
    notes: ['Pancake lenses keep text sharp toward the edges of the view.'],
  },
  quest3s: {
    id: 'quest3s',
    name: 'Meta Quest 3S',
    released: 'October 2024',
    status: 'Current headset.',
    chipset: 'Qualcomm Snapdragon XR2 Gen 2',
    ramGB: 8,
    resolutionPerEye: [1832, 1920],
    displayType: 'Single LCD',
    lenses: 'Fresnel, 3 IPD positions (58 / 63 / 68 mm)',
    refreshRates: [72, 80, 90, 120],
    storageOptionsGB: [128, 256],
    batteryLife: 'About 2.5 hours average',
    batteryHours: [2, 2.5],
    chargeTime: 'About 2.5 hours with the included charger',
    wifi: 'Wi-Fi 6E',
    passthrough: 'Full-colour passthrough (no dedicated depth sensor)',
    fov: '≈ 96° horizontal, 90° vertical',
    notes: ['Same chipset as Quest 3, so standalone performance is similar at its lower resolution.'],
  },
  questpro: {
    id: 'questpro',
    name: 'Meta Quest Pro',
    released: 'October 2022',
    status: 'Meta has ended sales of Quest Pro.',
    chipset: 'Qualcomm Snapdragon XR2+',
    ramGB: 12,
    resolutionPerEye: [1800, 1920],
    displayType: 'Dual LCD with local dimming',
    lenses: 'Pancake, continuous IPD adjustment (55–75 mm)',
    refreshRates: [72, 90],
    storageOptionsGB: [256],
    batteryLife: 'About 1–2 hours',
    batteryHours: [1, 2],
    chargeTime: 'About 2 hours on the included charging dock',
    wifi: 'Wi-Fi 6E',
    passthrough: 'Full-colour passthrough',
    fov: '≈ 106° horizontal, 96° vertical',
    notes: ['Includes eye and face tracking. Touch Pro controllers have their own rechargeable batteries.'],
  },
};

export const HEADSET_LIST = Object.values(HEADSETS);
