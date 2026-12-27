import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import type { AstroIntegration } from 'astro';
import { defineConfig } from 'astro/config';
import { generateSW } from 'workbox-build';

/** Writes a service worker that stores the whole built site for offline use. */
function offline(): AstroIntegration {
  return {
    name: 'offline',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        const { count, size, warnings } = await generateSW({
          globDirectory: root,
          globPatterns: ['**/*.{html,css,js,woff2,svg,ico,webmanifest}', 'icons/*.png'],
          swDest: `${root}/sw.js`,
          inlineWorkboxRuntime: true,
          sourcemap: false,
          skipWaiting: true,
          clientsClaim: true,
          cleanupOutdatedCaches: true,
        });
        for (const warning of warnings) logger.warn(warning);
        logger.info(`${count} files (${Math.round(size / 1024)} kB) available offline`);
      },
    },
  };
}

export default defineConfig({
  site: 'https://depthark.github.io',
  base: '/egg-counter/',
  trailingSlash: 'always',
  vite: { plugins: [tailwindcss()] },
  integrations: [offline()],
});
