import { readingPilot, type ReadingKind, type ReadingGrapheme, type ReadingSoundsLesson, type ReadingBuilderLesson, type ReadingTextsLesson } from './readingPilot';
import { readingExtension } from './readingExtension';
import { printFirstWords, type PrintFirstWordsUnit } from './printFirstWords';
import { readingScenes } from './readingScenes';
import { readingNext } from './readingNext';
import { readingShortU } from './readingShortU';
import { readingConsonants } from './readingConsonants';

type ReadingContent = { lines: Readonly<Record<string, string>>; graphemes: ReadingGrapheme[] };
export type ReadingLessonDefinition = ReadingContent & (
  { mode: 'sounds'; lesson: ReadingSoundsLesson } |
  { mode: 'builder'; lesson: ReadingBuilderLesson } |
  { mode: 'texts'; lesson: ReadingTextsLesson } |
  { mode: 'word-meaning'; lesson: PrintFirstWordsUnit }
);

// Parent chapter IDs select an authored unit; no age or completion inference.
const lessons: Record<ReadingKind, ReadingLessonDefinition> = {
  'sound-links': { ...readingPilot, mode: 'sounds', lesson: readingPilot.sounds },
  'blend-and-build': { ...readingPilot, mode: 'builder', lesson: readingPilot.builder },
  'short-text': { ...readingPilot, mode: 'texts', lesson: readingPilot.texts },
  'more-sound-links': { ...readingExtension, mode: 'sounds', lesson: readingExtension.sounds },
  'more-blend-and-build': { ...readingExtension, mode: 'builder', lesson: readingExtension.builder },
  'more-short-text': { ...readingExtension, mode: 'texts', lesson: readingExtension.texts },
  'print-first-words': { lines: printFirstWords.lines, graphemes: [], mode: 'word-meaning', lesson: printFirstWords },
  'scene-texts': { ...readingScenes, mode: 'texts', lesson: readingScenes.texts },
  'short-e-links': { ...readingNext, mode: 'sounds', lesson: readingNext.sounds },
  'short-e-build': { ...readingNext, mode: 'builder', lesson: readingNext.builder },
  'short-e-text': { ...readingNext, mode: 'texts', lesson: readingNext.texts },
  'short-u-links': { ...readingShortU, mode: 'sounds', lesson: readingShortU.sounds },
  'short-u-build': { ...readingShortU, mode: 'builder', lesson: readingShortU.builder },
  'short-u-text': { ...readingShortU, mode: 'texts', lesson: readingShortU.texts },
  'r-k-v-links': { ...readingConsonants, mode: 'sounds', lesson: readingConsonants.sounds },
  'r-k-v-build': { ...readingConsonants, mode: 'builder', lesson: readingConsonants.builder },
  'r-k-v-text': { ...readingConsonants, mode: 'texts', lesson: readingConsonants.texts },
};
export function readingLessonFor(kind: ReadingKind): ReadingLessonDefinition { return lessons[kind]; }
