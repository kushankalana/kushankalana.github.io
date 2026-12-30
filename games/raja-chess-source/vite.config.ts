import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Dynamic base path: uses VITE_BASE_PATH in GitHub Actions or relative './' for universal static hosting
const base = process.env.VITE_BASE_PATH || './';

export default defineConfig({
  base,
  plugins: [react()],
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'lucide-react'],
          chess: ['chess.js'],
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    include: ['tests/**/*.test.ts'],
  },
});
