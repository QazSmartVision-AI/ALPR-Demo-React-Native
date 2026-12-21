import AsyncStorage from '@react-native-async-storage/async-storage';
import type { AlprSettings } from 'react-native-qsvalpr';

/** The choices on the Settings screen, saved between runs. The same defaults as the other demos. */
export interface AppSettings {
  color: boolean;
  makeModel: boolean;
  bodyStyle: boolean;
  country: boolean;
  inVehicleOnly: boolean;
  score: number;
  minRecognitionScore: number;
}

export const DEFAULT_SETTINGS: AppSettings = {
  color: false,
  makeModel: false,
  bodyStyle: false,
  country: false,
  inVehicleOnly: false,
  score: 0.5,
  minRecognitionScore: 0.1,
};

const KEY = 'alpr.settings';

export async function loadSettings(): Promise<AppSettings> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : { ...DEFAULT_SETTINGS };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(settings));
}

/** The recognition settings the SDK takes, from the saved choices. */
export function toAlprSettings(s: AppSettings, region?: AlprSettings['region']): AlprSettings {
  return {
    color: s.color,
    makeModel: s.makeModel,
    bodyStyle: s.bodyStyle,
    country: s.country,
    inVehicleOnly: s.inVehicleOnly,
    score: s.score,
    minRecognitionScore: s.minRecognitionScore,
    region,
  };
}
