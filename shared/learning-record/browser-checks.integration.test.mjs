import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { handleLearningRecordRequest } from './browser-api.mjs';
import { createMcpHarness } from './mcp-test-harness.mjs';

const origin = 'https://learn.example';
let harness;
let grade;

beforeEach(() => {
  harness = createMcpHarness();
  grade = vi.fn(async () =>
    JSON.stringify({ result: 'solid', feedback: 'The mechanism was explained.', gaps: [] })
  );
});
afterEach(() => harness.close());

function request(view, { body, from = origin, user = { id: 'alice' } } = {}) {
  return handleLearningRecordRequest({
    request: new Request(`${origin}/api/learning-record?${view}`, {
      method: body ? 'POST' : 'GET',
      headers: { origin: from, 'content-type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    }),
    client: harness.client,
    user,
    json: Response.json,
    now: harness.now,
    gradeLearningCheck: grade,
  });
}

async function study() {
  return harness.ok('start_learning_session', {
    title: 'Pagination and time windows',
    conceptIds: ['pagination'],
    topics: ['Outbox delivery windows'],
    idempotencyKey: 'browser-check-study',
  });
}

it('moves from teach-back to transfer and recall using evidence shared with MCP', async () => {
  const { session } = await study();
  const view = `view=check&id=pagination&session=${session.id}`;
  const { check } = await (await request(view)).json();
  expect(check.method).toBe('explain-back');
  const initialMcpCheck = await harness.ok('get_current_learning_check', {
    conceptId: 'pagination',
  });
  expect(initialMcpCheck.recommendedCheck).toEqual({
    method: check.method,
    question: check.question,
  });
  expect(Object.keys(check).sort()).toEqual(['id', 'method', 'question', 'subject']);
  expect(harness.count('learning_assessments')).toBe(0);
  const body = {
    checkId: check.id,
    response: 'I use the last result as a stable seek cursor and request rows below it.',
  };
  await expect(request(view, { body }).then((response) => response.json())).resolves.toMatchObject({
    assessment: { method: 'explain-back', sessionId: session.id, response: body.response },
  });
  await request(view, { body });
  expect(grade).toHaveBeenCalledTimes(1);
  expect(harness.count('learning_assessments')).toBe(1);
  expect((await request(view, { body: { ...body, response: 'Different answer' } })).status).toBe(
    409
  );
  const history = await harness.ok('get_assessment_history', { sessionId: session.id });
  expect(history.items).toEqual([
    expect.objectContaining({
      provenance: expect.objectContaining({ recordedVia: 'web' }),
      demonstratedLevel: 'intermediate',
    }),
  ]);
  const transfer = (await (await request(view)).json()).check;
  expect(transfer.method).toBe('tradeoff-analysis');
  expect(transfer.question).not.toBe(check.question);
  const transferMcpCheck = await harness.ok('get_current_learning_check', {
    conceptId: 'pagination',
  });
  expect(transferMcpCheck.recommendedCheck).toEqual({
    method: transfer.method,
    question: transfer.question,
  });
  await harness.ok('complete_learning_session', {
    sessionId: session.id,
    idempotencyKey: 'browser-check-study-completed',
  });
  harness.now = new Date(harness.now.getTime() + 4 * 86_400_000);
  const { priority } = await (await request('view=priority')).json();
  expect(priority).toMatchObject({
    kind: 'revision',
    actionUrl: 'https://learn.significanthobbies.com/record/checks/pagination',
  });
  const recallView = 'view=check&id=pagination';
  const recall = (await (await request(recallView)).json()).check;
  expect(recall.method).toBe('recall-check');
  const recallMcpCheck = await harness.ok('get_current_learning_check', {});
  expect(recallMcpCheck.recommendedCheck).toEqual({
    method: recall.method,
    question: recall.question,
  });
  expect(recallMcpCheck.recordWith).toContain('method "recall-check"');
  await request(recallView, { body: { ...body, checkId: recall.id } });
  const evidence = await harness.ok('get_knowledge_state', {
    subjects: [{ conceptId: 'pagination' }],
  });
  expect(evidence.items[0].evidenceCount).toBe(2);
  expect(Date.parse(evidence.items[0].reviewDueAt)).toBeGreaterThan(harness.now.getTime());
  expect(harness.count('concept_mastery')).toBe(0);
});

it('keeps topic checks scoped and saves nothing without a valid answer and grade', async () => {
  const { session } = await study();
  const { checkSubjects } = await (await request(`view=session&id=${session.id}`)).json();
  const topic = checkSubjects.find((subject) => subject.label === 'Outbox delivery windows');
  const view = `view=check&id=${encodeURIComponent(topic.key)}&session=${session.id}`;
  const { check } = await (await request(view)).json();
  const topicMcpCheck = await harness.ok('get_current_learning_check', { topic: topic.label });
  expect(topicMcpCheck.recommendedCheck).toEqual({
    method: check.method,
    question: check.question,
  });
  const body = {
    checkId: check.id,
    response: 'The worker claims the row before attempting delivery.',
  };
  expect((await request(view, { body, user: null })).status).toBe(401);
  expect((await request(view, { body, user: { id: 'bob', isOwner: false } })).status).toBe(403);
  expect((await request(view, { body, user: { id: 'bob' } })).status).toBe(404);
  expect((await request(view, { body, from: 'https://other.example' })).status).toBe(403);
  expect((await request(view, { body: { ...body, response: ' ' } })).status).toBe(400);
  expect((await request(view, { body: { ...body, checkId: '0'.repeat(64) } })).status).toBe(409);
  expect(grade).not.toHaveBeenCalled();
  grade.mockResolvedValueOnce('Unstructured output');
  expect((await request(view, { body })).status).toBe(503);
  expect(harness.count('learning_assessments')).toBe(0);
  expect((await request(view, { body })).status).toBe(200);
});
