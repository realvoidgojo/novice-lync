import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.novicelync.app',
  appName: 'novicelync',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    cleartext: true,
    allowNavigation: [
      'novice-lync.onrender.com',
      'novicelync.netlify.app'
    ]
  },
  android: {
    allowMixedContent: true,
    captureInput: true,
  },
  plugins: {
    Keyboard: {
      resize: 'body',
      style: 'dark',
      resizeOnFullScreen: true,
    },
  },
};

export default config;
