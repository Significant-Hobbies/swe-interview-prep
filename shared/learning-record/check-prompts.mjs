import { verificationQuestions } from '../lib/daily-learning-projection.mjs';
import { CONCEPT_BY_ID } from './curriculum.mjs';
import { categoryOf } from './knowledge.mjs';

function chooseMethod(state, now) {
  const category = categoryOf(state, now);
  if (['due-for-review', 'needs-revision'].includes(category)) return 'recall-check';
  if (['previously-known', 'newly-learned'].includes(category)) return 'tradeoff-analysis';
  return 'explain-back';
}

function questionFor(subject, method) {
  const concept = CONCEPT_BY_ID.get(subject.key);
  const questions = concept ? verificationQuestions(concept) : [];
  if (method === 'recall-check') {
    return (
      questions.find(({ category }) => category === 'mechanism')?.prompt ??
      `From memory, what problem does ${subject.label} solve, and how does it solve it?`
    );
  }
  if (method === 'tradeoff-analysis') {
    const authored = questions.find(
      ({ category, source }) => category === 'application-tradeoff' && source === 'authored-review'
    );
    if (authored)
      return `${authored.prompt} Then change one constraint and explain how it affects your decision.`;
    return `Pick a system you haven’t used as an example for ${subject.label}. Describe a decision where it fits, then change one constraint and explain whether you would still use it.`;
  }
  return `Teach ${subject.label} in your own words. Explain how it works, then give a concrete example or a case where it breaks down.`;
}

export function learningCheckFor(subject, state, now) {
  const method = chooseMethod(state, now);
  return { method, question: questionFor(subject, method) };
}
