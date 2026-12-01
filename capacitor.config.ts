import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.thiefgold.td',
  appName: '小偷偷金TD',
  webDir: 'dist',
  ios: {
    contentInset: 'never',
    backgroundColor: '#09080f',
    preferredContentMode: 'mobile',
  },
  server: {
    androidScheme: 'https',
  },
};

export default config;
