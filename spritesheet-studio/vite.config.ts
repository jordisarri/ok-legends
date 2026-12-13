import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: './',
  build: { chunkSizeWarningLimit: 15000 },
  test: { include: ['tests/unit/**/*.test.ts'], testTimeout: 60000 },
});
