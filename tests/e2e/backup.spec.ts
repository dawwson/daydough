import { expect, test } from '@playwright/test';

test('기타 기록을 내려받고 잘못된 파일과 취소를 거쳐 정상 복원한다', async ({ page }) => {
  await page.goto('/');
  const id = '12345678-1234-4234-8234-123456789abc';
  const backup = {
    formatVersion: 1,
    data: {
      timeBlocks: [
        {
          id,
          title: '점심 백업',
          categoryId: 'other',
          start: Date.parse('2026-11-30T12:00+09:00'),
          end: Date.parse('2026-11-30T13:00+09:00'),
        },
      ],
      weeklyGoals: [],
      categoryGoals: [],
      dailyFeedback: [],
      weeklyReflections: [],
      categoryEvaluations: [],
      todos: [],
      routines: [],
      routineChecks: [],
    },
  };
  await page.clock.setFixedTime(new Date('2026-11-30T12:30+09:00'));
  await page.reload();
  const open = () => page.getByRole('button', { name: '데이터 관리' }).click();
  const upload = (value: unknown) =>
    page.getByLabel('백업 JSON 파일').setInputFiles({
      name: 'backup.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(value)),
    });
  await open();
  await upload(backup);
  await page.getByRole('button', { name: '전체 데이터 복원' }).click();
  await expect(page.getByText('복원에 성공했습니다.')).toBeVisible();
  const downloaded = page.waitForEvent('download');
  await page.getByRole('button', { name: 'JSON 내보내기' }).click();
  const stream = await (await downloaded).createReadStream();
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  const exported = JSON.parse(Buffer.concat(chunks).toString());
  expect(exported).toEqual(backup);

  await upload({ ...backup, formatVersion: 2 });
  await expect(page.getByRole('alert')).toContainText('지원하지 않는 백업 버전');
  await upload({ ...backup, data: { ...backup.data, timeBlocks: [] } });
  await page.getByRole('button', { name: '취소' }).click();
  await page.getByRole('button', { name: '닫기' }).click();
  await expect(page.getByText('점심 백업', { exact: false })).toBeVisible();

  await open();
  await upload({ ...backup, data: { ...backup.data, timeBlocks: [] } });
  await page.getByRole('button', { name: '전체 데이터 복원' }).click();
  await expect(page.getByText('복원에 성공했습니다.')).toBeVisible();
  await page.clock.setFixedTime(new Date('2026-11-30T15:00+09:00'));
  await upload(exported);
  await page.getByRole('button', { name: '전체 데이터 복원' }).click();
  await expect(page.getByText('복원에 성공했습니다.')).toBeVisible();
  await page.getByRole('button', { name: '닫기' }).click();
  const summary = page.getByRole('region', { name: '주간 집계' });
  await expect(summary.getByRole('row', { name: /기타/ })).toContainText('1시간');
  await page.reload();
  await expect(page.getByText('점심 백업', { exact: false })).toBeVisible();
  await expect(summary.getByRole('row', { name: /기타/ })).toContainText('1시간');
});
