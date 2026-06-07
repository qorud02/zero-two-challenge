import { expect, test } from '@playwright/test';

test('plays a five-round reaction challenge and shows a ranked result', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('heading', { name: '0.2초 챌린지' })).toBeVisible();
  await page.getByRole('button', { name: '시작' }).click();

  for (let round = 1; round <= 5; round += 1) {
    await expect(page.getByText(`${round} / 5`, { exact: true }).first()).toBeVisible();
    await expect(page.getByRole('button', { name: /초록색이 되면 탭/ })).toBeVisible();
    await page.getByRole('button', { name: /지금 탭/ }).click({ timeout: 5000 });
  }

  const result = page.getByLabel('최종 결과');
  await expect(result.getByText('최종 기록')).toBeVisible();
  await expect(result.getByRole('heading', { name: /평균 \d+ms/ })).toBeVisible();
  await expect(page.getByRole('button', { name: '다시하기' })).toBeVisible();
});
