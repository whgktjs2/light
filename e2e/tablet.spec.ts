import { test, expect } from '@playwright/test';

test.use({ hasTouch: true });
test('아이패드 가로 화면에서 확대 조작과 전체보기를 전환한다', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto('/#view=controller');
  await expect(page.getByTestId('console-zoom')).toHaveText('150%');
  const button = page.getByRole('button', { name: '1번 순간 점등', exact: true });
  const large = (await button.boundingBox())!;
  expect(large.width).toBeGreaterThanOrEqual(44); expect(large.height).toBeGreaterThanOrEqual(44);
  const viewport = (await page.locator('.console-viewport').boundingBox())!;
  expect(large.y).toBeGreaterThanOrEqual(viewport.y);
  expect(large.y + large.height).toBeLessThanOrEqual(viewport.y + viewport.height);
  await page.screenshot({ path: 'docs/controller-ipad-large.png', fullPage: true });
  await page.getByRole('button', { name: '콘솔 확대', exact: true }).click();
  await expect(page.getByTestId('console-zoom')).toHaveText('175%');
  expect((await button.boundingBox())!.width).toBeGreaterThan(large.width);
  await page.locator('.console-viewport').evaluate(element => element.scrollTo({ left: element.scrollWidth, top: 0 }));
  await page.getByRole('slider', { name: '전체 밝기', exact: true }).fill('50');
  await expect(page.getByRole('slider', { name: '전체 밝기', exact: true })).toHaveValue('50');
  await page.getByRole('button', { name: '전체보기', exact: true }).click();
  await expect(page.getByTestId('console-zoom')).toHaveText('100%');
  const desk = (await page.locator('.desk').boundingBox())!;
  expect(desk.x).toBeGreaterThanOrEqual(viewport.x);
  expect(desk.x + desk.width).toBeLessThanOrEqual(viewport.x + viewport.width + 1);
  expect(desk.y + desk.height).toBeLessThanOrEqual(viewport.y + viewport.height + 1);
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(768);
});

test('아이패드 세로 화면도 조작 버튼을 크게 표시한다', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto('/#view=controller');
  await expect(page.getByTestId('console-zoom')).toHaveText('175%');
  const button = (await page.getByRole('button', { name: '1번 순간 점등', exact: true }).boundingBox())!;
  expect(button.width).toBeGreaterThanOrEqual(44); expect(button.height).toBeGreaterThanOrEqual(44);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(768);
  await page.getByRole('button', { name: '다음 조명 탭' }).click();
  await expect(page.getByTestId('bank-page')).toHaveText('2/2');
  await expect(page.getByRole('button', { name: '20번 순간 점등', exact: true })).toBeVisible();
});
