import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

// Rasterize the project's code-native SVG for Safari and legacy PNG support.
const svg = await readFile(new URL('../public/light-icon-v1.svg', import.meta.url), 'utf8');
const browser = await chromium.launch();
try {
  for (const [size, filename] of [[32, 'light-icon-32-v1.png'], [180, 'light-touch-180-v1.png']]) {
    const page = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
    await page.setContent(`<style>html,body{margin:0;width:100%;height:100%}svg{display:block;width:100%;height:100%}</style>${svg}`);
    await page.screenshot({ path: fileURLToPath(new URL(`../public/${filename}`, import.meta.url)) });
    await page.close();
  }
} finally { await browser.close(); }
