import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const APP_VERSION = '2.6.0';
const RELEASE_NOTES = 'Avatares DiceBear inclusivos con saludo fitness, 5 temas de diseño, transiciones fluidas, bienvenida y página 404.';
const publishedAtUtc = new Date().toISOString();
const compactStamp = publishedAtUtc.replace(/[-:T]/g, '').slice(0, 12);
const BUILD_ID = `${APP_VERSION}-${compactStamp}`;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function entrenhabitosPwaVersionPlugin() {
  return {
    name: 'entrenhabitos-pwa-version',
    closeBundle() {
      const distDir = path.resolve(__dirname, 'dist');
      if (!fs.existsSync(distDir)) return;

      fs.writeFileSync(
        path.join(distDir, 'version.json'),
        JSON.stringify(
          {
            version: APP_VERSION,
            buildId: BUILD_ID,
            releaseNotes: RELEASE_NOTES,
            publishedAtUtc
          },
          null,
          2
        ),
        'utf8'
      );

      const swPath = path.join(distDir, 'sw.js');
      if (fs.existsSync(swPath)) {
        const swContent = fs.readFileSync(swPath, 'utf8').replaceAll('__SW_BUILD_ID__', BUILD_ID);
        fs.writeFileSync(swPath, swContent, 'utf8');
      }
    }
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), entrenhabitosPwaVersionPlugin()],
  define: {
    __APP_VERSION__: JSON.stringify(APP_VERSION),
    __APP_BUILD_ID__: JSON.stringify(BUILD_ID)
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:4000',
        changeOrigin: true
      }
    }
  },
  preview: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:4000',
        changeOrigin: true
      }
    }
  }
});
