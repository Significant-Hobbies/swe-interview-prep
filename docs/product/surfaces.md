# Product Surfaces

Inventory of user-facing routes and API endpoints. Implementation source of
truth is `src/App.tsx` (routes) and `functions/api/[[path]].js` + `handlers/`
(API). This page exists to give operators and agents a single map; if it
disagrees with code, code wins.

## Primary routes

| Route | Surface |
| --- | --- |
| `/` | Redirects to `/dashboard` |
| `/dashboard` | One deterministic daily learning priority with its rationale, time budget, evidence contract, and supporting session map |
| `/today` | Legacy redirect to `/dashboard` |
| `/learn`, `/learn/all` | Searchable high-level learning entry plus the complete concept catalogue |
| `/learn/inference` | Complete 42-section companion path through the canonical Learn Inference book |
| `/learn/notation` | Searchable formula, bound, unit, and notation reference |
| `/learn/map/:conceptId` | Accessible prerequisite, related-concept, and downstream-unlock topography |
| `/learn/papers` | Deterministic rotating primary-source programme and retrieval contracts |
| `/learn/role-fit` | Paste a job description, map exact requirement phrases to canonical concepts, compare them with learning evidence, and activate a sanitized role-focused plan |
| `/study/:focusKind/:focusId` | Account-scoped resumable Learn → Retrieve → Apply → Explain session |
| `/explore` | Concept/roadmap explorer |
| `/sweep`, `/sweep?domain=<tag>`, `/sweep?focus=role` | Breadth triage — rate every concept Known/Fuzzy/New; ROI ranking + domain muting. Role focus narrows the queue to the active role's direct and prerequisite concepts. Reachable from `/learn`, deliberately not in `SITE_NAV_ITEMS`. Model and deferred work: [`breadth-sweep.md`](breadth-sweep.md); open follow-up lives in [GitHub Issues](https://github.com/Significant-Hobbies/swe-interview-prep/issues) |
| `/practice` | Playground workspace with a selector over the complete canonical problem inventory |
| `/practice/all` | Complete drill catalogue and spaced-repetition reviews |
| `/playground` | Stable alias for the same Playground workspace |
| `/mock` | Timed mock interview |
| `/wars` | Play-first Software Wars hub; ratings, launch status, leaderboard, and history are progressively disclosed |
| `/wars/blitz` | Timed objective battle setup, match, result, and remediation |
| `/wars/tradeoff`, `/wars/tradeoff/:matchId` | Local preview, unranked solo-AI session, or authenticated live Tradeoff workbench using the shared Monaco + Excalidraw artifact tools |
| `/wars/challenge/:token` | Sanitized public challenge preview |
| `/wars/results/:slug` | Sanitized public match result |
| `/progress`, `/progress/all` | Web practice mastery and notes, alongside signed-in learning-record activity and assessment counts |
| `/record`, `/record/:kind/:id` | Personalized courses, session checkpoints, filterable saved reading, and assessed knowledge |
| `/build`, `/drills/:id` | BuildLab (hands-on build/drill workspace) |
| `/labs`, `/labs/:labId` | Lab catalog + configuration workshop + deterministic Systems Lab scenario runner |
| `/labs/decision/:labId` | Six local decision labs: inference capacity, capacity planning, evaluation confidence, model routing, RAG readiness, and inference benchmarking |
| `/library`, `/library/:repoSlug` | Embedded GitHub learning-library reader |
| `/sources`, `/sources/:id` | Unified learning-sources index |
| `/session/:date`, `/session/:date/:sessionId` | Adaptive learning session |
| `/learning`, `/learning/:slug` | In-product learning roadmap markdown (served from `docs/learning/`) |
| `/concepts/:id`, `/learn/:id` | Concept detail |
| `/roadmaps/:id` | Roadmap detail |
| `/projects/:id` | Project detail |
| `/share/roadmaps/:id` | Public shared roadmap |
| `/onboarding`, `/about`, `/privacy` | Static |
| `/login` | Product pitch page. Reachable, but **not** a gate — see below |

There is no `/build-lab` route.

## Navigation and focus

The shared primary hierarchy is **Dashboard, Learn, Practice, Wars**.
Dashboard resumes the learning loop, Learn provides search plus high-level path
discovery, Practice is the existing Playground with a full problem selector,
and Wars presents the one-minute and thirty-minute competitive formats.
Progress, Mock, Build Lab, Systems Labs, the public curriculum, complete
catalogues, sources, projects, and notes retain their existing URLs and remain
visible through contextual links or Browse.

The entry surfaces may be concise, but canonical inventory may not become
search-only, hidden, or coupled to a particular presentation. Stable detail
links, browse-all routes, generated catalogues, and public curriculum output
are part of the product contract.

Active `/practice`, `/playground`, `/drills/:id`, `/labs/:labId`, `/study/*`, `/wars/blitz*`, and
`/wars/tradeoff*` routes use the focused shell. It retains product identity,
settings/account access, keyboard navigation, and a visible exit, while hiding
the digest, setup/storage strips, and feedback trigger until the learner exits
the session.

## Access

**Every route above is open.** A visitor with no session is placed into guest
mode and lands on `/dashboard`; nothing asks them to sign in first. Signing in buys
durable learning and competitive state — so it appears as an
upgrade in the header, and as a strip that surfaces only once a guest has
progress worth losing.

Guest state is localStorage-only and namespaced per account, so signing in
adopts a guest pass rather than discarding it.

Systems Lab attempts are also account-scoped in localStorage. Decision receipts
and paper attempts use a separate versioned, account-scoped local evidence
store; resumable study sessions and mutable decision-lab drafts use a separate
continuity store and never rewrite immutable receipts. None adds a D1 table or
mastery API. A guest may
repair the bounded infrastructure configuration, predict, run, inspect
evidence, retry, and draft an explanation. The attempt stays labeled
mastery-pending until the configuration passes and an authenticated Feynman
grade is accepted; clicking through or guessing never writes FSRS credit. The
configuration validator and simulation make no API request.

**Guests make no authenticated API calls.** Every `AUTH_ACTIONS` request goes
through `src/lib/learningApi.ts`, which skips the call and resolves `null` when
there is no session — such a request could only ever 401, and its result is
discarded anyway. The client reads the auth/public split from
`shared/api/learning-registry.mjs`, the same list the server enforces, so
adding an action gates the client automatically.

Signed-in learners may synchronize their own artifacts, drills and project
records. These three actions bind every read/write to the authenticated user
and reject a mismatched account ID. Other learning actions retain the owner
gate; signing in does not grant access to the owner's library or hosted AI.

Outside an explicitly submitted AI action, the only request a guest makes is
one `GET /api/auth/verify` on their first load, which is how the app discovers
there is no session. It is not repeated. Role fit can use a learner-configured
OpenAI-compatible provider without a product session; the deployment provider
fallback remains owner-only.

Software Wars is the exception to that older learning-only request rule.
Guests may read public launch status, leaderboards, challenge previews, and
public results. Guest battles are local and unranked and do not write Elo or
FSRS state. Solo Tradeoff may call a learner-selected OpenAI-compatible
endpoint directly from the browser; its endpoint, model, key, AI artifacts,
debate, and feedback stay in React memory and disappear on reload. The
learner's existing non-secret local draft may still use the preview-draft
localStorage key. Ranked matches, history, ratings, challenge writes,
server-backed Tradeoff artifacts, media credentials, consent, and reports
require authentication.

### Legacy redirects

Listed in `src/App.tsx`: `/today` → `/dashboard`; `/roadmaps` → `/learn`;
`/concepts` → `/learn/all`; `/drills` → `/practice/all`; `/reviews`, `/review` →
`/practice/all?tab=reviews`; `/projects` → `/progress/all`; `/notes` →
`/progress/all?tab=notes`; `/vibe-learning` → `/playground`. Unknown paths
(`*`) fall back to `/dashboard`.

## API surface

### Production (Pages Functions)

The production Pages Function `functions/api/[[path]].js` serves only this
route set (anything else returns `404 API route not found`):

| Endpoint | Purpose | Auth |
| --- | --- | --- |
| `POST /api/auth/google` | Verify Google credential, issue httpOnly JWT cookie | — |
| `POST /api/auth/logout` | Clear the auth cookie | — |
| `GET /api/auth/verify` | Verify JWT | JWT |
| `GET /api/progress` | Progress rollups | JWT |
| `GET/POST /api/learning?action=…` | Consolidated learning API (see actions below) | JWT for auth actions |
| `POST /api/mcp` | Native MCP server: learning profile, knowledge state, courses, sessions, resources, assessments, curriculum gaps, adaptive daily priority, curriculum search, Software Wars availability and public rankings | Auth0 OAuth, `swe-interview-prep.read`; mutations also `swe-interview-prep.write` |
| `GET /api/learning-record?view=…` | Read-only learning record for the `/record` pages | JWT |
| `POST /api/learning-record?view=check` | Grade an answer to a product-selected question and save the assessment | Owner JWT, same origin |
| `GET /api/mcp/attempts` | Recent drill attempts: submitted code plus the statements the grader runs | Auth0 OAuth, `swe-interview-prep.read` |
| `GET /api/mcp/daily` | Product-computed daily learning priority for the ChatGPT connection | Auth0 OAuth, `swe-interview-prep.read` |
| `GET /api/mcp/progress` | Read-only concept, drill, explain-back, and activity projection | Auth0 OAuth, `swe-interview-prep.read` |
| `GET /api/mcp/verification` | Answer-free Socratic prompts for the current product-selected concept | Auth0 OAuth, `swe-interview-prep.read` |
| `GET /api/ai` | Public agent catalog (JSON) | — |
| `GET /api/wars/status` | Launch gates and validated content counts | — |
| `GET /api/wars/leaderboard/:mode` | Sanitized mode leaderboard | — |
| `GET /api/wars/results/:slug` | Sanitized public result | — |
| `GET /api/wars/challenges/:token` | Sanitized challenge preview | — |
| `GET /api/wars/ratings`, `GET /api/wars/history` | Private competitive profile | JWT |
| `/api/wars/blitz/matches/*` | Create, resume, answer, finalize, report, and share Blitz matches | JWT |
| `/api/wars/tradeoff/matches/*` | Schedule, check in, save/reveal artifacts, issue media credentials, record consent, vote, report, and read/share participant results | JWT |
| `POST /api/wars/challenges` | Create an opaque challenge link | JWT |
| `POST /api/wars/provider/realtimekit/webhook` | Provider lifecycle events | RealtimeKit signature |

`/api/learning?action=…` actions (`shared/api/learning-registry.mjs`):
public (no user auth) `gaps`, `critique`, `understanding`, `tag`, `role-fit`;
auth-required `activity`, `concepts`, `feynman`, `weekly`, `artifacts`,
`drills`, `projects`, `notes`, `profile`, `review-mastery`, `elo`,
`imported-reviews`.

`role-fit` accepts a job description only for the current request. Its response
is rejected unless every retained mapping names existing concept IDs and cites
an exact phrase present in the submitted text. The server does not persist the
posting or provider response. Activating a result stores only sanitized target
metadata in the learner profile and never writes mastery.

The learning record offers Feynman teach-backs, spaced recall, and application
questions for linked subjects. The Dashboard links due adaptive reviews to the
recall prompt. Signed-in answers use the deployment's AI grader and save
assessment evidence and gaps to the same record exposed by MCP. Opening a
prompt or reading a resource leaves assessed knowledge unchanged.
The MCP tool `get_current_learning_check` returns the same recommended
question and assessment method for a concept, free-text topic, or daily
priority. The agent can ask it and record the answer during the conversation.

### Dev / legacy handlers (`api/*.mjs`)

The Vercel-style `api/*.mjs` handlers (`chat`, `chats`, `notes`, `problems`,
`progress`, `learning`, `auth/*`) are **not** deployed by the Cloudflare Pages
Function. They exist for local-dev parity; in dev the Vite bridge
(`vite-plugin-local-ai.js`) serves `/api/chat`, `/api/chats`, `/api/notes`,
`/api/progress`, `/api/auth/*` and `/api/health` as stubs.

`/api/ai/chat` is the exception in the other direction: it is served **only**
by the Pages Function, so in dev it falls through the bridge and 404s. See
[`../development/setup.md`](../development/setup.md).

Wars local UI work uses the explicit browser-only unranked preview when the
Pages API is unavailable. API verification uses `pnpm dev:pages` with isolated
local D1; the separate realtime Worker uses `pnpm dev:wars-worker`. Preview
questions are not used in ranked matches.

## Machine / agent surfaces

These exist so crawlers and coding agents can read the product without JS:

| URL | Format |
| --- | --- |
| `/curriculum/` | Public HTML curriculum hub |
| `/curriculum/tracks/:id.html` | Crawlable track page |
| `/curriculum/roadmaps/:id.html` | Crawlable roadmap page |
| `/curriculum/concepts/:id.html` | Crawlable concept guide |
| `/curriculum/catalog.md` | Complete curriculum as Markdown |
| `/curriculum/catalog.json` | Structured curriculum inventory |
| `/llms.txt` | LLM index (curated) |
| `/llms-full.txt` | Full LLM index |
| `/index.md` | Homepage as markdown |
| `/api/ai` | JSON inventory of public surfaces |
| `/robots.txt` | Crawler directives |
| `/sitemap.xml` | Sitemap |

Source: canonical curriculum data projected by
`scripts/generate-public-curriculum.mjs` into `public/curriculum/`,
`public/llms.txt`, `public/llms-full.txt`, `public/index.md`,
`public/api-ai.json`, `public/robots.txt`, and `public/sitemap.xml`.

The ChatGPT connection proxies to the product's native MCP server at
`POST /api/mcp` ([ADR 0011](../architecture/decisions/0011-agent-writable-learning-record.md)).
Use the [learning vocabulary](overview.md#learning-vocabulary) when describing
curriculum and learner records.
The API calls a public course outline a `roadmap`. A built-in topic is a
`concept` and an additional topic is free text. The `domain` subject field
selects a track, and `session` records one entry in study history.
The product verifies the gateway's Auth0 token again, maps its Google subject
to `users.google_id` and scopes every query to that learner. Read tools need
`swe-interview-prep.read`; tools that change the record also need
`swe-interview-prep.write`. Tool schemas live in
`shared/learning-record/tools.mjs` and are enforced as advertised.

What the assistant can do:

- read and partially update the learner profile, including self-reported
  levels, targets and interest per concept, domain or free topic;
- read knowledge state, where untouched subjects are "unassessed" and
  self-reported levels never count as demonstrated;
- create, adapt and list personalized courses whose lessons reference
  curriculum concepts or free-text topics;
- record learning sessions with or without a course — lessons, reading or
  discussing a shared article, exploration — and append questions, insights,
  misconceptions, exercises and unresolved questions as they happen;
- save external resources (articles, papers, videos, docs, repositories,
  books), deduplicated by canonical URL;
- submit assessment evidence with provenance; only this changes an assessed
  level and schedules review;
- use `get_initial_assessment_plan` to run an answer-free baseline in chat.
  Each curriculum area contributes one representative topic. Use the
  learner's existing evidence where it answers the check, save new answers as
  topic assessments, and record the attempt in study history so another chat
  can continue it. Recommend courses and topics after reviewing the results;
- put onboarding first on future lesson requests by appending `Complete
  onboarding before starting a lesson.` to the learner's profile priorities.
  With this preference set, the profile returns `onboardingRequired` and the
  MCP daily priority returns `kind: "onboarding"` with an `initialAssessment`
  plan, so clients can start or resume directly from the existing priority tool.
  Remove the preference after completion or if the learner opts out;
- report curriculum gaps and receive a validated `concepts.json` entry for a
  pull request, without pausing the lesson;
- get one adaptive daily priority and override it with a recorded reason.

Every create-style mutation takes an `idempotencyKey` and is never applied
twice. A retry returns the current state of the records the first call
touched, marked `idempotentReplay` (one-time fields such as
`knowledgeBefore` are omitted; a record deleted since is reported as
deleted). If a call fails after part of it committed, the key stays reserved
and a retry reports it as in progress: re-read, then send any missing change
with a new key. Answer-free checks remain: no tool returns stored review
answers, expected outputs or reference solutions, which keeps the surface
compatible with [ADR 0005](../architecture/decisions/0005-socratic-no-solutions.md).
The older `GET /api/mcp/*` projections remain for compatibility.

The learner can see the same record at `/record` (courses, sessions and
resources have their own `/record/<kind>/<id>` pages, which are the deep links
the tools return). The signed-in Dashboard uses the same adaptive next step as
MCP when a personal learning record supplies it. Open its reading and start or
resume the course session from either client. The browser can start a session,
and ChatGPT can record checkpoint notes and assess the learner through MCP.
The two assessment systems remain independent. See
[ADR 0013](../architecture/decisions/0013-shared-learning-continuation.md).

## Learning catalog access

`/sources`, `/session/:date/:sessionId`, and `/library` are available to guests.
The sources feed and library content come from files committed to the repo.
Session progress stays local until you sign in.
