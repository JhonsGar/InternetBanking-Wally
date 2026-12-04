import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    open: true,
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': {
        target: 'http://localhost:5095',
        changeOrigin: true
      },
      '/swagger': {
        target: 'http://localhost:5095',
        changeOrigin: true
      }
    }
  }
});
