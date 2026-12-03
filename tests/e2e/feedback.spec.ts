import { expect, test } from '@playwright/test';

test('목표를 저장하고 데일리 초안을 원래 날짜에 남기며 다음 주에 회고 적용점을 읽는다', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-30T12:30:00+09:00'));
  await page.goto('/');
  const menu = page.getByRole('navigation', { name: '화면 메뉴' });
  await page.getByLabel('이번 주 목표', { exact: true }).fill('개발 공부');
  const goal = page.getByLabel('지적 목표 시간');
  await goal.fill('2');
  await goal.press('Enter');
  await expect(page.getByRole('row', { name: /지적/ })).toContainText('달성률 0%');
  await goal.fill('3');
  await goal.press('Escape');
  await expect(goal).toHaveValue('2');
  await page.getByRole('button', { name: '11월 30일 09:00 기록 추가' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('활동명').fill('개발 공부');
  await dialog.getByLabel('카테고리').selectOption('study');
  await dialog.getByRole('button', { name: '저장' }).click();
  await expect(page.getByRole('row', { name: /지적/ })).toContainText('달성률 50%');

  await menu.getByRole('link', { name: '데일리 피드백' }).click();
  await page.getByLabel('보고 느낀 것').fill('월요일에 적은 내용');
  await page.getByRole('button', { name: '12.01 화' }).click();
  await expect(page.getByLabel('보고 느낀 것')).toHaveValue('');
  await page.getByRole('button', { name: '11.30 월' }).click();
  await expect(page.getByLabel('보고 느낀 것')).toHaveValue('월요일에 적은 내용');

  await menu.getByRole('link', { name: '주간 피드백' }).click();
  await expect(
    page.getByRole('region', { name: '주간 회고' }).getByText('개발 공부', { exact: true }),
  ).toBeVisible();
  const sleep = page.getByRole('region', { name: '수면 평가' });
  await expect(sleep.getByLabel('만족도')).toHaveValue('');
  await sleep.getByLabel('만족도').selectOption('상');
  await page.getByLabel('다음 주에 적용할 것', { exact: true }).fill('다음 주에 일찍 시작하기');
  await page.getByRole('button', { name: '다음 주' }).click();
  await menu.getByRole('link', { name: '시간 기록' }).click();
  await expect(
    page.getByRole('region', { name: '주간 목표' }).getByText('다음 주에 일찍 시작하기'),
  ).toBeVisible();
  const own = page.getByLabel('이번 주에 적용할 것');
  await expect(own).toHaveValue('');
  await own.fill('내가 정한 이번 주 계획');
  await menu.getByRole('link', { name: '주간 피드백' }).click();
  await expect(page.getByRole('heading', { name: '주간 피드백', level: 1 })).toBeVisible();
  await menu.getByRole('link', { name: '시간 기록' }).click();
  await expect(own).toHaveValue('내가 정한 이번 주 계획');
});

test('저장 실패로 이동이 막혀도 초안이 남고 재시도 후 원래 날짜에 저장된다', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-30T12:30:00+09:00'));
  await page.goto('/#daily-feedback');
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    const add = IDBObjectStore.prototype.add;
    function fail(store: IDBObjectStore) {
      if (store.name === 'dailyFeedback' && Reflect.get(window, 'daydoughFailFeedbackWrite')) {
        throw new DOMException('테스트 저장 실패', 'UnknownError');
      }
    }
    Reflect.set(window, 'daydoughFailFeedbackWrite', true);
    IDBObjectStore.prototype.put = function (...args) {
      fail(this);
      return put.apply(this, args);
    };
    IDBObjectStore.prototype.add = function (...args) {
      fail(this);
      return add.apply(this, args);
    };
  });
  await page.getByLabel('보고 느낀 것').fill('보존할 초안');
  await page.getByRole('button', { name: '12.01 화' }).click();
  await expect(page.getByRole('button', { name: '다시 저장하고 이동' })).toBeVisible();
  await expect(page.getByLabel('보고 느낀 것')).toHaveValue('보존할 초안');
  await page.evaluate(() => Reflect.set(window, 'daydoughFailFeedbackWrite', false));
  await page.getByRole('button', { name: '다시 저장하고 이동' }).click();
  await expect(page.getByRole('button', { name: '12.01 화' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByLabel('보고 느낀 것')).toHaveValue('');
  await page.getByRole('button', { name: '11.30 월' }).click();
  await expect(page.getByLabel('보고 느낀 것')).toHaveValue('보존할 초안');
});
