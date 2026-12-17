import { readingPilot } from '../src/data/readingPilot';
import { readingExtension } from '../src/data/readingExtension';
import { readingScenes, readingScenesCueText, readingScenesLines } from '../src/data/readingScenes';

const tokens = (text: string) => text.match(/[A-Za-z]+/g) ?? [];
const passages = readingScenes.texts.passages;
function cueReferences(value: unknown): string[] {
  if (Array.isArray(value)) return value.flatMap(cueReferences);
  if (!value || typeof value !== 'object') return [];
  return Object.entries(value).flatMap(([key, item]) => key.endsWith('Cue') && typeof item === 'string' ? [item] : cueReferences(item));
}

test('three scene passages retain the eleven-letter inventory and a bounded child-word dictionary', () => {
  const letters = [...readingPilot.graphemes, ...readingExtension.graphemes].map(item => item.letter);
  expect(new Set(letters).size).toBe(11);
  expect(readingScenes.graphemes).toEqual([]);
  const dictionary = new Set(['Sam', 'sat', 'on', 'a', 'mat', 'A', 'cat', 'Dan', 'got', 'cap', 'map', 'Pam', 'can', 'dig', 'mop', 'and', 'Tim']);
  expect(passages).toHaveLength(3);
  expect(passages.map(passage => passage.id)).toEqual(['cat-on-sam', 'dan-cap-map', 'pam-tim-dig']);
  const usedWords = new Set<string>();
  for (const passage of passages) {
    expect(passage.text).toMatch(/^[A-Za-z .]+\.$/);
    expect(passage.text.split('.').filter(sentence => sentence.trim()).length).toBeGreaterThanOrEqual(2);
    for (const word of tokens(passage.text)) {
      usedWords.add(word);
      expect(dictionary.has(word)).toBe(true);
      expect([...word.toLowerCase()].every(letter => letters.includes(letter))).toBe(true);
    }
    expect(readingScenesCueText[passage.referenceCue]).toBe(passage.text);
  }
  expect(usedWords).toEqual(dictionary);
});

test('location answer belongs to the cat rather than the person in the preceding sentence', () => {
  const passage = passages[0]!;
  expect(passage.text).toBe('Sam sat on a mat. A cat sat on Sam.');
  expect(readingScenesCueText[passage.questionCue]).toBe('Where did the cat sit?');
  const catPlace = passage.text.match(/A cat sat (on [A-Za-z ]+)\./)?.[1];
  const personPlace = passage.text.match(/^Sam sat (on [A-Za-z ]+)\./)?.[1];
  expect(catPlace).toBe('on Sam');
  expect(personPlace).toBe('on a mat');
  expect(passage.choices.filter(choice => choice.correct).map(choice => choice.text)).toEqual([catPlace]);
  expect(passage.choices.find(choice => !choice.correct)?.text).toBe(personPlace);
  expect(readingScenesCueText[passage.hintCue]).toContain('last sentence');
});

test('last received object follows the got sequence without confusing the final sitting action', () => {
  const passage = passages[1]!;
  expect(passage.text).toBe('Dan got a cap. Dan got a map. Dan sat.');
  expect(readingScenesCueText[passage.questionCue]).toBe('What did Dan get last?');
  const objects = [...passage.text.matchAll(/Dan got (a [a-z]+)\./g)].map(match => match[1]);
  expect(objects).toEqual(['a cap', 'a map']);
  expect(passage.text.endsWith('Dan sat.')).toBe(true);
  expect(passage.choices.filter(choice => choice.correct).map(choice => choice.text)).toEqual([objects.at(-1)]);
  expect(passage.choices.find(choice => !choice.correct)?.text).toBe(objects[0]);
  expect(readingScenesCueText[passage.hintCue]).toContain('two sentences with got');
  for (const choice of passage.choices) {
    expect(readingScenesCueText[choice.feedbackCue]).toMatch(/sitting/i);
  }
});

test('the coordinated subject is read from the stated final ability rather than an invented event', () => {
  const passage = passages[2]!;
  expect(passage.text).toBe('Pam can dig. Sam can mop. Pam and Tim can dig.');
  expect(readingScenesCueText[passage.questionCue]).toBe('Who can dig in the last sentence?');
  const lastSentence = passage.text.split('.').filter(sentence => sentence.trim()).at(-1)!.trim();
  const coordinatedNames = lastSentence.match(/^([A-Z][a-z]+ and [A-Z][a-z]+) can dig$/)?.[1];
  expect(coordinatedNames).toBe('Pam and Tim');
  expect(passage.choices.filter(choice => choice.correct).map(choice => choice.text)).toEqual([coordinatedNames]);
  expect(passage.choices.find(choice => !choice.correct)?.text).toBe('Pam and Sam');
  const correct = passage.choices.find(choice => choice.correct)!;
  expect(readingScenesCueText[correct.feedbackCue]).toContain('able to do, not that they have done it');
  expect(readingScenesCueText[passage.hintCue]).toContain('And joins two names');
});

test('adult coaching introduces word uses and connected speech without turning familiar letters into a decoding claim', () => {
  const coach = readingScenes.texts.coachText;
  expect(coach).toContain('whole words a, on, and, sat and got');
  expect(coach).toContain('reduced vowel rather than the earlier short-a');
  expect(coach).toContain('final consonant blend');
  expect(coach).toContain('Sat is the past form of sit');
  expect(coach).toContain('Got is the past form of get');
  expect(coach).toContain('being able to do something');
  expect(coach).toContain('not show that an action happened or that two people acted at the same time');
  expect(coach).toContain('No isolated sound clips');
  expect(coach).toContain('does not demonstrate independent reading');
  expect(coach).toContain('Respect home-accent differences');
});

test('all sixteen canonical ordinary-text cues resolve exactly once with two explicit choices and varied answers', () => {
  const lines = readingScenesLines();
  expect(lines).toHaveLength(16);
  const references = cueReferences(readingScenes);
  expect(new Set(references).size).toBe(references.length);
  expect(new Set(references)).toEqual(new Set(lines.map(line => line.cue)));
  expect(passages.map(passage => passage.choices.findIndex(choice => choice.correct))).toEqual([0, 1, 0]);
  for (const passage of passages) {
    expect(passage.choices).toHaveLength(2);
    expect(new Set(passage.choices.map(choice => choice.id)).size).toBe(2);
    expect(new Set(passage.choices.map(choice => choice.text)).size).toBe(2);
    expect(passage.choices.filter(choice => choice.correct)).toHaveLength(1);
    for (const choice of passage.choices) {
      expect(readingScenesCueText[choice.feedbackCue]?.length).toBeGreaterThan(40);
      expect(choice.feedbackCue).toBe(`scenes:texts:${passage.id}:${choice.id}`);
    }
  }
  for (const line of lines) {
    expect(line.cue).toMatch(/^scenes:texts:(?:[a-z0-9-]+:)?[a-z0-9-]+$/);
    expect(line.text.trim()).toBe(line.text);
    expect(tokens(line.text).some(word => word.length > 1)).toBe(true);
    expect(line.text).not.toMatch(/[æɪɑəɡ]/);
    expect(readingScenesCueText[line.cue]).toBe(line.text);
    expect(line.cue in readingPilot.lines || line.cue in readingExtension.lines).toBe(false);
  }
});
