import { adaptivePriority } from './recommend.mjs';
import { LearningRecordError, RESOURCE_STATUSES, invalid, s, validate } from './schema.mjs';
import * as store from './store.mjs';

const PAGE = 30;

const DETAIL_VIEWS = {
  course: (client, userId, id, ctx) => store.getCourse(client, userId, { courseId: id }, ctx),
  session: (client, userId, id) => store.getSession(client, userId, { sessionId: id }),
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

async function parseLessonStart(request) {
  try {
    const body = await request.text();
    if (body.length > 1_024) throw invalid('Lesson start payload is too large.');
    const args = validate(lessonStart, JSON.parse(body));
    if (args.startFresh && !args.idempotencyKey)
      throw invalid('Starting fresh requires an idempotency key.');
    return args;
  } catch (error) {
    if (error instanceof SyntaxError) throw invalid('Lesson start must contain a JSON object.');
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
  return { profile, ...sections };
}

function errorStatus(error) {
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

export async function handleLearningRecordRequest({
  request,
  client,
  user,
  json,
  now = new Date(),
}) {
  const headers = { 'cache-control': 'private, no-store' };
  const url = new URL(request.url);
  const view = url.searchParams.get('view') || 'overview';
  const start = view === 'start';
  if (request.method !== (start ? 'POST' : 'GET')) {
    return json({ error: 'Method not allowed' }, { status: 405, headers });
  }
  if (!user) return json({ error: 'Unauthorized' }, { status: 401, headers });
  const ctx = { now, userId: user.id, db: client };
  try {
    if (start) {
      if (user.isOwner === false || request.headers.get('origin') !== url.origin) {
        return json({ error: 'Forbidden' }, { status: 403, headers });
      }
      if (!/^application\/json(?:\s*;|$)/iu.test(request.headers.get('content-type') ?? '')) {
        return json({ error: 'Use application/json' }, { status: 415, headers });
      }
      const args = await parseLessonStart(request);
      return json(await store.startBrowserLesson(client, user.id, args, ctx), { headers });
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
