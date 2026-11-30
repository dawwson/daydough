import { expect, test } from '@playwright/test';

test('별도 테스트 주소에서 앱을 열고 세 화면을 전환할 수 있다', async ({ page }) => {
  await page.goto('/');
  expect(new URL(page.url()).origin).toBe('http://127.0.0.1:5174');

  const menu = page.getByRole('navigation', { name: '화면 메뉴' });
  for (const name of ['시간 기록', '데일리 피드백', '주간 피드백']) {
    const link = menu.getByRole('link', { name, exact: true });
    await link.click();
    await expect(link).toHaveAttribute('aria-current', 'page');
    await expect(page.getByRole('heading', { name, level: 1 })).toBeVisible();
  }

  await page.reload();
  await expect(page.getByRole('heading', { name: '주간 피드백', level: 1 })).toBeVisible();
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(255, 255, 255)');
});
