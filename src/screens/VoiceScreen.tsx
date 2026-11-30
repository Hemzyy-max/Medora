import { useState, useRef, useEffect, useCallback } from 'react';
import {
  ArrowLeft, Send, Languages, Sparkles, AlertCircle, RotateCcw,
  Volume2, VolumeX, Repeat, Loader2,
} from 'lucide-react';
import type { Lang, ParsedIntent } from '../types';
import { MicButton } from '../components/MicButton';
import { Button } from '../components/Button';
import { TopBar } from '../components/TopBar';
import { SafetyBanner } from '../components/SafetyBanner';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import { useSpeechSynthesis } from '../hooks/useSpeechSynthesis';
import { parseIntent, followUpQuestion, mergeIntent } from '../lib/intentEngine';
import type { StringSet } from '../lib/i18n';

interface VoiceScreenProps {
  strings: StringSet;
  lang: Lang;
  onLangChange: (lang: Lang) => void;
  onBack: () => void;
  onParsed: (intent: ParsedIntent) => void;
}

export function VoiceScreen({ strings, lang, onLangChange, onBack, onParsed }: VoiceScreenProps) {
  const [transcript, setTranscript] = useState('');
  const [typed, setTyped] = useState('');
  const [baseIntent, setBaseIntent] = useState<ParsedIntent | null>(null);
  const [asking, setAsking] = useState<null | 'date' | 'time'>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const submittingRef = useRef(false);
  const langRef = useRef(lang);

  useEffect(() => {
    langRef.current = lang;
  }, [lang]);

  const { speak, cancel: cancelSpeak, replay, toggleMute, speaking, muted } = useSpeechSynthesis({ lang });

  const handleFinal = useCallback((text: string, confidence: number) => {
    setTranscript(text);
    if (confidence > 0 && confidence < 0.45) {
      setNotice(strings.voice.lowConfidence);
    } else {
      setNotice(null);
    }
    processText(text);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [strings, lang]);

  const { state, interim, error, supported, start, stop, setProcessing, setError } = useSpeechRecognition({
    lang,
    onFinal: handleFinal,
  });

  function speakQuestion(field: 'date' | 'time', parsed: ParsedIntent) {
    const q = followUpQuestion(parsed, langRef.current);
    if (!q) return;
    const question = langRef.current === 'ta-IN' ? q.questionTa : q.questionEn;
    speak(question);
  }

  function processText(text: string) {
    if (submittingRef.current) return;
    const trimmed = text.trim();
    if (!trimmed) return;

    if (baseIntent && asking) {
      const merged = mergeIntent(baseIntent, trimmed);
      if (merged.missing.length > 0) {
        setBaseIntent(merged);
        const q = followUpQuestion(merged, langRef.current);
        if (q) {
          setAsking(q.field);
          speakQuestion(q.field, merged);
          return;
        }
      }
      setBaseIntent(null);
      setAsking(null);
      submittingRef.current = true;
      onParsed(merged);
      return;
    }

    const parsed = parseIntent(trimmed);
    if (parsed.missing.length > 0) {
      setBaseIntent(parsed);
      const q = followUpQuestion(parsed, langRef.current);
      if (q) {
        setAsking(q.field);
        speakQuestion(q.field, parsed);
      }
      return;
    }
    submittingRef.current = true;
    onParsed(parsed);
  }

  function handleToggle() {
    if (state === 'listening') {
      stop();
      cancelSpeak();
    } else {
      setNotice(null);
      setError(null);
      setTranscript('');
      start();
    }
  }

  function handleTypedSubmit(e: React.FormEvent) {
    e.preventDefault();
    const text = typed.trim();
    if (!text) return;
    setTranscript(text);
    setTyped('');
    setProcessing();
    processText(text);
  }

  function handleRetry() {
    setTranscript('');
    setBaseIntent(null);
    setAsking(null);
    setNotice(null);
    submittingRef.current = false;
    setError(null);
    start();
  }

  function handleReset() {
    stop();
    cancelSpeak();
    setTranscript('');
    setBaseIntent(null);
    setAsking(null);
    setNotice(null);
    submittingRef.current = false;
    setError(null);
  }

  useEffect(() => {
    return () => cancelSpeak();
  }, [cancelSpeak]);

  const errorNotice = (() => {
    if (state === 'unsupported') return strings.voice.unsupported;
    if (error === 'no-speech') return strings.voice.notHeard;
    if (error === 'not-allowed') return strings.voice.micDenied;
    if (error === 'network') return 'Network error during recognition. Please try again or use the text box.';
    if (error === 'audio-capture') return 'No microphone found. Please connect a mic or use the text box.';
    if (error) return strings.voice.notHeard;
    return null;
  })();

  const currentQuestion = baseIntent ? followUpQuestion(baseIntent, lang) : null;

  const langToggle = (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        onClick={toggleMute}
        aria-label={muted ? strings.voice.unmute : strings.voice.mute}
        className={[
          'inline-flex items-center justify-center rounded-xl border px-2.5 py-2 transition-colors',
          muted
            ? 'border-red-200 bg-red-50 text-red-600'
            : 'border-slate-200 text-slate-600 hover:border-teal-300 hover:bg-teal-50',
        ].join(' ')}
      >
        {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
      </button>
      {speaking && (
        <button
          type="button"
          onClick={replay}
          aria-label={strings.voice.replay}
          className="inline-flex items-center justify-center rounded-xl border border-slate-200 px-2.5 py-2 text-slate-600 transition-colors hover:border-teal-300 hover:bg-teal-50"
        >
          <Repeat size={16} />
        </button>
      )}
      <button
        type="button"
        onClick={() => {
          handleReset();
          onLangChange(lang === 'en-IN' ? 'ta-IN' : 'en-IN');
        }}
        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:border-teal-300 hover:bg-teal-50"
        aria-label={strings.voice.changeLanguage}
      >
        <Languages size={16} className="text-teal-600" />
        {lang === 'en-IN' ? 'EN' : 'த'}
      </button>
    </div>
  );

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <TopBar
        left={
          <button
            type="button"
            onClick={() => {
              handleReset();
              onBack();
            }}
            aria-label={strings.voice.back}
            className="rounded-xl p-2 text-slate-500 hover:bg-slate-100"
          >
            <ArrowLeft size={22} />
          </button>
        }
        title={strings.voice.title}
        right={langToggle}
      />

      <div className="mx-auto flex w-full max-w-xl flex-1 flex-col px-5 py-6">
        {/* Status / question */}
        <div className="mb-2 min-h-[3rem] text-center">
          {asking && currentQuestion ? (
            <div className="animate-fadeIn rounded-2xl bg-teal-50 px-4 py-3 text-sm font-medium text-teal-800">
              <Sparkles size={16} className="mb-1 inline text-teal-600" />{' '}
              {lang === 'ta-IN' ? currentQuestion.questionTa : currentQuestion.questionEn}
            </div>
          ) : state === 'listening' ? (
            <p className="text-base font-semibold text-teal-700">
              <span className="inline-flex items-center gap-2">
                <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-teal-500" />
                {strings.voice.listening}
              </span>
            </p>
          ) : state === 'processing' ? (
            <p className="text-base font-semibold text-teal-700">
              <span className="inline-flex items-center gap-2">
                <Loader2 size={18} className="animate-spin text-teal-600" />
                {strings.voice.processing}
              </span>
            </p>
          ) : speaking ? (
            <p className="text-base font-semibold text-teal-600">
              <span className="inline-flex items-center gap-2">
                <Volume2 size={18} className="text-teal-600" />
                {strings.voice.speaking}
              </span>
            </p>
          ) : state !== 'error' && state !== 'unsupported' ? (
            <p className="text-base font-medium text-slate-500">{strings.voice.tapToSpeak}</p>
          ) : null}
        </div>

        {/* Mic */}
        <div className="flex flex-col items-center justify-center py-8">
          <MicButton
            state={state}
            onToggle={handleToggle}
            disabled={!supported && state !== 'idle'}
            label={strings.voice.tapToSpeak}
            stopLabel={strings.voice.tapToStop}
          />

          {/* Interim transcript while listening */}
          {state === 'listening' && interim && (
            <p className="mt-6 max-w-md text-center text-lg text-slate-400 italic">
              {interim}
            </p>
          )}

          {/* Final transcript */}
          {transcript && state !== 'listening' && (
            <div className="mt-6 w-full max-w-md animate-fadeIn rounded-2xl border border-teal-100 bg-teal-50/60 p-4">
              <p className="text-sm font-semibold text-teal-700">{strings.voice.youSaid}</p>
              <p className="mt-1 text-base text-slate-800">{transcript}</p>
            </div>
          )}
        </div>

        {/* Errors */}
        {(errorNotice || notice) && (
          <div className="mb-4 flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 animate-fadeIn">
            <AlertCircle size={18} className="mt-0.5 shrink-0 text-amber-600" />
            <p className="flex-1">{notice || errorNotice}</p>
            {error && (
              <button
                type="button"
                onClick={handleRetry}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-amber-100 px-2 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-200"
              >
                <RotateCcw size={12} /> {strings.voice.retry}
              </button>
            )}
          </div>
        )}

        {/* Text fallback */}
        <div className="mt-2">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
            {strings.voice.typeFallback}
          </p>
          <form onSubmit={handleTypedSubmit} className="flex items-end gap-2">
            <textarea
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              placeholder={strings.voice.typePlaceholder}
              rows={2}
              className="flex-1 resize-none rounded-2xl border border-slate-200 px-4 py-3 text-base text-slate-800 placeholder:text-slate-400 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200"
            />
            <Button type="submit" disabled={!typed.trim()} ariaLabel={strings.voice.send}>
              <Send size={18} />
            </Button>
          </form>
        </div>

        {/* Examples */}
        {!transcript && !asking && (
          <div className="mt-6 animate-fadeIn">
            <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">
              <Sparkles size={14} className="text-teal-500" />
              {strings.voice.examplesTitle}
            </p>
            <div className="space-y-2">
              {strings.voice.examples.map((ex, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    setTranscript(ex);
                    setProcessing();
                    processText(ex);
                  }}
                  className="block w-full rounded-xl border border-slate-100 bg-slate-50/60 px-3 py-2 text-left text-sm text-slate-600 hover:border-teal-200 hover:bg-teal-50"
                >
                  “{ex}”
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="mt-6">
          <SafetyBanner title={strings.safety.title} body={strings.safety.body} />
        </div>
      </div>
    </div>
  );
}
