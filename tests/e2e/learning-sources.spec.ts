import { expect, test } from '@playwright/test';

const fixtureUser = {
  id: 'e2e-learning-owner',
  email: 'owner@example.test',
  name: 'Learning Owner',
};

test.beforeEach(async ({ context, page }) => {
  await context.route('**/*', (route) => {
    const { hostname } = new URL(route.request().url());
    return ['localhost', '127.0.0.1'].includes(hostname) ? route.continue() : route.abort();
  });
  await context.addInitScript((user) => {
    localStorage.removeItem('dsa-prep-guest');
    localStorage.setItem('dsa-prep-profile', JSON.stringify(user));
    localStorage.setItem('swe-os:onboarding-v1', JSON.stringify({ done: true }));
  }, fixtureUser);
  await page.route('**/api/auth/verify', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ user: fixtureUser }),
    })
  );
});

test.skip(
  ({ browserName }) => browserName !== 'chromium',
  'This check exercises both viewports in Chromium.'
);

async function expectNoHorizontalOverflow(page: import('@playwright/test').Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1
    )
  ).toBe(false);
}

test('authenticated catalog and daily session remain responsive', async ({ page }) => {
  await page.goto('/sources');
  await expect(
    page.getByRole('heading', { name: 'One place for everything worth learning.' })
  ).toBeVisible();
  await expect(page.getByPlaceholder('Search projects, papers, tracks, or topics')).toBeVisible();
  await expect(page.getByText(/available items/)).toBeVisible();
  await expectNoHorizontalOverflow(page);

  await page.goto('/session/2026-07-13/e2e-responsive');
  await expect(page.getByText('Daily learning session')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Learn, recall, schedule.' })).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'I studied these · ask me questions' })
  ).toBeVisible();
  await expectNoHorizontalOverflow(page);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/sources');
  await expect(
    page.getByRole('heading', { name: 'One place for everything worth learning.' })
  ).toBeVisible();
  await expectNoHorizontalOverflow(page);

  await page.goto('/session/2026-07-13/e2e-responsive');
  await expect(page.getByText('Daily learning session')).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'I studied these · ask me questions' })
  ).toBeVisible();
  await expectNoHorizontalOverflow(page);
});

test('verification of the same cached account preserves a study in progress', async ({ page }) => {
  let release!: () => void;
  const verifying = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route('**/api/auth/verify', async (route) => {
    await verifying;
    await route.fulfill({ json: { user: fixtureUser } });
  });
  await page.goto('/session/2026-11-24/held-verification');
  await page.getByRole('button', { name: /I studied these/ }).click();
  const questions = page.getByRole('heading', { name: 'Questions before scheduling' });
  await expect(questions).toBeVisible();
  const verified = page.waitForResponse('**/api/auth/verify');
  release();
  await verified;
  await expect(questions).toBeVisible();
});
