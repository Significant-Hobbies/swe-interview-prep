import type { Architecture, Decision, Upgrade } from './model';

export type ExtraUpgrade =
  | 'pool'
  | 'replicas'
  | 'shards'
  | 'queue'
  | 'workers'
  | 'storage'
  | 'cdn'
  | 'search'
  | 'stream'
  | 'regions'
  | 'failover'
  | 'cache-scale';
export interface ExtraArchitecture {
  pool?: boolean;
  replicas?: number;
  shards?: number;
  queue?: boolean;
  workers?: number;
  storage?: boolean;
  cdn?: boolean;
  search?: boolean;
  stream?: number;
  regions?: boolean;
  failover?: boolean;
  cacheSize?: number;
}
export function prerequisite(a: Architecture, id: Upgrade): string | null {
  if (id === 'workers' && !a.queue && !a.stream) return 'Add a job queue or event stream first.';
  if (id === 'failover' && !a.regions) return 'Add a standby region first.';
  if (id === 'cache-scale' && !a.cache) return 'Introduce Redis first.';
  if (id === 'queue' && a.stream) return 'The event stream already handles background work.';
  return null;
}
export function extraAvailable(a: Architecture, id: Upgrade): boolean {
  if (prerequisite(a, id)) return false;
  switch (id) {
    case 'replicas':
      return (a.replicas ?? 0) < 4;
    case 'shards':
      return (a.shards ?? 1) < 8;
    case 'workers':
      return (a.workers ?? 0) < 8;
    case 'stream':
      return (a.stream ?? 0) < 16;
    case 'cache-scale':
      return (a.cacheSize ?? 1) < 4;
    default:
      return !a[id as keyof ExtraArchitecture];
  }
}
export function extraUpgrade(a: Architecture, id: Upgrade): Architecture {
  const n = { ...a };
  switch (id) {
    case 'replicas':
      n.replicas = (n.replicas ?? 0) + 1;
      break;
    case 'shards':
      n.shards = (n.shards ?? 1) * 2;
      break;
    case 'workers':
      n.workers = (n.workers ?? 1) + 1;
      break;
    case 'cache-scale':
      n.cacheSize = (n.cacheSize ?? 1) * 2;
      break;
    case 'stream':
      n.stream = n.stream ? n.stream * 2 : 4;
      n.queue = false;
      n.workers ||= 1;
      break;
    case 'queue':
      n.queue = true;
      n.workers ||= 1;
      break;
    case 'pool':
    case 'storage':
    case 'cdn':
    case 'search':
    case 'regions':
    case 'failover':
      n[id] = true;
      break;
  }
  return n;
}
export function complexity(a: Architecture): number {
  return (
    (a.instances - 1) * 2 +
    (a.cache ? 3 : 0) +
    (a.pool ? 1 : 0) +
    (a.replicas ?? 0) * (a.shards ?? 1) * 2 +
    ((a.shards ?? 1) - 1) * 4 +
    (a.queue ? 3 : 0) +
    (a.workers ?? 0) +
    (a.storage ? 2 : 0) +
    (a.cdn ? 2 : 0) +
    (a.search ? 4 : 0) +
    (a.stream ? 6 : 0) +
    (a.regions ? 8 : 0) +
    (a.failover ? 4 : 0)
  );
}
export function projectHours(a: Architecture, d: Decision): number {
  return Math.ceil(d.hours * (1 + complexity(a) / 100));
}
export function extraCost(a: Architecture): number {
  const db = 45 * 2.8 ** a.database;
  return (
    db * ((a.shards ?? 1) * (1 + (a.replicas ?? 0)) - 1) +
    (a.pool ? 25 : 0) +
    (a.queue ? 40 : 0) +
    (a.workers ?? 0) * 60 +
    (a.storage ? 90 : 0) +
    (a.cdn ? 120 : 0) +
    (a.search ? 220 : 0) +
    (a.stream ? 50 * a.stream : 0) +
    (a.regions ? 150 + 24 * 2.6 ** a.app * a.instances : 0) +
    (a.failover ? 100 : 0) +
    (a.cache ? 180 * ((a.cacheSize ?? 1) - 1) : 0)
  );
}
export function validExtras(a: Architecture): boolean {
  for (const field of ['pool', 'queue', 'storage', 'cdn', 'search', 'regions', 'failover'] as const)
    if (a[field] !== undefined && typeof a[field] !== 'boolean') return false;
  const ranges = {
    replicas: [0, 1, 2, 3, 4],
    shards: [1, 2, 4, 8],
    workers: [0, 1, 2, 3, 4, 5, 6, 7, 8],
    stream: [0, 4, 8, 16],
    cacheSize: [1, 2, 4],
  };
  for (const [key, values] of Object.entries(ranges)) {
    const value = a[key as keyof typeof ranges];
    if (value !== undefined && !values.includes(value)) return false;
  }
  return (
    !(a.failover && !a.regions) &&
    !(a.cacheSize && a.cacheSize > 1 && !a.cache) &&
    !(a.queue && a.stream) &&
    !((a.queue || a.stream) && !a.workers) &&
    !((a.workers ?? 0) > 0 && !a.queue && !a.stream)
  );
}
