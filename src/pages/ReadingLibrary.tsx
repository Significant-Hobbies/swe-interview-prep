import { type FormEvent, useRef, useState } from 'react';

import { useLearningRecordView } from '../hooks/useLearningRecordView';
import { Section } from './learningRecordParts';
import type { Page } from './learningRecordTypes';
import { ReadingResults } from './ReadingResults';

const statuses = ['recommended', 'saved', 'reading', 'discussed', 'completed'];
const fieldClass =
  'min-h-11 w-full min-w-0 rounded-md border border-white/15 bg-black px-3 text-sm text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300';

export function ReadingLibrary({ initial }: { initial: Page }) {
  const [filters, setFilters] = useState('');
  const { data } = useLearningRecordView<{ topics: string[] }>('resource-topics');
  const form = useRef<HTMLFormElement>(null);

  function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const params = new URLSearchParams();
    for (const field of ['q', 'status', 'topic']) {
      const value = String(values.get(field) ?? '').trim();
      if (value) params.set(field, value);
    }
    setFilters(params.toString());
  }

  return (
    <Section id="resources" title="Reading">
      <form ref={form} onSubmit={apply} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="space-y-1 text-xs text-white/65">
          <span>Search readings</span>
          <input
            name="q"
            type="search"
            placeholder="Title, summary, or URL"
            maxLength={200}
            className={fieldClass}
          />
        </label>
        <label className="space-y-1 text-xs text-white/65">
          <span>Topic</span>
          <input
            name="topic"
            type="text"
            list="reading-topics"
            maxLength={200}
            className={fieldClass}
          />
          {data && (
            <datalist id="reading-topics">
              {data.topics.map((topic) => (
                <option key={topic} value={topic} />
              ))}
            </datalist>
          )}
        </label>
        <div className="space-y-1 text-xs text-white/65">
          <label htmlFor="reading-status" className="block">
            Status
          </label>
          <select id="reading-status" name="status" className={fieldClass}>
            <option value="">All statuses</option>
            {statuses.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-wrap items-end gap-x-3">
          <button
            type="submit"
            className="min-h-11 rounded-md border border-white/15 px-3 text-sm text-white hover:bg-white/5"
          >
            Apply filters
          </button>
          {filters && (
            <button
              type="button"
              onClick={() => {
                form.current?.reset();
                setFilters('');
              }}
              className="min-h-11 text-sm text-white/65 hover:text-white"
            >
              Clear
            </button>
          )}
        </div>
      </form>
      <ReadingResults key={filters} query={filters} initial={filters ? null : initial} />
    </Section>
  );
}
