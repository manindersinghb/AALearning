import { learningPaths, type AgeBand, type CurriculumLesson } from './curriculum';

export const pathTopics = ['english', 'math', 'stories'] as const;
export type PathTopic = (typeof pathTopics)[number];

/** Placement is a recommendation only. Unsupported ages need explicit selection. */
export function recommendedAgePath(age: number | undefined) {
  if (age === undefined || !Number.isInteger(age)) return undefined;
  return learningPaths.find(path => age >= path.minAge && age <= path.maxAge);
}

/** Keep catalog order and expose only lessons from this placement and topic. */
export function lessonsForPathTopic(
  catalog: readonly CurriculumLesson[],
  pathId: AgeBand,
  topic: PathTopic,
  age?: number,
) {
  const path = learningPaths.find(item => item.id === pathId);
  if (!path) return [];
  // When actual age is inside the placement, respect finer lesson age ranges.
  // An explicit placement outside the recommendation uses the chosen band.
  const ageApplies = age !== undefined && recommendedAgePath(age)?.id === pathId;
  return catalog.filter(lesson => lesson.subject === topic && (
    ageApplies
      ? lesson.minAge <= age! && lesson.maxAge >= age!
      : lesson.minAge <= path.maxAge && lesson.maxAge >= path.minAge
  ));
}

export function topicsForPath(
  catalog: readonly CurriculumLesson[],
  pathId: AgeBand,
  age?: number,
) {
  return pathTopics.filter(topic => lessonsForPathTopic(catalog, pathId, topic, age).length > 0);
}

