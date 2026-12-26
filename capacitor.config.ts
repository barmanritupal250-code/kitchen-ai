import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.kitchenai.app',
  appName: 'Kitchen AI',
  webDir: 'dist',
  backgroundColor: '#1B4332',
  android: {
    allowMixedContent: false,
    backgroundColor: '#FAF7F0',
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1400,
      backgroundColor: '#1B4332',
      showSpinner: false,
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#1B4332',
    },
  },
};

export default config;
