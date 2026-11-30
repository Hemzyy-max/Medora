import { useMemo, useState } from 'react';
import { ArrowLeft, Plus, Languages } from 'lucide-react';
import type { Lang, Reminder } from '../types';
import { TopBar } from '../components/TopBar';
import { Button } from '../components/Button';
import { ReminderCard, EmptyReminders, ReminderCardSkeleton } from '../components/ReminderCard';
import { isPast } from '../lib/dateUtils';
import type { StringSet } from '../lib/i18n';

interface DashboardScreenProps {
  strings: StringSet;
  lang: Lang;
  reminders: Reminder[];
  loading?: boolean;
  onLangChange: (lang: Lang) => void;
  onBack: () => void;
  onNew: () => void;
  onOpen: (id: string) => void;
  onToggleDone: (id: string) => void;
  onDelete: (id: string) => void;
  onEdit: (id: string) => void;
  onRefresh?: () => void;
}

type Filter = 'upcoming' | 'all' | 'past';

export function DashboardScreen({
  strings, lang, reminders, loading, onLangChange, onBack, onNew, onOpen, onToggleDone, onDelete, onEdit, onRefresh,
}: DashboardScreenProps) {
  const [filter, setFilter] = useState<Filter>('upcoming');

  const filtered = useMemo(() => {
    const sorted = [...reminders].sort(
      (a, b) => new Date(a.appointmentAt).getTime() - new Date(b.appointmentAt).getTime()
    );
    if (filter === 'upcoming') {
      return sorted.filter(
        (r) => r.status !== 'done' && !isPast(new Date(r.appointmentAt))
      );
    }
    if (filter === 'past') {
      return sorted.filter((r) => isPast(new Date(r.appointmentAt)));
    }
    return sorted;
  }, [reminders, filter]);

  const tabs: { key: Filter; label: string; count: number }[] = [
    { key: 'upcoming', label: strings.dashboard.upcoming, count: reminders.filter((r) => r.status !== 'done' && !isPast(new Date(r.appointmentAt))).length },
    { key: 'all', label: strings.dashboard.all, count: reminders.length },
    { key: 'past', label: strings.dashboard.past, count: reminders.filter((r) => isPast(new Date(r.appointmentAt))).length },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-slate-50/40">
      <TopBar
        left={
          <button
            type="button"
            onClick={onBack}
            aria-label={strings.voice.back}
            className="rounded-xl p-2 text-slate-500 hover:bg-slate-100"
          >
            <ArrowLeft size={22} />
          </button>
        }
        title={strings.dashboard.title}
        right={
          <button
            type="button"
            onClick={() => onLangChange(lang === 'en-IN' ? 'ta-IN' : 'en-IN')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:border-teal-300 hover:bg-teal-50"
            aria-label={strings.voice.changeLanguage}
          >
            <Languages size={16} className="text-teal-600" />
            {lang === 'en-IN' ? 'EN' : 'த'}
          </button>
        }
      />

      <div className="mx-auto w-full max-w-2xl flex-1 px-4 py-5">
        {/* New reminder CTA */}
        <button
          type="button"
          onClick={onNew}
          className="mb-5 flex w-full items-center gap-4 rounded-3xl border border-teal-100 bg-gradient-to-br from-teal-50 to-white p-4 text-left transition-all hover:border-teal-300 hover:shadow-md hover:shadow-teal-200/40"
        >
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-teal-600 text-white shadow-md shadow-teal-500/30">
            <Plus size={24} />
          </div>
          <div className="flex-1">
            <p className="text-base font-semibold text-slate-900">{strings.dashboard.newReminder}</p>
            <p className="text-sm text-slate-500">{strings.voice.tapToSpeak}</p>
          </div>
        </button>

        {/* Filter tabs */}
        <div className="mb-4 flex gap-1 rounded-2xl bg-slate-100 p-1">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={[
                'flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium transition-all',
                filter === tab.key
                  ? 'bg-white text-teal-700 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700',
              ].join(' ')}
            >
              {tab.label}
              <span
                className={[
                  'rounded-full px-1.5 py-0.5 text-[10px] font-bold',
                  filter === tab.key ? 'bg-teal-100 text-teal-700' : 'bg-slate-200 text-slate-500',
                ].join(' ')}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        {/* List */}
        {loading ? (
          <div className="space-y-3">
            <ReminderCardSkeleton />
            <ReminderCardSkeleton />
          </div>
        ) : filtered.length === 0 ? (
          <EmptyReminders strings={strings} />
        ) : (
          <div className="space-y-3">
            {filtered.map((r) => (
              <ReminderCard
                key={r.id}
                reminder={r}
                strings={strings}
                onOpen={onOpen}
                onToggleDone={onToggleDone}
                onDelete={onDelete}
                onEdit={onEdit}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
