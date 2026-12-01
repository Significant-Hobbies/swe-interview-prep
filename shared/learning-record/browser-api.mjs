import { answerBrowserCheck, browserSessionSubjects, loadBrowserCheck } from './browser-checks.mjs';
import { adaptivePriority } from './recommend.mjs';
import { LearningRecordError, RESOURCE_STATUSES, invalid, s, validate } from './schema.mjs';
import { startStarterCourse } from './starter-course.mjs';
import * as store from './store.mjs';

const PAGE = 30;

const DETAIL_VIEWS = {
  course: (client, userId, id, ctx) => store.getCourse(client, userId, { courseId: id }, ctx),
  session: async (client, userId, id, ctx) => {
    const detail = await store.getSession(client, userId, { sessionId: id });
    return {
      ...detail,
      checkSubjects: ctx.canCheck ? browserSessionSubjects(detail.session) : [],
    };
  },
  resource: (client, userId, id) => store.getResource(client, userId, { resourceId: id }),
  gap: (client, userId, id) => store.getGap(client, userId, { gapId: id }),
};

const LIST_SECTIONS = {
  knowledge: (client, userId, cursor, ctx) =>
    store.getKnowledgeState(client, userId, { limit: 50, cursor }, ctx),
  courses: (client, userId, cursor) => store.listCourses(client, userId, { limit: PAGE, cursor }),
  sessions: (client, userId, cursor) => store.getHistory(client, userId, { limit: PAGE, cursor }),
  resources: (client, userId, cursor, _ctx, filters) =>
    store.listResources(client, userId, { limit: PAGE, cursor, ...filters }),
  gaps: (client, userId, cursor) => store.listGaps(client, userId, { limit: PAGE, cursor }),
};

const resourceFilters = s.object({
  q: s.text(200),
  topic: s.text(200),
  status: s.enumOf(RESOURCE_STATUSES),
});

const lessonStart = s.object(
  {
    courseId: s.id(),
    lessonId: s.id(),
    startFresh: { type: 'boolean' },
    idempotencyKey: s.text(128, { minLength: 8, pattern: '^[A-Za-z0-9._:-]+$' }),
  },
  ['courseId', 'lessonId']
);
const starterCourse = s.object({ roadmapId: s.id() }, ['roadmapId']);

async function parseLessonStart(request) {
  const args = validate(lessonStart, await readBody(request, 1_024));
  if (args.startFresh && !args.idempotencyKey)
    throw invalid('Starting fresh requires an idempotency key.');
  return args;
}

async function readBody(request, limit) {
  try {
    const reader = request.body?.getReader();
    if (!reader) throw invalid('The request must contain a JSON object.');
    let size = 0;
    let body = '';
    const decoder = new TextDecoder();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) {
        await reader.cancel();
        throw invalid('The request payload is too large.');
      }
      body += decoder.decode(value, { stream: true });
    }
    return JSON.parse(body + decoder.decode());
  } catch (error) {
    if (error instanceof SyntaxError) throw invalid('The request must contain a JSON object.');
    throw error;
  }
}

async function overview(client, userId, ctx) {
  const [profile, ...pages] = await Promise.all([
    store.getProfile(client, userId),
    ...Object.values(LIST_SECTIONS).map((load) => load(client, userId, undefined, ctx)),
  ]);
  const sections = Object.fromEntries(
    Object.keys(LIST_SECTIONS).map((key, index) => [key, pages[index]])
  );
  return { profile, ...sections, canCheck: ctx.canCheck };
}

function errorStatus(error) {
  if (error.code === 'grading_unavailable') return 503;
  if (error.code === 'not_found') return 404;
  if (error.code === 'version_conflict') return 409;
  return 400;
}

function readRecord(view, params, ctx) {
  const { db, userId, now } = ctx;
  if (view === 'overview') return overview(db, userId, ctx);
  if (view === 'priority') return adaptivePriority(ctx);
  if (view === 'progress') return store.getLearningRecordProgress(db, userId, now);
  if (view === 'resource-topics') return store.listResourceTopics(db, userId);
  if (view === 'starter-course') return readStarterCourse(ctx);
  if (Object.hasOwn(DETAIL_VIEWS, view)) {
    return DETAIL_VIEWS[view](db, userId, params.get('id') || '', ctx);
  }
  const section = params.get('section');
  if (view !== 'list' || !Object.hasOwn(LIST_SECTIONS, section)) throw invalid('Unknown view.');
  const filters =
    section === 'resources'
      ? validate(
          resourceFilters,
          Object.fromEntries(
            ['q', 'topic', 'status'].flatMap((key) => {
              const value = params.get(key)?.trim();
              return value ? [[key, value]] : [];
            })
          )
        )
      : undefined;
  return LIST_SECTIONS[section](db, userId, params.get('cursor') || undefined, ctx, filters);
}

async function readStarterCourse(ctx) {
  const course = await store.getPrimaryActiveCourse(ctx.db, ctx.userId);
  return {
    canStart: ctx.canCheck,
    activeCourse: course ? { id: course.id, title: course.title } : null,
  };
}

function recordMethodAllowed(view, method) {
  if (['check', 'starter-course'].includes(view)) return method === 'GET' || method === 'POST';
  return method === (view === 'start' ? 'POST' : 'GET');
}

async function writeRecord(view, request, url, ctx, json, headers) {
  if (!ctx.canCheck || request.headers.get('origin') !== url.origin) {
    return json({ error: 'Forbidden' }, { status: 403, headers });
  }
  if (!/^application\/json(?:\s*;|$)/iu.test(request.headers.get('content-type') ?? '')) {
    return json({ error: 'Use application/json' }, { status: 415, headers });
  }
  if (view === 'start') {
    const args = await parseLessonStart(request);
    return json(await store.startBrowserLesson(ctx.db, ctx.userId, args, ctx), { headers });
  }
  if (view === 'starter-course') {
    const { roadmapId } = validate(starterCourse, await readBody(request, 1_024));
    return json(await startStarterCourse(ctx, roadmapId), { headers });
  }
  const payload = await readBody(request, 25_000);
  const { searchParams } = url;
  const result = await answerBrowserCheck(
    ctx,
    searchParams.get('id'),
    searchParams.get('session'),
    payload,
    ctx.gradeLearningCheck,
    ctx.env
  );
  return json(result, { headers });
}

export async function handleLearningRecordRequest({
  request,
  client,
  user,
  json,
  now = new Date(),
  env,
  gradeLearningCheck,
}) {
  const headers = { 'cache-control': 'private, no-store' };
  const url = new URL(request.url);
  const view = url.searchParams.get('view') || 'overview';
  if (!recordMethodAllowed(view, request.method)) {
    return json({ error: 'Method not allowed' }, { status: 405, headers });
  }
  if (!user) return json({ error: 'Unauthorized' }, { status: 401, headers });
  const ctx = {
    now,
    userId: user.id,
    db: client,
    canCheck: user.isOwner !== false,
    gradeLearningCheck,
    env,
  };
  try {
    if (request.method === 'POST') {
      return await writeRecord(view, request, url, ctx, json, headers);
    }
    if (view === 'check') {
      if (!ctx.canCheck) return json({ error: 'Forbidden' }, { status: 403, headers });
      const { searchParams } = url;
      const { check } = await loadBrowserCheck(
        ctx,
        searchParams.get('id'),
        searchParams.get('session')
      );
      return json({ check }, { headers });
    }
    return json(await readRecord(view, url.searchParams, ctx), { headers });
  } catch (error) {
    if (error instanceof LearningRecordError) {
      return json(
        { error: error.message, code: error.code },
        { status: errorStatus(error), headers }
      );
    }
    throw error;
  }
}
