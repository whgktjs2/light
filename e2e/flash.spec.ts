import { test, expect } from '@playwright/test';

test('키보드 누름과 해제, 탭 전환 시 원래 밝기를 유지한다', async ({ page }) => {
  await page.goto('/#view=controller');
  const button = page.getByRole('button', { name: '1번 순간 점등', exact: true });
  await button.focus(); await page.keyboard.down('Space');
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('selected-dimmer')).toHaveText('FLASH 100%');
  await page.keyboard.up('Space');
  await expect(button).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByTestId('level-0')).toHaveText('75%');
  await page.keyboard.down('Enter');
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: '다음 조명 탭' }).click();
  await page.keyboard.up('Enter');
  await page.getByRole('button', { name: '이전 조명 탭' }).click();
  await expect(button).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByTestId('selected-dimmer')).toHaveText('DIMMER 75%');
});

test('해제 메시지가 유실되어도 서버에서 100% 점등을 자동 해제한다', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '코드 만들기' }).click();
  await expect(page.locator('.room-code')).toBeVisible();
  const code = await page.locator('.room-code').innerText();
  await page.evaluate(code => new Promise<void>((resolve, reject) => {
    const ws = new WebSocket(`ws://${location.host}/api/rooms/${code}/ws?role=controller&client=lease-test`);
    (window as unknown as { leaseSocket: WebSocket }).leaseSocket = ws;
    ws.onopen = () => ws.send(JSON.stringify({ type: 'flash', index: 0, value: true }));
    ws.onmessage = event => { if (JSON.parse(event.data).state?.flash?.[0]) resolve(); };
    ws.onerror = () => reject(new Error('WebSocket failed'));
  }), code);
  await expect(page.getByTestId('output-0')).toHaveText('100%');
  await expect(page.getByTestId('output-0')).toHaveText('75%', { timeout: 6000 });
  await page.evaluate(() => (window as unknown as { leaseSocket: WebSocket }).leaseSocket.close());
});
