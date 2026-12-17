import React, { useState } from 'react';
import { MessageSquare, RotateCcw, Send, X } from 'lucide-react';
import type { GtfsFeed, HubConfig, HubKey, LiveAircraft } from '../data/transitData';
import {
  computeHubHeadcount,
  computeZoneMetrics,
  formatBytes,
  formatCount,
  getCrossModalHeadcountSummary,
  getGtfsFeedCrowd
} from '../utils/crowdMath';

interface LensChatProps {
  currentHub: HubKey;
  allHubs: Record<HubKey, HubConfig>;
  crowdMultiplier: number;
  delayMinutes: number;
  aircraft: LiveAircraft[] | null;
  gtfsFeeds: GtfsFeed[];
  activeGtfsFeed: GtfsFeed;
}

interface ChatMsg {
  role: 'user' | 'bot';
  text: string;
}

export const LensChat: React.FC<LensChatProps> = ({
  currentHub,
  allHubs,
  crowdMultiplier,
  delayMinutes,
  aircraft,
  gtfsFeeds,
  activeGtfsFeed
}) => {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      role: 'bot',
      text: `Hi! Ask me how many people are at the Airport, Metro, or Trains, which coach has the most space, or about any city's bus and transit routes.`
    }
  ]);

  const answerQuestion = (q: string): string => {
    const s = q.toLowerCase();
    const hub = allHubs[currentHub];
    const summary = getCrossModalHeadcountSummary(allHubs, crowdMultiplier, aircraft);
    const computed = hub.zones.map(z => ({ z, m: computeZoneMetrics(z, crowdMultiplier) }));
    const best = [...computed].sort((a, b) => a.m.pct - b.m.pct)[0];

    if (s.includes('people') || s.includes('count') || s.includes('how many') || s.includes('crowd')) {
      return `Right now — Metro (${allHubs.metro.short}): ${formatCount(summary.metro.people)} of ${formatCount(summary.metro.capacity)} people (${summary.metro.pct}% full). Trains (${allHubs.train.short}): ${formatCount(summary.train.people)} of ${formatCount(summary.train.capacity)} people (${summary.train.pct}% full). Airport (${allHubs.airport.iata}): ${formatCount(summary.airport.people)} of ${formatCount(summary.airport.capacity)} people (${summary.airport.pct}% full)${aircraft ? ` plus ~${formatCount(summary.airport.airbornePax)} in nearby planes` : ''}.`;
    }

    if (s.includes('empty') || s.includes('least') || s.includes('best') || s.includes('coach') || s.includes('seat')) {
      return `The quietest spot at ${hub.name} is ${best.z.name} (${best.z.cabin}) with ${formatCount(best.m.zonePeople)} of ${formatCount(best.m.zoneCapacity)} people (${best.m.pct}% full)${best.m.wait != null ? `, about ${best.m.wait} min wait` : best.m.seats != null ? `, about ${best.m.seats} empty seats` : ''}.`;
    }

    if (s.includes('gtfs') || s.includes('fare') || s.includes('zip') || s.includes('bus')) {
      const cr = getGtfsFeedCrowd(activeGtfsFeed, crowdMultiplier);
      return `${activeGtfsFeed.name} (${cr.city}, ${cr.state}) has ~${formatCount(cr.estPassengers)} people riding (${cr.pct}% full), ${cr.freeSeats} empty seats, and fares around ${activeGtfsFeed.fareRange} (${activeGtfsFeed.entryCount} schedule files, ${formatBytes(activeGtfsFeed.totalBytes)}).`;
    }

    if (s.includes('flight') || s.includes('airport') || s.includes('plane')) {
      if (!aircraft) {
        return `${allHubs.airport.iata} Airport terminal currently has ${formatCount(summary.airport.people)} of ${formatCount(summary.airport.capacity)} people (${summary.airport.pct}% full). Click the Airports tab to see planes flying nearby.`;
      }
      return `${aircraft.length} planes tracked near ${allHubs.airport.iata} carrying ~${formatCount(summary.airport.airbornePax)} people, plus ${formatCount(summary.airport.people)} people inside the terminal.`;
    }

    const head = computeHubHeadcount(hub, crowdMultiplier);
    return `${hub.name} currently has ${formatCount(head.people)} of ${formatCount(head.capacity)} people (${head.pct}% full)${delayMinutes ? `, with +${delayMinutes} min delay` : ''}. Best spot: ${best.z.name} (${formatCount(best.m.zonePeople)} people, ${best.m.pct}% full).`;
  };

  const send = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const reply = answerQuestion(trimmed);
    setMessages(prev => [...prev, { role: 'user', text: trimmed }, { role: 'bot', text: reply }]);
    setInput('');
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        aria-label={open ? 'Close Lens AI assistant' : 'Open Lens station assistant'}
        className="fixed z-50 right-4 bottom-20 md:bottom-6 w-12 h-12 rounded-2xl bg-pink-600 hover:bg-pink-700 text-white shadow-lg flex items-center justify-center transition-transform hover:scale-105"
      >
        {open ? <X className="w-5 h-5" /> : <MessageSquare className="w-5 h-5" />}
      </button>

      {open && (
        <section
          role="dialog"
          aria-label="Lens Station AI Assistant"
          className="fixed z-50 inset-x-3 bottom-36 md:inset-x-auto md:right-6 md:bottom-20 md:w-96 h-[65vh] md:h-[460px] rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl flex flex-col p-4"
        >
          <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src="/assets/aistudio/Screenshot_2026-12-17_7.43.23_PM_49217b90.png"
                alt="PassengerLens logo"
                className="w-7 h-7 rounded-lg object-cover shrink-0"
              />
              <div className="min-w-0">
                <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">Lens · Station &amp; GTFS Assistant</h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  Context: {allHubs[currentHub].name}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  setMessages([
                    {
                      role: 'bot',
                      text: `Chat cleared. Ask me about people counts at ${allHubs[currentHub].name}, Airport, Metro, Trains, or GTFS feeds.`
                    }
                  ])
                }
                className="p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
                aria-label="Reset chat"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
                aria-label="Close chat"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto py-3 space-y-2.5 pr-1">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[85%] text-xs px-3 py-2 rounded-2xl leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-pink-600 text-white rounded-br-sm'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 rounded-bl-sm'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
          </div>

          <div className="py-2 border-t border-slate-200 dark:border-slate-800 flex gap-1.5 overflow-x-auto no-scrollbar">
            {[
              'People count in airport, metro & trains?',
              'Emptiest coach?',
              'Active GTFS crowding?'
            ].map(prompt => (
              <button
                key={prompt}
                type="button"
                onClick={() => send(prompt)}
                className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[11px] whitespace-nowrap border border-slate-200 dark:border-slate-700"
              >
                {prompt}
              </button>
            ))}
          </div>

          <form
            onSubmit={e => {
              e.preventDefault();
              send(input);
            }}
            className="mt-1 flex gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder="Ask about people counts, coaches, GTFS…"
              className="flex-1 min-w-0 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100"
            />
            <button
              type="submit"
              className="bg-pink-600 hover:bg-pink-700 text-white px-3 py-2 rounded-xl"
              aria-label="Send message"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </section>
      )}
    </>
  );
};
