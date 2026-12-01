import { expect, test } from '@playwright/test';

import { handleLearningRecordRequest } from '../../shared/learning-record/browser-api.mjs';
import { createMcpHarness } from '../../shared/learning-record/mcp-test-harness.mjs';

test('onboarding picks a focus and starts a course shared with MCP', async ({
  context,
  page,
}, info) => {
  const h = createMcpHarness();
  try {
    const user = { id: 'alice', name: 'Learner', email: 'alice@example.invalid' };
    await context.addInitScript((profile) => {
      localStorage.removeItem('dsa-prep-guest');
      localStorage.setItem('dsa-prep-profile', JSON.stringify(profile));
    }, user);
    await context.route(
      (url) => url.pathname.startsWith('/api/'),
      async (route) => {
        const incoming = route.request();
        const url = new URL(incoming.url());
        if (url.pathname === '/api/auth/verify') return route.fulfill({ json: { user } });
        if (url.pathname !== '/api/learning-record')
          return route.fulfill({ json: { mastery: {}, profile: {} } });
        const response = await handleLearningRecordRequest({
          request: new Request(incoming.url(), {
            method: incoming.method(),
            headers: await incoming.allHeaders(),
            body: incoming.postData(),
          }),
          client: h.client,
          user,
          json: Response.json,
          now: h.now,
        });
        return route.fulfill({ status: response.status, json: await response.json() });
      }
    );

    await page.goto('/onboarding');
    await expect(page.getByRole('heading', { name: 'What do you want to study?' })).toBeVisible();
    async function captureScreens(name) {
      const viewport = page.viewportSize();
      for (const width of [390, 768, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
          width + 1
        );
        await page.screenshot({
          path: info.outputPath(`${name}-${width}.png`),
          animations: 'disabled',
        });
      }
      await page.setViewportSize(viewport);
    }
    await captureScreens('learning-focus');
    await page.getByRole('button', { name: 'Databases & Storage' }).click();
    await page.getByRole('button', { name: 'Backend', exact: true }).click();
    await page.getByRole('button', { name: 'Continue' }).click();
    await expect(
      page.getByRole('heading', { name: 'Choose a roadmap to start from' })
    ).toBeInViewport();
    await captureScreens('roadmap-choice');
    await page.getByRole('button', { name: /Probability & Statistics/ }).click();
    await page.getByRole('button', { name: 'Continue' }).click();
    await page.getByRole('button', { name: 'Start course' }).click();
    await expect(page).toHaveURL(/\/record\/courses\//);
    const courseId = new URL(page.url()).pathname.split('/').at(-1);
    const { course } = await h.ok('get_course', { courseId });
    expect(course.title).toMatch(/Probability & Statistics/);
    expect(course.isPrimary).toBe(true);
    expect(h.count('learning_assessments')).toBe(0);
  } finally {
    h.close();
  }
});

test('Dashboard, reading and MCP use the same course session', async ({ context, page }, info) => {
  const h = createMcpHarness();
  try {
    const user = { id: 'alice', name: 'Learner', email: 'alice@example.invalid' };
    const source = 'https://example.org/pace-transcription';
    const { resource } = await h.ok('save_learning_resource', {
      url: source,
      title: 'Pace transcription walkthrough',
      status: 'saved',
      topics: ['Pace'],
      idempotencyKey: 'browser-continuation-resource',
    });
    for (let i = 0; i < 31; i += 1) {
      h.now = new Date(h.now.getTime() + 1000);
      await h.ok('save_learning_resource', {
        url: `https://example.org/other-${i}`,
        title: `Other reading ${i}`,
        idempotencyKey: `browser-continuation-other-${i}`,
      });
    }
    const { course } = await h.ok('create_course', {
      title: 'Pace fundamentals',
      objective: 'Explain streaming state.',
      lessons: [
        {
          id: 'trace',
          title: 'Trace a spoken request',
          objective: 'Draw the sequence of one request.',
          conceptIds: ['state-management'],
          notes: `Read first:\nWalkthrough — ${source}`,
        },
      ],
      idempotencyKey: 'browser-continuation-course',
    });
    await h.ok('create_course', {
      title: 'Optional side course',
      objective: 'Use it later.',
      isPrimary: false,
      idempotencyKey: 'browser-continuation-optional',
    });
    await context.addInitScript((profile) => {
      localStorage.removeItem('dsa-prep-guest');
      localStorage.setItem('dsa-prep-profile', JSON.stringify(profile));
      localStorage.setItem('swe-os:onboarding-v1', '{"done":true}');
    }, user);

    let priorityOffline = false;
    await context.route('**/*', async (route) => {
      const incoming = route.request();
      const url = new URL(incoming.url());
      if (!['localhost', '127.0.0.1'].includes(url.hostname)) return route.abort();
      if (url.pathname === '/api/auth/verify') return route.fulfill({ json: { user } });
      if (url.pathname === '/api/learning-record') {
        if (priorityOffline && url.searchParams.get('view') === 'priority') {
          return route.fulfill({ status: 503, json: { error: 'Temporary error' } });
        }
        const response = await handleLearningRecordRequest({
          request: new Request(incoming.url(), {
            method: incoming.method(),
            headers: await incoming.allHeaders(),
            body: incoming.postData(),
          }),
          client: h.client,
          user,
          json: Response.json,
          now: h.now,
          gradeLearningCheck: async () =>
            JSON.stringify({
              result: 'solid',
              feedback: 'You identified who owns the state.',
              gaps: [],
            }),
        });
        return route.fulfill({ status: response.status, json: await response.json() });
      }
      if (url.pathname.startsWith('/api/')) return route.fulfill({ json: { mastery: {} } });
      return route.continue();
    });

    await page.goto('/dashboard');
    await expect(page.getByRole('heading', { name: 'Trace a spoken request' })).toBeVisible();
    await expect(page.getByRole('link', { name: resource.title })).toHaveAttribute('href', source);
    for (const width of [390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await expect(page.getByRole('button', { name: 'Start lesson' })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        width + 1
      );
      await page.screenshot({
        path: info.outputPath(`continuation-${width}.png`),
        animations: 'disabled',
      });
    }
    await page.getByRole('button', { name: 'Start lesson' }).click();
    await expect(page).toHaveURL(/\/record\/sessions\//);
    await expect(page.getByRole('heading', { name: 'Trace a spoken request' })).toBeVisible();
    await expect(page.getByText('Continue in ChatGPT', { exact: false })).toBeVisible();
    const sessionId = new URL(page.url()).pathname.split('/').at(-1);
    await page.getByRole('button', { name: 'State Machines' }).click();
    await expect(page.getByRole('heading', { name: 'Feynman teach-back' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Grade answer' })).toBeDisabled();
    for (const width of [390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.getByRole('button', { name: 'Grade answer' }).scrollIntoViewIfNeeded();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        width + 1
      );
      await page.screenshot({
        path: info.outputPath(`teach-back-${width}.png`),
        animations: 'disabled',
      });
    }
    await page
      .getByLabel('Your answer')
      .fill('A request owns its cancellation state and subscribers observe each change.');
    await page.getByRole('button', { name: 'Grade answer' }).click();
    await expect(page.getByText('Assessment saved', { exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Assessments' })).toBeVisible();
    const evidence = await h.ok('get_assessment_history', { sessionId });
    expect(evidence.items).toEqual([
      expect.objectContaining({ method: 'explain-back', sessionId }),
    ]);
    await page.getByRole('button', { name: 'Try an application question' }).click();
    await expect(page.getByRole('heading', { name: 'Apply it to a new scenario' })).toBeVisible();
    const { session } = await h.ok('start_learning_session', {
      kind: 'course-lesson',
      title: 'Same lesson from ChatGPT',
      courseId: course.id,
      lessonId: 'trace',
      idempotencyKey: 'browser-continuation-mcp-retry',
    });
    expect(session.id).toBe(sessionId);
    expect(h.count('learning_sessions')).toBe(1);
    await page.goto('/dashboard');
    await expect(page.getByRole('link', { name: 'Resume session' })).toBeVisible();
    await h.ok('update_learning_session', {
      sessionId,
      append: { nextSteps: ['Map the runtime first.', 'Trace the cancellation boundary.'] },
      idempotencyKey: 'browser-continuation-checkpoint',
    });
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await expect(page.getByRole('link', { name: 'Resume session' })).toHaveAttribute(
      'href',
      `/record/sessions/${sessionId}`
    );
    await expect(page.getByText('Trace the cancellation boundary.')).toBeVisible();
    priorityOffline = true;
    const failedRefresh = page.waitForResponse(
      (response) => response.url().includes('view=priority') && response.status() === 503
    );
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await failedRefresh;
    await expect(page.getByText('Trace the cancellation boundary.')).toBeVisible();

    await page.goto('/record#resources');
    await expect(page.getByText('Optional side course')).toBeHidden();
    await page.getByText('Browse other courses').click();
    await expect(page.getByText('Optional side course')).toBeVisible();
    await expect(page.getByRole('link', { name: resource.title })).toHaveCount(0);
    await page.getByLabel('Search readings').fill('Pace transcription');
    await page.getByLabel('Topic', { exact: true }).fill('Pace');
    await page.getByLabel('Status', { exact: true }).selectOption('saved');
    await page.getByRole('button', { name: 'Apply filters' }).click();
    await expect(page.getByRole('link', { name: resource.title })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Other reading 30' })).toHaveCount(0);

    await page.goto('/progress');
    await expect(page.getByText('Web practice mastery', { exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Learning record', exact: true })).toBeVisible();
    await expect(
      page.getByText('Sessions in progress', { exact: true }).locator('..').getByText('1')
    ).toBeVisible();
    expect(h.count('concept_mastery')).toBe(0);
    priorityOffline = false;
    h.now = new Date(h.now.getTime() + 4 * 86_400_000);
    await page.goto('/dashboard');
    await page.getByRole('link', { name: 'Start recall check' }).click();
    await expect(page.getByRole('heading', { name: 'Spaced recall' })).toBeVisible();
  } finally {
    h.close();
  }
});
