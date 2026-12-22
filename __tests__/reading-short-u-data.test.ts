import { readingCueText, readingPilot } from '../src/data/readingPilot';
import { readingExtension, readingExtensionCueText } from '../src/data/readingExtension';
import { readingNext, readingNextCueText } from '../src/data/readingNext';
import { readingShortU, readingShortUCueText, readingShortULines } from '../src/data/readingShortU';

const earlier = [...readingPilot.graphemes, ...readingExtension.graphemes, ...readingNext.graphemes];
const introduced = [...earlier, ...readingShortU.graphemes].map(item => item.letter);
const targets = ['sun', 'fun', 'fan', 'fin', 'fit', 'lit', 'lot', 'log'];
const tokens = (text: string) => text.match(/[A-Za-z]+/g) ?? [];
const cueWord = (cue: string) => readingShortUCueText[cue]?.replace(/\.$/, '').toLowerCase();

function cueReferences(value: unknown): string[] {
  if (Array.isArray(value)) return value.flatMap(cueReferences);
  if (!value || typeof value !== 'object') return [];
  return Object.entries(value).flatMap(([key, item]) => key.endsWith('Cue') && typeof item === 'string' ? [item] : cueReferences(item));
}

test('short u, f and l extend exactly fourteen earlier links without replacing earlier units', () => {
  expect(earlier.map(item => item.letter)).toEqual(['m', 'a', 's', 't', 'p', 'i', 'n', 'o', 'c', 'd', 'g', 'e', 'b', 'h']);
  expect(readingShortU.graphemes.map(item => [item.letter, item.capital, cueWord(item.referenceCue)])).toEqual([
    ['u', 'U', 'sun'], ['f', 'F', 'fun'], ['l', 'L', 'log'],
  ]);
  expect(readingShortU.sounds.letters).toEqual(['u', 'f', 'l']);
  expect(readingShortU.builder.newLetters).toEqual(['u', 'f', 'l']);
  expect(new Set(introduced).size).toBe(17);
  expect([readingShortU.sounds.id, readingShortU.builder.id, readingShortU.texts.id]).toEqual([
    'reading4-sound-links', 'reading4-blend-and-build', 'reading4-short-text',
  ]);
  expect([readingShortU.sounds.title, readingShortU.builder.title, readingShortU.texts.title]).toEqual([
    'Short u, f and l', 'From sun to log', 'Read with short u',
  ]);
});

test('sound tasks distinguish the middle of sun from the initial consonants of fun and log', () => {
  const rounds = readingShortU.sounds.rounds;
  expect(rounds.map(round => [round.word, round.position, round.answer])).toEqual([
    ['sun', 'middle', 'u'], ['fun', 'first', 'f'], ['log', 'first', 'l'],
  ]);
  expect(new Set(rounds.map(round => round.id)).size).toBe(3);
  expect(rounds.map(round => round.choices.indexOf(round.answer))).toEqual([1, 2, 0]);
  for (const round of rounds) {
    expect(round.word[round.position === 'middle' ? 1 : 0]).toBe(round.answer);
    expect(cueWord(round.referenceCue)).toBe(round.word);
    expect(round.choices).toHaveLength(3);
    expect(new Set(round.choices).size).toBe(3);
    expect(round.choices.every(letter => introduced.includes(letter))).toBe(true);
    expect(readingShortUCueText[round.promptCue]).toContain('whole word');
    expect(readingShortUCueText[round.promptCue]).toContain(round.position);
    expect(readingShortUCueText[round.hintCue]?.toLowerCase()).toContain(round.word);
    expect(readingShortUCueText[round.correctCue]?.toLowerCase()).toContain(round.word);
    expect(readingShortUCueText[round.hintCue]).not.toBe(readingShortUCueText[round.correctCue]);
  }
  const coach = readingShortU.sounds.coachText;
  for (const link of ['u represents /ʌ/', 'f represents /f/', 'l represents /l/']) expect(coach).toContain(link);
  expect(coach).toContain('upper teeth and lower lip');
  expect(coach).toContain('tongue just behind the upper front teeth');
  expect(coach).toContain('Do not add uh or say a letter name');
  expect(coach).toContain('whole words, not isolated phonemes');
  expect(coach).toContain('initial l example is not a model of final l');
  expect(coach).toContain('does not assess speech or accent');
});

test('eight CVC spellings form the exact one-letter trail with solvable shuffled tiles', () => {
  const rounds = readingShortU.builder.rounds;
  expect(rounds.map(round => round.word)).toEqual(targets);
  expect(new Set(rounds.map(round => round.id)).size).toBe(8);
  const changedPositions: number[] = [];
  for (const [index, round] of rounds.entries()) {
    expect(round.word).toMatch(/^[mstpncdgbhfl][aeiou][mstpncdgbhfl]$/);
    expect(new Set(round.word).size).toBe(3);
    expect(cueWord(round.referenceCue)).toBe(round.word);
    expect(round.tiles).toHaveLength(4);
    expect(new Set(round.tiles).size).toBe(4);
    expect(round.tiles.every(letter => introduced.includes(letter))).toBe(true);
    expect([...round.word].every(letter => round.tiles.includes(letter))).toBe(true);
    expect(round.tiles.filter(letter => !round.word.includes(letter))).toHaveLength(1);
    expect(round.tiles.slice(0, 3).join('')).not.toBe(round.word);
    expect(readingShortUCueText[round.correctCue]?.toLowerCase()).toContain(`built ${round.word}`);
    if (index > 0) {
      const previous = rounds[index - 1]!.word;
      const changed = [...round.word].flatMap((letter, position) => letter !== previous[position] ? [position] : []);
      expect(changed).toHaveLength(1);
      changedPositions.push(changed[0]!);
      const position = ['first', 'middle', 'last'][changed[0]!]!;
      expect(readingShortUCueText[round.hintCue]).toContain(`Compare ${round.word} with ${previous}`);
      expect(readingShortUCueText[round.hintCue]).toContain(position);
      expect(readingShortUCueText[round.correctCue]).toContain(`The ${position} letter changed from ${previous}`);
    }
  }
  expect(changedPositions).toEqual([0, 1, 1, 2, 0, 1, 2]);
  expect(readingShortU.builder.coachText).toContain('spelling/encoding practice, not evidence of unseen decoding');
  expect(readingShortU.builder.coachText).toContain('Correct tiles do not measure pronunciation or fluency');
});

test('word meanings use an ordinary fish fin, right-size fit, illuminated lit and quantity phrase a lot', () => {
  expect(readingShortUCueText['reading4:builder:sun:correct']).toContain('gives Earth light and warmth');
  expect(readingShortUCueText['reading4:builder:fan:correct']).toContain('moves air');
  expect(readingShortUCueText['reading4:builder:fin:correct']).toContain('helps a fish move');
  expect(readingShortUCueText['reading4:builder:fit:correct']).toContain('right size');
  expect(readingShortUCueText['reading4:builder:lit:correct']).toContain('A lamp lit the room means it made the room bright');
  expect(readingShortUCueText['reading4:builder:lot:correct']).toContain('a lot means a large amount');
  expect(readingShortUCueText['reading4:builder:log:correct']).toContain('wood from a tree');
  expect(readingShortU.builder.coachText).toContain('electric lamp or a picture, not a flame activity');
  expect(readingShortU.builder.coachText).toContain('richer adult-supported language beyond the target spellings');
});

test('two controlled scenes stay within seventeen links, with VC words and article a explicitly supported', () => {
  const dictionary = new Set(['Gus', 'had', 'a', 'fan', 'set', 'it', 'on', 'mat', 'Pam', 'sat', 'log', 'hid', 'lid', 'got', 'up']);
  const seen = new Set<string>();
  expect(readingShortU.texts.passages.map(passage => passage.text)).toEqual([
    'Gus had a fan. Gus set it on a mat. Pam sat.',
    'Pam sat on a log. Gus hid a lid. Pam got up.',
  ]);
  for (const passage of readingShortU.texts.passages) {
    expect(passage.text).toMatch(/^[A-Za-z .]+$/);
    expect(passage.text.split('.').filter(sentence => sentence.trim())).toHaveLength(3);
    expect(readingShortUCueText[passage.referenceCue]).toBe(passage.text);
    for (const word of tokens(passage.text)) {
      seen.add(word);
      expect(dictionary.has(word)).toBe(true);
      expect([...word.toLowerCase()].every(letter => introduced.includes(letter))).toBe(true);
      if (word === 'a') continue;
      if (['it', 'on', 'up'].includes(word)) expect(word).toMatch(/^[iou][tnp]$/);
      else expect(word.toLowerCase()).toMatch(/^[mstpncdgbhfl][aeiou][mstpncdgbhfl]$/);
      if (/^[A-Z]/.test(word)) expect([...earlier, ...readingShortU.graphemes].some(item => item.capital === word[0])).toBe(true);
    }
  }
  expect(seen).toEqual(dictionary);
  // These print applications are not all answers from the heard-word builder.
  for (const word of ['Gus', 'set', 'lid', 'got', 'up']) expect(targets).not.toContain(word.toLowerCase());
});

test('adult preparation explains names, pronoun reference, past actions and connected forms without giving answers first', () => {
  for (const unit of [readingShortU.sounds, readingShortU.builder, readingShortU.texts]) {
    expect(unit.coachText).toContain('all seventeen links: m, a, s, t, p, i, n, o, c, d, g, e, b, h, u, f and l');
    expect(unit.coachText).toContain('Respect home accents');
    expect(unit.coachText).toContain("log's vowel");
  }
  const coach = readingShortU.texts.coachText;
  for (const concept of [
    'Introduce the names Gus and Pam aloud', 'bridge capital G and P to lowercase g and p', 'names start with capitals and periods end sentences',
    'Blend Gus with short u', 'had as possessed earlier', 'hid as the past of hide and sat as the past of sit',
    'set means placed', 'it refers to the fan', 'a lid as a container cover', 'Got up here means stood after sitting',
    'On, it and up are two-sound VC words', 'Functional article a is separately modeled in a whole phrase such as a cup',
    'often has a reduced vowel in connected speech, not the short-a sound', 'not a CVC decoding target',
    'Connected had can reduce', 'set it and got up can link across word boundaries', 'written t can sound different',
    'Before reading', 'unrelated people and objects without revealing either answer', 'not proof of unseen reading or measured performance',
    'does not show independent reading', 'does not measure decoding, speech or fluency', 'do not infer where the fan still is or where the lid was hidden',
  ]) expect(coach).toContain(concept);
  expect(readingShortUCueText[readingShortU.texts.introCue]).toContain('use other people and objects to explain set it and got up');
});

test('literal place and hidden-object questions follow the actual second sentences with varied correct positions', () => {
  const [place, object] = readingShortU.texts.passages;
  expect(readingShortU.texts.passages.map(passage => passage.id)).toEqual(['gus-fan', 'gus-lid']);
  expect(readingShortUCueText[place!.questionCue]).toBe('Where did Gus set the fan?');
  expect(place!.text.match(/Gus had a ([a-z]+)\. Gus set it (on a [a-z]+)\./)?.slice(1)).toEqual(['fan', 'on a mat']);
  expect(place!.choices.map(choice => [choice.id, choice.text, choice.correct])).toEqual([['log', 'on a log', false], ['mat', 'on a mat', true]]);
  expect(place!.choices.find(choice => choice.correct)?.text).toBe(place!.text.match(/Gus set it (on a [a-z]+)\./)?.[1]);
  expect(readingShortUCueText[object!.questionCue]).toBe('What did Gus hide?');
  const gusObjects = [...object!.text.matchAll(/Gus hid (a [a-z]+)\./g)].map(match => match[1]);
  expect(gusObjects).toEqual(['a lid']);
  expect(object!.choices.map(choice => [choice.id, choice.text, choice.correct])).toEqual([['lid', 'a lid', true], ['fan', 'a fan', false]]);
  expect(object!.choices.find(choice => choice.correct)?.text).toBe(gusObjects[0]);
  for (const passage of readingShortU.texts.passages) {
    expect(passage.choices).toHaveLength(2);
    expect(passage.choices.filter(choice => choice.correct)).toHaveLength(1);
    expect(new Set(passage.choices.map(choice => choice.id)).size).toBe(2);
    expect(readingShortUCueText[passage.hintCue]).toContain('second sentence');
    for (const choice of passage.choices) {
      expect(readingShortUCueText[choice.feedbackCue]?.toLowerCase()).toContain(choice.text.toLowerCase());
      expect(readingShortUCueText[choice.feedbackCue]).toContain('second sentence');
      expect(readingShortUCueText[choice.feedbackCue]).not.toMatch(/you (read|said|spoke)|fluen|independent|accent/i);
    }
  }
  expect(readingShortU.texts.passages.map(passage => passage.choices.findIndex(choice => choice.correct))).toEqual([1, 0]);
});

test('forty-six ordinary-text cues are fully referenced, share word references and leave older catalogs untouched', () => {
  const lines = readingShortULines();
  const before = JSON.stringify(readingShortU);
  const earlierBefore = JSON.stringify([readingPilot, readingExtension, readingNext]);
  expect(lines).toHaveLength(46);
  expect(new Set(lines.map(line => line.cue)).size).toBe(46);
  expect(new Set(cueReferences(readingShortU))).toEqual(new Set(lines.map(line => line.cue)));
  expect(Object.keys({ ...readingCueText, ...readingExtensionCueText, ...readingNextCueText }).some(cue => cue in readingShortUCueText)).toBe(false);
  expect(lines.filter(line => line.cue.startsWith('reading4:word:')).map(line => cueWord(line.cue))).toEqual(targets);
  expect(lines.filter(line => line.cue.startsWith('reading4:sounds:'))).toHaveLength(10);
  expect(lines.filter(line => line.cue.startsWith('reading4:builder:'))).toHaveLength(17);
  expect(lines.filter(line => line.cue.startsWith('reading4:texts:'))).toHaveLength(11);
  for (const line of lines) {
    expect(line.cue).toMatch(/^reading4:[a-z0-9-]+(?::[a-z0-9-]+)+$/);
    expect(line.text.trim()).toBe(line.text);
    expect(tokens(line.text).some(word => word.length > 1)).toBe(true);
    expect(line.text).not.toMatch(new RegExp('/[a-zæɛɪɑəɡʌ]+/', 'i'));
    expect(line.text).not.toMatch(/letter name is|say the letter|isolated phoneme/i);
    expect(readingShortUCueText[line.cue]).toBe(line.text);
  }
  for (const word of targets) expect(readingShortUCueText[`reading4:word:${word}`]).toBe(`${word[0]!.toUpperCase()}${word.slice(1)}.`);
  for (const grapheme of readingShortU.graphemes) {
    const sound = readingShortU.sounds.rounds.find(round => round.answer === grapheme.letter)!;
    const build = readingShortU.builder.rounds.find(round => round.word === sound.word)!;
    expect(grapheme.referenceCue).toBe(sound.referenceCue);
    expect(sound.referenceCue).toBe(build.referenceCue);
    expect(lines.filter(line => line.cue === sound.referenceCue)).toHaveLength(1);
  }
  const second = readingShortULines();
  expect(lines).toEqual(second);
  expect(lines).not.toBe(second);
  expect(lines[0]).not.toBe(second[0]);
  lines[0]!.text = 'Local test draft.';
  lines.pop();
  expect(readingShortULines()).toEqual(second);
  expect(JSON.stringify(readingShortU)).toBe(before);
  expect(JSON.stringify([readingPilot, readingExtension, readingNext])).toBe(earlierBefore);
});
