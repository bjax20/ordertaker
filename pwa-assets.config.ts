import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config'

/**
 * Regenerate the favicon and app icons from public/icon.svg:
 *   npx pwa-assets-generator
 * Home-screen icons (maskable, Apple) get the app's light gray canvas behind them instead of
 * the generator's default, so the tile blends edge to edge.
 */
const canvas = { background: '#f5f5f5', fit: 'contain' } as const

export default defineConfig({
  preset: {
    ...minimal2023Preset,
    maskable: { ...minimal2023Preset.maskable, padding: 0.1, resizeOptions: canvas },
    apple: { ...minimal2023Preset.apple, padding: 0.05, resizeOptions: canvas },
  },
  images: ['public/icon.svg'],
})
