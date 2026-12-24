const config = {
  appId: 'com.noorulquran.companion',
  appName: 'Noor-ul-Quran',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1500,
      backgroundColor: '#064e3b',
      showSpinner: false,
    },
    LocalNotifications: {
      smallIcon: 'ic_stat_noor',
      iconColor: '#064e3b',
    },
  },
};

export default config;
