import { useEffect, useState } from 'react';
import {
  ArrowLeft, Check, Pencil, CalendarClock, Bell, Clock, Tag, Save, X,
} from 'lucide-react';
import type { Lang, ParsedIntent, Reminder } from '../types';
import { TopBar } from '../components/TopBar';
import { Button } from '../components/Button';
import { SafetyBanner } from '../components/SafetyBanner';
import { useSpeechSynthesis } from '../hooks/useSpeechSynthesis';
import { formatDateTime, formatTime, formatDate } from '../lib/dateUtils';
import { makeId } from '../lib/storage';
import type { StringSet } from '../lib/i18n';

interface ConfirmScreenProps {
  strings: StringSet;
  lang: Lang;
  intent: ParsedIntent;
  onBack: () => void;
  onConfirm: (reminder: Reminder) => void;
}

function leadLabel(mins: number, strings: StringSet): string {
  if (mins === 60) return strings.confirm.hourBefore;
  if (mins % 60 === 0) return `${mins / 60} ${strings.confirm.hoursBefore}`;
  return `${mins} ${strings.confirm.minutesBefore}`;
}

function toLocalInput(iso: string, kind: 'date' | 'time'): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  if (kind === 'date') {
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function ConfirmScreen({ strings, lang, intent, onBack, onConfirm }: ConfirmScreenProps) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(intent.title || 'Appointment');
  const [date, setDate] = useState(
    intent.appointmentAt ? toLocalInput(intent.appointmentAt, 'date') : ''
  );
  const [time, setTime] = useState(
    intent.appointmentAt ? toLocalInput(intent.appointmentAt, 'time') : ''
  );
  const [lead, setLead] = useState(String(intent.leadMinutes ?? 60));
  const [notes, setNotes] = useState('');

  const { speak } = useSpeechSynthesis({ lang });

  useEffect(() => {
    if (!intent.appointmentAt) return;
    const when = formatDateTime(intent.appointmentAt);
    const leadStr = leadLabel(intent.leadMinutes ?? 60, strings);
    const spoken = strings.confirm.spoken(intent.title || 'Appointment', when, leadStr);
    const timer = setTimeout(() => speak(spoken), 350);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function computeAndSave() {
    const [h, m] = time.split(':').map(Number);
    const [y, mo, da] = date.split('-').map(Number);
    if (!y || isNaN(h)) return;
    const appt = new Date(y, mo - 1, da, h, m, 0, 0);
    const leadM = Math.max(1, Number(lead) || 60);
    const rem = new Date(appt.getTime() - leadM * 60000);
    const reminder: Reminder = {
      id: makeId(),
      title: title.trim() || 'Appointment',
      appointmentAt: appt.toISOString(),
      reminderAt: rem.toISOString(),
      leadMinutes: leadM,
      notes: notes.trim() || undefined,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    onConfirm(reminder);
  }

  const apptPretty = intent.appointmentAt ? formatDateTime(intent.appointmentAt) : '—';
  const reminderPretty = intent.appointmentAt ? formatTime(intent.appointmentAt) : '—';
  const leadStr = leadLabel(intent.leadMinutes ?? 60, strings);

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <TopBar
        left={
          <button
            type="button"
            onClick={onBack}
            aria-label={strings.confirm.cancel}
            className="rounded-xl p-2 text-slate-500 hover:bg-slate-100"
          >
            <ArrowLeft size={22} />
          </button>
        }
        title={strings.confirm.title}
      />

      <div className="mx-auto w-full max-w-xl flex-1 px-5 py-6">
        <p className="mb-4 text-sm text-slate-500">{strings.confirm.subtitle}</p>

        {!editing ? (
          <div className="space-y-3 animate-fadeIn">
            <DetailRow
              icon={<Tag size={18} className="text-teal-600" />}
              label={strings.confirm.appointment}
              value={intent.title || 'Appointment'}
            />
            <DetailRow
              icon={<CalendarClock size={18} className="text-teal-600" />}
              label={strings.confirm.appointment}
              value={apptPretty}
            />
            <DetailRow
              icon={<Bell size={18} className="text-teal-600" />}
              label={strings.confirm.reminder}
              value={`${reminderPretty} · ${relativeDay(intent.appointmentAt)}`}
            />
            <DetailRow
              icon={<Clock size={18} className="text-teal-600" />}
              label={strings.confirm.leadTime}
              value={leadStr}
            />

            <div className="rounded-2xl border border-slate-100 bg-slate-50/60 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                {strings.confirm.appointment}
              </p>
              <p className="mt-1 text-sm italic text-slate-600">“{intent.rawText}”</p>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <Button variant="secondary" onClick={() => setEditing(true)} icon={<Pencil size={18} />}>
                {strings.confirm.edit}
              </Button>
              <Button onClick={computeAndSave} icon={<Check size={18} />}>
                {strings.confirm.confirm}
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4 animate-fadeIn">
            <Field label={strings.confirm.titleField}>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="medora-input"
              />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label={strings.confirm.dateField}>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="medora-input"
                />
              </Field>
              <Field label={strings.confirm.timeField}>
                <input
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="medora-input"
                />
              </Field>
            </div>
            <Field label={strings.confirm.leadField}>
              <input
                type="number"
                min={1}
                value={lead}
                onChange={(e) => setLead(e.target.value)}
                className="medora-input"
              />
            </Field>
            <Field label={strings.confirm.notes}>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
                className="medora-input resize-none"
              />
            </Field>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <Button variant="ghost" onClick={() => setEditing(false)} icon={<X size={18} />}>
                {strings.confirm.cancel}
              </Button>
              <Button onClick={computeAndSave} icon={<Save size={18} />}>
                {strings.confirm.save}
              </Button>
            </div>
          </div>
        )}

        <div className="mt-6">
          <SafetyBanner title={strings.safety.title} body={strings.safety.body} />
        </div>
      </div>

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

function DetailRow({
  icon, label, value,
}: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-white p-4">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50">
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</p>
        <p className="truncate text-base font-medium text-slate-800">{value}</p>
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

function relativeDay(iso: string | null): string {
  if (!iso) return '';
  return formatDate(iso);
}
