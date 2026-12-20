import { readingCueText, readingPilot } from '../src/data/readingPilot';
import { readingExtension, readingExtensionCueText } from '../src/data/readingExtension';
import { readingNext, readingNextCueText, readingNextLines } from '../src/data/readingNext';

const earlier = [...readingPilot.graphemes, ...readingExtension.graphemes];
const introduced = [...earlier, ...readingNext.graphemes].map(item => item.letter);
const targets = ['hen', 'pen', 'pin', 'bin', 'bit', 'bat', 'hat', 'had'];
const tokens = (text: string) => text.match(/[A-Za-z]+/g) ?? [];
const cueWord = (cue: string) => readingNextCueText[cue]?.replace(/\.$/, '').toLowerCase();

function cueReferences(value: unknown): string[] {
  if (Array.isArray(value)) return value.flatMap(cueReferences);
  if (!value || typeof value !== 'object') return [];
  return Object.entries(value).flatMap(([key, item]) => key.endsWith('Cue') && typeof item === 'string' ? [item] : cueReferences(item));
}

test('the three new links extend the eleven-letter inventory and retain cumulative lesson contracts', () => {
  expect(earlier.map(item => item.letter)).toEqual(['m', 'a', 's', 't', 'p', 'i', 'n', 'o', 'c', 'd', 'g']);
  expect(readingNext.graphemes.map(item => [item.letter, item.capital, cueWord(item.referenceCue)])).toEqual([
    ['e', 'E', 'pen'], ['b', 'B', 'bin'], ['h', 'H', 'hat'],
  ]);
  expect(readingNext.sounds.letters).toEqual(['e', 'b', 'h']);
  expect(readingNext.builder.newLetters).toEqual(['e', 'b', 'h']);
  expect(new Set(introduced).size).toBe(14);
  expect([readingNext.sounds.id, readingNext.builder.id, readingNext.texts.id]).toEqual([
    'reading3-sound-links', 'reading3-blend-and-build', 'reading3-short-text',
  ]);
  expect([readingNext.sounds.title, readingNext.builder.title, readingNext.texts.title]).toEqual([
    'Short e, b and h', 'Change and blend more words', 'Read with new letter links',
  ]);
});

test('sound choices identify the actual first or middle letter and vary correct positions', () => {
  const rounds = readingNext.sounds.rounds;
  expect(rounds.map(round => [round.word, round.position, round.answer])).toEqual([
    ['pen', 'middle', 'e'], ['bin', 'first', 'b'], ['hat', 'first', 'h'],
  ]);
  expect(new Set(rounds.map(round => round.id)).size).toBe(3);
  expect(rounds.map(round => round.choices.indexOf(round.answer))).toEqual([1, 2, 0]);
  for (const round of rounds) {
    expect(round.word[round.position === 'middle' ? 1 : 0]).toBe(round.answer);
    expect(cueWord(round.referenceCue)).toBe(round.word);
    expect(round.choices).toHaveLength(3);
    expect(new Set(round.choices).size).toBe(3);
    expect(round.choices.every(letter => introduced.includes(letter))).toBe(true);
    expect(round.choices).toContain(round.answer);
    expect(readingNextCueText[round.promptCue]).toContain('whole word');
    expect(readingNextCueText[round.promptCue]).toContain(round.position);
    expect(readingNextCueText[round.hintCue]?.toLowerCase()).toContain(round.word);
    expect(readingNextCueText[round.correctCue]?.toLowerCase()).toContain(round.word);
    expect(readingNextCueText[round.hintCue]).not.toBe(readingNextCueText[round.correctCue]);
  }
  expect(readingNext.sounds.coachText).toContain('e represents /ɛ/');
  expect(readingNext.sounds.coachText).toContain('b represents /b/');
  expect(readingNext.sounds.coachText).toContain('h represents /h/');
  expect(readingNext.sounds.coachText).toContain('without an added uh or a letter name');
  expect(readingNext.sounds.coachText).toContain('h a gentle breath');
  expect(readingNext.sounds.coachText).toContain('whole words, not isolated phonemes');
  expect(readingNext.sounds.coachText).toContain('pen/pin merger');
  expect(readingNext.sounds.coachText).toContain('does not assess speech or accent');
});

test('eight unique-letter CVC words form an exact one-letter chain with shuffled cumulative tiles', () => {
  const rounds = readingNext.builder.rounds;
  expect(rounds.map(round => round.word)).toEqual(targets);
  expect(new Set(rounds.map(round => round.id)).size).toBe(8);
  const changedPositions: number[] = [];
  for (const [index, round] of rounds.entries()) {
    expect(round.word).toMatch(/^[mstpncdgbh][aeio][mstpncdgbh]$/);
    expect(new Set(round.word).size).toBe(3);
    expect(cueWord(round.referenceCue)).toBe(round.word);
    expect(round.tiles).toHaveLength(4);
    expect(new Set(round.tiles).size).toBe(4);
    expect(round.tiles.every(letter => introduced.includes(letter))).toBe(true);
    expect([...round.word].every(letter => round.tiles.includes(letter))).toBe(true);
    expect(round.tiles.filter(letter => !round.word.includes(letter))).toHaveLength(1);
    expect(round.tiles.slice(0, 3).join('')).not.toBe(round.word);
    expect(readingNextCueText[round.correctCue]?.toLowerCase()).toContain(`built ${round.word}`);
    expect(readingNextCueText[round.hintCue]?.length).toBeGreaterThan(40);
    if (index > 0) {
      const previous = rounds[index - 1]!.word;
      const changed = [...round.word].flatMap((letter, position) => letter !== previous[position] ? [position] : []);
      expect(changed).toHaveLength(1);
      changedPositions.push(changed[0]!);
      const position = ['first', 'middle', 'last'][changed[0]!]!;
      expect(readingNextCueText[round.hintCue]?.toLowerCase()).toContain(`compare ${round.word} with ${previous}`);
      expect(readingNextCueText[round.hintCue]).toContain(position);
      expect(readingNextCueText[round.correctCue]).toContain(`The ${position} letter changed from ${previous}`);
    }
  }
  expect(changedPositions).toEqual([0, 1, 0, 2, 1, 0, 2]);
  expect(readingNext.builder.coachText).toContain('spelling/encoding practice, not evidence');
  expect(readingNext.builder.coachText).toContain('Correct tiles do not measure pronunciation or fluency');
});

test('controlled print uses the fourteen-letter inventory plus the explicitly modeled function word a', () => {
  const dictionary = new Set(['Ben', 'Pam', 'had', 'hid', 'a', 'pen', 'hat', 'sat']);
  const seen = new Set<string>();
  expect(readingNext.texts.passages.map(passage => passage.text)).toEqual([
    'Ben had a pen. Pam had a hat. Ben sat.',
    'Pam hid a hat. Ben hid a pen. Pam sat.',
  ]);
  for (const passage of readingNext.texts.passages) {
    expect(passage.text).toMatch(/^[A-Za-z .]+$/);
    expect(passage.text.split('.').filter(sentence => sentence.trim())).toHaveLength(3);
    expect(readingNextCueText[passage.referenceCue]).toBe(passage.text);
    for (const word of tokens(passage.text)) {
      seen.add(word);
      expect(dictionary.has(word)).toBe(true);
      expect([...word.toLowerCase()].every(letter => introduced.includes(letter))).toBe(true);
      if (word !== 'a') expect(word.toLowerCase()).toMatch(/^[mstpncdgbh][aeio][mstpncdgbh]$/);
      if (/^[A-Z]/.test(word)) {
        expect([...earlier, ...readingNext.graphemes].some(item => item.capital === word[0])).toBe(true);
      }
    }
  }
  expect(seen).toEqual(dictionary);
  // These text applications were not all heard-word spelling answers.
  expect(targets).not.toContain('hid');
  expect(targets).not.toContain('sat');
});

test('adult coaching bridges names, meanings and reduced function forms without presenting them as short a', () => {
  for (const unit of [readingNext.sounds, readingNext.builder, readingNext.texts]) {
    expect(unit.coachText).toContain('all fourteen links: m, a, s, t, p, i, n, o, c, d, g, e, b and h');
    expect(unit.coachText).toContain('pen/pin merger');
  }
  const coach = readingNext.texts.coachText;
  expect(coach).toContain('Introduce the names Ben and Pam aloud');
  expect(coach).toContain('bridge capital B and P to lowercase b and p');
  expect(coach).toContain('names start with capitals and periods end');
  expect(coach).toContain('clear whole word had with short a');
  expect(coach).toContain('it means possessed earlier');
  expect(coach).toContain('hid as the past of hide and sat as the past of sit');
  expect(coach).toContain('Functional article a is separately modeled in the whole phrase a hat');
  expect(coach).toContain('often has a reduced vowel in connected speech, not the short-a sound');
  expect(coach).toContain('not a CVC decoding target');
  expect(coach).toContain('Connected had can reduce too');
  expect(coach).toContain('clear whole-word Had reference');
  expect(coach).toContain('Before reading');
  expect(coach).toContain('unrelated examples with a toy and different people');
  expect(coach).toContain('without revealing either answer');
  expect(coach).toContain('not proof of unseen reading or measured performance');
  expect(coach).toContain('does not show independent reading');
  expect(coach).toContain('does not measure decoding, speech or fluency');
  expect(coach).toContain('do not infer who still has an object or where it was hidden');
  expect(readingNextCueText[readingNext.texts.introCue]).toContain('model a hat as a whole phrase');
});

test('meaning answers follow the actual named possession and hiding clues with crossed correct positions', () => {
  const [possession, hiding] = readingNext.texts.passages;
  expect(readingNext.texts.passages.map(passage => passage.id)).toEqual(['ben-pen', 'pam-hid']);
  expect(readingNextCueText[possession!.questionCue]).toBe('Who had a hat?');
  const possessors = [...possession!.text.matchAll(/([A-Z][a-z]+) had a ([a-z]+)\./g)];
  const hatOwners = possessors.filter(match => match[2] === 'hat').map(match => match[1]);
  expect(hatOwners).toEqual(['Pam']);
  expect(possession!.choices.map(choice => [choice.text, choice.correct])).toEqual([['Pam', true], ['Ben', false]]);
  expect(possession!.choices.find(choice => choice.correct)?.text).toBe(hatOwners[0]);
  expect(readingNextCueText[hiding!.questionCue]).toBe('What did Ben hide?');
  const hiders = [...hiding!.text.matchAll(/([A-Z][a-z]+) hid a ([a-z]+)\./g)];
  const benObjects = hiders.filter(match => match[1] === 'Ben').map(match => `a ${match[2]}`);
  expect(benObjects).toEqual(['a pen']);
  expect(hiding!.choices.map(choice => [choice.text, choice.correct])).toEqual([['a hat', false], ['a pen', true]]);
  expect(hiding!.choices.find(choice => choice.correct)?.text).toBe(benObjects[0]);
  for (const passage of readingNext.texts.passages) {
    expect(passage.choices).toHaveLength(2);
    expect(passage.choices.filter(choice => choice.correct)).toHaveLength(1);
    expect(new Set(passage.choices.map(choice => choice.id)).size).toBe(2);
    expect(readingNextCueText[passage.hintCue]).toContain('second sentence');
    for (const choice of passage.choices) {
      expect(readingNextCueText[choice.feedbackCue]?.toLowerCase()).toContain(choice.text.toLowerCase());
      expect(readingNextCueText[choice.feedbackCue]?.length).toBeGreaterThan(40);
      expect(readingNextCueText[choice.feedbackCue]).not.toMatch(/you (read|said|spoke)|fluen|independent|accent/i);
    }
  }
  expect(readingNextCueText[possession!.choices[1]!.feedbackCue]).toContain('Ben had a pen');
  expect(readingNextCueText[hiding!.choices[0]!.feedbackCue]).toContain('Pam hid a hat');
  expect(readingNext.texts.passages.map(passage => passage.choices.findIndex(choice => choice.correct))).toEqual([0, 1]);
});

test('all forty-six ordinary-text cues are referenced with no old collision, orphan or isolated-sound input', () => {
  const lines = readingNextLines();
  expect(lines).toHaveLength(46);
  expect(new Set(lines.map(line => line.cue)).size).toBe(46);
  expect(new Set(cueReferences(readingNext))).toEqual(new Set(lines.map(line => line.cue)));
  expect(Object.keys({ ...readingCueText, ...readingExtensionCueText }).some(cue => cue in readingNextCueText)).toBe(false);
  expect(lines.filter(line => line.cue.startsWith('reading3:word:')).map(line => cueWord(line.cue))).toEqual(targets);
  expect(lines.filter(line => line.cue.startsWith('reading3:sounds:'))).toHaveLength(10);
  expect(lines.filter(line => line.cue.startsWith('reading3:builder:'))).toHaveLength(17);
  expect(lines.filter(line => line.cue.startsWith('reading3:texts:'))).toHaveLength(11);
  for (const line of lines) {
    expect(line.cue).toMatch(/^reading3:[a-z0-9-]+(?::[a-z0-9-]+)+$/);
    expect(line.text.trim()).toBe(line.text);
    expect(tokens(line.text).some(word => word.length > 1)).toBe(true);
    expect(line.text).not.toMatch(new RegExp('/[a-zæɛɪɑəɡ]+/', 'i'));
    expect(line.text).not.toMatch(/letter name is|say the letter|isolated phoneme/i);
    expect(readingNextCueText[line.cue]).toBe(line.text);
  }
  for (const word of targets) expect(readingNextCueText[`reading3:word:${word}`]).toBe(`${word[0]!.toUpperCase()}${word.slice(1)}.`);
});

test('shared whole-word references resolve once and line helpers do not mutate either catalog', () => {
  const before = JSON.stringify(readingNext);
  const earlierBefore = JSON.stringify([readingPilot, readingExtension]);
  for (const grapheme of readingNext.graphemes) {
    const sound = readingNext.sounds.rounds.find(round => round.answer === grapheme.letter)!;
    const build = readingNext.builder.rounds.find(round => round.word === sound.word)!;
    expect(grapheme.referenceCue).toBe(sound.referenceCue);
    expect(sound.referenceCue).toBe(build.referenceCue);
    expect(readingNextLines().filter(line => line.cue === sound.referenceCue)).toHaveLength(1);
  }
  const first = readingNextLines();
  const second = readingNextLines();
  expect(first).toEqual(second);
  expect(first).not.toBe(second);
  expect(first[0]).not.toBe(second[0]);
  first[0]!.text = 'Local test draft.';
  first.pop();
  expect(readingNextLines()).toEqual(second);
  expect(JSON.stringify(readingNext)).toBe(before);
  expect(JSON.stringify([readingPilot, readingExtension])).toBe(earlierBefore);
});
