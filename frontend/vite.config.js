import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: {
    port: 5173,
    // dev only: /api/* is forwarded to the Node API, so the browser talks to one origin (no CORS)
    proxy: { '/api': { target: 'http://localhost:5080', changeOrigin: true } },
  },
  preview: { port: 4173, proxy: { '/api': { target: 'http://localhost:5080', changeOrigin: true } } },
  build: {
    rollupOptions: {
      output: {
        // split big third-party libraries into their own cacheable files
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          map: ['leaflet', 'react-leaflet'],
          data: ['@tanstack/react-query', 'axios', 'react-hook-form', 'zod', '@hookform/resolvers'],
          icons: ['lucide-react'],
        },
      },
    },
  },
});
