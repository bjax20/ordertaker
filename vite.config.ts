import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      workbox: {
        // Precache the Latin font files too, so the app keeps its type offline.
        globPatterns: ['**/*.{js,css,html,svg,png,ico}', '**/*-latin-{wght,600}-*.woff2'],
        // The tip QR lives in Vercel Blob, not the build: keep a copy once it's been seen.
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.hostname.endsWith('.public.blob.vercel-storage.com'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'blob-files',
              expiration: { maxEntries: 10 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
      includeAssets: ['icon.svg', 'favicon.ico', 'apple-touch-icon-180x180.png'],
      manifest: {
        name: 'ordertaker',
        short_name: 'ordertaker',
        description: 'one phone, every order. Group drink orders that work offline.',
        theme_color: '#f5f5f5',
        background_color: '#f5f5f5',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
})
