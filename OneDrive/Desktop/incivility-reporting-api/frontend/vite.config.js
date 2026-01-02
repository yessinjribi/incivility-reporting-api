import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
        secure: false,
      }
    }
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-maps': ['leaflet'],
          'vendor-charts': ['chart.js'],
          'vendor-i18n': ['i18next', 'i18next-browser-languagedetector']
        }
      }
    }
  }
});
