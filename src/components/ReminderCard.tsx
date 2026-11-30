import { Bell, CalendarClock, CheckCircle2, Circle, Trash2, Pencil, Clock } from 'lucide-react';
import type { Reminder } from '../types';
import { formatDateTime, formatTime, relativeLabel, timeUntil, isPast } from '../lib/dateUtils';
import type { StringSet } from '../lib/i18n';

interface ReminderCardProps {
  reminder: Reminder;
  strings: StringSet;
  onOpen?: (id: string) => void;
  onToggleDone?: (id: string) => void;
  onDelete?: (id: string) => void;
  onEdit?: (id: string) => void;
}

export function ReminderCard({
  reminder,
  strings,
  onOpen,
  onToggleDone,
  onDelete,
  onEdit,
}: ReminderCardProps) {
  const past = isPast(new Date(reminder.appointmentAt));
  const done = reminder.status === 'done';

  return (
    <div
      className={[
        'group relative rounded-2xl border bg-white p-4 transition-all duration-200',
        done
          ? 'border-slate-100 opacity-70'
          : past
          ? 'border-slate-200 opacity-80'
          : 'border-teal-100 hover:border-teal-300 hover:shadow-md hover:shadow-teal-200/40',
      ].join(' ')}
    >
      <button
        type="button"
        onClick={() => onOpen?.(reminder.id)}
        className="block w-full text-left"
        aria-label={`Open ${reminder.title}`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h3 className="truncate text-base font-semibold text-slate-900">
                {reminder.title}
              </h3>
              {reminder.isDemo && (
                <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                  {strings.dashboard.demo}
                </span>
              )}
            </div>
            <div className="mt-2 space-y-1.5 text-sm text-slate-600">
              <p className="flex items-center gap-2">
                <CalendarClock size={16} className="shrink-0 text-teal-600" />
                <span>
                  <span className="font-medium text-slate-700">
                    {strings.dashboard.appointmentAt}:
                  </span>{' '}
                  {formatDateTime(reminder.appointmentAt)}
                </span>
              </p>
              <p className="flex items-center gap-2">
                <Bell size={16} className="shrink-0 text-teal-600" />
                <span>
                  <span className="font-medium text-slate-700">
                    {strings.dashboard.reminderAt}:
                  </span>{' '}
                  {formatTime(reminder.reminderAt)} · {relativeLabel(reminder.reminderAt)}
                </span>
              </p>
            </div>
          </div>
          {!past && !done && (
            <span className="shrink-0 rounded-full bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-700">
              {timeUntil(reminder.reminderAt)}
            </span>
          )}
        </div>
      </button>

      <div className="mt-3 flex items-center justify-between border-t border-slate-50 pt-3">
        <button
          type="button"
          onClick={() => onToggleDone?.(reminder.id)}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-teal-700"
        >
          {done ? (
            <>
              <CheckCircle2 size={18} className="text-teal-600" />
              {strings.dashboard.markPending}
            </>
          ) : (
            <>
              <Circle size={18} />
              {strings.dashboard.markDone}
            </>
          )}
        </button>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onEdit?.(reminder.id)}
            aria-label={strings.dashboard.edit}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-teal-700"
          >
            <Pencil size={16} />
          </button>
          <button
            type="button"
            onClick={() => onDelete?.(reminder.id)}
            aria-label={strings.dashboard.delete}
            className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}

export function ReminderCardSkeleton() {
  return (
    <div className="animate-pulse rounded-2xl border border-slate-100 bg-white p-4">
      <div className="h-5 w-2/3 rounded bg-slate-100" />
      <div className="mt-3 h-4 w-full rounded bg-slate-50" />
      <div className="mt-2 h-4 w-3/4 rounded bg-slate-50" />
      <div className="mt-3 h-8 w-full rounded bg-slate-50" />
    </div>
  );
}

export function EmptyReminders({ strings }: { strings: StringSet }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border-2 border-dashed border-slate-200 bg-slate-50/50 px-6 py-16 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-teal-50 text-teal-500">
        <Clock size={32} />
      </div>
      <p className="mt-4 max-w-xs text-sm leading-relaxed text-slate-500">
        {strings.dashboard.empty}
      </p>
    </div>
  );
}
