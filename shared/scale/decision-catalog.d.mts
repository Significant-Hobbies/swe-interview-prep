import type { Decision } from '../../src/features/scale/game/model';

export const SCALE_DECISION_GROUPS: readonly string[];
export const TOOLKIT: Decision[];
export const DECISIONS: Decision[];
export function scaleDecisionGroup(decision: Pick<Decision, 'id' | 'group'>): string;
