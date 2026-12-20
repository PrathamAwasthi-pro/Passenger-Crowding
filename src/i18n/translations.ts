export type TranslationKey =
  | 'metro'
  | 'trains'
  | 'airports'
  | 'buses'
  | 'international'
  | 'indiaHub'
  | 'intlScreen'
  | 'crowdSettings'
  | 'auto10s'
  | 'paused'
  | 'tools'
  | 'search'
  | 'compare'
  | 'routeFinder'
  | 'exportShare'
  | 'favorites'
  | 'alerts'
  | 'quiet'
  | 'busy'
  | 'packed'
  | 'weather'
  | 'forecast24h'
  | 'bestTime'
  | 'peakHour'
  | 'checkIn'
  | 'reportNow'
  | 'speakUpdate'
  | 'installApp'
  | 'installIosTitle'
  | 'installIosSteps'
  | 'offlineBanner'
  | 'close'
  | 'peopleAt'
  | 'cityTotal'
  | 'leastCrowded'
  | 'fastestSecurity'
  | 'nextDeparture'
  | 'planesNearby'
  | 'of'
  | 'full'
  | 'copyReport'
  | 'downloadCsv'
  | 'copied'
  | 'fastestRoute'
  | 'quietestRoute'
  | 'pinCurrent'
  | 'pinned'
  | 'enableNotifications';

export type Dictionary = Record<TranslationKey, string>;

const EN: Dictionary = {
  metro: 'Metro',
  trains: 'Trains',
  airports: 'Airports',
  buses: 'Buses',
  international: 'International',
  indiaHub: 'India Transit Hub',
  intlScreen: 'International Screen',
  crowdSettings: 'Crowd Settings',
  auto10s: 'Auto 10s',
  paused: 'Paused',
  tools: 'Search & Tools',
  search: 'Global Search',
  compare: 'Compare',
  routeFinder: 'Route Finder',
  exportShare: 'Export & Share',
  favorites: 'Saved Favorites',
  alerts: 'Crowd Alerts',
  quiet: 'Quiet',
  busy: 'Busy',
  packed: 'Packed',
  weather: 'Live Weather & Delay Impact',
  forecast24h: 'Best Time to Travel (24h)',
  bestTime: 'Quietest window',
  peakHour: 'Peak rush',
  checkIn: 'Live Rider Check-In',
  reportNow: 'Send Report',
  speakUpdate: 'Speak Update',
  installApp: 'Install App',
  installIosTitle: 'Install on iPhone / iPad',
  installIosSteps: 'Tap the Share button in Safari, scroll down, and select "Add to Home Screen".',
  offlineBanner: 'Offline mode — showing cached transit data.',
  close: 'Close',
  peopleAt: 'People at',
  cityTotal: 'City Travel Total (All 3)',
  leastCrowded: 'Least Crowded Spot',
  fastestSecurity: 'Fastest Security Lane',
  nextDeparture: 'Next Departure',
  planesNearby: 'Planes Flying Nearby',
  of: 'of',
  full: 'full',
  copyReport: 'Copy Summary',
  downloadCsv: 'Download CSV',
  copied: 'Copied!',
  fastestRoute: 'Fastest Route',
  quietestRoute: 'Least-Crowded Route',
  pinCurrent: 'Pin Favorite',
  pinned: 'Pinned',
  enableNotifications: 'Alerts ON'
};

const PARTIAL_TRANSLATIONS: Record<string, Partial<Dictionary>> = {
  hi: {
    metro: 'मेट्रो', trains: 'ट्रेनें', airports: 'हवाई अड्डे', buses: 'बसें', international: 'अंतर्राष्ट्रीय',
    indiaHub: 'भारत ट्रांज़िट हब', intlScreen: 'अंतर्राष्ट्रीय स्क्रीन', crowdSettings: 'भीड़ सेटिंग्स',
    auto10s: 'ऑटो 10s', paused: 'रुका हुआ', tools: 'खोज और टूल्स', search: 'खोजें', compare: 'तुलना',
    routeFinder: 'रूट खोजें', exportShare: 'रिपोर्ट / शेयर', favorites: 'पसंदीदा', alerts: 'भीड़ अलर्ट',
    quiet: 'शांत', busy: 'व्यस्त', packed: 'अधिक भीड़', weather: 'मौसम और देरी प्रभाव',
    forecast24h: 'यात्रा का सबसे अच्छा समय (24 घंटे)', bestTime: 'सबसे शांत समय', peakHour: 'पीक समय',
    checkIn: 'यात्री भीड़ रिपोर्ट', reportNow: 'रिपोर्ट भेजें', speakUpdate: 'बोलकर सुनें',
    installApp: 'ऐप इंस्टॉल करें', close: 'बंद करें', peopleAt: 'लोग यहाँ:', cityTotal: 'शहर कुल यात्री (तीनों)',
    leastCrowded: 'सबसे कम भीड़', fastestSecurity: 'सबसे तेज़ सुरक्षा लाइन', nextDeparture: 'अगला प्रस्थान',
    planesNearby: 'नज़दीकी विमान', of: 'में से', full: 'भरा', copyReport: 'सारांश कॉपी करें',
    downloadCsv: 'CSV डाउनलोड', copied: 'कॉपी हुआ!', fastestRoute: 'सबसे तेज़ रास्ता', quietestRoute: 'सबसे कम भीड़ वाला रास्ता',
    pinCurrent: 'पिन करें', pinned: 'पिन किया गया', offlineBanner: 'ऑफ़लाइन मोड — सहेजा गया डेटा दिखाया जा रहा है।'
  },
  bn: {
    metro: 'মেট্রো', trains: 'ট্রেন', airports: 'বিমানবন্দর', buses: 'বাস', international: 'আন্তর্জাতিক',
    indiaHub: 'ভারত ট্রানজিট হাব', intlScreen: 'আন্তর্জাতিক স্ক্রিন', crowdSettings: 'ভিড় সেটিংস',
    tools: 'খুঁজুন ও টুলস', search: 'অনুসন্ধান', compare: 'তুলনা', routeFinder: 'রুট খুঁজুন',
    exportShare: 'এক্সপোর্ট ও শেয়ার', favorites: 'সংরক্ষিত', alerts: 'ভিড় অ্যালার্ট', quiet: 'শান্ত',
    busy: 'ব্যস্ত', packed: 'অত্যধিক ভিড়', weather: 'আবহাওয়া ও বিলম্ব', forecast24h: 'ভ্রমণের সেরা সময় (২৪ ঘণ্টা)',
    bestTime: 'সবচেয়ে শান্ত সময়', peakHour: 'পিক সময়', checkIn: 'যাত্রী রিপোর্ট', speakUpdate: 'শুনে নিন',
    installApp: 'অ্যাপ ইনস্টল', close: 'বন্ধ', peopleAt: 'যাত্রী:', leastCrowded: 'কম ভিড়ের জায়গা',
    copyReport: 'সারাংশ কপি', downloadCsv: 'CSV ডাউনলোড', fastestRoute: 'দ্রুততম রুট', quietestRoute: 'কম ভিড়ের রুট'
  },
  te: {
    metro: 'మెట్రో', trains: 'రైళ్లు', airports: 'విమానాశ్రయాలు', buses: 'బస్సులు', international: 'అంతర్జాతీయ',
    indiaHub: 'భారత్ ట్రాన్సిట్ హబ్', crowdSettings: 'రద్దీ సెట్టింగ్స్', tools: 'శోధన & టూల్స్',
    search: 'శోధించండి', compare: 'పోల్చండి', routeFinder: 'రూట్ ఫైండర్', exportShare: 'ఎగుమతి & షేర్',
    favorites: 'ఇష్టమైనవి', alerts: 'రద్దీ అలర్ట్స్', quiet: 'ప్రశాంతం', busy: 'రద్దీగా ఉంది', packed: 'చాలా రద్దీ',
    weather: 'వాతావరణం & ఆలస్యం', forecast24h: 'ప్రయాణానికి ఉత్తమ సమయం (24గం)', bestTime: 'తక్కువ రద్దీ సమయం',
    checkIn: 'ప్రయాణీకుల రిపోర్ట్', speakUpdate: 'వినండి', installApp: 'యాప్ ఇన్‌స్టాల్', close: 'మూసివేయి'
  },
  mr: {
    metro: 'मेट्रो', trains: 'रेल्वे', airports: 'विमानतळे', buses: 'बसेस', international: 'आंतरराष्ट्रीय',
    indiaHub: 'भारत ट्रान्झिट हब', crowdSettings: 'गर्दी सेटिंग्ज', tools: 'शोध आणि टूल्स',
    search: 'शोध', compare: 'तुलना', routeFinder: 'मार्ग शोधा', exportShare: 'निर्यात व शेअर',
    favorites: 'आवडते', alerts: 'गर्दी सूचना', quiet: 'शांत', busy: 'गर्दी', packed: 'अतिगर्दी',
    weather: 'हवामान व विलंब', forecast24h: 'प्रवासाची सर्वोत्तम वेळ (24 तास)', bestTime: 'कमी गर्दीची वेळ',
    checkIn: 'प्रवासी नोंदणी', speakUpdate: 'ऐका', installApp: 'अॅप इन्स्टॉल', close: 'बंद'
  },
  ta: {
    metro: 'மெட்ரோ', trains: 'ரயில்கள்', airports: 'விமான நிலையங்கள்', buses: 'பேருந்துகள்', international: 'சர்வதேசம்',
    indiaHub: 'இந்தியா டிரான்சிட் ஹப்', crowdSettings: 'கூட்ட அமைப்புகள்', tools: 'தேடல் & கருவிகள்',
    search: 'தேடு', compare: 'ஒப்பிடு', routeFinder: 'வழி தேடு', exportShare: 'பகிர் / ஏற்றுமதி',
    favorites: 'சேமித்தவை', alerts: 'கூட்ட எச்சரிக்கை', quiet: 'அமைதியானது', busy: 'கூட்டம்', packed: 'மிகவும் நெரிசல்',
    weather: 'வானிலை & தாமதம்', forecast24h: 'பயணிக்க சிறந்த நேரம் (24 மணி)', bestTime: 'குறைந்த கூட்டம்',
    checkIn: 'பயணிகள் பதிவு', speakUpdate: 'ஒலி அறிவிப்பு', installApp: 'ஆப் நிறுவு', close: 'மூடு'
  },
  ur: {
    metro: 'میٹرو', trains: 'ٹرینیں', airports: 'ہوائی اڈے', buses: 'بسیں', international: 'بین الاقوامی',
    indiaHub: 'انڈیا ٹرانزٹ ہب', crowdSettings: 'رش کی ترتیبات', tools: 'تلاش اور ٹولز',
    search: 'تلاش', compare: 'موازنہ', routeFinder: 'راستہ تلاش کریں', exportShare: 'ایکسپورٹ اور شیئر',
    favorites: 'پسندیدہ', alerts: 'رش الرٹس', quiet: 'پرسکون', busy: 'مصروف', packed: 'شدید رش',
    weather: 'موسم اور تاخیر', forecast24h: 'سفر کا بہترین وقت (24 گھنٹے)', bestTime: 'کم رش کا وقت',
    checkIn: 'مسافر رپورٹ', speakUpdate: 'آواز سنیں', installApp: 'ایپ انسٹال کریں', close: 'بند کریں'
  },
  gu: {
    metro: 'મેટ્રો', trains: 'ટ્રેનો', airports: 'એરપોર્ટ', buses: 'બસો', international: 'આંતરરાષ્ટ્રીય',
    indiaHub: 'ભારત ટ્રાન્ઝિટ હબ', crowdSettings: 'ભીડ સેટિંગ્સ', tools: 'શોધ અને ટૂલ્સ',
    search: 'શોધો', compare: 'તુલના', routeFinder: 'રૂટ શોધો', favorites: 'સાચવેલ', alerts: 'ભીડ એલર્ટ',
    quiet: 'શાંત', busy: 'વ્યસ્ત', packed: 'ભારે ભીડ', weather: 'હવામાન અને વિલંબ',
    forecast24h: 'મુસાફરીનો શ્રેષ્ઠ સમય', speakUpdate: 'સાંભળો', installApp: 'એપ ઇન્સ્ટોલ', close: 'બંધ કરો'
  },
  kn: {
    metro: 'ಮೆಟ್ರೋ', trains: 'ರೈಲುಗಳು', airports: 'ವಿಮಾನ ನಿಲ್ದಾಣಗಳು', buses: 'ಬಸ್ಸುಗಳು', international: 'ಅಂತರರಾಷ್ಟ್ರೀಯ',
    crowdSettings: 'ಜನಸಂದಣಿ ಸೆಟ್ಟಿಂಗ್‌ಗಳು', tools: 'ಹುಡುಕಾಟ ಮತ್ತು ಟೂಲ್ಸ್', search: 'ಹುಡುಕಿ', compare: 'ಹೋಲಿಸಿ',
    favorites: 'ಉಳಿಸಿದವು', alerts: 'ಜನಸಂದಣಿ ಎಚ್ಚರಿಕೆ', quiet: 'ಶಾಂತ', busy: 'ಜನಸಂದಣಿ', packed: 'ತುಂಬಾ ಜನಸಂದಣಿ',
    weather: 'ಹವಾಮಾನ ಮತ್ತು ವಿಳಂಬ', forecast24h: 'ಪ್ರಯಾಣಕ್ಕೆ ಉತ್ತಮ ಸಮಯ', speakUpdate: 'ಕೇಳಿ', close: 'ಮುಚ್ಚಿ'
  },
  ml: {
    metro: 'മെട്രോ', trains: 'ട്രെയിനുകൾ', airports: 'വിമാനത്താവളങ്ങൾ', buses: 'ബസുകൾ', international: 'അന്തർദേശീയം',
    crowdSettings: 'തിരക്ക് ക്രമീകരണങ്ങൾ', tools: 'തിരയുക & ടൂളുകൾ', search: 'തിരയുക', compare: 'താരതമ്യം',
    favorites: 'സേവ് ചെയ്തവ', alerts: 'തിരക്ക് അലർട്ട്', quiet: 'ശാന്തം', busy: 'തിരക്ക്', packed: 'വളരെ തിരക്ക്',
    weather: 'കാലാവസ്ഥ & വൈകൽ', forecast24h: 'യാത്രയ്ക്ക് മികച്ച സമയം', speakUpdate: 'കേൾക്കുക', close: 'അടയ്ക്കുക'
  },
  pa: {
    metro: 'ਮੈਟਰੋ', trains: 'ਰੇਲਗੱਡੀਆਂ', airports: 'ਹਵਾਈ ਅੱਡੇ', buses: 'ਬੱਸਾਂ', international: 'ਅੰਤਰਰਾਸ਼ਟਰੀ',
    crowdSettings: 'ਭੀੜ ਸੈਟਿੰਗਾਂ', tools: 'ਖੋਜ ਅਤੇ ਟੂਲ', search: 'ਖੋਜੋ', compare: 'ਤੁਲਨਾ',
    favorites: 'ਸੁਰੱਖਿਅਤ', alerts: 'ਭੀੜ ਚੇਤਾਵਨੀ', quiet: 'ਸ਼ਾਂਤ', busy: 'ਰੁਝੇਵਾਂ', packed: 'ਬਹੁਤ ਭੀੜ',
    weather: 'ਮੌਸਮ ਅਤੇ ਦੇਰੀ', forecast24h: 'ਯਾਤਰਾ ਦਾ ਵਧੀਆ ਸਮਾਂ', speakUpdate: 'ਸੁਣੋ', close: 'ਬੰਦ ਕਰੋ'
  },
  or: {
    metro: 'ମେଟ୍ରୋ', trains: 'ଟ୍ରେନ୍', airports: 'ବିମାନବନ୍ଦର', buses: 'ବସ୍', international: 'ଆନ୍ତର୍ଜାତୀୟ',
    tools: 'ଖୋଜନ୍ତୁ ଓ ଟୁଲ୍ସ', search: 'ଖୋଜନ୍ତୁ', compare: 'ତୁଳନା', favorites: 'ସଂରକ୍ଷିତ',
    quiet: 'ଶାନ୍ତ', busy: 'ଭିଡ଼', packed: 'ଅତ୍ୟଧିକ ଭିଡ଼', weather: 'ପାଗ ଓ ବିଳମ୍ବ', close: 'ବନ୍ଦ'
  },
  as: {
    metro: 'মেট্ৰ’', trains: 'ৰেল', airports: 'বিমানবন্দৰ', buses: 'বাছ', international: 'আন্তৰ্জাতিক',
    tools: 'সন্ধান আৰু সঁজুলি', search: 'সন্ধান', compare: 'তুলনা', favorites: 'সংৰক্ষিত',
    quiet: 'শান্ত', busy: 'ভিৰ', packed: 'অত্যধিক ভিৰ', weather: 'বতৰ আৰু বিলম্ব', close: 'বন্ধ'
  },
  es: {
    metro: 'Metro', trains: 'Trenes', airports: 'Aeropuertos', buses: 'Autobuses', international: 'Internacional',
    indiaHub: 'Centro India', intlScreen: 'Pantalla Internacional', crowdSettings: 'Ajustes de Afluencia',
    tools: 'Buscar y Herramientas', search: 'Búsqueda Global', compare: 'Comparar', routeFinder: 'Buscar Ruta',
    exportShare: 'Exportar y Compartir', favorites: 'Favoritos', alerts: 'Alertas', quiet: 'Tranquilo',
    busy: 'Concurrido', packed: 'Muy lleno', weather: 'Clima y Retrasos', forecast24h: 'Mejor hora para viajar (24h)',
    bestTime: 'Ventana más tranquila', peakHour: 'Hora punta', checkIn: 'Reporte en vivo', speakUpdate: 'Escuchar',
    installApp: 'Instalar App', close: 'Cerrar', copyReport: 'Copiar resumen', downloadCsv: 'Descargar CSV'
  },
  fr: {
    metro: 'Métro', trains: 'Trains', airports: 'Aéroports', buses: 'Bus', international: 'International',
    indiaHub: 'Hub Inde', intlScreen: 'Écran International', crowdSettings: 'Réglages Affluence',
    tools: 'Recherche & Outils', search: 'Recherche', compare: 'Comparer', routeFinder: 'Itinéraire',
    exportShare: 'Exporter & Partager', favorites: 'Favoris', alerts: 'Alertes', quiet: 'Calme',
    busy: 'Animé', packed: 'Bondé', weather: 'Météo & Retards', forecast24h: 'Meilleur moment (24h)',
    bestTime: 'Créneau le plus calme', peakHour: 'Heure de pointe', checkIn: 'Signalement en direct',
    speakUpdate: 'Écouter', installApp: 'Installer', close: 'Fermer', copyReport: 'Copier', downloadCsv: 'CSV'
  },
  de: {
    metro: 'U-Bahn', trains: 'Züge', airports: 'Flughäfen', buses: 'Busse', international: 'International',
    crowdSettings: 'Auslastung', tools: 'Suche & Tools', search: 'Suche', compare: 'Vergleichen',
    routeFinder: 'Route finden', exportShare: 'Export & Teilen', favorites: 'Favoriten', alerts: 'Warnungen',
    quiet: 'Ruhig', busy: 'Belebt', packed: 'Sehr voll', weather: 'Wetter & Verspätung',
    forecast24h: 'Beste Reisezeit (24h)', speakUpdate: 'Vorlesen', installApp: 'App installieren', close: 'Schließen'
  },
  pt: {
    metro: 'Metrô', trains: 'Trens', airports: 'Aeroportos', buses: 'Ônibus', international: 'Internacional',
    crowdSettings: 'Ajustes de Lotação', tools: 'Busca e Ferramentas', search: 'Buscar', compare: 'Comparar',
    routeFinder: 'Rotas', favorites: 'Favoritos', alerts: 'Alertas', quiet: 'Tranquilo', busy: 'Movimentado',
    packed: 'Lotado', weather: 'Clima e Atrasos', forecast24h: 'Melhor horário (24h)', speakUpdate: 'Ouvir',
    installApp: 'Instalar App', close: 'Fechar'
  },
  ar: {
    metro: 'المترو', trains: 'القطارات', airports: 'المطارات', buses: 'الحافلات', international: 'دولي',
    indiaHub: 'مركز الهند', intlScreen: 'الشاشة الدولية', crowdSettings: 'إعدادات الازدحام',
    tools: 'البحث والأدوات', search: 'بحث شامل', compare: 'مقارنة', routeFinder: 'أفضل مسار',
    exportShare: 'تصدير ومشاركة', favorites: 'المفضلة', alerts: 'تنبيهات الازدحام', quiet: 'هادئ',
    busy: 'مزدحم', packed: 'مزدحم جداً', weather: 'الطقس والتأخير', forecast24h: 'أفضل وقت للسفر (24 ساعة)',
    bestTime: 'أهدأ وقت', peakHour: 'وقت الذروة', checkIn: 'بلاغ مباشر', speakUpdate: 'استماع',
    installApp: 'تثبيت التطبيق', close: 'إغلاق'
  },
  ru: {
    metro: 'Метро', trains: 'Поезда', airports: 'Аэропорты', buses: 'Автобусы', international: 'Международный',
    crowdSettings: 'Настройки толпы', tools: 'Поиск и инструменты', search: 'Поиск', compare: 'Сравнить',
    routeFinder: 'Маршрут', favorites: 'Избранное', alerts: 'Оповещения', quiet: 'Свободно', busy: 'Людно',
    packed: 'Тесно', weather: 'Погода и задержки', forecast24h: 'Лучшее время (24ч)', speakUpdate: 'Озвучить',
    installApp: 'Установить', close: 'Закрыть'
  },
  zh: {
    metro: '地铁', trains: '火车', airports: '机场', buses: '公交', international: '国际',
    indiaHub: '印度交通中心', intlScreen: '国际交通视图', crowdSettings: '拥挤设置',
    tools: '搜索与工具', search: '全局搜索', compare: '对比', routeFinder: '路线规划',
    exportShare: '导出与分享', favorites: '收藏', alerts: '拥挤提醒', quiet: '人少',
    busy: '适中', packed: '非常拥挤', weather: '天气与延误影响', forecast24h: '最佳出行时间 (24小时)',
    bestTime: '最空闲时段', peakHour: '高峰时段', checkIn: '乘客实时上报', speakUpdate: '语音播报',
    installApp: '安装应用', close: '关闭'
  },
  ja: {
    metro: '地下鉄', trains: '鉄道', airports: '空港', buses: 'バス', international: '国際',
    indiaHub: 'インド交通ハブ', intlScreen: '国際画面', crowdSettings: '混雑設定',
    tools: '検索とツール', search: '全体検索', compare: '比較', routeFinder: 'ルート検索',
    exportShare: '出力・共有', favorites: 'お気に入り', alerts: '混雑アラート', quiet: '空いている',
    busy: 'やや混雑', packed: '非常に混雑', weather: '天気と遅延影響', forecast24h: 'おすすめの時間帯 (24時間)',
    bestTime: '最も空く時間', peakHour: 'ピーク時間', checkIn: '利用者レポート', speakUpdate: '音声読み上げ',
    installApp: 'アプリを追加', close: '閉じる'
  },
  ko: {
    metro: '지하철', trains: '기차', airports: '공항', buses: '버스', international: '국제',
    crowdSettings: '혼잡도 설정', tools: '검색 및 도구', search: '통합 검색', compare: '비교',
    routeFinder: '경로 찾기', favorites: '즐겨찾기', alerts: '혼잡 알림', quiet: '여유',
    busy: '보통', packed: '매우 혼잡', weather: '날씨 및 지연 영향', forecast24h: '추천 출발 시간 (24시간)',
    speakUpdate: '음성 안내', installApp: '앱 설치', close: '닫기'
  },
  it: {
    metro: 'Metro', trains: 'Treni', airports: 'Aeroporti', buses: 'Bus', international: 'Internazionale',
    crowdSettings: 'Impostazioni Affollamento', tools: 'Cerca e Strumenti', search: 'Cerca', compare: 'Confronta',
    routeFinder: 'Percorso', favorites: 'Preferiti', alerts: 'Avvisi', quiet: 'Tranquillo', busy: 'Affollato',
    packed: 'Pieno', weather: 'Meteo e Ritardi', forecast24h: 'Orario migliore (24h)', speakUpdate: 'Ascolta', close: 'Chiudi'
  },
  id: {
    metro: 'Metro', trains: 'Kereta', airports: 'Bandara', buses: 'Bus', international: 'Internasional',
    crowdSettings: 'Pengaturan Keramaian', tools: 'Cari & Alat', search: 'Cari', compare: 'Bandingkan',
    routeFinder: 'Rute', favorites: 'Favorit', alerts: 'Peringatan', quiet: 'Sepi', busy: 'Ramai',
    packed: 'Sangat Padat', weather: 'Cuaca & Keterlambatan', forecast24h: 'Waktu terbaik (24j)', speakUpdate: 'Dengarkan', close: 'Tutup'
  },
  th: {
    metro: 'รถไฟฟ้า', trains: 'รถไฟ', airports: 'สนามบิน', buses: 'รถบัส', international: 'ระหว่างประเทศ',
    tools: 'ค้นหาและเครื่องมือ', search: 'ค้นหา', compare: 'เปรียบเทียบ', favorites: 'ที่บันทึกไว้',
    quiet: 'โล่ง', busy: 'ปานกลาง', packed: 'หนาแน่นมาก', weather: 'สภาพอากาศและความล่าช้า', close: 'ปิด'
  },
  vi: {
    metro: 'Metro', trains: 'Tàu hỏa', airports: 'Sân bay', buses: 'Xe buýt', international: 'Quốc tế',
    tools: 'Tìm kiếm & Công cụ', search: 'Tìm kiếm', compare: 'So sánh', favorites: 'Đã lưu',
    quiet: 'Thoáng', busy: 'Đông', packed: 'Rất đông', weather: 'Thời tiết & Trễ chuyến', close: 'Đóng'
  }
};

export function translate(langCode: string, key: TranslationKey): string {
  const dict = PARTIAL_TRANSLATIONS[langCode];
  return (dict && dict[key]) || EN[key];
}
