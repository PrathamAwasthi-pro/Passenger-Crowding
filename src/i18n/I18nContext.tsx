import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getLanguageMeta, type AppLanguage } from './languages';
import { translate, type TranslationKey } from './translations';

interface I18nContextValue {
  lang: string;
  langMeta: AppLanguage;
  setLang: (code: string) => void;
  t: (key: TranslationKey) => string;
  speak: (text: string) => void;
  speaking: boolean;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<string>(() => {
    try {
      return localStorage.getItem('tp_lang') || 'en';
    } catch {
      return 'en';
    }
  });
  const [speaking, setSpeaking] = useState(false);

  const langMeta = getLanguageMeta(lang);

  useEffect(() => {
    document.documentElement.lang = langMeta.code;
    document.documentElement.dir = langMeta.dir;
    try {
      localStorage.setItem('tp_lang', langMeta.code);
    } catch {
      // ignore storage issues
    }
  }, [langMeta]);

  const setLang = useCallback((code: string) => {
    setLangState(getLanguageMeta(code).code);
  }, []);

  const t = useCallback((key: TranslationKey) => translate(langMeta.code, key), [langMeta.code]);

  const speak = useCallback(
    (text: string) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      try {
        window.speechSynthesis.cancel();
        const utt = new SpeechSynthesisUtterance(text);
        utt.lang = langMeta.bcp47;
        utt.rate = 0.98;
        utt.onstart = () => setSpeaking(true);
        utt.onend = () => setSpeaking(false);
        utt.onerror = () => setSpeaking(false);
        window.speechSynthesis.speak(utt);
      } catch {
        setSpeaking(false);
      }
    },
    [langMeta.bcp47]
  );

  return (
    <I18nContext.Provider value={{ lang: langMeta.code, langMeta, setLang, t, speak, speaking }}>
      {children}
    </I18nContext.Provider>
  );
};

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used within I18nProvider');
  return ctx;
}
