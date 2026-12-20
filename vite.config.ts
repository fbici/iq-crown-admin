import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 3000,
    allowedHosts: process.env.ARENA_PREVIEW_HOST ? [process.env.ARENA_PREVIEW_HOST] : [],
  },
  build: {
    assetsInlineLimit: file => file.includes('/flag-icons/flags/') || file.includes('\\flag-icons\\flags\\') ? false : undefined,
    // Le gzip réel des gros chunks est < 160 kB (firebase = 148 kB):
    // le seuil par défaut (500 kB minifié) est trop strict pour ce vendor.
    chunkSizeWarningLimit: 650,
    rollupOptions: {
      output: {
        // Découpe le vendor: chaque chunk reste en cache longue durée.
        manualChunks: {
          'react-vendor': ['react', 'react-dom', 'react-router-dom'],
          'firebase-core': ['firebase/app', 'firebase/auth'],
          'firebase-firestore': ['firebase/firestore'],
          recharts: ['recharts'],
        },
      },
    },
  },
})
