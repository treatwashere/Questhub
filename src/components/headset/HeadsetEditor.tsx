import { useEffect, useState } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Field, Input, Select, Segmented } from '../ui/Form';
import { HEADSET_LIST, HEADSETS, type HeadsetId } from '../../data/headsets';
import { headsetStore, type HeadsetProfile } from '../../lib/stores';
import { useStore } from '../../lib/store';
import { useToast } from '../ui/Toast';

export function HeadsetEditor({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [profile, setProfile] = useStore(headsetStore);
  const [draft, setDraft] = useState<HeadsetProfile>(profile);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const toast = useToast();

  useEffect(() => {
    if (open) {
      setDraft(profile);
      setErrors({});
    }
  }, [open, profile]);

  const model = draft.model ? HEADSETS[draft.model] : null;
  const set = <K extends keyof HeadsetProfile>(k: K, v: HeadsetProfile[K]) => setDraft((d) => ({ ...d, [k]: v }));
  const num = (v: string) => (v.trim() === '' ? null : Number(v));

  const save = () => {
    const e: Record<string, string> = {};
    if (draft.batteryPercent != null && (draft.batteryPercent < 0 || draft.batteryPercent > 100 || Number.isNaN(draft.batteryPercent)))
      e.battery = 'Enter a value between 0 and 100.';
    if (draft.storageTotalGB != null && (draft.storageTotalGB <= 0 || Number.isNaN(draft.storageTotalGB))) e.total = 'Enter a positive number.';
    if (draft.storageUsedGB != null && (draft.storageUsedGB < 0 || Number.isNaN(draft.storageUsedGB))) e.used = 'Enter zero or more.';
    if (draft.storageUsedGB != null && draft.storageTotalGB != null && draft.storageUsedGB > draft.storageTotalGB)
      e.used = 'Used space can’t exceed total storage.';
    if (draft.softwareVersion && !/^v?\d+(\.\d+)*$/i.test(draft.softwareVersion.trim())) e.version = 'Use a format like v72 or 72.0.0.123.';
    setErrors(e);
    if (Object.keys(e).length) return;
    setProfile({ ...draft, softwareVersion: draft.softwareVersion.trim(), lastUpdated: Date.now() });
    toast.success('Headset profile saved');
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Update headset details"
      description="Enter what your headset shows in Settings. QuestHub stores this only in this browser."
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={save}>
            Save details
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Headset model" htmlFor="h-model">
          <Select
            id="h-model"
            value={draft.model ?? ''}
            onChange={(e) => {
              const m = (e.target.value || null) as HeadsetId | null;
              setDraft((d) => ({
                ...d,
                model: m,
                storageTotalGB: m && (d.storageTotalGB == null || !HEADSETS[m].storageOptionsGB.includes(d.storageTotalGB)) ? HEADSETS[m].storageOptionsGB[0] : d.storageTotalGB,
              }));
            }}
          >
            <option value="">Select a model…</option>
            {HEADSET_LIST.map((h) => (
              <option key={h.id} value={h.id}>
                {h.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Nickname (optional)" htmlFor="h-nick">
          <Input id="h-nick" value={draft.nickname} maxLength={32} placeholder="e.g. Living-room Quest" onChange={(e) => set('nickname', e.target.value)} />
        </Field>
        <Field label="Battery level" htmlFor="h-bat" error={errors.battery} hint="Shown in the headset’s quick settings.">
          <Input id="h-bat" type="number" min={0} max={100} inputMode="numeric" trailing="%" value={draft.batteryPercent ?? ''} onChange={(e) => set('batteryPercent', num(e.target.value))} />
        </Field>
        <Field label="Software version" htmlFor="h-ver" error={errors.version} hint="Settings › About (location varies by version).">
          <Input id="h-ver" placeholder="e.g. v74" value={draft.softwareVersion} onChange={(e) => set('softwareVersion', e.target.value)} />
        </Field>
        <Field label="Total storage" htmlFor="h-total" error={errors.total}>
          <div className="flex gap-2">
            <Input id="h-total" type="number" min={1} inputMode="decimal" trailing="GB" value={draft.storageTotalGB ?? ''} onChange={(e) => set('storageTotalGB', num(e.target.value))} />
          </div>
          {model && (
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {model.storageOptionsGB.map((g) => (
                <button key={g} type="button" onClick={() => set('storageTotalGB', g)} className="rounded-lg border border-line px-2 py-0.5 text-xs text-muted hover:border-accent/50 hover:text-fg">
                  {g} GB
                </button>
              ))}
            </div>
          )}
        </Field>
        <Field label="Storage used" htmlFor="h-used" error={errors.used} hint="Settings › Storage shows used and available space.">
          <Input id="h-used" type="number" min={0} inputMode="decimal" trailing="GB" value={draft.storageUsedGB ?? ''} onChange={(e) => set('storageUsedGB', num(e.target.value))} />
        </Field>
        <Field label="Headset Wi-Fi status" className="sm:col-span-2">
          <div className="flex flex-wrap gap-2">
            <Segmented
              value={draft.wifiStatus}
              onChange={(v) => set('wifiStatus', v)}
              options={[
                { value: 'connected', label: 'Connected' },
                { value: 'disconnected', label: 'Disconnected' },
                { value: 'unknown', label: 'Unknown' },
              ]}
            />
            {draft.wifiStatus === 'connected' && (
              <Segmented
                value={draft.wifiBand || ('' as const)}
                onChange={(v) => set('wifiBand', v)}
                options={[
                  { value: '2.4 GHz' as const, label: '2.4 GHz' },
                  { value: '5 GHz' as const, label: '5 GHz' },
                  { value: '6 GHz' as const, label: '6 GHz' },
                ]}
              />
            )}
          </div>
        </Field>
      </div>
    </Modal>
  );
}
