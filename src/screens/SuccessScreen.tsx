import { useEffect } from 'react';
import { CheckCircle2, CalendarPlus, LayoutGrid } from 'lucide-react';
import type { Lang } from '../types';
import { Button } from '../components/Button';
import { useSpeechSynthesis } from '../hooks/useSpeechSynthesis';
import { SafetyBanner } from '../components/SafetyBanner';
import type { StringSet } from '../lib/i18n';

interface SuccessScreenProps {
  strings: StringSet;
  lang: Lang;
  onViewDashboard: () => void;
  onCreateAnother: () => void;
}

export function SuccessScreen({ strings, lang, onViewDashboard, onCreateAnother }: SuccessScreenProps) {
  const { speak } = useSpeechSynthesis({ lang });

  useEffect(() => {
    const timer = setTimeout(() => speak(strings.success.savedSpoken), 200);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-white px-6">
      <div className="w-full max-w-md animate-slideUp text-center">
        <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-teal-50">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-teal-600 text-white shadow-lg shadow-teal-500/40">
            <CheckCircle2 size={36} />
          </div>
        </div>
        <h1 className="mt-6 text-2xl font-bold text-slate-900">{strings.success.saved}</h1>
        <p className="mt-2 text-sm text-slate-500">{strings.success.savedDesc}</p>

        <div className="mt-8 grid gap-3">
          <Button fullWidth size="lg" onClick={onViewDashboard} icon={<LayoutGrid size={20} />}>
            {strings.success.viewDashboard}
          </Button>
          <Button fullWidth variant="secondary" onClick={onCreateAnother} icon={<CalendarPlus size={20} />}>
            {strings.success.createAnother}
          </Button>
        </div>

        <div className="mt-8">
          <SafetyBanner title={strings.safety.title} body={strings.safety.body} />
        </div>
      </div>
    </div>
  );
}
