import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'ir.rostamaneh.game',
  appName: 'رستمانه',
  webDir: 'dist',
  backgroundColor: '#0c0806',
  android: {
    allowMixedContent: false,
    backgroundColor: '#0c0806',
  },
  server: {
    androidScheme: 'https',
  },
};

export default config;
