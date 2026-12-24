import { Language } from '../types';

export interface Translations {
  appName: string;
  appNameEn: string;
  tagline: string;
  bismillah: string;
  nav: {
    home: string;
    read: string;
    audio: string;
    duas: string;
    tasbeeh: string;
    prayers: string;
    qibla: string;
    bookmarks: string;
    search: string;
    settings: string;
    more: string;
  };
  home: {
    welcomeTitle: string;
    welcomeSubtitle: string;
    continueReading: string;
    startReading: string;
    lastReadSurah: string;
    quickAccess: string;
    readQuranDesc: string;
    audioQuranDesc: string;
    duasDesc: string;
    tasbeehDesc: string;
    prayersDesc: string;
    qiblaDesc: string;
    bookmarksDesc: string;
    searchDesc: string;
    nextPrayer: string;
    ayah: string;
    surah: string;
    para: string;
    statsLabel: string;
    surahsCount: string;
    parasCount: string;
    ayahsCount: string;
    offlineReady: string;
    installApp: string;
    installIosTitle: string;
    installIosBody1: string;
    installIosBody2: string;
    close: string;
  };
  read: {
    title: string;
    subtitle: string;
    browseSurahs: string;
    browseParas: string;
    browseRukus: string;
    filterSurah: string;
    backToIndex: string;
    displayOptions: string;
    urduTranslation: string;
    englishTranslation: string;
    wordByWord: string;
    wbwLanguage: string;
    urdu: string;
    english: string;
    arabicSize: string;
    translationSize: string;
    qariSelect: string;
    prevSurah: string;
    nextSurah: string;
    goToAyah: string;
    page: string;
    ruku: string;
    para: string;
    meccan: string;
    medinan: string;
    ayahs: string;
    sajda: string;
    playArabic: string;
    playUrdu: string;
    playEnglish: string;
    stopAudio: string;
    bookmark: string;
    bookmarked: string;
    addNote: string;
    notePlaceholder: string;
    saveNote: string;
    deleteNote: string;
    cancel: string;
    noteSaved: string;
    autoAudioOffHint: string;
    loadingSurah: string;
    loadError: string;
    openInAudioPlayer: string;
    wbwUnavailable: string;
    audioOfflineError: string;
    bundledOffline: string;
    onlineRequired: string;
  };
  audio: {
    title: string;
    subtitle: string;
    selectSurah: string;
    selectQari: string;
    playbackMode: string;
    modeArUr: string;
    modeArEn: string;
    modeArOnly: string;
    modeUrOnly: string;
    modeEnOnly: string;
    speed: string;
    nowPlaying: string;
    phaseArabic: string;
    phaseUrdu: string;
    phaseEnglish: string;
    play: string;
    pause: string;
    resume: string;
    stop: string;
    previous: string;
    next: string;
    ayahOf: string;
    surahComplete: string;
    replaySurah: string;
    downloadSurahOffline: string;
    downloading: string;
    downloadedOffline: string;
    deleteDownload: string;
    bundledOfflineLabel: string;
    offlineAudioHint: string;
    errorLoadingAudio: string;
    retry: string;
    positionSaved: string;
    playlist: string;
    playingFromLocal: string;
    playingFromNetwork: string;
  };
  duas: {
    title: string;
    subtitle: string;
    categories: {
      all: string;
      morning: string;
      evening: string;
      sleep: string;
      wake: string;
      eating: string;
      travel: string;
      masjid: string;
      daily: string;
    };
    reference: string;
    copy: string;
    copied: string;
    repeat: string;
    audioNote: string;
    listenRecitation: string;
    stop: string;
  };
  tasbeeh: {
    title: string;
    subtitle: string;
    selectZikr: string;
    tapToCount: string;
    reset: string;
    resetConfirmTitle: string;
    resetConfirmText: string;
    confirmReset: string;
    cancel: string;
    target: string;
    customTarget: string;
    targetReached: string;
    vibration: string;
    lifetimeTotal: string;
    savedLocally: string;
    on: string;
    off: string;
  };
  prayers: {
    title: string;
    subtitle: string;
    fajr: string;
    sunrise: string;
    dhuhr: string;
    asr: string;
    maghrib: string;
    isha: string;
    nextPrayer: string;
    timeRemaining: string;
    location: string;
    useGPS: string;
    detecting: string;
    gpsError: string;
    selectCity: string;
    calculationMethod: string;
    asrMethod: string;
    hanafi: string;
    shafi: string;
    reminders: string;
    enableReminders: string;
    remindersGranted: string;
    remindersDenied: string;
    remindersUnsupported: string;
    offlineCalculationNote: string;
    methods: Record<string, string>;
  };
  qibla: {
    title: string;
    subtitle: string;
    directionFromNorth: string;
    enableCompass: string;
    compassActive: string;
    compassUnavailable: string;
    manualHint: string;
    alignedWithQibla: string;
    rotateRight: string;
    rotateLeft: string;
    yourLocation: string;
    kaabaDistance: string;
    km: string;
    calibrationHint: string;
    north: string;
    east: string;
    south: string;
    west: string;
  };
  bookmarks: {
    title: string;
    subtitle: string;
    tabBookmarks: string;
    tabNotes: string;
    tabHistory: string;
    emptyBookmarks: string;
    emptyNotes: string;
    emptyHistory: string;
    openAyah: string;
    remove: string;
    clearHistory: string;
    readingProgress: string;
    lastPosition: string;
    savedOnDevice: string;
  };
  search: {
    title: string;
    subtitle: string;
    placeholder: string;
    searchScope: string;
    all: string;
    surahTab: string;
    arabic: string;
    urdu: string;
    english: string;
    loadingIndex: string;
    resultsCount: string;
    noResults: string;
    searchHint: string;
    offlineReadyNote: string;
  };
  settings: {
    title: string;
    subtitle: string;
    appearance: string;
    languageLabel: string;
    themeLabel: string;
    themeLight: string;
    themeDark: string;
    themeAuto: string;
    readerDefaults: string;
    offlineStorage: string;
    offlineStatusTitle: string;
    quranTextStatus: string;
    wbwStatus: string;
    bundledAudioStatus: string;
    downloadedAudioTitle: string;
    noDownloadsYet: string;
    downloadPackTitle: string;
    downloadPackDesc: string;
    manifestTitle: string;
    manifestDesc: string;
    privacyTitle: string;
    privacyDesc: string;
    androidTitle: string;
    androidDesc: string;
    installSection: string;
    installedLabel: string;
    storageUsed: string;
    deleteAllDownloads: string;
    verified: string;
    bundled: string;
  };
  common: {
    offlineBanner: string;
    loading: string;
    error: string;
    retry: string;
    back: string;
    save: string;
    delete: string;
    cancel: string;
  };
}

export const TRANSLATIONS: Record<Language, Translations> = {
  ur: {
    appName: 'نور القرآن',
    appNameEn: 'Noor-ul-Quran',
    tagline: 'مکمل آف لائن قرآن پاک اور اسلامی رفیق',
    bismillah: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ',
    nav: {
      home: 'صفحہ اول',
      read: 'تلاوتِ قرآن',
      audio: 'آڈیو پلیئر',
      duas: 'دعائیں',
      tasbeeh: 'تسبیح',
      prayers: 'اوقاتِ نماز',
      qibla: 'قبلہ رخ',
      bookmarks: 'بک مارکس',
      search: 'تلاش',
      settings: 'ترتیبات',
      more: 'مزید',
    },
    home: {
      welcomeTitle: 'نور القرآن میں خوش آمدید',
      welcomeSubtitle:
        'مکمل قرآن پاک مستند عربی رسم الخط، اردو اور انگریزی ترجمہ، الگ مسلسل آڈیو پلیئر، روزمرہ دعائیں، تسبیح، نماز کے اوقات اور قبلہ رخ کے ساتھ — انٹرنیٹ کے بغیر۔',
      continueReading: 'جہاں سے چھوڑا تھا وہاں سے پڑھیں',
      startReading: 'قرآن پاک پڑھنا شروع کریں',
      lastReadSurah: 'آخری پڑھی گئی سورہ',
      quickAccess: 'اہم سہولیات',
      readQuranDesc: 'مکمل ۱۱۴ سورتیں، ۳۰ پارے اور لفظ بہ لفظ ترجمہ',
      audioQuranDesc: 'مسلسل آیت بہ آیت عربی اور اردو ترجمہ آڈیو',
      duasDesc: 'صبح و شام کے اذکار اور مسنون دعائیں',
      tasbeehDesc: 'ڈیجیٹل تسبیح کاؤنٹر اور ذکر محفوظ کریں',
      prayersDesc: 'مقامی نماز کے درست اوقات اور اگلی نماز',
      qiblaDesc: 'کمپاس اور زاویے کے ساتھ قبلہ کی سمت',
      bookmarksDesc: 'محفوظ آیات، ذاتی نوٹس اور مطالعہ تاریخ',
      searchDesc: 'سورتوں، عربی، اردو اور انگریزی میں آف لائن تلاش',
      nextPrayer: 'اگلی نماز',
      ayah: 'آیت',
      surah: 'سورہ',
      para: 'پارہ',
      statsLabel: 'مستند آف لائن مجموعہ',
      surahsCount: '114 سورتیں',
      parasCount: '30 پارے',
      ayahsCount: '6,236 آیات',
      offlineReady: 'آف لائن دستیاب',
      installApp: 'ایپ انسٹال کریں',
      installIosTitle: 'آئی فون یا آئی پیڈ پر انسٹال کریں',
      installIosBody1: 'سفاری کے ٹول بار میں Share بٹن دبائیں۔',
      installIosBody2: 'نیچے جا کر Add to Home Screen منتخب کریں۔',
      close: 'بند کریں',
    },
    read: {
      title: 'قرآن پاک کی تلاوت',
      subtitle: 'آرام سے پڑھنے کا الگ حصہ — آڈیو خودبخود شروع نہیں ہوگی',
      browseSurahs: 'سورتیں (114)',
      browseParas: 'پارے (30)',
      browseRukus: 'رکوع',
      filterSurah: 'سورہ تلاش کریں...',
      backToIndex: 'فہرست',
      displayOptions: 'مطالعہ ترتیبات',
      urduTranslation: 'اردو ترجمہ',
      englishTranslation: 'انگریزی ترجمہ',
      wordByWord: 'لفظ بہ لفظ ترجمہ',
      wbwLanguage: 'لفظی زبان',
      urdu: 'اردو',
      english: 'انگریزی',
      arabicSize: 'عربی خط کا سائز',
      translationSize: 'ترجمے کا سائز',
      qariSelect: 'قاری منتخب کریں',
      prevSurah: 'پچھلی سورہ',
      nextSurah: 'اگلی سورہ',
      goToAyah: 'آیت نمبر',
      page: 'صفحہ',
      ruku: 'رکوع',
      para: 'پارہ',
      meccan: 'مکی',
      medinan: 'مدنی',
      ayahs: 'آیات',
      sajda: 'سجدہ تلاوت',
      playArabic: 'عربی سنیں',
      playUrdu: 'اردو ترجمہ سنیں',
      playEnglish: 'انگریزی ترجمہ سنیں',
      stopAudio: 'روکیں',
      bookmark: 'محفوظ کریں',
      bookmarked: 'محفوظ ہے',
      addNote: 'نوٹ',
      notePlaceholder: 'اس آیت کے بارے میں اپنا ذاتی نوٹ لکھیں...',
      saveNote: 'محفوظ کریں',
      deleteNote: 'حذف کریں',
      cancel: 'منسوخ',
      noteSaved: 'نوٹ محفوظ ہو گیا',
      autoAudioOffHint: 'تلاوت کے دوران کوئی آڈیو خودبخود نہیں چلے گی۔',
      loadingSurah: 'سورہ لوڈ ہو رہی ہے...',
      loadError: 'سورہ لوڈ کرنے میں مسئلہ پیش آیا۔ براہ کرم دوبارہ کوشش کریں۔',
      openInAudioPlayer: 'آڈیو پلیئر میں کھولیں',
      wbwUnavailable: 'اس آیت کا لفظ بہ لفظ ڈیٹا دستیاب نہیں ہے۔',
      audioOfflineError:
        'یہ آڈیو آف لائن محفوظ نہیں ہے۔ براہ کرم انٹرنیٹ سے ایک بار آڈیو پلیئر میں جا کر ڈاؤن لوڈ کریں۔',
      bundledOffline: 'آف لائن شامل',
      onlineRequired: 'ڈاؤن لوڈ دستیاب',
    },
    audio: {
      title: 'مسلسل قرآن آڈیو پلیئر',
      subtitle: 'مکمل سورہ آیت بہ آیت — عربی تلاوت اور پھر اردو یا انگریزی ترجمہ',
      selectSurah: 'سورہ منتخب کریں',
      selectQari: 'قاری منتخب کریں',
      playbackMode: 'آڈیو موڈ',
      modeArUr: 'عربی + اردو ترجمہ',
      modeArEn: 'عربی + انگریزی ترجمہ',
      modeArOnly: 'صرف عربی',
      modeUrOnly: 'صرف اردو ترجمہ',
      modeEnOnly: 'صرف انگریزی ترجمہ',
      speed: 'رفتار',
      nowPlaying: 'جاری تلاوت',
      phaseArabic: 'عربی تلاوت',
      phaseUrdu: 'اردو ترجمہ',
      phaseEnglish: 'انگریزی ترجمہ',
      play: 'چلائیں',
      pause: 'توقف',
      resume: 'دوبارہ شروع کریں',
      stop: 'مکمل روکیں',
      previous: 'پچھلی آیت',
      next: 'اگلی آیت',
      ayahOf: 'آیت',
      surahComplete: 'منتخب سورہ مکمل ہو گئی',
      replaySurah: 'دوبارہ چلائیں',
      downloadSurahOffline: 'یہ سورہ آف لائن ڈاؤن لوڈ کریں',
      downloading: 'ڈاؤن لوڈ ہو رہا ہے...',
      downloadedOffline: 'آف لائن محفوظ شدہ',
      deleteDownload: 'آڈیو حذف کریں',
      bundledOfflineLabel: 'ایپ میں شامل (آف لائن)',
      offlineAudioHint:
        'سورہ الفاتحہ، الاخلاص، الفلق اور الناس کی آڈیو ایپ میں پہلے سے شامل ہے۔ باقی سورتیں ایک بار ڈاؤن لوڈ کرنے کے بعد بغیر انٹرنیٹ کے چلیں گی۔',
      errorLoadingAudio: 'آڈیو چلانے میں مسئلہ ہوا۔ اگر آپ آف لائن ہیں تو پہلے یہ سورہ ڈاؤن لوڈ کریں۔',
      retry: 'دوبارہ کوشش کریں',
      positionSaved: 'آپ کی آخری آڈیو پوزیشن محفوظ ہو گئی ہے۔',
      playlist: 'آیات کی فہرست',
      playingFromLocal: 'مقامی آف لائن فائل',
      playingFromNetwork: 'آن لائن آڈیو',
    },
    duas: {
      title: 'روزمرہ دعائیں اور اذکار',
      subtitle: 'قرآن و سنت سے ثابت شدہ مسنون دعائیں اردو اور انگریزی ترجمے کے ساتھ',
      categories: {
        all: 'سب',
        morning: 'صبح کے اذکار',
        evening: 'شام کے اذکار',
        sleep: 'سونے کی دعائیں',
        wake: 'جاگنے کی دعائیں',
        eating: 'کھانے کی دعائیں',
        travel: 'سفر کی دعائیں',
        masjid: 'مسجد کی دعائیں',
        daily: 'روزمرہ دعائیں',
      },
      reference: 'حوالہ',
      copy: 'کاپی کریں',
      copied: 'کاپی ہو گیا',
      repeat: 'تعداد',
      audioNote: 'مستند دعائیہ آڈیو پیکج کے لیے ترتیبات میں اثاثہ جات کی فہرست دیکھیں۔',
      listenRecitation: 'تلفظ سنیں',
      stop: 'روکیں',
    },
    tasbeeh: {
      title: 'ڈیجیٹل تسبیح کاؤنٹر',
      subtitle: 'ذکر الٰہی شمار کریں — تمام ریکارڈ آپ کے آلے میں محفوظ رہے گا',
      selectZikr: 'ذکر منتخب کریں',
      tapToCount: 'شمار کرنے کے لیے دبائیں',
      reset: 'صفر کریں',
      resetConfirmTitle: 'تسبیح دوبارہ صفر کریں؟',
      resetConfirmText: 'کیا آپ موجودہ گنتی کو صفر کرنا چاہتے ہیں؟ آپ کا کل زندگی کا ریکارڈ محفوظ رہے گا۔',
      confirmReset: 'جی ہاں، صفر کریں',
      cancel: 'منسوخ',
      target: 'ہدف',
      customTarget: 'اپنا ہدف لکھیں',
      targetReached: 'ماشاءاللہ! ہدف مکمل ہو گیا',
      vibration: 'وائبریشن',
      lifetimeTotal: 'کل گنتی',
      savedLocally: 'مقامی طور پر محفوظ',
      on: 'چالو',
      off: 'بند',
    },
    prayers: {
      title: 'اوقاتِ نماز',
      subtitle: 'بغیر انٹرنیٹ کے فلکیاتی حساب سے درست نماز کے اوقات',
      fajr: 'فجر',
      sunrise: 'طلوع آفتاب',
      dhuhr: 'ظہر',
      asr: 'عصر',
      maghrib: 'مغرب',
      isha: 'عشاء',
      nextPrayer: 'اگلی نماز',
      timeRemaining: 'باقی وقت',
      location: 'مقام',
      useGPS: 'خودکار لوکیشن',
      detecting: 'مقام معلوم ہو رہا ہے...',
      gpsError: 'لوکیشن کی اجازت نہیں ملی۔ براہ کرم شہر دستی منتخب کریں۔',
      selectCity: 'شہر منتخب کریں',
      calculationMethod: 'طریقۂ حساب',
      asrMethod: 'عصر کا مسلک',
      hanafi: 'حنفی',
      shafi: 'شافعی / مالکی / حنبلی',
      reminders: 'یاددہانی نوٹیفکیشن',
      enableReminders: 'نماز کی یاددہانی چالو کریں',
      remindersGranted: 'یاددہانی کی اجازت فعال ہے',
      remindersDenied: 'نوٹیفکیشن کی اجازت مسترد کر دی گئی',
      remindersUnsupported: 'یہ براؤزر نوٹیفکیشن سپورٹ نہیں کرتا',
      offlineCalculationNote:
        'مقام اور طریقۂ حساب منتخب ہونے کے بعد نماز کے اوقات مکمل طور پر آف لائن شمار ہوتے ہیں۔',
      methods: {
        Karachi: 'جامعۃ العلوم الاسلامیہ، کراچی',
        MuslimWorldLeague: 'رابطہ عالم اسلامی',
        UmmAlQura: 'ام القریٰ، مکہ مکرمہ',
        NorthAmerica: 'اسلامک سوسائٹی آف نارتھ امریکہ (ISNA)',
        Egyptian: 'مصری جنرل اتھارٹی',
        Dubai: 'دبئی',
        Kuwait: 'کویت',
        Qatar: 'قطر',
        Singapore: 'سنگاپور',
        Turkey: 'ترکی (دیانت)',
      },
    },
    qibla: {
      title: 'قبلہ نما کمپاس',
      subtitle: 'اپنے مقام سے خانہ کعبہ کی درست سمت معلوم کریں',
      directionFromNorth: 'شمال سے زاویہ',
      enableCompass: 'فون کمپاس چالو کریں',
      compassActive: 'کمپاس فعال ہے',
      compassUnavailable: 'اس ڈیوائس پر کمپاس سینسر دستیاب نہیں — دستی سمت دکھائی جا رہی ہے۔',
      manualHint: 'شمال (0°) کی طرف منہ کریں اور نیچے دکھائے گئے زاویے کی طرف مڑ جائیں۔',
      alignedWithQibla: 'آپ کا رخ قبلہ کی طرف ہے',
      rotateRight: 'دائیں طرف گھومیں',
      rotateLeft: 'بائیں طرف گھومیں',
      yourLocation: 'موجودہ شہر',
      kaabaDistance: 'مکہ مکرمہ کا فاصلہ',
      km: 'کلومیٹر',
      calibrationHint: 'درستگی کے لیے فون کو سیدھا رکھیں اور آٹھ (8) کی شکل میں حرکت دے کر کیلیبریٹ کریں۔',
      north: 'شمال',
      east: 'مشرق',
      south: 'جنوب',
      west: 'مغرب',
    },
    bookmarks: {
      title: 'بک مارکس اور مطالعہ',
      subtitle: 'محفوظ آیات، ذاتی نوٹس اور آخری تلاوت کی تفصیل',
      tabBookmarks: 'بک مارکس',
      tabNotes: 'ذاتی نوٹس',
      tabHistory: 'تاریخ',
      emptyBookmarks: 'ابھی کوئی آیت محفوظ نہیں کی گئی۔ تلاوت کے دوران بک مارک بٹن دبائیں۔',
      emptyNotes: 'ابھی کوئی ذاتی نوٹ نہیں ہے۔ کسی بھی آیت پر نوٹ شامل کریں۔',
      emptyHistory: 'مطالعہ تاریخ خالی ہے۔',
      openAyah: 'آیت کھولیں',
      remove: 'ہٹائیں',
      clearHistory: 'تاریخ صاف کریں',
      readingProgress: 'آخری پڑھی گئی پوزیشن',
      lastPosition: 'آخری مقام',
      savedOnDevice: 'یہ تمام معلومات صرف آپ کے آلے میں محفوظ ہیں۔ کسی اکاؤنٹ کی ضرورت نہیں۔',
    },
    search: {
      title: 'آف لائن تلاش',
      subtitle: 'پورے قرآن پاک میں سورتیں، آیات، عربی، اردو اور انگریزی الفاظ تلاش کریں',
      placeholder: 'سورہ کا نام، 2:255، عربی، اردو یا انگریزی لفظ لکھیں...',
      searchScope: 'تلاش کا دائرہ',
      all: 'سب',
      surahTab: 'سورتیں',
      arabic: 'عربی',
      urdu: 'اردو',
      english: 'انگریزی',
      loadingIndex: 'آف لائن قرآن انڈیکس تیار ہو رہا ہے...',
      resultsCount: 'نتائج',
      noResults: 'اس تلاش کے لیے کوئی نتیجہ نہیں ملا۔',
      searchHint: 'مثال: الفاتحہ، 2:255، رحمت، mercy، اللَّهُ',
      offlineReadyNote: 'تلاش 100٪ آف لائن کام کرتی ہے۔',
    },
    settings: {
      title: 'ترتیبات اور آف لائن نظام',
      subtitle: 'زبان، تھیم، آف لائن ڈیٹا اور آڈیو مینجمنٹ',
      appearance: 'ظاہری شکل اور زبان',
      languageLabel: 'ایپ کی زبان',
      themeLabel: 'تھیم موڈ',
      themeLight: 'روشن (Light)',
      themeDark: 'تاریک (Dark)',
      themeAuto: 'خودکار (Auto)',
      readerDefaults: 'تلاوت کی ترجیحات',
      offlineStorage: 'آف لائن ڈیٹا اور آڈیو پیکجز',
      offlineStatusTitle: 'مستند ڈیٹا سیٹس کی حالت',
      quranTextStatus: 'قرآن متن (114 سورتیں / 6,236 آیات / 30 پارے)',
      wbwStatus: 'لفظ بہ لفظ اردو و انگریزی (114 سورتیں)',
      bundledAudioStatus: 'شامل شدہ مقامی آڈیو (سورہ 1، 112، 113، 114)',
      downloadedAudioTitle: 'ڈاؤن لوڈ شدہ سورتوں کی آڈیو',
      noDownloadsYet: 'ابھی کوئی اضافی سورہ ڈاؤن لوڈ نہیں کی گئی۔',
      downloadPackTitle: 'مختصر سورتیں اور مشہور سورتیں ڈاؤن لوڈ کریں',
      downloadPackDesc: 'ان سورتوں کی عربی اور اردو آڈیو ایک بار محفوظ کریں تاکہ بغیر انٹرنیٹ سن سکیں۔',
      manifestTitle: 'ڈیٹا اور آڈیو مینی فیسٹ',
      manifestDesc: 'تمام مستند ذرائع اور اینڈرائیڈ APK پیکجنگ کی مکمل تفصیل دیکھیں۔',
      privacyTitle: 'رازداری اور سیکیورٹی',
      privacyDesc:
        'اس ایپ میں کوئی لاگ ان، اکاؤنٹ یا ذاتی ڈیٹا جمع نہیں کیا جاتا۔ آپ کے تمام بک مارکس، نوٹس، تسبیح اور ترتیبات صرف آپ کے آلے پر محفوظ رہتے ہیں۔',
      androidTitle: 'اینڈرائیڈ ایپ اور ویب PWA',
      androidDesc:
        'یہ ایپ Capacitor کے ساتھ اینڈرائیڈ APK اور قابل انسٹال ویب PWA دونوں کے لیے تیار ہے۔',
      installSection: 'ایپ انسٹال کریں',
      installedLabel: 'ایپ انسٹال ہے',
      storageUsed: 'استعمال شدہ جگہ',
      deleteAllDownloads: 'ڈاؤن لوڈ آڈیو حذف کریں',
      verified: 'مستند',
      bundled: 'آف لائن شامل',
    },
    common: {
      offlineBanner: 'آف لائن موڈ — محفوظ شدہ قرآن اور ڈیٹا استعمال ہو رہا ہے',
      loading: 'لوڈ ہو رہا ہے...',
      error: 'کچھ غلط ہو گیا',
      retry: 'دوبارہ کوشش کریں',
      back: 'واپس',
      save: 'محفوظ کریں',
      delete: 'حذف کریں',
      cancel: 'منسوخ',
    },
  },
  en: {
    appName: 'Noor-ul-Quran',
    appNameEn: 'نور القرآن',
    tagline: 'Complete Offline Quran & Islamic Companion',
    bismillah: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ',
    nav: {
      home: 'Home',
      read: 'Read Quran',
      audio: 'Audio Player',
      duas: 'Duas',
      tasbeeh: 'Tasbeeh',
      prayers: 'Prayers',
      qibla: 'Qibla',
      bookmarks: 'Bookmarks',
      search: 'Search',
      settings: 'Settings',
      more: 'More',
    },
    home: {
      welcomeTitle: 'Welcome to Noor-ul-Quran',
      welcomeSubtitle:
        'Complete Holy Quran with verified Uthmani script, Urdu and English translations, a dedicated continuous audio player, daily Duas, Tasbeeh, Prayer Times, and Qibla compass — fully offline.',
      continueReading: 'Continue Reading',
      startReading: 'Start Reading Quran',
      lastReadSurah: 'Last Read Surah',
      quickAccess: 'Quick Access',
      readQuranDesc: 'All 114 Surahs, 30 Paras, and word-by-word meanings',
      audioQuranDesc: 'Continuous verse-by-verse Arabic and translation audio',
      duasDesc: 'Morning, evening, and daily authentic supplications',
      tasbeehDesc: 'Digital Dhikr counter saved locally on device',
      prayersDesc: 'Accurate offline prayer times and countdown',
      qiblaDesc: 'Compass direction to the Kaaba in degrees',
      bookmarksDesc: 'Favorite Ayahs, personal notes, and history',
      searchDesc: 'Instant offline search across Arabic, Urdu, and English',
      nextPrayer: 'Next Prayer',
      ayah: 'Ayah',
      surah: 'Surah',
      para: 'Para',
      statsLabel: 'Verified Offline Collection',
      surahsCount: '114 Surahs',
      parasCount: '30 Paras',
      ayahsCount: '6,236 Ayahs',
      offlineReady: 'Offline Ready',
      installApp: 'Install App',
      installIosTitle: 'Install on iPhone or iPad',
      installIosBody1: 'Tap the Share button in Safari toolbar.',
      installIosBody2: 'Scroll down and tap Add to Home Screen.',
      close: 'Close',
    },
    read: {
      title: 'Manual Quran Reading',
      subtitle: 'Focused reading space — audio never plays automatically',
      browseSurahs: 'Surahs (114)',
      browseParas: 'Paras (30)',
      browseRukus: 'Rukus',
      filterSurah: 'Filter Surah...',
      backToIndex: 'Surah List',
      displayOptions: 'Display',
      urduTranslation: 'Urdu Translation',
      englishTranslation: 'English Translation',
      wordByWord: 'Word-by-Word',
      wbwLanguage: 'WBW Language',
      urdu: 'Urdu',
      english: 'English',
      arabicSize: 'Arabic Text Size',
      translationSize: 'Translation Size',
      qariSelect: 'Reciter (Qari)',
      prevSurah: 'Previous Surah',
      nextSurah: 'Next Surah',
      goToAyah: 'Go to Ayah',
      page: 'Page',
      ruku: 'Ruku',
      para: 'Para',
      meccan: 'Meccan',
      medinan: 'Medinan',
      ayahs: 'Ayahs',
      sajda: 'Sajdah',
      playArabic: 'Play Arabic',
      playUrdu: 'Play Urdu',
      playEnglish: 'Play English',
      stopAudio: 'Stop',
      bookmark: 'Bookmark',
      bookmarked: 'Bookmarked',
      addNote: 'Note',
      notePlaceholder: 'Write a personal note for this Ayah...',
      saveNote: 'Save Note',
      deleteNote: 'Delete Note',
      cancel: 'Cancel',
      noteSaved: 'Note saved locally',
      autoAudioOffHint: 'Audio never starts automatically while reading.',
      loadingSurah: 'Loading Surah...',
      loadError: 'Unable to load this Surah. Please retry.',
      openInAudioPlayer: 'Open in Audio Player',
      wbwUnavailable: 'Word-by-word data unavailable for this Ayah.',
      audioOfflineError:
        'This audio track is not cached offline yet. Download the Surah once in the Audio Player while online.',
      bundledOffline: 'Bundled Offline',
      onlineRequired: 'Download Available',
    },
    audio: {
      title: 'Continuous Audio Player',
      subtitle: 'Dedicated Surah player — Arabic recitation followed by translation automatically',
      selectSurah: 'Select Surah',
      selectQari: 'Select Qari',
      playbackMode: 'Playback Mode',
      modeArUr: 'Arabic + Urdu',
      modeArEn: 'Arabic + English',
      modeArOnly: 'Arabic Only',
      modeUrOnly: 'Urdu Only',
      modeEnOnly: 'English Only',
      speed: 'Speed',
      nowPlaying: 'Now Playing',
      phaseArabic: 'Arabic Recitation',
      phaseUrdu: 'Urdu Translation',
      phaseEnglish: 'English Translation',
      play: 'Play',
      pause: 'Pause',
      resume: 'Resume',
      stop: 'Stop',
      previous: 'Previous Ayah',
      next: 'Next Ayah',
      ayahOf: 'Ayah',
      surahComplete: 'Surah playback finished',
      replaySurah: 'Replay Surah',
      downloadSurahOffline: 'Download Surah for Offline',
      downloading: 'Downloading...',
      downloadedOffline: 'Saved Offline',
      deleteDownload: 'Remove Download',
      bundledOfflineLabel: 'Bundled Offline',
      offlineAudioHint:
        'Surahs Al-Fatihah, Al-Ikhlas, Al-Falaq, and An-Nas are bundled locally inside the app. Other Surahs play offline once downloaded.',
      errorLoadingAudio: 'Could not play this audio track. Download it first if you are offline.',
      retry: 'Retry',
      positionSaved: 'Playback position is saved automatically.',
      playlist: 'Surah Verses',
      playingFromLocal: 'Local offline audio',
      playingFromNetwork: 'Online audio',
    },
    duas: {
      title: 'Daily Duas & Azkar',
      subtitle: 'Authentic prophetic supplications with Arabic, Urdu, English, and sources',
      categories: {
        all: 'All',
        morning: 'Morning',
        evening: 'Evening',
        sleep: 'Sleeping',
        wake: 'Waking Up',
        eating: 'Eating',
        travel: 'Travelling',
        masjid: 'Masjid',
        daily: 'Daily',
      },
      reference: 'Reference',
      copy: 'Copy',
      copied: 'Copied',
      repeat: 'Repeat',
      audioNote: 'See the Asset Manifest in Settings to bundle verified Dua audio files.',
      listenRecitation: 'Play Audio',
      stop: 'Stop',
    },
    tasbeeh: {
      title: 'Digital Tasbeeh Counter',
      subtitle: 'Track your daily Zikr with vibration feedback and local saving',
      selectZikr: 'Select Zikr',
      tapToCount: 'Tap to Count',
      reset: 'Reset',
      resetConfirmTitle: 'Reset Counter?',
      resetConfirmText: 'Are you sure you want to reset the current count to zero? Your lifetime total remains saved.',
      confirmReset: 'Yes, Reset',
      cancel: 'Cancel',
      target: 'Target',
      customTarget: 'Custom Target',
      targetReached: 'MashaAllah! Target reached',
      vibration: 'Vibration',
      lifetimeTotal: 'Lifetime Total',
      savedLocally: 'Saved on device',
      on: 'On',
      off: 'Off',
    },
    prayers: {
      title: 'Prayer Times',
      subtitle: 'Accurate astronomical calculations computed fully offline',
      fajr: 'Fajr',
      sunrise: 'Sunrise',
      dhuhr: 'Dhuhr',
      asr: 'Asr',
      maghrib: 'Maghrib',
      isha: 'Isha',
      nextPrayer: 'Next Prayer',
      timeRemaining: 'Time Remaining',
      location: 'Location',
      useGPS: 'Auto Location',
      detecting: 'Detecting location...',
      gpsError: 'Location access denied. Please choose a city manually.',
      selectCity: 'Select City',
      calculationMethod: 'Calculation Method',
      asrMethod: 'Asr Juristic Method',
      hanafi: 'Hanafi',
      shafi: 'Shafi / Maliki / Hanbali',
      reminders: 'Reminders',
      enableReminders: 'Enable Prayer Reminders',
      remindersGranted: 'Notifications enabled',
      remindersDenied: 'Notification permission denied',
      remindersUnsupported: 'Notifications not supported in this browser',
      offlineCalculationNote:
        'Once your location and calculation preferences are set, prayer times work completely offline.',
      methods: {
        Karachi: 'University of Islamic Sciences, Karachi',
        MuslimWorldLeague: 'Muslim World League',
        UmmAlQura: 'Umm Al-Qura, Makkah',
        NorthAmerica: 'ISNA (North America)',
        Egyptian: 'Egyptian General Authority',
        Dubai: 'Dubai',
        Kuwait: 'Kuwait',
        Qatar: 'Qatar',
        Singapore: 'Singapore',
        Turkey: 'Turkey (Diyanet)',
      },
    },
    qibla: {
      title: 'Qibla Compass',
      subtitle: 'Find the accurate direction to the Kaaba from your location',
      directionFromNorth: 'Bearing from North',
      enableCompass: 'Enable Compass',
      compassActive: 'Compass Active',
      compassUnavailable: 'Compass hardware unavailable — displaying manual direction.',
      manualHint: 'Face true North (0°) and turn clockwise to the degree shown below.',
      alignedWithQibla: 'Aligned with Qibla',
      rotateRight: 'Turn right',
      rotateLeft: 'Turn left',
      yourLocation: 'Current Location',
      kaabaDistance: 'Distance to Makkah',
      km: 'km',
      calibrationHint: 'Keep your phone flat and move it in a figure-8 to calibrate the magnetometer.',
      north: 'N',
      east: 'E',
      south: 'S',
      west: 'W',
    },
    bookmarks: {
      title: 'Bookmarks & Reading',
      subtitle: 'Your saved Ayahs, personal reflections, and recent history',
      tabBookmarks: 'Bookmarks',
      tabNotes: 'Notes',
      tabHistory: 'History',
      emptyBookmarks: 'No bookmarked Ayahs yet. Tap Bookmark while reading any verse.',
      emptyNotes: 'No personal notes yet. Add a note to any Ayah in the Reader.',
      emptyHistory: 'No reading history recorded yet.',
      openAyah: 'Open Ayah',
      remove: 'Remove',
      clearHistory: 'Clear History',
      readingProgress: 'Last Read Position',
      lastPosition: 'Last Position',
      savedOnDevice: 'Stored privately on this device. No login or account required.',
    },
    search: {
      title: 'Offline Search',
      subtitle: 'Search across Surah names, Ayah numbers, Arabic, Urdu, and English offline',
      placeholder: 'Search Surah, 2:255, Arabic, Urdu, or English word...',
      searchScope: 'Scope',
      all: 'All',
      surahTab: 'Surahs',
      arabic: 'Arabic',
      urdu: 'Urdu',
      english: 'English',
      loadingIndex: 'Preparing offline Quran index...',
      resultsCount: 'results',
      noResults: 'No matching verses found.',
      searchHint: 'Try: Al-Fatihah, 2:255, mercy, رحمت, اللَّهُ',
      offlineReadyNote: 'Search runs 100% offline.',
    },
    settings: {
      title: 'Settings & Offline Data',
      subtitle: 'Language, theme, offline datasets, and audio packages',
      appearance: 'Language & Appearance',
      languageLabel: 'Interface Language',
      themeLabel: 'Theme',
      themeLight: 'Light',
      themeDark: 'Dark',
      themeAuto: 'Automatic',
      readerDefaults: 'Reader Preferences',
      offlineStorage: 'Offline Data & Audio Packages',
      offlineStatusTitle: 'Verified Datasets Status',
      quranTextStatus: 'Holy Quran Text (114 Surahs / 6,236 Ayahs / 30 Paras)',
      wbwStatus: 'Word-by-Word Urdu & English (All 114 Surahs)',
      bundledAudioStatus: 'Pre-bundled Audio (Surahs 1, 112, 113, 114)',
      downloadedAudioTitle: 'Downloaded Surah Audio',
      noDownloadsYet: 'No additional Surahs downloaded yet.',
      downloadPackTitle: 'Quick Offline Audio Downloads',
      downloadPackDesc: 'Download Arabic and Urdu audio once for popular Surahs to listen without internet.',
      manifestTitle: 'Data & Audio Asset Manifest',
      manifestDesc: 'Inspect verified dataset sources and Android APK bundling instructions.',
      privacyTitle: 'Privacy First',
      privacyDesc:
        'No user accounts, no login screens, no tracking. All bookmarks, notes, Tasbeeh counts, and preferences stay locally on your device.',
      androidTitle: 'Web PWA & Android APK',
      androidDesc:
        'Shared React + TypeScript core configured with Capacitor for Android packaging and Service Worker caching for installable web PWA.',
      installSection: 'Install App',
      installedLabel: 'App Installed',
      storageUsed: 'Storage Used',
      deleteAllDownloads: 'Clear Audio Downloads',
      verified: 'Verified',
      bundled: 'Bundled',
    },
    common: {
      offlineBanner: 'Offline Mode — Using cached Quran text and saved data',
      loading: 'Loading...',
      error: 'Something went wrong',
      retry: 'Retry',
      back: 'Back',
      save: 'Save',
      delete: 'Delete',
      cancel: 'Cancel',
    },
  },
};

export function formatNumber(value: number | string, _lang: Language): string {
  return String(value);
}

const BISMILLAH_PREFIX = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ ';

/**
 * AlQuran Cloud prepends Bismillah to Ayah 1 of Surahs 2..114 (except 9).
 * When a Surah header already displays Bismillah separately, strip the duplicate
 * display prefix while leaving Surah 1 Ayah 1 intact.
 */
export function formatAyahArabic(
  text: string,
  surahNumber: number,
  ayahInSurah: number
): string {
  const clean = text.replace(/^\uFEFF/, '');
  if (
    ayahInSurah === 1 &&
    surahNumber !== 1 &&
    surahNumber !== 9 &&
    clean.startsWith(BISMILLAH_PREFIX)
  ) {
    return clean.slice(BISMILLAH_PREFIX.length).trim();
  }
  return clean;
}

