import { useEffect, useState } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Field, Input, Select, Textarea, Toggle } from '../ui/Form';
import { useStore, uid } from '../../lib/store';
import { libraryStore, type AppEntry } from '../../lib/stores';
import { useToast } from '../ui/Toast';

export function AppFormModal({ open, onClose, app }: { open: boolean; onClose: () => void; app?: AppEntry | null }) {
  const [lib, setLib] = useStore(libraryStore);
  const toast = useToast();
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [newCat, setNewCat] = useState('');
  const [size, setSize] = useState('');
  const [installed, setInstalled] = useState(true);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    setName(app?.name ?? '');
    setCategory(app?.category ?? lib.categories[0] ?? '');
    setNewCat('');
    setSize(app?.sizeGB != null ? String(app.sizeGB) : '');
    setInstalled(app?.installed ?? true);
    setNotes(app?.notes ?? '');
    setError({});
  }, [open, app, lib.categories]);

  const save = () => {
    const e: Record<string, string> = {};
    const trimmed = name.trim();
    if (!trimmed) e.name = 'Give the app a name.';
    else if (lib.apps.some((a) => a.name.toLowerCase() === trimmed.toLowerCase() && a.id !== app?.id)) e.name = 'This app is already in your library.';
    const sizeNum = size.trim() === '' ? null : Number(size);
    if (sizeNum != null && (Number.isNaN(sizeNum) || sizeNum < 0 || sizeNum > 2000)) e.size = 'Enter a size between 0 and 2000 GB.';
    const cat = category === '__new' ? newCat.trim() : category;
    if (!cat) e.category = 'Choose or create a category.';
    setError(e);
    if (Object.keys(e).length) return;

    setLib((l) => {
      const categories = l.categories.includes(cat) ? l.categories : [...l.categories, cat];
      if (app) {
        return { ...l, categories, apps: l.apps.map((a) => (a.id === app.id ? { ...a, name: trimmed, category: cat, sizeGB: sizeNum, installed, notes } : a)) };
      }
      const entry: AppEntry = {
        id: uid(),
        name: trimmed,
        category: cat,
        sizeGB: sizeNum,
        installed,
        favorite: false,
        lists: [],
        lastPlayed: null,
        addedAt: Date.now(),
        notes,
      };
      return { ...l, categories, apps: [entry, ...l.apps] };
    });
    toast.success(app ? 'App updated' : 'App added', trimmed);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={app ? 'Edit app' : 'Add an app or game'}
      description="Find sizes in the headset under Settings › Storage, or on the app’s store page."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={save}>
            {app ? 'Save changes' : 'Add to library'}
          </Button>
        </>
      }
    >
      <form
        className="grid gap-4 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <Field label="Name" error={error.name} className="sm:col-span-2" htmlFor="app-name">
          <Input id="app-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Beat Saber" maxLength={80} />
        </Field>
        <Field label="Category" error={error.category} htmlFor="app-cat">
          <Select id="app-cat" value={category} onChange={(e) => setCategory(e.target.value)}>
            {lib.categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
            <option value="__new">+ New category…</option>
          </Select>
          {category === '__new' && <Input className="mt-2" autoFocus placeholder="Category name" value={newCat} maxLength={30} onChange={(e) => setNewCat(e.target.value)} />}
        </Field>
        <Field label="Size (optional)" error={error.size} htmlFor="app-size">
          <Input id="app-size" type="number" step="0.01" min={0} inputMode="decimal" trailing="GB" value={size} onChange={(e) => setSize(e.target.value)} placeholder="e.g. 2.4" />
        </Field>
        <div className="sm:col-span-2">
          <Toggle checked={installed} onChange={setInstalled} label="Installed on headset" description="Uninstalled apps stay in your library but don’t count toward storage." />
        </div>
        <Field label="Notes (optional)" className="sm:col-span-2" htmlFor="app-notes">
          <Textarea id="app-notes" value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={300} placeholder="Mods, progress, who it’s for…" />
        </Field>
        <button type="submit" className="hidden" />
      </form>
    </Modal>
  );
}
