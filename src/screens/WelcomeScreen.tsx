import { Globe, ChevronRight, HeartPulse } from 'lucide-react';
import type { Lang } from '../types';
import { Logo } from '../components/Logo';
import { Button } from '../components/Button';
import { SafetyBanner } from '../components/SafetyBanner';
import type { StringSet } from '../lib/i18n';

interface WelcomeScreenProps {
  strings: StringSet;
  lang: Lang;
  onSelect: (lang: Lang) => void;
  onContinue: () => void;
}

export function WelcomeScreen({ strings, lang, onSelect, onContinue }: WelcomeScreenProps) {
  const options: { value: Lang; label: string; sub: string; flag: string }[] = [
    { value: 'en-IN', label: strings.welcome.enLabel, sub: strings.welcome.enSub, flag: 'EN' },
    { value: 'ta-IN', label: strings.welcome.taLabel, sub: strings.welcome.taSub, flag: 'த' },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <div className="brand-gradient relative flex flex-col items-center justify-center px-6 pb-16 pt-20 text-white">
        <div className="absolute inset-0 opacity-20" style={{
          backgroundImage: 'radial-gradient(circle at 20% 30%, rgba(255,255,255,0.4) 0, transparent 40%), radial-gradient(circle at 80% 70%, rgba(255,255,255,0.3) 0, transparent 40%)',
        }} />
        <div className="relative flex flex-col items-center text-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-white/15 backdrop-blur-sm ring-1 ring-white/30">
            <HeartPulse size={44} />
          </div>
          <h1 className="mt-6 text-4xl font-bold tracking-tight">MEDORA</h1>
          <p className="mt-2 max-w-xs text-base text-white/90">{strings.tagline}</p>
        </div>
      </div>

      <div className="mx-auto -mt-8 w-full max-w-md flex-1 px-6">
        <div className="rounded-3xl border border-slate-100 bg-white p-6 shadow-xl shadow-slate-200/50 animate-slideUp">
          <div className="mb-4 flex items-center gap-2 text-slate-700">
            <Globe size={18} className="text-teal-600" />
            <h2 className="text-base font-semibold">{strings.welcome.choose}</h2>
          </div>

          <div className="space-y-3">
            {options.map((opt) => {
              const active = lang === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onSelect(opt.value)}
                  className={[
                    'flex w-full items-center gap-4 rounded-2xl border-2 p-4 text-left transition-all',
                    active
                      ? 'border-teal-500 bg-teal-50 shadow-sm'
                      : 'border-slate-100 hover:border-teal-200 hover:bg-slate-50',
                  ].join(' ')}
                >
                  <div
                    className={[
                      'flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-lg font-bold',
                      active ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-600',
                    ].join(' ')}
                  >
                    {opt.flag}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-base font-semibold text-slate-900">{opt.label}</p>
                    <p className="text-sm text-slate-500">{opt.sub}</p>
                  </div>
                  {active && (
                    <div className="flex h-6 w-6 items-center justify-center rounded-full bg-teal-600 text-white">
                      <ChevronRight size={16} />
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-6">
            <Button fullWidth size="lg" onClick={onContinue}>
              {strings.welcome.continue}
            </Button>
          </div>
        </div>

        <div className="mt-6 animate-fadeIn" style={{ animationDelay: '0.15s' }}>
          <SafetyBanner title={strings.safety.title} body={strings.safety.body} />
        </div>
      </div>

      <footer className="px-6 py-6 text-center text-xs text-slate-400">
        <Logo size={0} showWordmark={false} />
        <p>MEDORA · Made for Indian patients and caregivers</p>
      </footer>
    </div>
  );
}
