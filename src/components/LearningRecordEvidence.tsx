import { Link } from 'react-router-dom';

import type { LearningRecordProgress } from '../hooks/useLearningRecordView';

export function LearningRecordEvidence({
  data,
  error,
}: {
  data: LearningRecordProgress | null;
  error: string | null;
}) {
  const counts = data
    ? ([
        ['Finished studying', data.completedSessions],
        ['Currently studying', data.activeSessions],
        ['Topics and subjects assessed', data.assessedSubjects],
        ['Reviews due', data.dueReviews],
      ] as const)
    : [];
  return (
    <section className="section-rule mt-12 pt-6" aria-labelledby="record-progress">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 id="record-progress" className="text-lg font-semibold text-white">
          Learning record
        </h2>
        <Link to="/record" className="text-sm text-sky-300 hover:underline">
          Open learning record
        </Link>
      </div>
      <p className="mt-2 text-sm text-white/65">
        Study history and assessments from ChatGPT. Counts for web practice and spaced reviews
        appear above.
      </p>
      {error && (
        <p role="status" className="mt-3 text-sm text-rose-300">
          {error}
        </p>
      )}
      {data && (
        <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {counts.map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs text-white/60">{label}</dt>
              <dd className="mt-1 text-xl font-semibold tabular-nums text-white">{value}</dd>
            </div>
          ))}
        </dl>
      )}
      {data?.weekly && (
        <p className="mt-4 text-xs text-white/60">
          Last 7 days · Finished studying {data.weekly.completedSessions}{' '}
          {data.weekly.completedSessions === 1 ? 'time' : 'times'} · {data.weekly.assessments}{' '}
          assessments
        </p>
      )}
    </section>
  );
}
