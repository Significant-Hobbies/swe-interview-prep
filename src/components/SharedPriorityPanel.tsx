import { Target } from 'lucide-react';
import { Link } from 'react-router-dom';

import type { SharedLearningPriority } from '../hooks/useLearningRecordView';
import type { DailyLearningPriority } from '../lib/dailyPriority';
import { ContinueLearning, LessonReadingLinks, priorityAction } from './LearningContinuation';

export function SharedPriorityPanel({
  priority,
  webPractice,
}: {
  priority: SharedLearningPriority;
  webPractice?: DailyLearningPriority;
}) {
  const lesson = priority.kind === 'course-lesson' ? priority.lesson : null;
  const nextStep = priority.session?.nextSteps?.at(-1);
  return (
    <header aria-labelledby="daily-priority">
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-white/50">
        <span>Dashboard · Learn this today</span>
        <span className="font-mono text-xs">{priority.minutes} min · Learning record</span>
      </div>
      <div className="mt-6 border-y border-white/[0.08] py-8 sm:py-10">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1.35fr)_minmax(17rem,0.65fr)] lg:gap-12">
          <div>
            <div className="flex items-center gap-2 text-xs text-sky-300">
              <Target className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{priority.course?.title ?? 'Learning record'}</span>
            </div>
            <h1
              id="daily-priority"
              className="mt-4 text-3xl font-semibold tracking-tight text-white sm:text-5xl"
            >
              {lesson?.title ?? priority.objective}
            </h1>
            {lesson && (
              <p className="mt-4 text-sm leading-relaxed text-white/75 sm:text-base">
                {priority.objective}
              </p>
            )}
            <p className="mt-4 text-sm leading-relaxed text-white/65">{priority.rationale}</p>
            {nextStep && (
              <p className="mt-4 text-sm text-white/80">
                <strong>Where you stopped:</strong> {nextStep}
              </p>
            )}
            <div className="mt-7">
              <ContinueLearning
                key={`${priority.course?.id}:${priority.lesson?.id}:${priority.session?.id}`}
                action={priorityAction(priority)}
              />
            </div>
          </div>
          <PriorityDetails priority={priority} webPractice={webPractice} />
        </div>
      </div>
    </header>
  );
}

function PriorityDetails({
  priority,
  webPractice,
}: {
  priority: SharedLearningPriority;
  webPractice?: DailyLearningPriority;
}) {
  const firstReading = priority.lesson?.readings?.[0] ?? priority.resource;
  const evidence =
    priority.kind === 'course-lesson'
      ? 'Explain the concept in your own words, complete an exercise, or analyze a trade-off. Record what you demonstrated in ChatGPT.'
      : priority.evidenceRequired;
  return (
    <div className="border-t border-white/[0.08] pt-6 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
      {evidence && (
        <>
          <h2 className="text-xs font-medium text-white/60">Evidence required</h2>
          <p className="mt-2 text-sm leading-relaxed text-white/75">{evidence}</p>
        </>
      )}
      {firstReading && <LessonReadingLinks readings={[firstReading]} />}
      {webPractice && (
        <div className="mt-5 border-t border-white/[0.08] pt-4">
          <h2 className="text-xs font-medium text-white/60">Due web practice</h2>
          <p className="mt-2 text-sm text-white/75">{webPractice.objective}</p>
          <Link
            to={webPractice.action.href}
            className="inline-flex min-h-11 items-center text-sm text-sky-300 hover:underline"
          >
            {webPractice.action.label}
          </Link>
        </div>
      )}
    </div>
  );
}
