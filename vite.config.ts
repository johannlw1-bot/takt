import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import pkg from './package.json' with { type: 'json' }

// https://vite.dev/config/
export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg'],
      manifest: {
        name: 'takt',
        short_name: 'takt',
        description: 'Log your public transport trips and see them on a 3D globe.',
        theme_color: '#04060D',
        background_color: '#0B1020',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        icons: [{ src: 'favicon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
      },
      workbox: {
        // Precache the app shell (incl. bundled fonts and Earth textures) so the app starts offline.
        globPatterns: ['**/*.{js,css,html,svg,woff,woff2,pbf,webp}'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
      },
    }),
  ],
})
