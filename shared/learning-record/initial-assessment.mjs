import { CONCEPT_BY_ID, domainOf } from './curriculum.mjs';
import { categoryOf } from './knowledge.mjs';

export const ONBOARDING_PRIORITY = 'Complete onboarding before starting a lesson.';

const prompts = [
  [
    'isolation-levels',
    'Alice and Bob are both on call. Each can go off call only if someone else stays on. Each transaction reads both rows and then updates only its own row. They run at the same time. What can go wrong, and how would you enforce the rule in Postgres?',
  ],
  [
    'idempotency',
    'A payment request times out and the client retries. Which identifier must survive the retry, where would you persist the result, and what would you return if the first request is still running?',
  ],
  [
    'booking-inventory',
    'Two customers try to reserve overlapping time ranges for the same room. Where would you enforce the booking rule, and what changes when a reservation is only a temporary hold?',
  ],
  [
    'replication',
    'After a user changes their display name, their next read occasionally returns the old name. How would you test whether replication lag is responsible, and how would you handle reads immediately after a write?',
  ],
  [
    'concurrency-design',
    'A voice app starts processing a new request while the previous one is still running. How would you make cancel-and-replace work if an old callback can arrive after cancellation?',
  ],
  [
    'retries-dlq',
    'A worker processes a queue of tasks. One malformed task always fails while another fails only when the downstream service is busy. What retry and failure-handling policy would you use for each?',
  ],
  [
    'complexity-analysis',
    'You have a stream of one million events and need the 100 users with the highest counts. Describe an approach and its time and memory costs. What changes if the distinct users no longer fit in memory?',
  ],
  [
    'web-mobile-engineering',
    'A learner opens the same page on a phone and a laptop. The phone loses its connection while saving an answer. What should the phone show, and how would you verify the saved state after reconnecting?',
  ],
  [
    'hybrid-search',
    'A search engine finds exact error codes and natural-language troubleshooting questions. How would you use lexical and semantic retrieval together, and how would you tell whether the combination improved results?',
  ],
  [
    'recall-latency-tradeoffs',
    'Your approximate vector search is fast but misses results from the exact search. How would you measure the tradeoff and choose a setting for a feature with a strict latency budget?',
  ],
  [
    'ab-testing-engineering',
    'A new landing page converts 6.1% of visitors and the old one converts 5.8%. What else would you need before deciding to ship the new page?',
  ],
  [
    'ml-lora',
    'You want to adapt a local model to a narrow task under a tight memory budget. What does LoRA change during training, and how would you decide whether to use it instead of full fine-tuning?',
  ],
  [
    'inference-cost-latency',
    'Your local model takes a long time to show the first token on some requests and generates slowly on others. Which measurements would separate those bottlenecks, and how would you compare two runtime configurations?',
  ],
  [
    'durable-agent-execution',
    'An agent performs three actions and its process exits after the second. One action sends a notification. What needs to be persisted for safe continuation, and what should happen on resume?',
  ],
  [
    'ml-evaluation',
    'A fine-tuned model improves on a task-specific test and gets worse on unrelated tasks. What evidence would you want before promoting it, and how would you decide what regression is acceptable?',
  ],
  [
    'testing-infrastructure',
    'Two versions of a change pass the same tests, but the results came from different commits and runtime configurations. What would you capture and rerun before trusting the comparison?',
  ],
  [
    'voice-audio-systems',
    'A voice feature feels slow and sometimes cuts people off mid-sentence. How would you separate capture, end-of-turn detection, transcription, and execution latency in your measurements?',
  ],
  [
    'product-analytics',
    'More learners start an assessment after a redesign, but fewer reach the first saved result. Which events and denominators would you use to find where the change hurt?',
  ],
  [
    'communication',
    'Tell me about an engineering decision you had to explain to someone with different priorities. What did they need to understand, how did you adapt the explanation, and how did you know it landed?',
  ],
];

export const INITIAL_ASSESSMENT_TITLE = 'Initial engineering assessment';

export function initialAssessmentPlan(knowledge, now) {
  return {
    version: '1',
    title: INITIAL_ASSESSMENT_TITLE,
    checks: prompts.map(([conceptId, question]) => {
      const concept = CONCEPT_BY_ID.get(conceptId);
      const state = knowledge.get(conceptId);
      return {
        topic: concept.name,
        areaId: domainOf(concept),
        subject: { conceptId },
        question,
        assessedLevel: state?.assessed_level ?? null,
        category: categoryOf(state, now),
      };
    }),
  };
}
