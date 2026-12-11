// npm run build        -> dist/: the folder build, for shipping (itch.io, a website)
// npm run build:single -> dist-single/index.html: one file with everything
//                         inlined, which every check opens from disk
// Vitest reads the test block; Playwright has its own config.
import { defineConfig } from 'vitest/config';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { writeFileSync } from 'node:fs';

// Només en desenvolupament: l'editor de cares (cares.html) desa data/cares.json amb aquest punt d'entrada local.
const desaCares = {
  name: 'desa-cares', apply: 'serve' as const,
  configureServer(server: any) {
    server.middlewares.use('/__desa-cares', (req: any, res: any) => {
      if (req.method !== 'POST') { res.statusCode = 405; res.end(); return; }
      let cos = ''; req.on('data', (d: any) => { cos += d; });
      req.on('end', () => { try { JSON.parse(cos); writeFileSync('data/cares.json', cos + '\n'); res.end('ok'); } catch { res.statusCode = 400; res.end(); } });
    });
  },
};

export default defineConfig(({ mode }) => ({
  // Relative paths, so the build works from any folder, itch.io included.
  base: './',
  // Assets are imported in the code (new URL('../assets/x.png', import.meta.url)),
  // so Vite hashes them and the single file inlines them. public/ only holds the
  // PWA files (manifest, service worker, icons), copied as-is to dist/; the
  // single-file build skips it, as it cannot be inlined.
  publicDir: mode === 'single' ? false : 'public',
  plugins: mode === 'single' ? [viteSingleFile()] : [desaCares],
  // The game's page only: other pages in the project (one-shots in prototypes/)
  // are not scanned for packages.
  optimizeDeps: { entries: ['index.html'] },
  build: {
    outDir: mode === 'single' ? 'dist-single' : 'dist',
    emptyOutDir: true,
  },
  test: {
    include: ['tests/unit/**/*.test.ts'],
  },
}));
