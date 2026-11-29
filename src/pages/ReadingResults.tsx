import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

import { learningRecordRequest } from '../hooks/useLearningRecordView';
import { Empty, Pill, recordHref } from './learningRecordParts';
import type { Page } from './learningRecordTypes';

export function ReadingResults({ query, initial }: { query: string; initial: Page | null }) {
  const [page, setPage] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(!initial);
  const pending = useRef<AbortController | null>(null);
  const load = useCallback(
    async (cursor?: string) => {
      if (pending.current) return;
      const controller = new AbortController();
      pending.current = controller;
      setBusy(true);
      setError(null);
      const params = new URLSearchParams(query);
      params.set('view', 'list');
      params.set('section', 'resources');
      if (cursor) params.set('cursor', cursor);
      try {
        const next = await learningRecordRequest<Page>(params, { signal: controller.signal });
        if (controller.signal.aborted) return;
        setPage((previous) => {
          const rows = cursor ? [...(previous?.items ?? []), ...next.items] : next.items;
          return { ...next, items: [...new Map(rows.map((item) => [item.id, item])).values()] };
        });
      } catch (error) {
        if (!controller.signal.aborted) {
          setError(error instanceof Error ? error.message : 'Could not load readings.');
        }
      } finally {
        if (pending.current === controller) {
          pending.current = null;
          if (!controller.signal.aborted) setBusy(false);
        }
      }
    },
    [query]
  );

  useEffect(() => {
    if (!initial) void load();
    return () => {
      pending.current?.abort();
      pending.current = null;
    };
  }, [initial, load]);

  return (
    <div className="mt-5" aria-busy={busy}>
      {page?.items.length ? (
        <ul className="divide-y divide-white/5">
          {page.items.map((resource) => (
            <li
              key={resource.id}
              className="flex flex-wrap items-baseline justify-between gap-3 py-3"
            >
              <Link
                to={recordHref('resources', resource.id)}
                className="text-white hover:underline"
              >
                {resource.title}
              </Link>
              <span className="flex items-center gap-2">
                <Pill>{resource.kind}</Pill>
                <Pill tone={resource.status === 'completed' ? 'emerald' : 'muted'}>
                  {resource.status}
                </Pill>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        page && (
          <Empty>
            {query
              ? 'No readings match these filters.'
              : 'Saved articles and papers will appear here.'}
          </Empty>
        )
      )}
      {error && (
        <p role="alert" className="mt-3 text-xs text-rose-300">
          {error}
        </p>
      )}
      {(page?.nextCursor || error || busy) && (
        <button
          type="button"
          disabled={busy}
          onClick={() => void load(page?.nextCursor ?? undefined)}
          className="mt-4 min-h-11 rounded border border-white/15 px-3 text-xs text-white/70 hover:text-white disabled:opacity-50"
        >
          {busy ? 'Loading readings…' : error ? 'Try again' : 'Show more'}
        </button>
      )}
    </div>
  );
}
