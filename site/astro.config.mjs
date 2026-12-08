// @ts-check
import process from 'node:process';
import { defineConfig } from 'astro/config';
import node from '@astrojs/node';
import react from '@astrojs/react';

const siteUrl = process.env['SITE_URL'] ?? 'https://za-rulem.org';

export default defineConfig({
  site: siteUrl,
  output: 'server',
  // Завершающий слэш снимает middleware одним 301: со встроенным 'never' Astro
  // отвечает 308 раньше middleware и на легаси-адресах получается цепочка переходов.
  trailingSlash: 'ignore',
  adapter: node({ mode: 'standalone' }),
  integrations: [react()],
  server: { host: true, port: 4321 },
});
