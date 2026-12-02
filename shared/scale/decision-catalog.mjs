/** @import { Decision } from '../../src/features/scale/game/model.ts' */

export const SCALE_DECISION_GROUPS = ['Compute', 'Data', 'Edge', 'Messaging', 'Reliability'];

/** @type {Decision[]} */
export const TOOLKIT = [
  {
    id: 'pool',
    group: 'Compute',
    components: ['app', 'pool', 'lb'],
    title: 'Pool database connections',
    subtitle: 'Bound concurrent database calls',
    hours: 10,
    upfront: 70,
    benefit:
      'Adds a shared 32-connection admission pool. Excess calls fail fast instead of stampeding the database.',
    tradeoff:
      'Adds 1ms per request. A small pool rejects useful work and can become the bottleneck; it does not create database capacity.',
  },
  {
    id: 'replicas',
    group: 'Data',
    components: ['db', 'replicas', 'shards'],
    title: 'Add a read replica',
    subtitle: 'Read capacity with replication lag',
    hours: 24,
    upfront: 160,
    benefit: 'Adds a separate read pool per primary, up to four replicas per shard.',
    tradeoff:
      'Each replica costs as much as its primary. Writes still use the primary; a 250ms replication window can serve stale reads.',
  },
  {
    id: 'shards',
    group: 'Data',
    components: ['db', 'replicas', 'shards'],
    title: 'Shard the database',
    subtitle: 'Split data and write contention',
    hours: 72,
    upfront: 400,
    benefit:
      'Doubles key partitions, up to eight. Each partition owns its primary and any read replicas.',
    tradeoff:
      'Multiplies database cost and increases engineering effort. Hot keys still overload one partition. Cross-shard transactions are outside this model.',
  },
  {
    id: 'queue',
    group: 'Messaging',
    components: ['app', 'queue', 'workers'],
    title: 'Add a job queue',
    subtitle: 'Acknowledge now, process later',
    hours: 24,
    upfront: 100,
    benefit:
      'Moves the workload’s background-job share into a bounded queue and includes one worker.',
    tradeoff:
      'Acknowledgement is not completion. Slow workers build backlog; a full queue rejects jobs. Transactional requests remain synchronous.',
  },
  {
    id: 'workers',
    group: 'Messaging',
    components: ['queue', 'workers', 'stream'],
    title: 'Add a worker',
    subtitle: 'Drain background work faster',
    hours: 8,
    upfront: 60,
    benefit: 'Adds one worker instance, up to eight. Requires a job queue or event stream.',
    tradeoff:
      'Adds $60/mo and more downstream pressure. Extra workers cannot fix a database bottleneck or a stream partition ceiling.',
  },
  {
    id: 'storage',
    group: 'Data',
    components: ['app', 'storage'],
    title: 'Add object storage',
    subtitle: 'Move blob requests out of MySQL',
    hours: 20,
    upfront: 100,
    benefit:
      'Routes the declared file/blob share to a separate object store instead of the relational database.',
    tradeoff:
      'Adds $90/mo. Blob requests pay 45ms service time; the object store has its own throughput ceiling. Transactional queries still need MySQL.',
  },
  {
    id: 'cdn',
    group: 'Edge',
    components: ['users', 'cdn', 'storage'],
    title: 'Add a CDN',
    subtitle: 'Serve eligible content at the edge',
    hours: 12,
    upfront: 80,
    benefit: 'Answers the workload’s public cacheable share before it reaches the app.',
    tradeoff:
      'Adds $120/mo. Personalized and write traffic still reaches origin. Assumes public content tolerates a 60-second TTL.',
  },
  {
    id: 'search',
    group: 'Data',
    components: ['app', 'search'],
    title: 'Add a search index',
    subtitle: 'Isolate search queries and indexing',
    hours: 36,
    upfront: 180,
    benefit: 'Routes declared search requests to a search cluster with a 1-second refresh window.',
    tradeoff:
      'Adds $220/mo. Index updates consume extra work and searches can be stale; low-search workloads gain little.',
  },
  {
    id: 'stream',
    group: 'Messaging',
    components: ['app', 'stream', 'workers'],
    title: 'Add stream partitions',
    subtitle: 'Replayable events and consumer lag',
    hours: 36,
    upfront: 180,
    benefit:
      'Starts a four-partition event log with one consumer, then doubles partitions up to sixteen. Replaces the job queue for background work if present.',
    tradeoff:
      'Adds retention and consumer lag. Producers can succeed while consumers lose expired messages. Workers and downstream storage still need capacity.',
  },
  {
    id: 'regions',
    group: 'Reliability',
    components: ['users', 'region', 'app'],
    title: 'Add a standby region',
    subtitle: 'Duplicate the application tier',
    hours: 48,
    upfront: 300,
    benefit: 'Creates a warm standby application region behind a regional traffic switch.',
    tradeoff:
      'Doubles app fleet cost and adds $150/mo. The data tier is shared; this is application-region resilience, not a replicated global database.',
  },
  {
    id: 'failover',
    group: 'Reliability',
    components: ['region', 'app'],
    title: 'Automate regional failover',
    subtitle: 'Restore routing after an outage',
    hours: 30,
    upfront: 200,
    benefit:
      'Cuts application-region failover from 30 seconds to 2 simulated seconds. Requires a standby region.',
    tradeoff:
      'Adds $100/mo and operational complexity. There is still a cutover outage, and shared database failure remains unprotected.',
  },
  {
    id: 'cache-scale',
    group: 'Edge',
    components: ['cache'],
    title: 'Scale the cache fleet',
    subtitle: 'More memory and cache concurrency',
    hours: 8,
    upfront: 80,
    benefit:
      'Doubles Redis instances, up to four, and improves working-set coverage within the declared cacheable share.',
    tradeoff:
      'Requires Redis. Multiplies cache cost; it cannot make writes or uncacheable data cacheable.',
  },
];

/** @type {Decision[]} */
export const DECISIONS = [
  {
    id: 'database',
    title: 'Upgrade MySQL',
    subtitle: 'More room on one machine',
    hours: 2,
    upfront: 40,
    benefit: 'Doubles concurrent database work. Useful for both reads and writes.',
    tradeoff: 'Recurring cost grows faster than capacity. Write contention remains.',
  },
  {
    id: 'index',
    title: 'Optimize the query path',
    subtitle: 'Do less work per request',
    hours: 36,
    upfront: 120,
    benefit: 'Profiles and indexes the repeated read path. Largest benefit for read-heavy traffic.',
    tradeoff: 'Takes engineering time. Index maintenance adds write work.',
  },
  {
    id: 'cache',
    title: 'Introduce Redis',
    subtitle: 'Keep repeat reads off MySQL',
    hours: 18,
    upfront: 80,
    benefit: 'Serves eligible repeat reads from memory. Warms gradually after deployment.',
    tradeoff:
      'Adds $180/mo. Low-cacheability workloads benefit less. Assumes eligible reads tolerate a 30-second TTL.',
  },
  {
    id: 'app',
    title: 'Upgrade the app server',
    subtitle: 'More compute, same architecture',
    hours: 1,
    upfront: 20,
    benefit: 'Doubles application concurrency without adding another service.',
    tradeoff: 'Does not increase database capacity. Larger machines become expensive.',
  },
  {
    id: 'horizontal',
    title: 'Add an app instance',
    subtitle: 'Spread requests across servers',
    hours: 8,
    upfront: 60,
    benefit: 'Adds an application instance and a load balancer on the first rollout.',
    tradeoff: 'Adds running cost. All instances still share the same database.',
  },
  ...TOOLKIT,
];

/** @param {Pick<Decision, 'id' | 'group'>} decision */
export function scaleDecisionGroup({ id, group }) {
  if (group) return group;
  if (id === 'app' || id === 'horizontal') return 'Compute';
  return id === 'cache' ? 'Edge' : 'Data';
}
