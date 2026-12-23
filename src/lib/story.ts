/* The event story's timing (EventStory.tsx, src/scripts/agency/story.js): each of `count` pieces has an equal share of
   the scroll. A piece rests for the first half of its share; in the second half the next one slides in over it. */
export interface StoryState {
  /** the piece whose words show */
  active: number;
  /** how far in each piece is, 0 (off stage) to 1 (in place) */
  arrived: number[];
}

const REST = 0.5;
const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));

export function storyAt(progress: number, count: number): StoryState {
  const at = clamp01(progress) * count;
  const arrived = Array.from({ length: count }, (_, i) => (i === 0 ? 1 : clamp01((at - (i - 1) - REST) / (1 - REST))));
  return { active: Math.max(0, arrived.filter((a) => a >= 0.5).length - 1), arrived };
}
