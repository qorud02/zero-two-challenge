import { expect, test } from '@playwright/test';
import { _electron as electron } from 'playwright';

test('electron shell renders the built app from local files', async ({}, testInfo) => {
  test.skip(testInfo.project.name !== 'chromium', 'Electron shell test only needs one desktop run.');

  const app = await electron.launch({ args: [process.cwd()] });
  const page = await app.firstWindow();

  try {
    await expect(page.getByRole('heading', { name: '0.2초 챌린지' })).toBeVisible({
      timeout: 5_000
    });
    await expect(page.getByRole('button', { name: '시작' })).toBeVisible();
  } finally {
    await app.close();
  }
});
