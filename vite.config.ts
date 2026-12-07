/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';

/**
 * Банк задач — несколько мегабайт JSON с LaTeX. В сборку он попадает сжатым (gzip → base64, в ~15 раз меньше)
 * и распаковывается в браузере по требованию (DecompressionStream). Модуль: virtual:bank/<имя файла без .json>.
 */
function compressedBank(): Plugin {
  const PREFIX = 'virtual:bank/';
  return {
    name: 'compressed-bank',
    resolveId(id) {
      return id.startsWith(PREFIX) ? `\0${id}` : null;
    },
    load(id) {
      if (!id.startsWith(`\0${PREFIX}`)) return null;
      const name = id.slice(PREFIX.length + 1);
      const file = fileURLToPath(new URL(`./src/data/bank/${name}.json`, import.meta.url));
      this.addWatchFile(file);
      const b64 = gzipSync(readFileSync(file), { level: 9 }).toString('base64');
      return `export default ${JSON.stringify(b64)};`;
    },
  };
}

/**
 * KaTeX подключает каждый шрифт в трёх форматах (woff2, woff, ttf).
 * Для самодостаточного файла достаточно woff2 — его понимают все современные браузеры,
 * поэтому остальные форматы убираем из @font-face, чтобы не раздувать index.html.
 */
function katexWoff2Only(): Plugin {
  return {
    name: 'katex-woff2-only',
    enforce: 'pre',
    transform(code, id) {
      if (!/katex(\.min)?\.css$/.test(id)) return null;
      return code.replace(/,\s*url\([^)]*\.(?:woff|ttf)\)\s*format\("(?:woff|truetype)"\)/g, '');
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [katexWoff2Only(), compressedBank(), react(), viteSingleFile()],
  build: {
    assetsInlineLimit: 100_000_000,
    chunkSizeWarningLimit: 5000,
  },
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
    // тесты банка компилируют LaTeX тысяч задач — на CI это дольше 5 с
    testTimeout: 60_000,
  },
});
