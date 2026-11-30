import { useCallback, useEffect, useRef, useState } from 'react';
import type { Lang } from '../types';

export interface UseSpeechSynthesisOptions {
  lang: Lang;
}

export function useSpeechSynthesis({ lang }: UseSpeechSynthesisOptions) {
  const [speaking, setSpeaking] = useState(false);
  const [muted, setMuted] = useState(false);
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);
  const lastSpokenRef = useRef<string>('');
  const mutedRef = useRef(false);

  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  useEffect(() => {
    if (!supported) return;
    const load = () => {
      voicesRef.current = window.speechSynthesis.getVoices();
    };
    load();
    window.speechSynthesis.onvoiceschanged = load;
    return () => {
      if (window.speechSynthesis) {
        window.speechSynthesis.onvoiceschanged = null;
      }
    };
  }, [supported]);

  const pickVoice = useCallback((): SpeechSynthesisVoice | null => {
    const voices = voicesRef.current.length
      ? voicesRef.current
      : window.speechSynthesis?.getVoices?.() || [];
    if (!voices.length) return null;
    const exact = voices.find((v) => v.lang === lang);
    if (exact) return exact;
    const family = lang.slice(0, 2);
    const fam = voices.find((v) => v.lang.toLowerCase().startsWith(family));
    if (fam) return fam;
    const en = voices.find((v) => v.lang.toLowerCase().startsWith('en'));
    return en || voices[0] || null;
  }, [lang]);

  const speak = useCallback(
    (text: string) => {
      if (!supported || !text) return;
      lastSpokenRef.current = text;
      if (mutedRef.current) return;
      try {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        const v = pickVoice();
        if (v) u.voice = v;
        u.lang = lang;
        u.rate = 0.95;
        u.pitch = 1;
        u.onstart = () => setSpeaking(true);
        u.onend = () => setSpeaking(false);
        u.onerror = () => setSpeaking(false);
        window.speechSynthesis.speak(u);
      } catch {
        setSpeaking(false);
      }
    },
    [lang, pickVoice, supported]
  );

  const replay = useCallback(() => {
    if (!supported || !lastSpokenRef.current) return;
    setMuted(false);
    mutedRef.current = false;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(lastSpokenRef.current);
      const v = pickVoice();
      if (v) u.voice = v;
      u.lang = lang;
      u.rate = 0.95;
      u.pitch = 1;
      u.onstart = () => setSpeaking(true);
      u.onend = () => setSpeaking(false);
      u.onerror = () => setSpeaking(false);
      window.speechSynthesis.speak(u);
    } catch {
      setSpeaking(false);
    }
  }, [lang, pickVoice, supported]);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      mutedRef.current = next;
      if (next) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // ignore
        }
        setSpeaking(false);
      }
      return next;
    });
  }, []);

  const cancel = useCallback(() => {
    if (!supported) return;
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
    setSpeaking(false);
  }, [supported]);

  return { speak, cancel, replay, toggleMute, speaking, muted, supported };
}
