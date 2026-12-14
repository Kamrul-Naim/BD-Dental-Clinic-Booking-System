import { useState, type FormEvent, type ReactNode } from 'react';
import { db } from '../../lib/supabase';
import { messageOf } from '../../lib/errors';
import { formatDuration, formatPrice } from '../../lib/format';
import type { Service } from '../../lib/types';
import { useAdminData } from '../AdminData';
import { useToast } from '../ui/Toast';
import { ConfirmDialog, Drawer } from '../ui/Dialog';
import { ActiveBadge, EmptyBlock, ErrorBlock, LoadingBlock, PageHeader } from '../ui/parts';
import { Icon } from '../../components/ui/Icon';
import { site } from '../../config/site';

interface Draft {
  name: string;
  description: string;
  duration_minutes: string;
  price: string;
  is_active: boolean;
}
type DraftErrors = Partial<Record<keyof Draft, string>>;

const EMPTY: Draft = { name: '', description: '', duration_minutes: '30', price: '', is_active: true };

function toDraft(s: Service): Draft {
  return {
    name: s.name,
    description: s.description ?? '',
    duration_minutes: String(s.duration_minutes),
    price: String(s.price),
    is_active: s.is_active,
  };
}

function validate(d: Draft): DraftErrors {
  const e: DraftErrors = {};
  if (!d.name.trim()) e.name = 'Enter a name, like “Dental checkup”.';
  else if (d.name.trim().length > 120) e.name = 'Keep the name under 120 characters.';
  const minutes = Number(d.duration_minutes);
  if (!Number.isInteger(minutes) || minutes < 5 || minutes > 480) e.duration_minutes = 'Enter whole minutes between 5 and 480.';
  const price = Number(d.price);
  if (d.price.trim() === '' || !Number.isFinite(price) || price < 0) e.price = 'Enter a price of 0 or more.';
  if (d.description.length > 600) e.description = 'Keep the description under 600 characters.';
  return e;
}

export function ServicesPage() {
  const { services, loading, error, reload, setServices } = useAdminData();
  const toast = useToast();
  const [editing, setEditing] = useState<Service | 'new' | null>(null);
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [errors, setErrors] = useState<DraftErrors>({});
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [toDeactivate, setToDeactivate] = useState<Service | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const open = (target: Service | 'new') => {
    setEditing(target);
    setDraft(target === 'new' ? EMPTY : toDraft(target));
    setErrors({});
    setFormError(null);
  };

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => {
    setDraft((d) => ({ ...d, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    const found = validate(draft);
    setErrors(found);
    const first = (['name', 'duration_minutes', 'price', 'description'] as const).find((k) => found[k]);
    if (first) {
      document.getElementById(`svc-${first}`)?.focus();
      return;
    }
    const payload = {
      name: draft.name.trim(),
      description: draft.description.trim() || null,
      duration_minutes: Number(draft.duration_minutes),
      price: Number(draft.price),
      is_active: draft.is_active,
    };
    setSaving(true);
    setFormError(null);
    try {
      const query =
        editing === 'new'
          ? db().from('services').insert(payload).select('*').single()
          : db().from('services').update(payload).eq('id', (editing as Service).id).select('*').single();
      const { data, error: err } = await query;
      if (err || !data) {
        setFormError(messageOf(err, 'The service couldn’t be saved. Please try again.'));
        return;
      }
      const row = { ...(data as Service), price: Number((data as Service).price) };
      setServices((list) => (editing === 'new' ? [...list, row] : list.map((s) => (s.id === row.id ? row : s))));
      toast.success(editing === 'new' ? `Service added: ${row.name}` : `Saved: ${row.name}`);
      setEditing(null);
    } catch (err) {
      setFormError(messageOf(err));
    } finally {
      setSaving(false);
    }
  };

  const setActive = async (s: Service, active: boolean) => {
    setTogglingId(s.id);
    try {
      const { data, error: err } = await db()
        .from('services')
        .update({ is_active: active })
        .eq('id', s.id)
        .select('*')
        .single();
      if (err || !data) {
        toast.error(messageOf(err, 'That change couldn’t be saved.'));
        return;
      }
      const row = { ...(data as Service), price: Number((data as Service).price) };
      setServices((list) => list.map((x) => (x.id === row.id ? row : x)));
      toast.success(active ? `${s.name} is bookable online again` : `${s.name} is hidden from the booking page`);
    } catch (err) {
      toast.error(messageOf(err));
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <div className="admin-page">
      <PageHeader
        title="Services"
        lead="Active services appear on the website and in online booking. Deactivate a service to hide it; past bookings keep it."
        actions={
          <button type="button" className="btn btn-primary" onClick={() => open('new')}>
            <Icon name="plus" size={18} />
            Add service
          </button>
        }
      />

      {loading ? (
        <LoadingBlock label="Loading services" />
      ) : error ? (
        <ErrorBlock message={error} onRetry={reload} />
      ) : services.length === 0 ? (
        <EmptyBlock title="No services yet. Add your first one, like a dental checkup.">
          <button type="button" className="btn btn-primary btn-sm" onClick={() => open('new')}>
            <Icon name="plus" size={16} />
            Add service
          </button>
        </EmptyBlock>
      ) : (
        <div className="table-wrap panel">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Service</th>
                <th scope="col">Length</th>
                <th scope="col">Price</th>
                <th scope="col">Status</th>
                <th scope="col">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {services.map((s) => (
                <tr key={s.id} data-inactive={!s.is_active || undefined}>
                  <td data-label="Service">
                    <p className="cell-strong">{s.name}</p>
                    {s.description ? <p className="cell-sub cell-clamp">{s.description}</p> : null}
                  </td>
                  <td data-label="Length" className="tnum nowrap">
                    {formatDuration(s.duration_minutes)}
                  </td>
                  <td data-label="Price" className="tnum nowrap">
                    {formatPrice(s.price)}
                  </td>
                  <td data-label="Status">
                    <ActiveBadge active={s.is_active} />
                  </td>
                  <td data-label="Actions" className="cell-actions">
                    <div className="row-actions">
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => open(s)}>
                        <Icon name="edit" size={16} />
                        Edit<span className="sr-only"> {s.name}</span>
                      </button>
                      {s.is_active ? (
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          disabled={togglingId === s.id}
                          onClick={() => setToDeactivate(s)}
                        >
                          Deactivate<span className="sr-only"> {s.name}</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          disabled={togglingId === s.id}
                          onClick={() => void setActive(s, true)}
                        >
                          Activate<span className="sr-only"> {s.name}</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Drawer
        open={editing !== null}
        title={editing === 'new' ? 'Add service' : 'Edit service'}
        description={editing === 'new' ? 'It appears on the website as soon as you save, if it’s active.' : undefined}
        onClose={() => setEditing(null)}
        onSubmit={save}
        submitLabel={editing === 'new' ? 'Add service' : 'Save changes'}
        saving={saving}
        error={formError}
      >
        <Field id="svc-name" label="Name" error={errors.name}>
          <input
            id="svc-name"
            value={draft.name}
            maxLength={120}
            aria-invalid={!!errors.name || undefined}
            aria-describedby={errors.name ? 'svc-name-error' : undefined}
            onChange={(e) => set('name', e.target.value)}
          />
        </Field>
        <Field
          id="svc-description"
          label="Description"
          optional
          hint="One or two sentences patients will read on the website."
          error={errors.description}
        >
          <textarea
            id="svc-description"
            rows={4}
            value={draft.description}
            maxLength={600}
            aria-invalid={!!errors.description || undefined}
            aria-describedby={`svc-description-hint${errors.description ? ' svc-description-error' : ''}`}
            onChange={(e) => set('description', e.target.value)}
          />
        </Field>
        <div className="field-row">
          <Field id="svc-duration_minutes" label="Length in minutes" error={errors.duration_minutes}>
            <input
              id="svc-duration_minutes"
              type="number"
              inputMode="numeric"
              min={5}
              max={480}
              step={5}
              value={draft.duration_minutes}
              aria-invalid={!!errors.duration_minutes || undefined}
              aria-describedby={errors.duration_minutes ? 'svc-duration_minutes-error' : undefined}
              onChange={(e) => set('duration_minutes', e.target.value)}
            />
          </Field>
          <Field id="svc-price" label={`Price (${site.currency})`} error={errors.price}>
            <input
              id="svc-price"
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              value={draft.price}
              aria-invalid={!!errors.price || undefined}
              aria-describedby={errors.price ? 'svc-price-error' : undefined}
              onChange={(e) => set('price', e.target.value)}
            />
          </Field>
        </div>
        <label className="check-row" htmlFor="svc-active">
          <input
            id="svc-active"
            type="checkbox"
            checked={draft.is_active}
            onChange={(e) => set('is_active', e.target.checked)}
          />
          <span>
            <strong>Active</strong>
            <span className="muted"> Shown on the website and bookable online</span>
          </span>
        </label>
      </Drawer>

      <ConfirmDialog
        open={!!toDeactivate}
        title={`Deactivate ${toDeactivate?.name ?? 'this service'}?`}
        body={
          <p>
            It disappears from the website and online booking. Existing appointments for it stay as they are, and you
            can activate it again at any time.
          </p>
        }
        confirmLabel="Deactivate service"
        cancelLabel="Keep it active"
        busy={!!toDeactivate && togglingId === toDeactivate.id}
        onCancel={() => setToDeactivate(null)}
        onConfirm={async () => {
          if (!toDeactivate) return;
          await setActive(toDeactivate, false);
          setToDeactivate(null);
        }}
      />
    </div>
  );
}

export function Field({
  id,
  label,
  hint,
  error,
  optional,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  optional?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="field" data-invalid={!!error || undefined}>
      <label htmlFor={id}>
        {label}
        {optional ? <span className="optional"> (optional)</span> : null}
      </label>
      {hint ? (
        <p className="field-hint" id={`${id}-hint`}>
          {hint}
        </p>
      ) : null}
      {children}
      {error ? (
        <p className="field-error" id={`${id}-error`}>
          {error}
        </p>
      ) : null}
    </div>
  );
}
