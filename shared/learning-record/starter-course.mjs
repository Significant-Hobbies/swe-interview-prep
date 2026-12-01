import roadmapsData from '../../src/data/roadmaps.json' with { type: 'json' };

import { CONCEPT_BY_ID, conceptUrl } from './curriculum.mjs';
import { notFound } from './schema.mjs';
import { createCourse } from './store.mjs';

const COURSE_CONCEPTS_PER_LESSON = 4;
const ROADMAPS = new Map(roadmapsData.roadmaps.map((roadmap) => [roadmap.id, roadmap]));

export function roadmapCourseDraft(roadmapId) {
  const roadmap = ROADMAPS.get(roadmapId);
  if (!roadmap) throw notFound('Choose an existing roadmap from the curriculum.');
  const lessons = [];
  for (const milestone of roadmap.milestones) {
    const conceptIds = [...new Set(milestone.concepts)];
    for (let index = 0; index < conceptIds.length; index += COURSE_CONCEPTS_PER_LESSON) {
      const block = conceptIds.slice(index, index + COURSE_CONCEPTS_PER_LESSON);
      const title = block.map((id) => CONCEPT_BY_ID.get(id).name).join(' · ');
      const previous = lessons.at(-1);
      lessons.push({
        id: `lesson-${lessons.length + 1}`,
        title: title.slice(0, 300),
        objective: milestone.goal,
        conceptIds: block,
        dependsOn: previous ? [previous.id] : [],
        notes:
          'Read first:\n' +
          block.map((id) => `${CONCEPT_BY_ID.get(id).name} — ${conceptUrl(id)}`).join('\n'),
      });
    }
  }
  return {
    title: roadmap.title,
    objective: roadmap.goal,
    notes: roadmap.description,
    lessons,
  };
}

export async function startStarterCourse(ctx, roadmapId) {
  const draft = { ...roadmapCourseDraft(roadmapId), isPrimary: true };
  return createCourse(ctx.db, ctx.userId, draft, { ...ctx, starterCourse: true });
}
