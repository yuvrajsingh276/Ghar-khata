import React, { useEffect, useRef, useState } from 'react';
import { Mic } from '../SolidIcons';

interface VoicePillProps {
  lang?: 'en' | 'hi';
  onTranscript: (text: string) => void;
  onInterim?: (text: string) => void;
  onStart?: () => void;
  onListeningChange?: (active: boolean) => void;
  onUnsupported?: () => void;
  className?: string;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal?: boolean }>;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

export const VoicePill: React.FC<VoicePillProps> = ({
  lang = 'en',
  onTranscript,
  onInterim,
  onStart,
  onListeningChange,
  onUnsupported,
  className = '',
}) => {
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const latestTranscriptRef = useRef('');

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore cleanup
      }
    };
  }, []);

  const toggleVoice = () => {
    if (listening) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      setListening(false);
      onListeningChange?.(false);
      return;
    }

    onStart?.();

    const win = window as Window & {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      setListening(false);
      onListeningChange?.(false);
      onUnsupported?.();
      return;
    }

    const rec = new SpeechRec();
    rec.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    latestTranscriptRef.current = '';

    rec.onresult = (event) => {
      let combined = '';
      let isFinal = false;
      for (let i = 0; i < event.results.length; i++) {
        const res = event.results[i];
        if (res?.[0]?.transcript) {
          combined += res[0].transcript;
        }
        if (res?.isFinal) isFinal = true;
      }
      const clean = combined.trim();
      if (clean) {
        latestTranscriptRef.current = clean;
        onInterim?.(clean);
        if (isFinal) {
          onTranscript(clean);
          latestTranscriptRef.current = '';
          try {
            rec.stop();
          } catch {
            // ignore
          }
        }
      }
    };

    rec.onerror = () => {
      setListening(false);
      onListeningChange?.(false);
    };

    rec.onend = () => {
      setListening(false);
      onListeningChange?.(false);
      if (latestTranscriptRef.current) {
        onTranscript(latestTranscriptRef.current);
        latestTranscriptRef.current = '';
      }
    };

    recognitionRef.current = rec;
    try {
      rec.start();
      setListening(true);
      onListeningChange?.(true);
    } catch {
      setListening(false);
      onListeningChange?.(false);
    }
  };

  return (
    <button
      type="button"
      onClick={toggleVoice}
      aria-label={
        listening
          ? lang === 'hi'
            ? 'वॉइस खोज रोकें'
            : 'Stop voice search'
          : lang === 'hi'
          ? 'वॉइस से खोजें'
          : 'Search by voice'
      }
      title={lang === 'hi' ? 'बोलकर खोजें' : 'Voice search'}
      className={`h-[32px] rounded-full inline-flex items-center gap-1.5 transition-all cursor-pointer shrink-0 select-none ${
        listening
          ? 'px-3 bg-[#2563EB] text-white shadow-[0_0_0_4px_rgba(37,99,235,0.22)] animate-pulse'
          : 'w-[32px] justify-center bg-[#EFF4FF] dark:bg-[#201E29] text-[#2563EB] dark:text-[#D4D2DF] hover:bg-blue-100 dark:hover:bg-[#2A2736] border border-blue-200/70 dark:border-[#2E2B3A]'
      } ${className}`}
    >
      <Mic className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      {listening && (
        <span className="inline-flex items-center gap-0.5 h-3" aria-hidden="true">
          <span className="w-0.5 h-2 bg-white rounded-full animate-pulse" />
          <span className="w-0.5 h-3 bg-white rounded-full animate-pulse [animation-delay:120ms]" />
          <span className="w-0.5 h-1.5 bg-white rounded-full animate-pulse [animation-delay:240ms]" />
          <span className="w-0.5 h-2.5 bg-white rounded-full animate-pulse [animation-delay:360ms]" />
        </span>
      )}
    </button>
  );
};

export default VoicePill;
