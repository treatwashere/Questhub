import { useCallback, useSyncExternalStore } from 'react';

/**
 * Tiny persisted store built on localStorage + useSyncExternalStore.
 * Every store is namespaced under `questhub:` so "Clear data" can wipe them all.
 */
export const STORAGE_PREFIX = 'questhub:';

type Listener = () => void;
type Updater<T> = T | ((prev: T) => T);

export interface PersistedStore<T> {
  key: string;
  get: () => T;
  set: (next: Updater<T>) => void;
  reset: () => void;
  subscribe: (l: Listener) => () => void;
}

const registry: PersistedStore<unknown>[] = [];

export function createStore<T>(name: string, initial: T, migrate?: (raw: unknown) => T): PersistedStore<T> {
  const key = STORAGE_PREFIX + name;
  const listeners = new Set<Listener>();

  const load = (): T => {
    try {
      const raw = localStorage.getItem(key);
      if (raw == null) return initial;
      const parsed = JSON.parse(raw) as unknown;
      if (migrate) return migrate(parsed);
      // Shallow-merge objects so new preference fields get defaults.
      if (initial && typeof initial === 'object' && !Array.isArray(initial) && parsed && typeof parsed === 'object') {
        return { ...initial, ...(parsed as object) } as T;
      }
      return parsed as T;
    } catch {
      return initial;
    }
  };

  let state = load();
  const emit = () => listeners.forEach((l) => l());

  const store: PersistedStore<T> = {
    key,
    get: () => state,
    set: (next) => {
      state = typeof next === 'function' ? (next as (p: T) => T)(state) : next;
      try {
        localStorage.setItem(key, JSON.stringify(state));
      } catch (err) {
        console.warn('[QuestHub] Could not persist', key, err);
        window.dispatchEvent(new CustomEvent('questhub:storage-error', { detail: key }));
      }
      emit();
    },
    reset: () => {
      state = initial;
      try {
        localStorage.removeItem(key);
      } catch {
        /* ignore */
      }
      emit();
    },
    subscribe: (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
  };

  // Keep tabs in sync.
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', (e) => {
      if (e.key === key) {
        state = load();
        emit();
      }
    });
  }

  registry.push(store as PersistedStore<unknown>);
  return store;
}

export function useStore<T>(store: PersistedStore<T>): [T, (next: Updater<T>) => void] {
  const value = useSyncExternalStore(store.subscribe, store.get, store.get);
  const set = useCallback((next: Updater<T>) => store.set(next), [store]);
  return [value, set];
}

/** Resets every registered store and removes any remaining questhub: keys. */
export function resetAllStores() {
  registry.forEach((s) => s.reset());
  try {
    Object.keys(localStorage)
      .filter((k) => k.startsWith(STORAGE_PREFIX))
      .forEach((k) => localStorage.removeItem(k));
  } catch {
    /* ignore */
  }
}

export function exportAllStores(): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  registry.forEach((s) => (out[s.key] = s.get()));
  return out;
}

export function importStores(data: Record<string, unknown>): number {
  let count = 0;
  registry.forEach((s) => {
    if (s.key in data) {
      s.set(data[s.key]);
      count++;
    }
  });
  return count;
}

export const uid = () =>
  (typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36));
