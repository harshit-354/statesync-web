import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // In dev, forward /api to the Express server. The browser sees one
    // origin, so the client can use relative URLs and no CORS is involved.
    proxy: {
      '/api': 'http://localhost:5050',
    },
  },
});
