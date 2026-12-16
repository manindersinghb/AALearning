import { readingPilot, type ReadingKind, type ReadingGrapheme, type ReadingSoundsLesson, type ReadingBuilderLesson, type ReadingTextsLesson } from './readingPilot';
import { readingExtension } from './readingExtension';

type ReadingContent = { lines: Readonly<Record<string, string>>; graphemes: ReadingGrapheme[] };
export type ReadingLessonDefinition = ReadingContent & (
  { mode: 'sounds'; lesson: ReadingSoundsLesson } |
  { mode: 'builder'; lesson: ReadingBuilderLesson } |
  { mode: 'texts'; lesson: ReadingTextsLesson }
);

// Parent chapter IDs select an authored unit; no age or completion inference.
const lessons: Record<ReadingKind, ReadingLessonDefinition> = {
  'sound-links': { ...readingPilot, mode: 'sounds', lesson: readingPilot.sounds },
  'blend-and-build': { ...readingPilot, mode: 'builder', lesson: readingPilot.builder },
  'short-text': { ...readingPilot, mode: 'texts', lesson: readingPilot.texts },
  'more-sound-links': { ...readingExtension, mode: 'sounds', lesson: readingExtension.sounds },
  'more-blend-and-build': { ...readingExtension, mode: 'builder', lesson: readingExtension.builder },
  'more-short-text': { ...readingExtension, mode: 'texts', lesson: readingExtension.texts },
};
export function readingLessonFor(kind: ReadingKind): ReadingLessonDefinition { return lessons[kind]; }
