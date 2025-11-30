import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.skipper.app',
  appName: 'SCH',
  webDir: 'build',

  server: {
    androidScheme: 'https'
  }
};

export default config;
