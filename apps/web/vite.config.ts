import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';

/**
 * Injects all built hashed Vite assets (/assets/*.js, /assets/*.css) into dist/sw.js
 * so the Service Worker precaches the full app shell on the user's very first visit.
 */
function precacheSwPlugin(): Plugin {
  return {
    name: 'lexis-precache-sw',
    apply: 'build',
    closeBundle() {
      const distDir = path.resolve(__dirname, 'dist');
      const swPath = path.join(distDir, 'sw.js');
      const assetsDir = path.join(distDir, 'assets');
      if (!fs.existsSync(swPath)) return;

      const assetFiles = fs.existsSync(assetsDir)
        ? fs.readdirSync(assetsDir).map((f) => `'/assets/${f}'`)
        : [];

      let sw = fs.readFileSync(swPath, 'utf8');
      sw = sw.replace('__BUILD_ID__', String(Date.now()));
      sw = sw.replace('/* __VITE_PRECACHE_ASSETS__ */', assetFiles.join(',\n  '));
      fs.writeFileSync(swPath, sw, 'utf8');
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), precacheSwPlugin()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:4000',
        changeOrigin: true,
      },
      '/ws': {
        target: 'ws://localhost:4000',
        ws: true,
      },
    },
  },
});
