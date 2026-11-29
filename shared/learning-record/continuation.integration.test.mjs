import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { handleLearningRecordRequest } from './browser-api.mjs';
import { createMcpHarness } from './mcp-test-harness.mjs';

let h;
let nonce;
const key = () => `continuation-${++nonce}`;
const origin = 'https://learn.example';
const get = (view, user) => browser(view, {}, user);
const start = (args, user, from = origin) =>
  browser(
    'start',
    {
      method: 'POST',
      headers: { origin: from, 'content-type': 'application/json' },
      body: JSON.stringify(args),
    },
    user
  );

function browser(view, init, user = { id: 'alice' }) {
  return handleLearningRecordRequest({
    request: new Request(`${origin}/api/learning-record?view=${view}`, init),
    client: h.client,
    user,
    json: Response.json,
    now: h.now,
  });
}

async function setup() {
  const { resource } = await h.ok('save_learning_resource', {
    url: 'https://example.org/required?utm_source=library',
    title: 'Owner saved title',
    topics: ['Engineering Study'],
    status: 'saved',
    idempotencyKey: key(),
  });
  const { course } = await h.ok('create_course', {
    title: 'Primary course',
    objective: 'Learn and apply',
    lessons: [
      {
        id: 'first',
        title: 'Start here',
        conceptIds: ['hybrid-search'],
        notes:
          'Optional https://example.org/optional\n\nRead first:\nSource: https://example.org/required#intro\n\nFurther reading:\n[External lab](https://example.org/lab)\nhttps://alice:pass@example.org/private',
      },
      { id: 'later', title: 'Follow up', dependsOn: ['first'] },
    ],
    idempotencyKey: key(),
  });
  return { resource, course, target: { courseId: course.id, lessonId: 'first' } };
}

beforeEach(() => {
  h = createMcpHarness();
  nonce = 0;
});
afterEach(() => h.close());

describe('shared learning continuation', () => {
  it('uses an older owned reading and the same course and session links in web and MCP', async () => {
    const { resource, course, target } = await setup();
    const response = await get('priority');
    const { isError, ...mcp } = await h.ok('get_daily_learning_priority', {});
    expect(isError).toBe(false);
    expect(await response.json()).toEqual(mcp);
    expect(mcp.priority.lesson.readings).toEqual([
      { title: resource.title, url: 'https://example.org/required#intro', resourceId: resource.id },
      { title: 'Optional', url: 'https://example.org/optional' },
      { title: 'External lab', url: 'https://example.org/lab' },
    ]);
    expect(mcp.priority.actionUrl).toBe(course.url);
    const created = await start(target);
    expect(created.status).toBe(200);
    const { session } = await created.json();
    expect(session.resourceIds).toEqual([]);
    expect(session.readings[0]).toEqual(mcp.priority.lesson.readings[0]);
    await h.ok('update_learning_session', {
      sessionId: session.id,
      append: { nextSteps: ['Try without notes'] },
      idempotencyKey: key(),
    });
    h.now = new Date(h.now.getTime() + 30 * 86_400_000);
    const priority = await (await get('priority')).json();
    expect(priority.priority.session).toMatchObject({
      id: session.id,
      nextSteps: ['Try without notes'],
    });
    expect(priority.priority.actionUrl).toBe(session.url);
    const detail = await (await get(`course&id=${course.id}`)).json();
    expect(detail.course.activeSession).toEqual(priority.priority.session);
    expect(detail.course.lessons[0].readings).toEqual(priority.priority.lesson.readings);
  });

  it('keeps the active session reading first when course material is revised', async () => {
    const { course, target } = await setup();
    await h.ok('create_course', {
      title: 'Optional material',
      objective: 'Explore it later',
      isPrimary: false,
      lessons: [{ id: 'optional', title: 'Optional lesson' }],
      idempotencyKey: key(),
    });
    const { session } = await (await start(target)).json();
    await h.ok('update_course', {
      courseId: course.id,
      upsertLessons: [
        {
          id: 'first',
          title: 'Start here',
          conceptIds: ['hybrid-search'],
          notes: 'Read first:\nhttps://example.org/new-reading',
        },
      ],
      idempotencyKey: key(),
    });
    const { priority, alternatives } = await h.ok('get_daily_learning_priority', {});
    expect(priority.session.id).toBe(session.id);
    expect(priority.lesson.readings.map((reading) => reading.url)).toEqual([
      'https://example.org/required#intro',
      'https://example.org/new-reading',
    ]);
    expect(alternatives.some((choice) => choice.course?.title === 'Optional material')).toBe(false);
    const detail = await (await get(`course&id=${course.id}`)).json();
    expect(detail.course.lessons[0].readings).toEqual(priority.lesson.readings);
  });

  it('converges across concurrent browser/MCP starts and keeps explicit fresh starts distinct', async () => {
    const { target } = await setup();
    const [browserResponse, mcp] = await Promise.all([
      start(target),
      h.ok('start_learning_session', { ...target, title: 'First', idempotencyKey: key() }),
    ]);
    const web = await browserResponse.json();
    expect(web.session.id).toBe(mcp.session.id);
    expect(h.count('learning_sessions')).toBe(1);
    const freshArgs = { ...target, startFresh: true, idempotencyKey: key() };
    const fresh = await (await start(freshArgs)).json();
    expect(fresh.session.id).not.toBe(web.session.id);
    expect((await (await start(freshArgs)).json()).session.id).toBe(fresh.session.id);
    expect((await (await start(target)).json()).session.id).toBe(fresh.session.id);
    expect(h.count('learning_sessions')).toBe(2);
  });

  it('replays a browser start that reused a session even after that session closes', async () => {
    const { target } = await setup();
    const { session } = await h.ok('start_learning_session', {
      ...target,
      title: 'Start in ChatGPT',
      idempotencyKey: key(),
    });
    const browserArgs = { ...target, idempotencyKey: key() };
    const first = await (await start(browserArgs)).json();
    expect(first.session.id).toBe(session.id);
    await h.ok('complete_learning_session', { sessionId: session.id, idempotencyKey: key() });
    const replay = await (await start(browserArgs)).json();
    expect(replay.session).toMatchObject({ id: session.id, status: 'completed' });
    expect(h.count('learning_sessions')).toBe(1);
    const newAttempt = await (await start({ ...target, idempotencyKey: key() })).json();
    expect(newAttempt.session.id).not.toBe(session.id);
  });

  it('links an override to a valid destination even without a startable lesson', async () => {
    const { course } = await setup();
    await h.ok('override_daily_learning_priority', {
      chosen: { objective: 'Do a focused reading' },
      reason: 'Learner chose a new objective.',
      idempotencyKey: key(),
    });
    expect((await (await get('priority')).json()).priority.actionUrl).toMatch(/\/record$/u);
    await h.ok('override_daily_learning_priority', {
      chosen: { objective: 'Inspect follow-up', courseId: course.id, lessonId: 'later' },
      reason: 'Browse a lesson before beginning.',
      idempotencyKey: key(),
    });
    const { priority } = await (await get('priority')).json();
    expect(priority.actionUrl).toBe(course.url);
    expect(priority.lesson.canStart).toBe(false);
    expect(priority.session).toBeNull();
  });

  it('tells MCP which requested changes were deferred when resuming', async () => {
    const { course, target } = await setup();
    const first = await (await start(target)).json();
    const args = {
      ...target,
      title: 'New label',
      lessonStatus: 'completed',
      resources: [{ url: 'https://example.org/new', title: 'New reading' }],
      idempotencyKey: key(),
    };
    const second = await h.ok('start_learning_session', args);
    expect(second.session.id).toBe(first.session.id);
    expect(second.resumed).toBe(true);
    expect(second.ignoredOnResume).toEqual(
      expect.arrayContaining(['lessonStatus', 'resources', 'title'])
    );
    expect((await h.ok('get_course', { courseId: course.id })).course.lessons[0].status).toBe(
      'active'
    );
    const replay = await h.ok('start_learning_session', args);
    expect(replay).toMatchObject({
      session: { id: first.session.id },
      idempotentReplay: true,
      resumed: true,
      ignoredOnResume: second.ignoredOnResume,
      resumePolicy: second.resumePolicy,
    });
    expect(h.count('learning_resources')).toBe(1);
  });

  it('protects browser mutations and filters or counts only the signed-in learner’s records', async () => {
    const { resource, target } = await setup();
    expect((await start(target, null)).status).toBe(401);
    expect((await start(target, { id: 'bob', isOwner: false })).status).toBe(403);
    expect((await start(target, { id: 'alice' }, 'https://other.example')).status).toBe(403);
    expect((await start(target, { id: 'bob' })).status).toBe(404);
    expect((await start({ ...target, lessonId: 'later' })).status).toBe(409);
    expect((await start({ ...target, startFresh: true })).status).toBe(400);
    expect(h.count('learning_sessions')).toBe(0);
    const filters = 'list&section=resources&q=saved&topic=Engineering%20Study&status=saved';
    expect((await (await get(filters)).json()).items.map(({ id }) => id)).toEqual([resource.id]);
    expect((await (await get(filters, { id: 'bob' })).json()).items).toEqual([]);
    expect(await (await get('resource-topics')).json()).toEqual({ topics: ['Engineering Study'] });
    const { session } = await (await start(target)).json();
    await h.ok('complete_learning_session', { sessionId: session.id, idempotencyKey: key() });
    expect((await h.ok('get_learning_resource', { resourceId: resource.id })).resource.status).toBe(
      'saved'
    );
    await h.ok('submit_assessment', {
      subject: { conceptId: 'hybrid-search' },
      method: 'explain-back',
      outcome: 'needs-revision',
      demonstratedLevel: 'beginner',
      evaluation: 'Revisit the merging step.',
      idempotencyKey: key(),
    });
    const progress = await (await get('progress')).json();
    expect(progress).toEqual({
      completedSessions: 1,
      activeSessions: 0,
      assessedSubjects: 1,
      dueReviews: 1,
      weekly: { completedSessions: 1, assessments: 1 },
    });
    expect((await (await get('progress', { id: 'bob' })).json()).assessedSubjects).toBe(0);
  });
});
