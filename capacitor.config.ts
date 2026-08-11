import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.fitai.app',
  appName: 'FitAI Pro',
  webDir: 'dist',
  // Allow camera + microphone in the WebView so the AI form feedback view works
  // both in the browser and inside the Capacitor Android wrapper.
  android: {
    allowMixedContent: true,
    webContentsDebuggingEnabled: true,
  },
  plugins: {
    // Capacitor 8 picks up these permissions at runtime on Android 6+
    Camera: {
      permissions: ['camera'],
      photos: {
        format: 'jpg',
        quality: 90,
        maxWidth: 1200,
        maxHeight: 1200,
        allowEditing: true
      }
    },
  },
};

export default config;
