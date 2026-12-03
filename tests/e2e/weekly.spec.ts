import { expect, test } from '@playwright/test';

test('시간 기록을 저장하면 새로고침 후에도 남고 수정·삭제 후 집계가 갱신된다', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-30T12:30:00+09:00'));
  await page.goto('/');
  const summary = page.getByRole('region', { name: '주간 집계' });
  const totals = summary.getByText('주간 합계', { exact: false });
  const dialog = page.getByRole('dialog');
  await page.getByLabel('이번 주 목표', { exact: true }).fill('개발 공부 2시간');
  await page.getByRole('button', { name: '11월 30일 09:00 기록 추가' }).click();
  await expect(dialog.getByLabel('시작 시각')).toHaveValue('2026-11-30T09:00');
  await dialog.getByLabel('활동명').fill('개발 공부');
  await dialog.getByLabel('카테고리').selectOption('study');
  await dialog.getByRole('button', { name: '저장' }).click();
  await expect(totals).toHaveText('주간 합계 1시간');

  await page.reload();
  const block = page.getByRole('button', { name: /개발 공부.*09:00/ });
  await expect(block).toBeVisible();
  await expect(totals).toHaveText('주간 합계 1시간');
  await block.click();
  await dialog.getByLabel('종료 시각').fill('2026-11-30T11:00');
  await dialog.getByRole('button', { name: '저장' }).click();
  await expect(totals).toHaveText('주간 합계 2시간');

  await page.getByRole('button', { name: '+ 기록', exact: true }).click();
  await dialog.getByLabel('활동명').fill('중복 기록');
  await dialog.getByLabel('카테고리').selectOption('study');
  await dialog.getByLabel('시작 시각').fill('2026-11-30T10:00');
  await dialog.getByLabel('종료 시각').fill('2026-11-30T11:00');
  await dialog.getByRole('button', { name: '저장' }).click();
  await expect(dialog.getByRole('alert')).toHaveText('이 시간에 겹치는 기록이 있습니다.');
  await expect(dialog.getByLabel('활동명')).toHaveValue('중복 기록');
  await dialog.getByRole('button', { name: '취소' }).click();

  await block.click();
  await dialog.getByRole('button', { name: '삭제', exact: true }).click();
  await dialog.getByRole('button', { name: '삭제 확인' }).click();
  await expect(block).toHaveCount(0);
  await expect(totals).toHaveText('주간 합계 0시간');
});

test('아직 완료되지 않은 시간은 수동 갱신 전까지 합계에 반영되지 않는다', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-30T18:30:00+09:00'));
  await page.goto('/');
  await page.getByRole('button', { name: '11월 30일 18:00 기록 추가' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('활동명').fill('독서');
  await dialog.getByLabel('카테고리').selectOption('study');
  await dialog.getByLabel('종료 시각').fill('2026-11-30T20:00');
  await dialog.getByRole('button', { name: '저장' }).click();
  await expect(dialog).toHaveCount(0);
  const totals = page.getByText('주간 합계', { exact: false });
  await expect(totals).toHaveText('주간 합계 0시간');
  await page.clock.setFixedTime(new Date('2026-11-30T19:30:00+09:00'));
  await expect(totals).toHaveText('주간 합계 0시간');
  await page.getByRole('button', { name: '집계 갱신' }).click();
  await expect(totals).toHaveText('주간 합계 1시간');
});

test('이동 시간을 기타로 기록하면 사용 시간에만 합산된다', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-30T12:30:00+09:00'));
  await page.goto('/');
  await page.getByRole('button', { name: '11월 30일 09:00 기록 추가' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('활동명').fill('이동');
  await dialog.getByLabel('카테고리').selectOption({ label: '기타' });
  await dialog.getByRole('button', { name: '저장' }).click();

  const summary = page.getByRole('region', { name: '주간 집계' });
  await expect(summary.getByRole('row', { name: /기타/ })).toContainText('1시간');
  await expect(summary.getByText('주간 합계', { exact: false })).toHaveText('주간 합계 1시간');
  await expect(summary.getByText('낭비 시간', { exact: false })).toHaveText('낭비 시간 0시간');
  await page.getByRole('link', { name: '주간 피드백' }).click();
  await expect(page.getByRole('region', { name: '기타 평가' }).getByLabel('만족도')).toHaveValue('');
});
