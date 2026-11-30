import { Mic, Square, Loader2 } from 'lucide-react';
import type { RecognitionState } from '../hooks/useSpeechRecognition';

interface MicButtonProps {
  state: RecognitionState;
  onToggle: () => void;
  disabled?: boolean;
  label: string;
  stopLabel: string;
}

export function MicButton({ state, onToggle, disabled, label, stopLabel }: MicButtonProps) {
  const listening = state === 'listening';
  const processing = state === 'processing';
  return (
    <div className="relative flex items-center justify-center">
      {listening && (
        <>
          <span className="absolute inline-flex h-40 w-40 rounded-full bg-teal-400/40 animate-pulseRing" />
          <span
            className="absolute inline-flex h-40 w-40 rounded-full bg-teal-400/30 animate-pulseRing"
            style={{ animationDelay: '0.6s' }}
          />
          <span
            className="absolute inline-flex h-40 w-40 rounded-full bg-teal-400/20 animate-pulseRing"
            style={{ animationDelay: '1.2s' }}
          />
        </>
      )}
      <button
        type="button"
        onClick={onToggle}
        disabled={disabled || processing}
        aria-label={listening ? stopLabel : label}
        className={[
          'relative z-10 flex h-32 w-32 items-center justify-center rounded-full shadow-lg transition-all duration-300',
          'focus-visible:outline-none',
          listening
            ? 'bg-gradient-to-br from-teal-600 to-teal-500 text-white scale-105 animate-breathe'
            : processing
            ? 'bg-gradient-to-br from-teal-500 to-teal-400 text-white'
            : 'bg-gradient-to-br from-teal-500 to-teal-400 text-white hover:scale-105 hover:shadow-teal-300/50',
          disabled || processing ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer',
        ].join(' ')}
      >
        {listening ? (
          <Square size={40} fill="currentColor" />
        ) : processing ? (
          <Loader2 size={44} className="animate-spin" />
        ) : (
          <Mic size={48} />
        )}
      </button>
    </div>
  );
}
