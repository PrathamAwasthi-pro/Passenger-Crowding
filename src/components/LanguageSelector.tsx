import React from 'react';
import { Languages, Volume2 } from 'lucide-react';
import { APP_LANGUAGES } from '../i18n/languages';
import { useI18n } from '../i18n/I18nContext';

interface LanguageSelectorProps {
  onSpeak?: () => void;
}

export const LanguageSelector: React.FC<LanguageSelectorProps> = ({ onSpeak }) => {
  const { lang, setLang, t, speaking } = useI18n();
  const indianLangs = APP_LANGUAGES.filter(l => l.group === 'india');
  const worldLangs = APP_LANGUAGES.filter(l => l.group === 'world');

  return (
    <div className="flex items-center gap-1.5 shrink-0">
      <div className="relative flex items-center">
        <Languages className="w-3.5 h-3.5 text-pink-600 dark:text-pink-400 pointer-events-none absolute left-2" />
        <label htmlFor="app-lang-select" className="sr-only">
          Select language
        </label>
        <select
          id="app-lang-select"
          value={lang}
          onChange={e => setLang(e.target.value)}
          className="pl-7 pr-2 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-medium text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 max-w-[116px] sm:max-w-[138px]"
        >
          <optgroup label="India Languages">
            {indianLangs.map(l => (
              <option key={l.code} value={l.code}>
                {l.nativeName} ({l.name})
              </option>
            ))}
          </optgroup>
          <optgroup label="World Languages">
            {worldLangs.map(l => (
              <option key={l.code} value={l.code}>
                {l.nativeName} ({l.name})
              </option>
            ))}
          </optgroup>
        </select>
      </div>

      {onSpeak && (
        <button
          type="button"
          onClick={onSpeak}
          aria-label={t('speakUpdate')}
          title={t('speakUpdate')}
          className={`p-2 rounded-lg border transition-colors shrink-0 ${
            speaking
              ? 'bg-pink-600 border-pink-600 text-white'
              : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-pink-400'
          }`}
        >
          <Volume2 className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};
