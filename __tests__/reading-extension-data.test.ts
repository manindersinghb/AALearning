import { readingCueText, readingPilot } from '../src/data/readingPilot';
import { readingExtension, readingExtensionCueText, readingExtensionLines } from '../src/data/readingExtension';

const known = readingPilot.graphemes.map(item => item.letter);
const introduced = [...known, ...readingExtension.graphemes.map(item => item.letter)];
const tokens = (text: string) => text.match(/[A-Za-z]+/g) ?? [];
const cueWord = (cue: string) => readingExtensionCueText[cue]?.replace(/[.!?]$/, '').toLowerCase();

function cueReferences(value: unknown): string[] {
  if (Array.isArray(value)) return value.flatMap(cueReferences);
  if (!value || typeof value !== 'object') return [];
  return Object.entries(value).flatMap(([key, item]) => key.endsWith('Cue') && typeof item === 'string' ? [item] : cueReferences(item));
}

test('the next four letter links extend the prior inventory without changing its sound values', () => {
  expect(known).toEqual(['m', 'a', 's', 't', 'p', 'i', 'n']);
  expect(readingExtension.sounds.letters).toEqual(['o', 'c', 'd', 'g']);
  expect(readingExtension.builder.newLetters).toEqual(readingExtension.sounds.letters);
  expect(readingExtension.graphemes.map(item => [item.letter, item.capital])).toEqual([
    ['o', 'O'], ['c', 'C'], ['d', 'D'], ['g', 'G'],
  ]);
  expect(new Set(introduced).size).toBe(11);
  const examples = ['pot', 'cat', 'dig', 'gap'];
  readingExtension.graphemes.forEach((item, index) => {
    expect(cueWord(item.referenceCue)).toBe(examples[index]);
    expect(readingExtensionCueText[item.referenceCue]).toMatch(/^[A-Z][a-z]+\.$/);
    expect(tokens(readingExtensionCueText[item.referenceCue]!)).toHaveLength(1);
  });
  expect(readingExtension.sounds.coachText).toContain('middle sound of pot');
  expect(readingExtension.sounds.coachText).toContain('hard c and hard g only');
  expect(readingExtension.sounds.coachText).toContain('do not add an extra vowel or use a letter name');
  expect(readingExtension.sounds.coachText).toContain('does not assess');
});

test('new sound choices use accurate first or middle positions and cumulative distractors', () => {
  const rounds = readingExtension.sounds.rounds;
  expect(rounds.map(round => [round.word, round.position, round.answer])).toEqual([
    ['pot', 'middle', 'o'], ['cat', 'first', 'c'], ['dig', 'first', 'd'], ['gap', 'first', 'g'],
  ]);
  expect(new Set(rounds.map(round => round.id)).size).toBe(4);
  for (const round of rounds) {
    const position = round.position === 'first' ? 0 : round.position === 'middle' ? 1 : 2;
    expect(round.word).toHaveLength(3);
    expect(round.word[position]).toBe(round.answer);
    expect([...round.word].every(letter => introduced.includes(letter))).toBe(true);
    expect(cueWord(round.referenceCue)).toBe(round.word);
    expect(round.choices).toHaveLength(3);
    expect(new Set(round.choices).size).toBe(round.choices.length);
    expect(round.choices).toContain(round.answer);
    expect(round.choices.every(letter => introduced.includes(letter))).toBe(true);
    expect(readingExtensionCueText[round.promptCue]).toContain(round.position);
    expect(readingExtensionCueText[round.promptCue]).toContain('whole word');
    expect(readingExtensionCueText[round.hintCue]).not.toBe(readingExtensionCueText[round.correctCue]);
  }
  expect(rounds.map(round => round.choices.indexOf(round.answer))).toEqual([1, 0, 2, 1]);
});

test('all eight spelling tasks are solvable CVC changes with known, shuffled distractors', () => {
  const rounds = readingExtension.builder.rounds;
  expect(rounds.map(round => round.word)).toEqual(['dot', 'pot', 'pod', 'cod', 'cot', 'cat', 'cap', 'gap']);
  expect(new Set(rounds.map(round => round.id)).size).toBe(8);
  for (const [index, round] of rounds.entries()) {
    expect(round.word).toMatch(/^[mstpncdg][aio][mstpncdg]$/);
    expect(new Set(round.word).size).toBe(round.word.length);
    expect(cueWord(round.referenceCue)).toBe(round.word);
    expect(round.tiles).toHaveLength(4);
    expect(new Set(round.tiles).size).toBe(round.tiles.length);
    expect(round.tiles.every(letter => introduced.includes(letter))).toBe(true);
    expect([...round.word].every(letter => round.tiles.includes(letter))).toBe(true);
    expect(round.tiles.filter(letter => !round.word.includes(letter))).toHaveLength(1);
    expect(round.tiles.slice(0, 3).join('')).not.toBe(round.word);
    expect(readingExtensionCueText[round.correctCue]?.toLowerCase()).toContain(round.word);
    expect(readingExtensionCueText[round.hintCue]?.length).toBeGreaterThan(40);
    if (index > 0) {
      const previous = rounds[index - 1]!.word;
      expect([...round.word].filter((letter, position) => letter !== previous[position])).toHaveLength(1);
      expect(readingExtensionCueText[round.hintCue]?.toLowerCase()).toContain(previous);
    }
  }
  expect(readingExtension.builder.coachText).toContain('spelling/encoding practice, not evidence');
  expect(readingExtension.builder.coachText).toContain('case around plant seeds');
  expect(readingExtension.builder.coachText).toContain('kind of fish');
  expect(readingExtension.builder.coachText).toContain('small bed');
});

test('controlled connected texts use the eleven taught links, with can and names explicitly introduced', () => {
  const passages = readingExtension.texts.passages;
  const dictionary = new Set(['Dan', 'Sam', 'Pam', 'can', 'dig', 'mop', 'sit']);
  expect(passages.map(passage => passage.text)).toEqual([
    'Dan can dig. Sam can mop. Dan can sit.',
    'Sam can dig. Pam can mop. Pam can sit.',
  ]);
  for (const passage of passages) {
    expect(passage.text).toMatch(/^[A-Za-z .]+$/);
    expect(passage.text.split('.').filter(sentence => sentence.trim())).toHaveLength(3);
    expect(readingExtensionCueText[passage.referenceCue]).toBe(passage.text);
    for (const word of tokens(passage.text)) {
      expect(dictionary.has(word)).toBe(true);
      expect(word.toLowerCase()).toMatch(/^[mstpncdg][aio][mstpncdg]$/);
      expect([...word.toLowerCase()].every(letter => introduced.includes(letter))).toBe(true);
      if (word[0] === word[0]?.toUpperCase()) {
        expect([...readingPilot.graphemes, ...readingExtension.graphemes].some(item => item.capital === word[0])).toBe(true);
      }
    }
  }
  expect(readingExtension.texts.coachText).toContain('can as /kæn/');
  expect(readingExtension.texts.coachText).toContain('an unstressed can may sound reduced');
  expect(readingExtension.texts.coachText).toContain('describe abilities, not completed events');
  expect(readingExtension.texts.coachText).toContain('Introduce Dan, Sam and Pam');
  expect(readingExtension.texts.coachText).toContain('does not show independent reading');
  expect(readingExtension.texts.coachText).toContain('listening to a reference does not measure decoding');
  // New text applications use words outside the eight heard-word spelling answers.
  expect(readingExtension.builder.rounds.map(round => round.word)).not.toContain('mop');
});

test('each meaning question is supported by the actual subject-action sentence, with varied correct positions', () => {
  const passages = readingExtension.texts.passages;
  expect(new Set(passages.map(passage => passage.id)).size).toBe(2);
  for (const passage of passages) {
    const action = readingExtensionCueText[passage.questionCue]?.match(/^Who can ([a-z]+)\?$/)?.[1];
    expect(action).toBeTruthy();
    const statements = [...passage.text.matchAll(/([A-Z][a-z]+) can ([a-z]+)\./g)];
    const subjects = statements.filter(match => match[2] === action).map(match => match[1]);
    expect(subjects).toHaveLength(1);
    const correct = passage.choices.filter(choice => choice.correct);
    expect(correct).toHaveLength(1);
    expect(correct[0]!.text).toBe(subjects[0]);
    expect(passage.choices).toHaveLength(2);
    expect(new Set(passage.choices.map(choice => choice.id)).size).toBe(2);
    for (const choice of passage.choices) {
      expect(statements.some(match => match[1] === choice.text)).toBe(true);
      expect(readingExtensionCueText[choice.feedbackCue]).toContain(choice.text);
      expect(readingExtensionCueText[choice.feedbackCue]?.length).toBeGreaterThan(40);
    }
    expect(readingExtensionCueText[passage.hintCue]).toContain(action);
  }
  expect(passages.map(passage => passage.choices.findIndex(choice => choice.correct))).toEqual([0, 1]);
  expect(passages.map(passage => passage.choices.find(choice => choice.correct)?.text)).toEqual(['Dan', 'Pam']);
  expect(readingExtensionCueText[passages[0]!.questionCue]).not.toBe(readingExtensionCueText[passages[1]!.questionCue]);
});

test('all narration resolves once in the new namespace and contains ordinary whole words or sentences', () => {
  const lines = readingExtensionLines();
  expect(lines).toHaveLength(50);
  expect(new Set(cueReferences(readingExtension))).toEqual(new Set(lines.map(line => line.cue)));
  expect(Object.keys(readingCueText).some(cue => cue in readingExtensionCueText)).toBe(false);
  for (const line of lines) {
    expect(line.cue).toMatch(/^reading2:[a-z0-9-]+(?::[a-z0-9-]+)+$/);
    expect(line.text.trim()).toBe(line.text);
    expect(line.text.length).toBeGreaterThan(2);
    expect(line.text).not.toMatch(new RegExp('/[a-zæɪɑəɡ]+/', 'i'));
    expect(tokens(line.text).some(word => word.length > 1)).toBe(true);
    expect(readingExtensionCueText[line.cue]).toBe(line.text);
  }
  expect(readingExtension.sounds.coachText).toContain('The clips say whole words');
  expect(readingExtensionCueText[readingExtension.builder.introCue]).toContain('spelling practice');
});
