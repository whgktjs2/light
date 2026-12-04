import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return { plugins: [react()], base: env.VITE_BASE_PATH || '/', server: { proxy: { '/api': { target: 'http://127.0.0.1:8787', ws: true } } }, test: { include: ['tests/**/*.test.ts'] } };
});
