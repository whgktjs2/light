import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

test('로컬 HTML 파일에서 12번 색상을 골라 JSON을 저장할 수 있다', async ({ page }, testInfo) => {
  await page.goto(pathToFileURL(resolve('public/fixture-color-editor.html')).href);
  await page.getByLabel('12번 색상', { exact: true }).fill('#ff00ff');
  const downloading = page.waitForEvent('download');
  await page.getByRole('button', { name: 'fixture-colors.json 저장' }).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toBe('fixture-colors.json');
  const file = testInfo.outputPath('fixture-colors.json');
  await download.saveAs(file);
  const config = JSON.parse(await readFile(file, 'utf8'));
  expect(config.fixtures).toHaveLength(12);
  expect(config.fixtures[11]).toEqual({ number: 12, color: '#ff00ff' });
});
