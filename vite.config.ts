import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// base './' lets the built site work from any folder, including GitHub Pages
export default defineConfig({
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      manifest: {
        name: "Coach's Scoreboard",
        short_name: 'Scoreboard',
        description: 'A fully customizable scoreboard for competitive practice games.',
        theme_color: '#0b0d12',
        background_color: '#0b0d12',
        display: 'standalone',
        orientation: 'any',
        start_url: '.',
        scope: '.',
        icons: [
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,woff2}'],
        navigateFallbackDenylist: [/^\/ws/, /^\/healthz/],
      },
    }),
  ],
  // During development, pass remote connections to the local server (npm run dev:server)
  server: {
    proxy: { '/ws': { target: 'ws://localhost:8080', ws: true } },
  },
  test: {
    environment: 'node',
  },
});
