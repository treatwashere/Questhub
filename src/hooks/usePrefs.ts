import { useEffect } from 'react';
import { useStore } from '../lib/store';
import { prefsStore } from '../lib/stores';

export function usePrefs() {
  return useStore(prefsStore);
}

/** Applies theme / accent / motion preferences to the document root. */
export function useApplyPreferences() {
  const [prefs] = usePrefs();
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = prefs.theme;
    root.dataset.accent = prefs.accent;
    root.dataset.reduceMotion = String(prefs.reduceMotion);
    const meta = document.querySelector('meta[name="theme-color"]');
    meta?.setAttribute('content', prefs.theme === 'light' ? '#f4f5fb' : prefs.theme === 'midnight' ? '#070b1a' : '#080A12');
  }, [prefs.theme, prefs.accent, prefs.reduceMotion]);
}
