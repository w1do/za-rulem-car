/// <reference types="vitest/config" />
import { fileURLToPath } from 'node:url';
import { getViteConfig } from 'astro/config';

export default getViteConfig({
  resolve: {
    alias: {
      // Middleware Astro использует виртуальный модуль — в тестах подменяем заглушкой.
      'astro:middleware': fileURLToPath(new URL('./tests/stubs/astro-middleware.ts', import.meta.url)),
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
  },
});
