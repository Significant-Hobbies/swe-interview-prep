import { ArrowRight } from 'lucide-react';
import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import {
  learningRecordRequest,
  type LessonReading,
  type RecordSession,
  type SharedLearningPriority,
} from '../hooks/useLearningRecordView';
import { learningRecordPath } from '../hooks/useLearningRecordView';

const primaryClass =
  'inline-flex min-h-11 items-center gap-2 rounded-md bg-white px-5 py-2 text-sm font-medium text-black transition-colors hover:bg-white/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 disabled:opacity-50';
const secondaryClass =
  'inline-flex min-h-11 items-center gap-2 text-sm text-white/60 hover:text-white disabled:opacity-50';

type LearningAction =
  | { href: string; label: string }
  | { courseId: string; lessonId: string; label: string; startFresh?: true };

export function priorityAction(priority: SharedLearningPriority): LearningAction {
  if (priority.session) {
    return {
      href: learningRecordPath(
        priority.session.url ?? `/record/sessions/${encodeURIComponent(priority.session.id)}`
      ),
      label: priority.session.status === 'active' ? 'Resume session' : 'Open session',
    };
  }
  if (priority.course && priority.lesson?.canStart) {
    return { courseId: priority.course.id, lessonId: priority.lesson.id, label: 'Start lesson' };
  }
  return {
    href: learningRecordPath(priority.actionUrl),
    label: priorityActionLabel(priority.kind),
  };
}

function priorityActionLabel(kind: string) {
  if (kind === 'revision') return 'Start recall check';
  if (kind === 'resource') return 'Open reading';
  return 'Open next step';
}

export function ContinueLearning({
  action,
  secondary = false,
}: {
  action: LearningAction;
  secondary?: boolean;
}) {
  const navigate = useNavigate();
  const inflight = useRef(false);
  const key = useRef<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const buttonClass = secondary ? secondaryClass : primaryClass;

  if ('href' in action) {
    return (
      <Link to={action.href} className={buttonClass}>
        {action.label} <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Link>
    );
  }

  async function start() {
    if (inflight.current || 'href' in action) return;
    inflight.current = true;
    setBusy(true);
    setError(null);
    try {
      key.current ??= crypto.randomUUID();
      const { session } = await learningRecordRequest<{ session: RecordSession }>(
        new URLSearchParams({ view: 'start' }),
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            courseId: action.courseId,
            lessonId: action.lessonId,
            startFresh: action.startFresh,
            idempotencyKey: key.current,
          }),
        }
      );
      navigate(`/record/sessions/${encodeURIComponent(session.id)}`);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Could not start the lesson.');
    } finally {
      setBusy(false);
      inflight.current = false;
    }
  }

  return (
    <div>
      <button type="button" onClick={() => void start()} disabled={busy} className={buttonClass}>
        {busy ? 'Opening session…' : action.label}
        {!secondary && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
      </button>
      {error && (
        <p role="alert" className="mt-2 text-sm text-rose-300">
          {error}
        </p>
      )}
    </div>
  );
}

export function LessonReadingLinks({
  readings,
  limit,
}: {
  readings: LessonReading[];
  limit?: number;
}) {
  if (!readings.length) return null;
  return (
    <div className="mt-4">
      <p className="text-xs font-medium text-white/60">Reading</p>
      <ul className="mt-2 space-y-1.5 text-sm">
        {readings.slice(0, limit ?? readings.length).map((reading) => (
          <li key={reading.url}>
            <a
              href={reading.url}
              className="break-words text-sky-300 underline-offset-4 hover:underline"
            >
              {reading.title}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
