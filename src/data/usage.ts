import { expandedWords } from './curriculum';
import baseUsage from './usageBase.json';
export type Usage = { example: string; when: string; tip: string };
export const usage: Record<string, Usage> = {
  ...baseUsage,
  ...Object.fromEntries(expandedWords.map(word => [word.id, { example: word.example, when: word.when, tip: word.tip }])),
};

/** Match spoken usage detail to the explanation visible for this learner. */
export function usageNarrationCue(wordId: string, age: number) {
  return 'use-' + (age < 4 ? 'simple-' : '') + wordId;
}
