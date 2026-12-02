import { useCallback, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useStore } from '../lib/store';
import { favoritesStore, recentStore } from '../lib/stores';
import { toolForPath } from '../data/tools';

export function useFavorites() {
  const [favs, setFavs] = useStore(favoritesStore);
  const toggle = useCallback(
    (id: string) => setFavs((f) => (f.includes(id) ? f.filter((x) => x !== id) : [...f, id])),
    [setFavs],
  );
  return { favorites: favs, isFavorite: (id: string) => favs.includes(id), toggle };
}

/** Records tool visits into the "recently used" list. */
export function useTrackRecent() {
  const { pathname } = useLocation();
  useEffect(() => {
    const tool = toolForPath(pathname);
    if (!tool) return;
    recentStore.set((r) => [{ id: tool.id, at: Date.now() }, ...r.filter((x) => x.id !== tool.id)].slice(0, 8));
  }, [pathname]);
}

export function useDocumentTitle(title: string) {
  useEffect(() => {
    document.title = title ? `${title} · QuestHub` : 'QuestHub — Everything your Meta Quest needs';
  }, [title]);
}
