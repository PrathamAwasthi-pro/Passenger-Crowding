import { useCallback, useEffect, useRef, useState } from 'react';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionResultListLike {
  length: number;
  [index: number]: SpeechRecognitionResultLike;
}

interface SpeechRecognitionEventLike extends Event {
  resultIndex: number;
  results: SpeechRecognitionResultListLike;
}

interface SpeechRecognitionErrorEventLike extends Event {
  error: string;
  message?: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

function mapRecognitionError(code: string): string {
  switch (code) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Microphone permission denied. Allow mic access or type a station/airport name below.';
    case 'no-speech':
      return 'No speech detected. Tap the mic and speak a station or airport name clearly.';
    case 'audio-capture':
      return 'No microphone was found on this device. You can type a name instead.';
    case 'network':
      return 'Speech service needs an internet connection right now. Try typing instead.';
    case 'aborted':
      return '';
    default:
      return 'Could not recognize speech. Please try again or type a station/airport name.';
  }
}

export interface UseSpeechRecognitionResult {
  supported: boolean;
  listening: boolean;
  interimTranscript: string;
  finalTranscript: string;
  error: string | null;
  start: (langBcp47?: string) => void;
  stop: () => void;
  reset: () => void;
}

export function useSpeechRecognition(defaultLang = 'en-IN'): UseSpeechRecognitionResult {
  const ctor = getSpeechRecognitionCtor();
  const supported = Boolean(ctor);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  const [listening, setListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [finalTranscript, setFinalTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);

  const stop = useCallback(() => {
    const rec = recognitionRef.current;
    if (!rec) return;
    try {
      rec.stop();
    } catch {
      // ignore if already stopped
    }
  }, []);

  const reset = useCallback(() => {
    setInterimTranscript('');
    setFinalTranscript('');
    setError(null);
  }, []);

  const start = useCallback(
    (langBcp47?: string) => {
      const Ctor = getSpeechRecognitionCtor();
      if (!Ctor) {
        setError('Voice recognition is not supported in this browser. Try Chrome or Edge, or type below.');
        return;
      }

      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore
        }
        recognitionRef.current = null;
      }

      setInterimTranscript('');
      setFinalTranscript('');
      setError(null);

      try {
        const rec = new Ctor();
        rec.lang = langBcp47 || defaultLang || 'en-IN';
        rec.continuous = false;
        rec.interimResults = true;
        rec.maxAlternatives = 3;

        rec.onstart = () => {
          setListening(true);
        };

        rec.onresult = (event: SpeechRecognitionEventLike) => {
          let interim = '';
          let finalText = '';
          for (let i = event.resultIndex; i < event.results.length; i += 1) {
            const result = event.results[i];
            const text = result[0]?.transcript || '';
            if (result.isFinal) {
              finalText += text;
            } else {
              interim += text;
            }
          }
          if (interim) setInterimTranscript(interim.trim());
          if (finalText) {
            setFinalTranscript(finalText.trim());
            setInterimTranscript('');
          }
        };

        rec.onerror = (event: SpeechRecognitionErrorEventLike) => {
          const msg = mapRecognitionError(event.error);
          if (msg) setError(msg);
          setListening(false);
        };

        rec.onend = () => {
          setListening(false);
          recognitionRef.current = null;
        };

        recognitionRef.current = rec;
        rec.start();
      } catch {
        setListening(false);
        setError('Unable to start microphone. Please allow mic permissions or type below.');
      }
    },
    [defaultLang]
  );

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore
        }
        recognitionRef.current = null;
      }
    };
  }, []);

  return {
    supported,
    listening,
    interimTranscript,
    finalTranscript,
    error,
    start,
    stop,
    reset
  };
}
