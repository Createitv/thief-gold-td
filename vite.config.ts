import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { sqliteLeaderboardPlugin } from './src/server/sqliteLeaderboardPlugin';

export default defineConfig({
  base: './',
  plugins: [react(), sqliteLeaderboardPlugin()],
  cacheDir: '.tmp/vite',
  server: {
    host: '0.0.0.0',
    port: 5173,
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    target: 'es2022',
  },
});
