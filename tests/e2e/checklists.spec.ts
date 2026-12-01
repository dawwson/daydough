import { expect, test } from '@playwright/test';

test('날짜별 할 일을 추가하고 완료·이름 변경·삭제할 수 있다', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-30T12:00:00+09:00'));
  await page.goto('/');
  const dialog = page.getByRole('dialog');
  for (const date of ['11월 30일', '12월 1일']) {
    await page.getByRole('button', { name: date + ' 할 일 추가' }).click();
    await dialog.getByLabel('할 일 이름').fill('주간 검토');
    await dialog.getByRole('button', { name: '저장' }).click();
    await expect(dialog).toHaveCount(0);
  }

  const monday = page.getByRole('checkbox', { name: '11월 30일 주간 검토 완료' });
  const tuesday = page.getByRole('checkbox', { name: '12월 1일 주간 검토 완료' });
  await monday.click();
  await expect(monday).toBeChecked();
  await expect(tuesday).not.toBeChecked();

  await monday.locator('..').getByRole('button', { name: '주간 검토' }).click();
  await dialog.getByLabel('할 일 이름').fill('검토 마무리');
  await dialog.getByRole('button', { name: '저장' }).click();
  await expect(dialog).toHaveCount(0);
  const updated = page.getByRole('checkbox', { name: '11월 30일 검토 마무리 완료' });
  await expect(updated).toBeChecked();
  await page.getByRole('button', { name: '검토 마무리' }).click();
  await dialog.getByRole('button', { name: '삭제' }).click();
  await dialog.getByRole('button', { name: '확인', exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect(updated).toHaveCount(0);
  await expect(tuesday).toBeVisible();
});

test('화요일에 등록한 루틴은 월요일부터 표시되고 비활성화 후 이전 체크가 남는다', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-01T12:00:00+09:00'));
  await page.goto('/');
  const manage = page.getByRole('button', { name: '루틴 관리' });
  const dialog = page.getByRole('dialog', { name: '루틴 관리' });
  await manage.click();
  await dialog.getByRole('button', { name: '루틴 추가' }).click();
  await dialog.getByLabel('루틴 이름').fill('독서');
  await dialog.getByRole('button', { name: '저장' }).click();
  await dialog.getByRole('button', { name: '닫기' }).click();
  const monday = page.getByRole('checkbox', { name: '11월 30일 독서 실천' });
  const tuesday = page.getByRole('checkbox', { name: '12월 1일 독서 실천' });
  await monday.click();
  await expect(monday).toBeChecked();
  await tuesday.click();
  await expect(tuesday).toBeChecked();
  await tuesday.click();
  await expect(tuesday).not.toBeChecked();
  await expect(monday).toBeChecked();
  await tuesday.click();
  await expect(tuesday).toBeChecked();

  await page.clock.setFixedTime(new Date('2026-12-02T12:00:00+09:00'));
  await manage.click();
  await dialog.getByRole('button', { name: '독서', exact: true }).click();
  await dialog.getByLabel('루틴 이름').fill('아침 독서');
  await dialog.getByRole('button', { name: '저장' }).click();
  await dialog.getByRole('button', { name: '아침 독서', exact: true }).click();
  await dialog.getByRole('button', { name: '목록에서 빼기' }).click();
  await dialog.getByRole('button', { name: '확인', exact: true }).click();
  await dialog.getByRole('button', { name: '닫기' }).click();

  await page.reload();
  await expect(page.getByRole('checkbox', { name: '11월 30일 아침 독서 실천' })).toBeChecked();
  await expect(page.getByRole('checkbox', { name: '12월 1일 아침 독서 실천' })).toBeChecked();
  await expect(page.getByRole('checkbox', { name: '12월 2일 아침 독서 실천' })).toHaveCount(0);
  await expect(page.getByRole('checkbox', { name: '12월 3일 아침 독서 실천' })).toHaveCount(0);
});

test('보고 있는 주에 등록한 루틴이 그 주 월요일부터 다음 주까지 이어진다', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-01T12:00:00+09:00'));
  await page.goto('/');
  await page.getByRole('button', { name: '이전 주' }).click();
  await page.getByRole('button', { name: '루틴 관리' }).click();
  const dialog = page.getByRole('dialog', { name: '루틴 관리' });
  await dialog.getByRole('button', { name: '루틴 추가' }).click();
  await dialog.getByLabel('루틴 이름').fill('산책');
  await dialog.getByRole('button', { name: '저장' }).click();
  await dialog.getByRole('button', { name: '닫기' }).click();
  const past = page.getByRole('checkbox', { name: '11월 23일 산책 실천' });
  await past.click();
  await expect(past).toBeChecked();
  await page.getByRole('button', { name: '다음 주' }).click();
  const nextMonday = page.getByRole('checkbox', { name: '11월 30일 산책 실천' });
  await expect(nextMonday).toBeVisible();
  await expect(nextMonday).not.toBeChecked();
  await page.getByRole('button', { name: '이전 주' }).click();
  await expect(past).toBeChecked();
});
