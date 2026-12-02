/**
 * IndexedDB storage for uploaded screenshots and videos.
 * Files never leave the browser.
 */
export interface MediaItem {
  id: string;
  name: string;
  type: string;
  size: number;
  blob: Blob;
  capturedAt: number;
  addedAt: number;
  category: string;
  app: string | null;
  width?: number;
  height?: number;
}

const DB_NAME = 'questhub-media';
const STORE = 'items';

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) return reject(new Error('IndexedDB is not available in this browser.'));
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Could not open media database.'));
  });
}

function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T> | void): Promise<T> {
  return open().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const t = db.transaction(STORE, mode);
        const store = t.objectStore(STORE);
        const req = fn(store);
        let result: T;
        if (req) req.onsuccess = () => (result = req.result);
        t.oncomplete = () => {
          db.close();
          resolve(result);
        };
        t.onerror = () => reject(t.error ?? new Error('Media database error.'));
        t.onabort = () => reject(t.error ?? new Error('Media database transaction aborted (storage may be full).'));
      }),
  );
}

export const mediaDb = {
  all: () => tx<MediaItem[]>('readonly', (s) => s.getAll() as IDBRequest<MediaItem[]>),
  put: (item: MediaItem) => tx<IDBValidKey>('readwrite', (s) => s.put(item)),
  update: async (id: string, patch: Partial<MediaItem>) => {
    const items = await mediaDb.all();
    const item = items.find((i) => i.id === id);
    if (item) await mediaDb.put({ ...item, ...patch });
  },
  remove: (id: string) => tx<undefined>('readwrite', (s) => s.delete(id)),
  clear: () => tx<undefined>('readwrite', (s) => s.clear()),
};

/**
 * Meta Quest names captures like `com.beatgames.beatsaber-20240115-193012.jpg`.
 * Extract the app package and timestamp when the pattern matches.
 */
export function parseQuestFilename(name: string): { app: string | null; capturedAt: number | null } {
  const m = name.match(/^(.+?)-(\d{8})-(\d{6})(?:[-_].*)?\.[a-z0-9]+$/i);
  if (!m) return { app: null, capturedAt: null };
  const [, pkg, d, t] = m;
  const date = new Date(
    Number(d.slice(0, 4)),
    Number(d.slice(4, 6)) - 1,
    Number(d.slice(6, 8)),
    Number(t.slice(0, 2)),
    Number(t.slice(2, 4)),
    Number(t.slice(4, 6)),
  );
  return { app: pkg, capturedAt: Number.isNaN(date.getTime()) ? null : date.getTime() };
}

export function prettyPackage(pkg: string): string {
  const known: Record<string, string> = {
    'com.oculus.vrshell': 'Quest Home',
    'com.oculus.shellenv': 'Quest Home',
    'com.beatgames.beatsaber': 'Beat Saber',
    'com.oculus.browser': 'Meta Quest Browser',
  };
  if (known[pkg]) return known[pkg];
  const last = pkg.split('.').pop() ?? pkg;
  return last.replace(/[_-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}
