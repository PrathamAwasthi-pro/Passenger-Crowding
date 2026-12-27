import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Mic, MicOff, Navigation, Search, Volume2, X } from 'lucide-react';
import type { GtfsFeed } from '../data/transitData';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import {
  type VoiceMatchTarget,
  matchSpokenTranscript,
  shouldAutoJump
} from '../utils/voiceSearch';
import { useI18n } from '../i18n/I18nContext';

interface VoiceJumpModalProps {
  open: boolean;
  gtfsFeeds: GtfsFeed[];
  crowdMultiplier: number;
  tickPhase: number;
  speakOnJump: boolean;
  onToggleSpeakOnJump: () => void;
  onClose: () => void;
  onJumpToMatch: (target: VoiceMatchTarget, fromSpeech: boolean) => void;
}

const EXAMPLE_PHRASES = [
  'Delhi Airport',
  'Rajiv Chowk',
  'Mumbai Central',
  'Kempegowda Airport',
  'Howrah Station',
  'Dadar'
];

export const VoiceJumpModal: React.FC<VoiceJumpModalProps> = ({
  open,
  gtfsFeeds,
  crowdMultiplier,
  tickPhase,
  speakOnJump,
  onToggleSpeakOnJump,
  onClose,
  onJumpToMatch
}) => {
  const { langMeta } = useI18n();
  const {
    supported,
    listening,
    interimTranscript,
    finalTranscript,
    error,
    start,
    stop,
    reset
  } = useSpeechRecognition(langMeta.bcp47);

  const [manualQuery, setManualQuery] = useState('');
  const [noMatchTranscript, setNoMatchTranscript] = useState<string | null>(null);
  const autoJumpedForRef = useRef<string>('');
  const prevOpenRef = useRef(false);

  // Start listening cleanly when modal opens, stop when closed
  useEffect(() => {
    if (open && !prevOpenRef.current) {
      setManualQuery('');
      setNoMatchTranscript(null);
      autoJumpedForRef.current = '';
      reset();
      if (supported) {
        start(langMeta.bcp47);
      }
    } else if (!open && prevOpenRef.current) {
      stop();
    }
    prevOpenRef.current = open;
  }, [open, supported, langMeta.bcp47, start, stop, reset]);

  const activeQuery = (manualQuery || finalTranscript || interimTranscript).trim();

  const matches = useMemo(
    () => (activeQuery ? matchSpokenTranscript(activeQuery, gtfsFeeds, crowdMultiplier, tickPhase, 6) : []),
    [activeQuery, gtfsFeeds, crowdMultiplier, tickPhase]
  );

  // Auto-jump immediately when final speech transcript resolves cleanly to one clear hub
  useEffect(() => {
    if (!open || !finalTranscript || manualQuery.trim()) return;
    if (autoJumpedForRef.current === finalTranscript) return;
    autoJumpedForRef.current = finalTranscript;

    const results = matchSpokenTranscript(finalTranscript, gtfsFeeds, crowdMultiplier, tickPhase, 6);
    if (results.length === 0) {
      setNoMatchTranscript(finalTranscript);
      return;
    }
    setNoMatchTranscript(null);
    if (shouldAutoJump(results)) {
      stop();
      onJumpToMatch(results[0], true);
      onClose();
    }
  }, [open, finalTranscript, manualQuery, gtfsFeeds, crowdMultiplier, tickPhase, stop, onJumpToMatch, onClose]);

  if (!open) return null;

  const handleMicToggle = () => {
    setManualQuery('');
    setNoMatchTranscript(null);
    autoJumpedForRef.current = '';
    if (listening) {
      stop();
    } else {
      start(langMeta.bcp47);
    }
  };

  const handleExampleClick = (phrase: string) => {
    stop();
    setManualQuery(phrase);
    setNoMatchTranscript(null);
    const results = matchSpokenTranscript(phrase, gtfsFeeds, crowdMultiplier, tickPhase, 6);
    if (results.length > 0 && shouldAutoJump(results)) {
      onJumpToMatch(results[0], false);
      onClose();
    }
  };

  const crowdColor = (pct: number) =>
    pct >= 78
      ? 'text-rose-600 dark:text-rose-400'
      : pct >= 55
      ? 'text-amber-600 dark:text-amber-400'
      : 'text-emerald-600 dark:text-emerald-400';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Voice jump to station or airport"
      onClick={() => {
        stop();
        onClose();
      }}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 px-5 py-3.5">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Voice Jump
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Speak a station, airport, or metro line · Listening in {langMeta.name} ({langMeta.bcp47})
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              stop();
              onClose();
            }}
            aria-label="Close voice jump"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="flex flex-col items-center text-center gap-3 py-2">
            <button
              type="button"
              onClick={handleMicToggle}
              disabled={!supported}
              aria-label={listening ? 'Stop listening' : 'Start listening'}
              className={`w-16 h-16 rounded-full flex items-center justify-center transition-all focus:outline-none ${
                listening
                  ? 'bg-pink-600 text-white ring-8 ring-pink-500/20 animate-pulse'
                  : supported
                  ? 'bg-pink-600 hover:bg-pink-700 text-white shadow-md'
                  : 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
              }`}
            >
              {supported ? <Mic className="w-7 h-7" /> : <MicOff className="w-7 h-7" />}
            </button>

            <div className="min-h-[2.75rem] flex flex-col justify-center">
              {listening ? (
                <>
                  <p className="text-xs font-semibold text-pink-600 dark:text-pink-400">
                    Listening… speak a station or airport name
                  </p>
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-200 italic mt-0.5">
                    {interimTranscript || 'e.g., “Delhi Airport” or “Rajiv Chowk”'}
                  </p>
                </>
              ) : finalTranscript && !manualQuery ? (
                <>
                  <p className="text-[11px] uppercase tracking-wide text-slate-500 dark:text-slate-400 font-semibold">
                    Heard
                  </p>
                  <p className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                    “{finalTranscript}”
                  </p>
                </>
              ) : (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {supported
                    ? 'Tap the mic and say a station, airport, or city name.'
                    : 'Speech recognition is unavailable in this browser. Type a name below.'}
                </p>
              )}
            </div>
          </div>

          {error && (
            <p className="rounded-xl border border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-200">
              {error}
            </p>
          )}

          {noMatchTranscript && (
            <p className="rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
              No hub matched “{noMatchTranscript}”. Try saying a city name, IATA code (DEL, BOM, BLR), or station name.
            </p>
          )}

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={manualQuery}
              onChange={e => {
                setManualQuery(e.target.value);
                setNoMatchTranscript(null);
              }}
              placeholder="Or type a station, airport, or IATA code…"
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
            />
          </div>

          {matches.length > 0 ? (
            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Top matches — tap to jump
              </p>
              <ul className="divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800 max-h-56 overflow-y-auto">
                {matches.map(m => (
                  <li key={m.id}>
                    <button
                      type="button"
                      onClick={() => {
                        stop();
                        onJumpToMatch(m, Boolean(finalTranscript && !manualQuery));
                        onClose();
                      }}
                      className="w-full py-2.5 px-1 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                          {m.label}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {m.subtitle} · {m.scope === 'international' ? 'International' : 'India'}
                        </p>
                      </div>
                      <div className="flex items-center gap-2.5 shrink-0">
                        <span className={`font-mono tabular-nums text-xs font-bold ${crowdColor(m.pct)}`}>
                          {m.pct}%
                        </span>
                        <Navigation className="w-3.5 h-3.5 text-pink-600 dark:text-pink-400" />
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Try saying
              </p>
              <div className="flex flex-wrap gap-1.5">
                {EXAMPLE_PHRASES.map(phrase => (
                  <button
                    key={phrase}
                    type="button"
                    onClick={() => handleExampleClick(phrase)}
                    className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-pink-400 text-[11px] font-medium text-slate-700 dark:text-slate-200"
                  >
                    “{phrase}”
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
            <label className="inline-flex items-center gap-2 text-slate-600 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={speakOnJump}
                onChange={onToggleSpeakOnJump}
                className="rounded border-slate-300 dark:border-slate-600 accent-pink-600"
              />
              <Volume2 className="w-3.5 h-3.5 text-pink-600 dark:text-pink-400" />
              <span>Read crowd status aloud after jump</span>
            </label>
          </div>
        </div>
      </div>
    </div>
  );
};
