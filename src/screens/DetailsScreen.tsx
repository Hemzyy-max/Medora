import { useEffect, useState } from 'react';
import { ArrowLeft, Save, Trash2, CalendarClock, Bell, Clock, Tag } from 'lucide-react';
import type { Lang, Reminder } from '../types';
import { TopBar } from '../components/TopBar';
import { Button } from '../components/Button';
import { SafetyBanner } from '../components/SafetyBanner';
import { formatDateTime, formatTime } from '../lib/dateUtils';
import type { StringSet } from '../lib/i18n';

interface DetailsScreenProps {
  strings: StringSet;
  lang: Lang;
  reminder: Reminder;
  onBack: () => void;
  onSave: (id: string, patch: Partial<Reminder>) => void;
  onDelete: (id: string) => void;
}

function toLocalInput(iso: string, kind: 'date' | 'time'): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  if (kind === 'date') return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function DetailsScreen({
  strings, lang, reminder, onBack, onSave, onDelete,
}: DetailsScreenProps) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(reminder.title);
  const [date, setDate] = useState(toLocalInput(reminder.appointmentAt, 'date'));
  const [time, setTime] = useState(toLocalInput(reminder.appointmentAt, 'time'));
  const [lead, setLead] = useState(String(reminder.leadMinutes));
  const [notes, setNotes] = useState(reminder.notes || '');
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setTitle(reminder.title);
    setDate(toLocalInput(reminder.appointmentAt, 'date'));
    setTime(toLocalInput(reminder.appointmentAt, 'time'));
    setLead(String(reminder.leadMinutes));
    setNotes(reminder.notes || '');
  }, [reminder]);

  function handleSave() {
    const [h, m] = time.split(':').map(Number);
    const [y, mo, da] = date.split('-').map(Number);
    if (!y || isNaN(h)) return;
    const appt = new Date(y, mo - 1, da, h, m, 0, 0);
    const leadM = Math.max(1, Number(lead) || 60);
    const rem = new Date(appt.getTime() - leadM * 60000);
    onSave(reminder.id, {
      title: title.trim() || 'Appointment',
      appointmentAt: appt.toISOString(),
      reminderAt: rem.toISOString(),
      leadMinutes: leadM,
      notes: notes.trim() || undefined,
    });
    setEditing(false);
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50/40">
      <TopBar
        left={
          <button
            type="button"
            onClick={onBack}
            aria-label={strings.details.back}
            className="rounded-xl p-2 text-slate-500 hover:bg-slate-100"
          >
            <ArrowLeft size={22} />
          </button>
        }
        title={strings.details.title}
      />

      <div className="mx-auto w-full max-w-xl flex-1 px-5 py-6">
        {!editing ? (
          <div className="space-y-3 animate-fadeIn">
            <div className="rounded-3xl border border-teal-100 bg-white p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-600 text-white">
                  <Tag size={22} />
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="truncate text-xl font-bold text-slate-900">{reminder.title}</h2>
                  <p className="text-sm text-slate-500">
                    {strings.details.status}:{' '}
                    <span className="font-medium text-teal-700">
                      {reminder.status === 'done'
                        ? strings.details.done
                        : reminder.status === 'snoozed'
                        ? strings.details.snoozed
                        : strings.details.pending}
                    </span>
                  </p>
                </div>
              </div>

              <div className="mt-5 space-y-3">
                <Row icon={<CalendarClock size={18} className="text-teal-600" />} label={strings.dashboard.appointmentAt} value={formatDateTime(reminder.appointmentAt)} />
                <Row icon={<Bell size={18} className="text-teal-600" />} label={strings.dashboard.reminderAt} value={formatTime(reminder.reminderAt)} />
                <Row icon={<Clock size={18} className="text-teal-600" />} label={strings.confirm.leadTime} value={`${reminder.leadMinutes} ${strings.confirm.minutesBefore}`} />
              </div>

              {reminder.notes && (
                <div className="mt-4 rounded-2xl bg-slate-50 p-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{strings.confirm.notes}</p>
                  <p className="mt-1 text-sm text-slate-700">{reminder.notes}</p>
                </div>
              )}

              {reminder.isDemo && (
                <p className="mt-4 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-slate-500 inline-block">
                  {strings.dashboard.demo}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <Button variant="secondary" onClick={() => setEditing(true)} icon={<Save size={18} />}>
                {strings.details.save}
              </Button>
              <Button variant="danger" onClick={() => setConfirmDelete(true)} icon={<Trash2 size={18} />}>
                {strings.details.delete}
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4 animate-fadeIn">
            <Field label={strings.confirm.titleField}>
              <input value={title} onChange={(e) => setTitle(e.target.value)} className="medora-input" />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label={strings.confirm.dateField}>
                <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="medora-input" />
              </Field>
              <Field label={strings.confirm.timeField}>
                <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="medora-input" />
              </Field>
            </div>
            <Field label={strings.confirm.leadField}>
              <input type="number" min={1} value={lead} onChange={(e) => setLead(e.target.value)} className="medora-input" />
            </Field>
            <Field label={strings.confirm.notes}>
              <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} className="medora-input resize-none" />
            </Field>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <Button variant="ghost" onClick={() => setEditing(false)}>{strings.confirm.cancel}</Button>
              <Button onClick={handleSave} icon={<Save size={18} />}>{strings.details.save}</Button>
            </div>
          </div>
        )}

        <div className="mt-6">
          <SafetyBanner title={strings.safety.title} body={strings.safety.body} />
        </div>
      </div>

      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 p-4 backdrop-blur-sm animate-fadeIn sm:items-center">
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl animate-slideUp">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600">
              <Trash2 size={26} />
            </div>
            <p className="mt-4 text-center text-base font-semibold text-slate-900">
              {strings.dashboard.deleteConfirm}
            </p>
            <div className="mt-6 grid grid-cols-2 gap-3">
              <Button variant="ghost" onClick={() => setConfirmDelete(false)}>
                {strings.dashboard.cancel}
              </Button>
              <Button variant="danger" onClick={() => onDelete(reminder.id)}>
                {strings.dashboard.deleteAction}
              </Button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .medora-input {
          width: 100%;
          border-radius: 0.75rem;
          border: 1px solid #e2e8f0;
          padding: 0.75rem 1rem;
          font-size: 1rem;
          color: #0f172a;
          background: #fff;
        }
        .medora-input:focus {
          outline: none;
          border-color: #2dd4bf;
          box-shadow: 0 0 0 3px #99f6e4;
        }
      `}</style>
    </div>
  );
}

function Row({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-slate-50 p-3">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white">{icon}</div>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</p>
        <p className="truncate text-sm font-medium text-slate-800">{value}</p>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-slate-600">{label}</span>
      {children}
    </label>
  );
}
