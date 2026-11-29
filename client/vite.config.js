import { defineConfig } from 'vite';

const proxy = { '/api': 'http://localhost:3001' };

export default defineConfig({
  oxc: { jsx: { runtime: 'automatic' } },
  server: { proxy },
  preview: { proxy },
});
