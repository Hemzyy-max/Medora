import { useCallback, useEffect, useState } from 'react';
import type { Lang, Screen, Reminder, ParsedIntent } from './types';
import { t } from './lib/i18n';
import {
  loadReminders, createReminder, updateReminder, deleteReminder,
} from './lib/storage';
import { WelcomeScreen } from './screens/WelcomeScreen';
import { VoiceScreen } from './screens/VoiceScreen';
import { ConfirmScreen } from './screens/ConfirmScreen';
import { SuccessScreen } from './screens/SuccessScreen';
import { DashboardScreen } from './screens/DashboardScreen';
import { DetailsScreen } from './screens/DetailsScreen';

const LANG_KEY = 'medora:lang';

export default function App() {
  const [lang, setLang] = useState<Lang>('en-IN');
  const [screen, setScreen] = useState<Screen>('welcome');
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [loading, setLoading] = useState(true);
  const [intent, setIntent] = useState<ParsedIntent | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [initialized, setInitialized] = useState(false);

  // load persisted language + reminders on first mount
  useEffect(() => {
    const savedLang = localStorage.getItem(LANG_KEY) as Lang | null;
    if (savedLang === 'en-IN' || savedLang === 'ta-IN') setLang(savedLang);

    (async () => {
      const stored = await loadReminders();
      setReminders(stored);
      setLoading(false);
    })();

    setInitialized(true);
  }, []);

  // persist language
  useEffect(() => {
    if (initialized) localStorage.setItem(LANG_KEY, lang);
  }, [lang, initialized]);

  const strings = t(lang);

  const refresh = useCallback(async () => {
    const stored = await loadReminders();
    setReminders(stored);
  }, []);

  const handleConfirm = useCallback(
    async (reminder: Reminder) => {
      const next = await createReminder(reminder);
      setReminders(next);
      setIntent(null);
      setScreen('success');
    },
    []
  );

  const handleToggleDone = useCallback(
    async (id: string) => {
      const r = reminders.find((rem) => rem.id === id);
      if (!r) return;
      const nextStatus = r.status === 'done' ? 'pending' : 'done';
      const next = await updateReminder(id, { status: nextStatus });
      setReminders(next);
    },
    [reminders]
  );

  const handleDelete = useCallback(
    async (id: string) => {
      const next = await deleteReminder(id);
      setReminders(next);
      setActiveId(null);
      setScreen('dashboard');
    },
    []
  );

  const handleSaveDetails = useCallback(
    async (id: string, patch: Partial<Reminder>) => {
      const next = await updateReminder(id, patch);
      setReminders(next);
    },
    []
  );

  const activeReminder = activeId
    ? reminders.find((r) => r.id === activeId) || null
    : null;

  // ---- Render ----
  if (screen === 'welcome') {
    return (
      <WelcomeScreen
        strings={strings}
        lang={lang}
        onSelect={setLang}
        onContinue={() => setScreen('dashboard')}
      />
    );
  }

  if (screen === 'voice') {
    return (
      <VoiceScreen
        strings={strings}
        lang={lang}
        onLangChange={setLang}
        onBack={() => setScreen('dashboard')}
        onParsed={(parsed) => {
          setIntent(parsed);
          setScreen('confirm');
        }}
      />
    );
  }

  if (screen === 'confirm' && intent) {
    return (
      <ConfirmScreen
        strings={strings}
        lang={lang}
        intent={intent}
        onBack={() => {
          setIntent(null);
          setScreen('voice');
        }}
        onConfirm={handleConfirm}
      />
    );
  }

  if (screen === 'success') {
    return (
      <SuccessScreen
        strings={strings}
        lang={lang}
        onViewDashboard={() => setScreen('dashboard')}
        onCreateAnother={() => setScreen('voice')}
      />
    );
  }

  if (screen === 'details' && activeReminder) {
    return (
      <DetailsScreen
        strings={strings}
        lang={lang}
        reminder={activeReminder}
        onBack={() => {
          setActiveId(null);
          setScreen('dashboard');
        }}
        onSave={handleSaveDetails}
        onDelete={handleDelete}
      />
    );
  }

  // dashboard (default)
  return (
    <DashboardScreen
      strings={strings}
      lang={lang}
      reminders={reminders}
      loading={loading}
      onLangChange={setLang}
      onBack={() => setScreen('welcome')}
      onNew={() => setScreen('voice')}
      onOpen={(id) => {
        setActiveId(id);
        setScreen('details');
      }}
      onToggleDone={handleToggleDone}
      onDelete={handleDelete}
      onEdit={(id) => {
        setActiveId(id);
        setScreen('details');
      }}
      onRefresh={refresh}
    />
  );
}
