import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';
import {defineConfig} from 'vite';

function resolveThemeTokensPath(): string {
  const edition = (process.env.VITE_EDITION ?? 'portfolio').trim().toLowerCase();
  const requireBrand =
    process.env.VITE_REQUIRE_BRAND === '1' || process.env.VITE_REQUIRE_BRAND === 'true';

  if (edition === 'company') {
    const companyPath = path.resolve(import.meta.dirname, 'src/themes/company.local.css');
    if (fs.existsSync(companyPath)) {
      return companyPath;
    }
    if (requireBrand) {
      throw new Error(
        `VITE_EDITION=company with VITE_REQUIRE_BRAND=1 requires ${companyPath}, which was not found.`
      );
    }
    return path.resolve(import.meta.dirname, 'src/themes/neutral.css');
  }

  if (edition === 'neutral') {
    return path.resolve(import.meta.dirname, 'src/themes/neutral.css');
  }

  if (edition !== 'portfolio') {
    throw new Error(
      `Unsupported VITE_EDITION="${edition}". Expected "portfolio", "neutral", or "company".`
    );
  }

  return path.resolve(import.meta.dirname, 'src/themes/portfolio.css');
}

export default defineConfig(() => {
  return {
    base: './',
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
        '@theme-tokens': resolveThemeTokensPath(),
      },
    },
  };
});
