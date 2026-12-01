import { afterEach, beforeEach, expect, it } from 'vitest';

import roadmapsData from '../../src/data/roadmaps.json' with { type: 'json' };
import { handleLearningRecordRequest } from './browser-api.mjs';
import { createMcpHarness } from './mcp-test-harness.mjs';
import { roadmapCourseDraft } from './starter-course.mjs';

const origin = 'https://learn.example';
let h;
beforeEach(() => {
  h = createMcpHarness();
});
afterEach(() => h.close());

function browserStart(roadmapId, user = { id: 'alice' }, from = origin) {
  return handleLearningRecordRequest({
    request: new Request(`${origin}/api/learning-record?view=starter-course`, {
      method: 'POST',
      headers: { origin: from, 'content-type': 'application/json' },
      body: JSON.stringify({ roadmapId }),
    }),
    client: h.client,
    user,
    json: Response.json,
    now: h.now,
  });
}

it('keeps the complete concept coverage and order of each canonical roadmap', () => {
  for (const roadmap of roadmapsData.roadmaps) {
    const { lessons } = roadmapCourseDraft(roadmap.id);
    const canonical = roadmap.milestones.flatMap((milestone) => [...new Set(milestone.concepts)]);
    expect(lessons.flatMap((lesson) => lesson.conceptIds)).toEqual(canonical);
    expect(lessons.every((lesson) => lesson.conceptIds.length <= 4)).toBe(true);
    expect(lessons.length).toBeGreaterThan(0);
    expect(lessons.length).toBeLessThanOrEqual(100);
  }
});

it('converges when browser and MCP start from different roadmaps at the same time', async () => {
  const [web, mcp] = await Promise.all([
    browserStart('lld-practice'),
    h.ok('create_course', {
      roadmapId: 'prob-stats-30d',
      idempotencyKey: 'mcp-starter-course-concurrent',
    }),
  ]);
  const { course } = await web.json();
  expect(course.id).toBe(mcp.course.id);
  expect(course.isPrimary).toBe(true);
  expect(h.count('learning_courses')).toBe(1);
  expect(h.count('learning_assessments')).toBe(0);
  const { priority } = await h.ok('get_daily_learning_priority', {});
  expect(priority.course.id).toBe(course.id);
  const retry = await h.ok('create_course', {
    roadmapId: 'prob-stats-30d',
    idempotencyKey: 'mcp-starter-course-concurrent',
  });
  expect(retry.course.id).toBe(course.id);
  expect(retry.idempotentReplay).toBe(true);
});

it('resumes the learner’s primary course and checks scope and account ownership', async () => {
  const { course } = await h.ok('create_course', {
    title: 'Keep this primary',
    objective: 'Work through the existing plan.',
    idempotencyKey: 'mcp-manual-course',
  });
  const web = await browserStart('lld-practice');
  expect((await web.json()).course.id).toBe(course.id);
  expect((await browserStart('lld-practice', { id: 'bob', isOwner: false })).status).toBe(403);
  expect(
    (await browserStart('lld-practice', { id: 'alice' }, 'https://elsewhere.example')).status
  ).toBe(403);
  const denied = await h.call(
    'create_course',
    { roadmapId: 'lld-practice', idempotencyKey: 'read-only-mcp-course' },
    'alice.read.only'
  );
  expect(denied.error.code).toBe('insufficient_scope');
  expect(h.count('learning_courses')).toBe(1);
});
