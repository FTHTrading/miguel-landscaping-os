const config = {
  appId: 'com.miguelslandscaping.orlando',
  appName: "Miguel's Landscaping",
  webDir: 'out',
  server: {
    url: process.env.NEXT_PUBLIC_SITE_URL || 'https://miguelslandscaping.com',
    cleartext: false,
  },
  android: {
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1500,
      backgroundColor: '#1B5E20',
      showSpinner: false,
    },
  },
};

export default config;
