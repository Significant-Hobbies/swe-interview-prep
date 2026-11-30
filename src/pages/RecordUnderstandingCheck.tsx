import { type FormEvent, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

import { learningRecordRequest, useLearningRecordView } from '../hooks/useLearningRecordView';
import { formatDate, Shell, Status } from './learningRecordParts';

const METHODS = {
  'explain-back': {
    title: 'Feynman teach-back',
    instruction: null,
  },
  'recall-check': {
    title: 'Spaced recall',
    instruction: 'Answer from memory before looking at your notes.',
  },
  'tradeoff-analysis': {
    title: 'Apply it to a new scenario',
    instruction: 'Describe what you would choose and why.',
  },
};

interface Check {
  id: string;
  method: keyof typeof METHODS;
  question: string;
  subject: { key: string; label: string };
}

interface Assessment {
  evaluation: string;
  outcome: string;
  gaps: string[];
}

interface Props {
  subjectKey: string;
  sessionId?: string;
  onSaved?: () => void;
}

export const checkButton =
  'inline-flex min-h-11 items-center justify-center rounded-md border border-white/15 px-4 py-2 text-sm text-white/85 hover:border-white/30 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 disabled:opacity-50';

export default function RecordUnderstandingCheck({ subjectKey }: Props) {
  return (
    <Shell back title="Understanding check" eyebrow="Learning record">
      <RecordCheck subjectKey={subjectKey} />
    </Shell>
  );
}

export function RecordCheck(props: Props) {
  const [attempt, setAttempt] = useState(0);
  return (
    <CheckRequest key={attempt} {...props} onRefresh={() => setAttempt((value) => value + 1)} />
  );
}

function CheckRequest({
  subjectKey,
  sessionId,
  onSaved,
  onRefresh,
}: Props & { onRefresh: () => void }) {
  const { data, ...status } = useLearningRecordView<{ check: Check }>(
    'check',
    subjectKey,
    sessionId
  );
  return (
    <>
      <Status {...status} />
      {data && (
        <CheckForm
          key={data.check.id}
          check={data.check}
          sessionId={sessionId}
          onSaved={onSaved}
          onRefresh={onRefresh}
        />
      )}
    </>
  );
}

function CheckForm({
  check,
  sessionId,
  onSaved,
  onRefresh,
}: {
  check: Check;
  sessionId?: string;
  onSaved?: () => void;
  onRefresh: () => void;
}) {
  const [response, setResponse] = useState('');
  const [assessment, setAssessment] = useState<Assessment | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const method = METHODS[check.method];

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!response.trim() || submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setError(null);
    const params = new URLSearchParams({ view: 'check', id: check.subject.key });
    if (sessionId) params.set('session', sessionId);
    try {
      const result = await learningRecordRequest<{ assessment: Assessment }>(params, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ checkId: check.id, response }),
      });
      setAssessment(result.assessment);
      onSaved?.();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Could not save your assessment.');
    } finally {
      setBusy(false);
      submitting.current = false;
    }
  }

  return (
    <div className="mt-5 max-w-2xl border-t border-white/10 py-5">
      <h2 className="text-lg font-semibold text-white">{method.title}</h2>
      {method.instruction && <p className="mt-1 text-sm text-white/60">{method.instruction}</p>}
      <p className="mt-4 break-words text-sm leading-6 text-white/85">{check.question}</p>
      {assessment ? (
        <CheckFeedback
          assessment={assessment}
          sessionId={sessionId}
          onApply={check.method === 'explain-back' ? onRefresh : undefined}
        />
      ) : (
        <form className="mt-4" onSubmit={(event) => void submit(event)}>
          <label className="block text-sm font-medium text-white/85">
            Your answer
            <textarea
              className="mt-2 block w-full rounded-md border border-white/15 bg-white/[0.04] p-3 text-base text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
              rows={4}
              value={response}
              onChange={(event) => setResponse(event.target.value)}
              maxLength={4000}
              readOnly={busy}
              required
            />
          </label>
          <div className="mt-3 flex flex-wrap gap-3">
            <button className={checkButton} type="submit" disabled={!response.trim() || busy}>
              {busy ? 'Grading…' : 'Grade answer'}
            </button>
            {error && (
              <button className={checkButton} type="button" onClick={onRefresh}>
                Reload question
              </button>
            )}
          </div>
          {error && (
            <p role="alert" className="mt-2 text-sm text-rose-300">
              {error}
            </p>
          )}
        </form>
      )}
    </div>
  );
}

function CheckFeedback({
  assessment,
  sessionId,
  onApply,
}: {
  assessment: Assessment;
  sessionId?: string;
  onApply?: () => void;
}) {
  const demonstrated = ['newly-learned', 'previously-known'].includes(assessment.outcome);
  return (
    <div
      role="status"
      className="mt-4 rounded-md border border-white/10 bg-white/[0.04] p-4 text-sm"
    >
      <p className="font-medium text-emerald-200">Assessment saved</p>
      <p className="mt-2 break-words text-white/85">{assessment.evaluation}</p>
      {assessment.gaps.length > 0 && (
        <ul className="mt-2 list-disc space-y-1 pl-5 text-white/65">
          {assessment.gaps.map((gap) => (
            <li key={gap}>{gap}</li>
          ))}
        </ul>
      )}
      {demonstrated && onApply && (
        <button type="button" className={`${checkButton} mt-3`} onClick={onApply}>
          Try an application question
        </button>
      )}
      {!sessionId && (
        <Link
          className="mt-3 inline-flex min-h-11 items-center text-sky-300 hover:underline"
          to="/dashboard"
        >
          Back to Dashboard
        </Link>
      )}
    </div>
  );
}
