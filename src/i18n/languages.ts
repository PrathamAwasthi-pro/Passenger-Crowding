export interface AppLanguage {
  code: string;
  name: string;
  nativeName: string;
  group: 'india' | 'world';
  dir: 'ltr' | 'rtl';
  bcp47: string;
}

export const APP_LANGUAGES: AppLanguage[] = [
  // Primary + All Major Indian Languages
  { code: 'en', name: 'English', nativeName: 'English', group: 'india', dir: 'ltr', bcp47: 'en-IN' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', group: 'india', dir: 'ltr', bcp47: 'hi-IN' },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা', group: 'india', dir: 'ltr', bcp47: 'bn-IN' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', group: 'india', dir: 'ltr', bcp47: 'te-IN' },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी', group: 'india', dir: 'ltr', bcp47: 'mr-IN' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', group: 'india', dir: 'ltr', bcp47: 'ta-IN' },
  { code: 'ur', name: 'Urdu', nativeName: 'اردو', group: 'india', dir: 'rtl', bcp47: 'ur-IN' },
  { code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી', group: 'india', dir: 'ltr', bcp47: 'gu-IN' },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ', group: 'india', dir: 'ltr', bcp47: 'kn-IN' },
  { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം', group: 'india', dir: 'ltr', bcp47: 'ml-IN' },
  { code: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', group: 'india', dir: 'ltr', bcp47: 'pa-IN' },
  { code: 'or', name: 'Odia', nativeName: 'ଓଡ଼ିଆ', group: 'india', dir: 'ltr', bcp47: 'or-IN' },
  { code: 'as', name: 'Assamese', nativeName: 'অসমীয়া', group: 'india', dir: 'ltr', bcp47: 'as-IN' },

  // Major World Languages
  { code: 'es', name: 'Spanish', nativeName: 'Español', group: 'world', dir: 'ltr', bcp47: 'es-ES' },
  { code: 'fr', name: 'French', nativeName: 'Français', group: 'world', dir: 'ltr', bcp47: 'fr-FR' },
  { code: 'de', name: 'German', nativeName: 'Deutsch', group: 'world', dir: 'ltr', bcp47: 'de-DE' },
  { code: 'pt', name: 'Portuguese', nativeName: 'Português', group: 'world', dir: 'ltr', bcp47: 'pt-BR' },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية', group: 'world', dir: 'rtl', bcp47: 'ar-SA' },
  { code: 'ru', name: 'Russian', nativeName: 'Русский', group: 'world', dir: 'ltr', bcp47: 'ru-RU' },
  { code: 'zh', name: 'Chinese', nativeName: '中文', group: 'world', dir: 'ltr', bcp47: 'zh-CN' },
  { code: 'ja', name: 'Japanese', nativeName: '日本語', group: 'world', dir: 'ltr', bcp47: 'ja-JP' },
  { code: 'ko', name: 'Korean', nativeName: '한국어', group: 'world', dir: 'ltr', bcp47: 'ko-KR' },
  { code: 'it', name: 'Italian', nativeName: 'Italiano', group: 'world', dir: 'ltr', bcp47: 'it-IT' },
  { code: 'id', name: 'Indonesian', nativeName: 'Bahasa Indonesia', group: 'world', dir: 'ltr', bcp47: 'id-ID' },
  { code: 'th', name: 'Thai', nativeName: 'ไทย', group: 'world', dir: 'ltr', bcp47: 'th-TH' },
  { code: 'vi', name: 'Vietnamese', nativeName: 'Tiếng Việt', group: 'world', dir: 'ltr', bcp47: 'vi-VN' }
];

export function getLanguageMeta(code: string): AppLanguage {
  return APP_LANGUAGES.find(l => l.code === code) || APP_LANGUAGES[0];
}
