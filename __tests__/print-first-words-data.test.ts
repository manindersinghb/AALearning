import { readingPilot } from '../src/data/readingPilot';
import { readingExtension } from '../src/data/readingExtension';
import { pictureIds, printFirstWordCueText, printFirstWordLines, printFirstWords, selectFreshWords, type WordVowel } from '../src/data/printFirstWords';

const known = [...readingPilot.graphemes, ...readingExtension.graphemes].map(item => item.letter);
const practice = [...printFirstWords.guided, ...printFirstWords.freshPool];
const wordForCue = (cue: string) => printFirstWordCueText[cue]?.replace(/\.$/, '').toLowerCase();
function cueReferences(value: unknown): string[] {
  if (Array.isArray(value)) return value.flatMap(cueReferences);
  if (!value || typeof value !== 'object') return [];
  return Object.entries(value).flatMap(([key, item]) => key.endsWith('Cue') && typeof item === 'string' ? [item] : cueReferences(item));
}
function pairs<T>(items: T[]): T[][] {
  return items.flatMap((first, index) => items.slice(index + 1).map(second => [first, second]));
}

test('all target words are cumulative CVC applications with accurate short-vowel tags', () => {
  expect(known).toEqual(['m', 'a', 's', 't', 'p', 'i', 'n', 'o', 'c', 'd', 'g']);
  expect(printFirstWords.model.word).toBe('map');
  expect(printFirstWords.guided.map(item => item.word)).toEqual(['pig', 'pot', 'sad']);
  expect(printFirstWords.freshPool.map(item => item.word)).toEqual(['cat', 'cap', 'mat', 'gap', 'pin', 'dig', 'sit', 'mop', 'dot']);
  const allWords = [printFirstWords.model.word, ...practice.map(item => item.word)];
  expect(new Set(allWords).size).toBe(13);
  for (const word of allWords) {
    expect(word).toMatch(/^[mstpncdg][aio][mstpncdg]$/);
    expect([...word].every(letter => known.includes(letter))).toBe(true);
  }
  for (const item of practice) expect(item.vowel).toBe(item.word[1]);
  expect(printFirstWords.coachText).toContain('short a, short i and short o, hard c and hard g');
});

test('model, guided work and larger fresh pool have distinct targets with unambiguous authored picture choices', () => {
  expect(printFirstWords.guided).toHaveLength(3);
  expect(printFirstWords.freshPool).toHaveLength(9);
  expect(Object.keys(printFirstWords.model).sort()).toEqual(['explanationCue', 'picture', 'referenceCue', 'word']);
  expect(printFirstWords.model.picture).toBe('map');
  const demonstrated = new Set([printFirstWords.model.word, ...printFirstWords.guided.map(item => item.word)]);
  expect(printFirstWords.freshPool.every(item => !demonstrated.has(item.word))).toBe(true);
  const demonstratedCues = [printFirstWords.introCue, printFirstWords.guidedIntroCue, ...cueReferences(printFirstWords.model), ...cueReferences(printFirstWords.guided)];
  const demonstratedTokens = demonstratedCues.flatMap(cue => printFirstWordCueText[cue]?.toLowerCase().match(/\b[a-z]+\b/g) ?? []);
  expect(printFirstWords.freshPool.some(item => demonstratedTokens.includes(item.word))).toBe(false);
  expect(new Set(practice.map(item => item.id)).size).toBe(practice.length);
  for (const item of practice) {
    expect(item.choices).toHaveLength(2);
    expect(new Set(item.choices).size).toBe(2);
    expect(item.choices.every(id => pictureIds.includes(id))).toBe(true);
    expect(item.answer).toBe(item.word);
    expect(item.choices.filter(id => id === item.answer)).toHaveLength(1);
    expect(wordForCue(item.referenceCue)).toBe(item.word);
    expect(printFirstWordCueText[item.hintCue]?.length).toBeGreaterThan(45);
    expect(printFirstWordCueText[item.correctCue]?.toLowerCase()).toContain(item.word);
    expect(printFirstWordCueText[item.hintCue]).not.toBe(printFirstWordCueText[item.correctCue]);
  }
  expect(new Set(practice.map(item => printFirstWordCueText[item.hintCue])).size).toBe(practice.length);
  expect(new Set(printFirstWords.freshPool.map(item => item.choices.indexOf(item.answer)))).toEqual(new Set([0, 1]));
});

test('every allowable previous form yields five distinct words with the fixed blueprint and minimum repeats', () => {
  const pool = printFirstWords.freshPool;
  expect(printFirstWords.blueprint).toEqual(['a', 'a', 'i', 'i', 'o']);
  const byVowel = (vowel: WordVowel) => pool.filter(item => item.vowel === vowel);
  expect(['a', 'i', 'o'].map(vowel => byVowel(vowel as WordVowel).length)).toEqual([4, 3, 2]);
  const priorForms = pairs(byVowel('a')).flatMap(a => pairs(byVowel('i')).flatMap(i => byVowel('o').map(o => [...a, ...i, o])));
  expect(priorForms).toHaveLength(36);
  for (const previous of [[], ...priorForms]) {
    const previousIds = previous.map(item => item.id);
    const selected = selectFreshWords(previousIds);
    expect(selected).toHaveLength(5);
    expect(new Set(selected.map(item => item.id)).size).toBe(5);
    expect(selected.map(item => item.vowel)).toEqual(printFirstWords.blueprint);
    expect(selected.every(item => pool.some(candidate => candidate.id === item.id))).toBe(true);
    for (const vowel of ['a', 'i', 'o'] as const) {
      const quota = printFirstWords.blueprint.filter(tag => tag === vowel).length;
      const unseen = byVowel(vowel).filter(item => !previousIds.includes(item.id));
      const repeats = selected.filter(item => item.vowel === vowel && previousIds.includes(item.id));
      expect(repeats.length).toBe(Math.max(0, quota - unseen.length));
    }
  }
});

test('selection is deterministic, prioritizes unseen authored order and cannot mutate a current or canonical form', () => {
  const first = selectFreshWords();
  const previousIds = first.map(item => item.id), savedIds = [...previousIds];
  const next = selectFreshWords(previousIds);
  expect(first.map(item => item.word)).toEqual(['cat', 'cap', 'pin', 'dig', 'mop']);
  expect(next.map(item => item.word)).toEqual(['mat', 'gap', 'sit', 'pin', 'dot']);
  expect(selectFreshWords(previousIds)).toEqual(next);
  expect(previousIds).toEqual(savedIds);
  expect(selectFreshWords(['unrecognized', 'unrecognized'])).toEqual(first);
  expect(selectFreshWords(printFirstWords.freshPool.map(item => item.id))).toEqual(first);
  const originalPool = JSON.stringify(printFirstWords.freshPool);
  next[0]!.word = 'changed';
  next[0]!.choices.reverse();
  expect(JSON.stringify(printFirstWords.freshPool)).toBe(originalPool);
  expect(first.map(item => item.id)).toEqual(savedIds);
  expect(selectFreshWords(previousIds)[0]!.word).toBe('mat');
});

test('picture descriptions cover the whole art contract without literal target labels or narrated duplicates', () => {
  expect(pictureIds).toEqual(['map', 'pig', 'pot', 'sad', 'cat', 'cap', 'mat', 'gap', 'pin', 'dig', 'sit', 'mop', 'dot']);
  expect(printFirstWords.pictureIds).toEqual([...pictureIds]);
  expect(printFirstWords.pictures.map(item => item.id)).toEqual([...pictureIds]);
  expect(new Set(printFirstWords.pictures.map(item => item.description)).size).toBe(13);
  const usedPictures = new Set([printFirstWords.model.picture, ...practice.flatMap(item => item.choices)]);
  expect(usedPictures).toEqual(new Set(pictureIds));
  for (const picture of printFirstWords.pictures) {
    expect(picture.description.length).toBeGreaterThan(25);
    expect(picture.description).not.toMatch(new RegExp(`\\b${picture.id}\\b`, 'i'));
    expect(Object.values(printFirstWordCueText)).not.toContain(picture.description);
  }
  expect(printFirstWords.pictures.find(item => item.id === 'gap')?.description).toContain('blocks');
  expect(printFirstWords.pictures.find(item => item.id === 'mop')?.description).toContain('puddle');
});

test('all42 narration cues are closed ordinary text with explicit support and no assessment claim', () => {
  const lines = printFirstWordLines();
  expect(lines).toHaveLength(42);
  expect(new Set(cueReferences(printFirstWords))).toEqual(new Set(lines.map(item => item.cue)));
  expect(lines.filter(item => item.cue.startsWith('printword:word:'))).toHaveLength(13);
  for (const item of lines) {
    expect(item.cue).toMatch(/^printword:[a-z0-9-]+(?::[a-z0-9-]+)*$/);
    expect(item.text.trim()).toBe(item.text);
    expect(item.text.length).toBeGreaterThan(2);
    expect(item.text).not.toMatch(new RegExp('/[a-zæɪɑəɡ]+/', 'i'));
    if (item.cue.startsWith('printword:word:')) expect(item.text).toBe(`${item.cue.split(':').at(-1)![0]!.toUpperCase()}${item.cue.split(':').at(-1)!.slice(1)}.`);
  }
  expect(wordForCue(printFirstWords.model.referenceCue)).toBe(printFirstWords.model.word);
  expect(printFirstWordCueText[printFirstWords.introCue]).toContain('before opening a word reference');
  expect(printFirstWordCueText[printFirstWords.endingCue]).toContain('your own sentence');
  expect(printFirstWords.coachText).toContain('not evidence of independent reading, spoken pronunciation or fluency');
  expect(printFirstWords.coachText).toContain('one short-i word must repeat');
});
