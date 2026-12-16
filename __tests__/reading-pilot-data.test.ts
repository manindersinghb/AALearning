import { readingCueText, readingLines, readingPilot } from '../src/data/readingPilot';

const words = (text: string) => text.match(/[A-Za-z]+/g) ?? [];
const cueWord = (cue: string) => readingCueText[cue]?.replace(/[.!?]$/, '').toLowerCase();
const introduced = [...readingPilot.sounds.letters, ...readingPilot.builder.newLetters];

function cueReferences(value: unknown): string[] {
  if (Array.isArray(value)) return value.flatMap(cueReferences);
  if (!value || typeof value !== 'object') return [];
  return Object.entries(value).flatMap(([key, item]) => key.endsWith('Cue') && typeof item === 'string' ? [item] : cueReferences(item));
}

test('the cumulative inventory names seven letter forms and only whole-word reference audio', () => {
  expect(readingPilot.sounds.letters).toEqual(['m', 'a', 's', 't']);
  expect(readingPilot.builder.newLetters).toEqual(['p', 'i', 'n']);
  expect(readingPilot.graphemes.map(item => item.letter)).toEqual(introduced);
  expect(new Set(introduced).size).toBe(7);
  expect(readingPilot.graphemes.map(item => [item.letter, item.capital])).toEqual([
    ['m', 'M'], ['a', 'A'], ['s', 'S'], ['t', 'T'], ['p', 'P'], ['i', 'I'], ['n', 'N'],
  ]);
  const referencePositions = [0, 0, 0, 1, 0, 1, 2];
  readingPilot.graphemes.forEach((item, index) => {
    expect(readingCueText[item.referenceCue]).toMatch(/^[A-Z][a-z]+\.$/);
    expect(cueWord(item.referenceCue)?.[referencePositions[index]!]).toBe(item.letter);
  });
  expect(readingPilot.sounds.coachText).toContain('do not add an extra vowel or use a letter name');
  expect(readingPilot.builder.coachText).toContain('middle sound of pin');
  expect(readingPilot.builder.coachText).toContain('last sound of pan');
  expect(readingPilot.texts.coachText).toContain('capital S, P and T');
});

test('sound-link answers name the requested sound position and use only introduced distractors', () => {
  const rounds = readingPilot.sounds.rounds;
  expect(rounds.map(round => [round.word, round.position, round.answer])).toEqual([
    ['mat', 'first', 'm'], ['am', 'first', 'a'], ['sat', 'first', 's'], ['at', 'last', 't'],
  ]);
  expect(new Set(rounds.map(round => round.id)).size).toBe(rounds.length);
  expect(new Set(rounds.map(round => round.word)).size).toBe(rounds.length);
  for (const round of rounds) {
    expect([...round.word].every(letter => readingPilot.sounds.letters.includes(letter))).toBe(true);
    expect(cueWord(round.referenceCue)).toBe(round.word);
    expect(round.answer).toBe(round.position === 'first' ? round.word[0] : round.word.at(-1));
    expect(round.choices).toHaveLength(3);
    expect(new Set(round.choices).size).toBe(round.choices.length);
    expect(round.choices).toContain(round.answer);
    expect(round.choices.every(letter => readingPilot.sounds.letters.includes(letter))).toBe(true);
    expect(readingCueText[round.promptCue]).toContain(round.position);
    expect(readingCueText[round.promptCue]).toContain('whole word');
    expect(readingCueText[round.hintCue]).not.toBe(readingCueText[round.correctCue]);
  }
  expect(readingCueText[rounds[0]!.hintCue]).toContain('lips');
  expect(readingCueText[rounds[1]!.hintCue]).toContain('open first sound');
  expect(readingCueText[rounds[2]!.hintCue]).toContain('hiss');
  expect(readingCueText[rounds[3]!.hintCue]).toContain('final quick sound');
});

test('word building is solvable VC/CVC encoding with varied positions and useful change hints', () => {
  const rounds = readingPilot.builder.rounds;
  expect(rounds.map(round => round.word)).toEqual(['am', 'at', 'mat', 'sat', 'pat', 'pan', 'pin', 'tin']);
  expect(new Set(rounds.map(round => round.id)).size).toBe(rounds.length);
  expect(new Set(rounds.map(round => round.word)).size).toBe(rounds.length);
  for (const round of rounds) {
    expect(round.word).toMatch(/^[mstpn]?[ai][mstpn]$/);
    expect(cueWord(round.referenceCue)).toBe(round.word);
    expect(new Set(round.tiles).size).toBe(round.tiles.length);
    expect(round.tiles.every(letter => introduced.includes(letter))).toBe(true);
    expect([...round.word].every(letter => round.tiles.includes(letter))).toBe(true);
    expect(round.tiles.some(letter => !round.word.includes(letter))).toBe(true);
    expect(round.tiles.slice(0, round.word.length).join('')).not.toBe(round.word);
    expect(readingCueText[round.correctCue]?.toLowerCase()).toContain(round.word);
    expect(readingCueText[round.hintCue]?.length).toBeGreaterThan(40);
    expect(readingCueText[round.hintCue]).not.toBe(readingCueText[round.correctCue]);
  }
  // The sequence demonstrates adding a sound, then changing beginning, ending and middle sounds.
  expect(rounds[2]!.word).toBe(`m${rounds[1]!.word}`);
  expect(readingCueText[rounds[3]!.hintCue]).toContain('first letter');
  expect(readingCueText[rounds[5]!.hintCue]).toContain('at the end');
  expect(readingCueText[rounds[6]!.hintCue]).toContain('in the middle');
  expect(readingPilot.builder.coachText).toContain('spelling/encoding practice, not evidence');
  expect(readingCueText[readingPilot.builder.introCue]).toContain('spelling practice');
});

test('short print-first texts are controlled by both graphemes and taught sound values', () => {
  const passages = readingPilot.texts.passages;
  expect(passages.map(passage => passage.text)).toEqual([
    'Sit, Sam. Sam sat. Sit, Pam. Pam sat.',
    'Sit, Sam. Sam sat. Sit, Tim. Tim sat.',
  ]);
  const controlledDictionary = new Set(['Sit', 'Sam', 'sat', 'Pam', 'Tim']);
  expect(new Set(passages.map(passage => passage.id)).size).toBe(passages.length);
  for (const passage of passages) {
    expect(passage.text).toMatch(/^[A-Za-z ,.]+$/);
    expect(passage.text.split('.').filter(sentence => sentence.trim())).toHaveLength(4);
    for (const token of words(passage.text)) {
      expect(controlledDictionary.has(token)).toBe(true);
      expect([...token.toLowerCase()].every(letter => introduced.includes(letter))).toBe(true);
      expect(token.toLowerCase()).toMatch(/^[mstpn][ai][mstpn]$/);
      if (token[0] === token[0]?.toUpperCase()) {
        expect(readingPilot.graphemes.some(item => item.capital === token[0])).toBe(true);
      }
    }
    expect(readingCueText[passage.referenceCue]).toBe(passage.text);
  }
  // This is a new print application of known links; it is not a copied word-building answer.
  expect(readingPilot.builder.rounds.map(round => round.word)).not.toContain('sit');
  expect(readingPilot.texts.coachText).toContain('outside the controlled child text');
  expect(readingPilot.texts.coachText).toContain('does not show independent reading');
});

test('comprehension variants ask different event-order questions with targeted feedback', () => {
  const first = readingPilot.texts.passages[0]!;
  const last = readingPilot.texts.passages[1]!;
  expect(readingCueText[first.questionCue]).toBe('Who sat first?');
  expect(readingCueText[last.questionCue]).toBe('Who sat last?');
  for (const [passage, eventIndex] of [[first, 0], [last, 1]] as const) {
    const sitters = [...passage.text.matchAll(/([A-Z][a-z]+) sat\./g)].map(match => match[1]);
    const correct = passage.choices.filter(choice => choice.correct);
    expect(correct).toHaveLength(1);
    expect(correct[0]!.text).toBe(sitters[eventIndex]);
    expect(passage.choices).toHaveLength(2);
    expect(new Set(passage.choices.map(choice => choice.id)).size).toBe(2);
    expect(new Set(passage.choices.map(choice => choice.text))).toEqual(new Set(sitters));
    for (const choice of passage.choices) {
      expect(readingCueText[choice.feedbackCue]).toContain(choice.text);
      expect(readingCueText[choice.feedbackCue]?.length).toBeGreaterThan(40);
    }
  }
  expect(first.choices[0]!.correct).toBe(true);
  expect(last.choices[0]!.correct).toBe(false);
  expect(readingCueText[first.hintCue]).toContain('beginning');
  expect(readingCueText[last.hintCue]).toContain('end');
});

test('every cue resolves to the canonical modest narration bank without isolated sound synthesis', () => {
  const lines = readingLines();
  const referenced = cueReferences(readingPilot);
  expect(lines.length).toBeGreaterThanOrEqual(45);
  expect(lines.length).toBeLessThanOrEqual(60);
  expect(new Set(referenced)).toEqual(new Set(lines.map(line => line.cue)));
  for (const line of lines) {
    expect(line.cue).toMatch(/^reading:[a-z0-9-]+(?::[a-z0-9-]+)+$/);
    expect(line.text.trim()).toBe(line.text);
    expect(line.text.length).toBeGreaterThan(2);
    expect(line.text).not.toMatch(new RegExp('/[a-zæɪə]+/', 'i'));
    expect(words(line.text).some(word => word.length > 1)).toBe(true);
    expect(readingCueText[line.cue]).toBe(line.text);
  }
  expect(readingPilot.sounds.coachText).toContain('does not assess');
  expect(readingPilot.texts.coachText).toContain('listening to a reference does not measure decoding');
});
