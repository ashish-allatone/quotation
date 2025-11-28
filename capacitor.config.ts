import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.skipper.app',
  appName: 'skipper-app',
  webDir: 'build',
  bundledWebRuntime: false,

  server: {
    androidScheme: 'https'
  }
};

export default config;
