import { useCallback, useEffect, useRef, useState } from 'react';
import type { Lang } from '../types';

// Minimal typings for the Web Speech API (not in TS lib by default)
interface SpeechRecognitionResultLike {
  0: { transcript: string; confidence: number };
  isFinal: boolean;
}
interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: { length: number; [i: number]: SpeechRecognitionResultLike };
}
interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: { error: string; message?: string }) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
}
type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export interface UseSpeechRecognitionOptions {
  lang: Lang;
  onFinal?: (text: string, confidence: number) => void;
}

export type RecognitionState = 'idle' | 'listening' | 'processing' | 'error' | 'unsupported';

export function useSpeechRecognition({ lang, onFinal }: UseSpeechRecognitionOptions) {
  const [state, setState] = useState<RecognitionState>('idle');
  const [interim, setInterim] = useState('');
  const [error, setError] = useState<string | null>(null);
  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const onFinalRef = useRef(onFinal);
  const wantListeningRef = useRef(false);

  useEffect(() => {
    onFinalRef.current = onFinal;
  }, [onFinal]);

  const supported = !!getCtor();

  useEffect(() => {
    if (!supported) {
      setState('unsupported');
      return;
    }
  }, [supported]);

  const stop = useCallback(() => {
    wantListeningRef.current = false;
    const rec = recRef.current;
    if (rec) {
      try {
        rec.stop();
      } catch {
        // ignore
      }
    }
    setState('idle');
    setInterim('');
  }, []);

  const setProcessing = useCallback(() => {
    wantListeningRef.current = false;
    setState('processing');
    setInterim('');
  }, []);

  const start = useCallback(() => {
    const Ctor = getCtor();
    if (!Ctor) {
      setState('unsupported');
      return;
    }
    // prevent duplicate sessions
    if (recRef.current) {
      try {
        recRef.current.abort();
      } catch {
        // ignore
      }
      recRef.current = null;
    }

    setError(null);
    setInterim('');
    const rec = new Ctor();
    rec.lang = lang;
    rec.continuous = false;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    rec.onstart = () => {
      wantListeningRef.current = true;
      setState('listening');
    };

    rec.onresult = (e: SpeechRecognitionEventLike) => {
      let finalText = '';
      let interimText = '';
      let confidence = 0;
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        if (res.isFinal) {
          finalText += res[0].transcript;
          confidence = res[0].confidence;
        } else {
          interimText += res[0].transcript;
        }
      }
      if (interimText) setInterim(interimText);
      if (finalText.trim()) {
        setInterim('');
        setState('processing');
        wantListeningRef.current = false;
        onFinalRef.current?.(finalText.trim(), confidence);
      }
    };

    rec.onerror = (e: { error: string; message?: string }) => {
      wantListeningRef.current = false;
      setInterim('');
      if (e.error === 'no-speech' || e.error === 'aborted') {
        setError('no-speech');
      } else if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
        setError('not-allowed');
      } else if (e.error === 'audio-capture') {
        setError('audio-capture');
      } else if (e.error === 'network') {
        setError('network');
      } else {
        setError(e.error || 'unknown');
      }
      setState('error');
    };

    rec.onend = () => {
      if (!wantListeningRef.current) {
        setState('idle');
        setInterim('');
      }
    };

    recRef.current = rec;
    try {
      rec.start();
    } catch {
      setError('start-failed');
      setState('error');
    }
  }, [lang]);

  // cleanup on unmount
  useEffect(() => {
    return () => {
      wantListeningRef.current = false;
      const rec = recRef.current;
      if (rec) {
        try {
          rec.abort();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  return { state, interim, error, supported, start, stop, setProcessing, setError };
}
