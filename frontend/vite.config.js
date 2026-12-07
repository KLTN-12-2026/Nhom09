import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          const normalized = id.replace(/\\/g, '/');

          if (/\/node_modules\/(react|react-dom|scheduler)\//.test(normalized)) {
            return 'vendor-react';
          }
          if (/\/node_modules\/(react-router|react-router-dom)\//.test(normalized)) {
            return 'vendor-router';
          }
          if (/\/node_modules\/(lucide-react|react-toastify)\//.test(normalized)) {
            return 'vendor-ui';
          }
          if (/\/node_modules\/framer-motion\//.test(normalized)) {
            return 'vendor-motion';
          }
          if (/\/node_modules\/(axios|socket\.io-client|engine\.io-client)\//.test(normalized)) {
            return 'vendor-network';
          }
          return undefined;
        },
      },
    },
    chunkSizeWarningLimit: 600,
  },
  server: {
    host: '0.0.0.0',
    port: 5173,
    hmr: { overlay: true },
    headers: {
      'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
    },
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
        timeout: 60000,
        proxyTimeout: 60000,
        configure: (proxy) => {
          proxy.on('error', (err, req, res) => {
            console.warn('[Vite Proxy] Backend chưa sẵn sàng hoặc timeout:', err.message);
            if (res && !res.headersSent && typeof res.writeHead === 'function') {
              res.writeHead(503, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({ message: 'Máy chủ backend đang bận hoặc đang khởi động, vui lòng thử lại sau giây lát.' }));
            }
          });
        },
      },
      '/uploads': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
      },
      '/socket.io': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
        ws: true,
      },
    },
  },
});
