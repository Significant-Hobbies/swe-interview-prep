import { useEffect, useState } from 'react';

import { useAuth } from '../contexts/AuthContext';

export interface LessonReading {
  title: string;
  url: string;
  resourceId?: string;
}

export interface RecordSession {
  id: string;
  title: string;
  status: string;
  nextSteps?: string[];
  url?: string;
}

export interface SharedLearningPriority {
  kind: string;
  objective: string;
  rationale: string;
  evidenceRequired?: string;
  minutes: number;
  actionUrl: string;
  course: { id: string; title: string } | null;
  lesson: { id: string; title: string; readings?: LessonReading[]; canStart?: boolean } | null;
  session?: RecordSession | null;
  resource: LessonReading | null;
}

export interface LearningRecordProgress {
  completedSessions: number;
  activeSessions: number;
  assessedSubjects: number;
  dueReviews: number;
  weekly?: { completedSessions: number; assessments: number };
}

export async function learningRecordRequest<T>(
  params: URLSearchParams,
  options?: RequestInit
): Promise<T> {
  const response = await fetch(`/api/learning-record?${params}`, {
    ...options,
    credentials: 'include',
  });
  const body = await response.json().catch(() => null);
  if (!response.ok) throw new Error(body?.error || 'Could not reach the learning record.');
  return body as T;
}

type View =
  | 'priority'
  | 'progress'
  | 'resource-topics'
  | 'overview'
  | 'check'
  | 'course'
  | 'starter-course'
  | 'session'
  | 'resource'
  | 'gap';

export function useLearningRecordView<T>(view: View, id?: string, sessionId?: string) {
  const { user, loading: authLoading } = useAuth();
  const accountId = authLoading ? undefined : user?.id;
  const scope = accountId ? JSON.stringify([accountId, view, id, sessionId]) : null;
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<{
    scope: string;
    data: T | null;
    error: string | null;
  } | null>(null);

  useEffect(() => {
    if (!scope) return;
    const params = new URLSearchParams(id ? { view, id } : { view });
    if (sessionId) params.set('session', sessionId);
    let pending: AbortController | undefined;
    function refresh() {
      if (!scope) return;
      pending?.abort();
      const controller = new AbortController();
      pending = controller;
      void learningRecordRequest<T>(params, { signal: controller.signal })
        .then((data) => {
          if (!controller.signal.aborted) setResult({ scope, data, error: null });
        })
        .catch((error: Error) => {
          if (controller.signal.aborted) return;
          setResult((previous) =>
            previous?.scope === scope && previous.data !== null
              ? previous
              : { scope, data: null, error: error.message }
          );
        });
    }
    refresh();
    // Detail pages can pick up MCP changes while open. Keep the paginated overview stable.
    if (view !== 'overview' && view !== 'resource-topics' && view !== 'check')
      window.addEventListener('focus', refresh);
    return () => {
      pending?.abort();
      window.removeEventListener('focus', refresh);
    };
  }, [scope, view, id, sessionId, revision]);

  const current = scope && result?.scope === scope ? result : null;
  return {
    data: current?.data ?? null,
    error: current?.error ?? null,
    loading: authLoading || Boolean(scope && !current),
    signedIn: Boolean(user),
    refresh: () => setRevision((value) => value + 1),
  };
}

export function learningRecordPath(url?: string) {
  if (!url) return '/record';
  const origin = 'https://learn.significanthobbies.com';
  try {
    const resolved = new URL(url, origin);
    if (resolved.origin === origin) return `${resolved.pathname}${resolved.search}${resolved.hash}`;
  } catch {
    return '/record';
  }
  return '/record';
}
