import { readingCueText, readingPilot } from '../src/data/readingPilot';
import { readingExtension, readingExtensionCueText } from '../src/data/readingExtension';
import { readingNext, readingNextCueText } from '../src/data/readingNext';
import { readingShortU, readingShortUCueText } from '../src/data/readingShortU';
import { readingConsonants, readingConsonantsCueText, readingConsonantsLines } from '../src/data/readingConsonants';

const earlierUnits = [readingPilot, readingExtension, readingNext, readingShortU];
const earlier = earlierUnits.flatMap(unit => unit.graphemes);
const introduced = [...earlier, ...readingConsonants.graphemes].map(item => item.letter);
const targets = ['ram', 'ran', 'van', 'fan', 'fin', 'fit', 'kit', 'kid'];
const tokens = (text: string) => text.match(/[A-Za-z]+/g) ?? [];
const cueWord = (cue: string) => readingConsonantsCueText[cue]?.replace(/\.$/, '').toLowerCase();

function cueReferences(value: unknown): string[] {
  if (Array.isArray(value)) return value.flatMap(cueReferences);
  if (!value || typeof value !== 'object') return [];
  return Object.entries(value).flatMap(([key, item]) => key.endsWith('Cue') && typeof item === 'string' ? [item] : cueReferences(item));
}

test('r, k and v extend exactly seventeen earlier links and retain separate chapter identities', () => {
  expect(earlier.map(item => item.letter)).toEqual(['m', 'a', 's', 't', 'p', 'i', 'n', 'o', 'c', 'd', 'g', 'e', 'b', 'h', 'u', 'f', 'l']);
  expect(readingConsonants.graphemes.map(item => [item.letter, item.capital, cueWord(item.referenceCue)])).toEqual([
    ['r', 'R', 'ram'], ['k', 'K', 'kit'], ['v', 'V', 'van'],
  ]);
  expect(readingConsonants.sounds.letters).toEqual(['r', 'k', 'v']);
  expect(readingConsonants.builder.newLetters).toEqual(['r', 'k', 'v']);
  expect(new Set(introduced).size).toBe(20);
  expect([readingConsonants.sounds.id, readingConsonants.builder.id, readingConsonants.texts.id]).toEqual([
    'reading5-sound-links', 'reading5-blend-and-build', 'reading5-short-text',
  ]);
  expect([readingConsonants.sounds.title, readingConsonants.builder.title, readingConsonants.texts.title]).toEqual([
    'Add r, k and v', 'From ram to kid', 'Read with r, k and v',
  ]);
});

test('three first-sound rounds distinguish written kit without treating k as the only spelling of its sound', () => {
  const rounds = readingConsonants.sounds.rounds;
  expect(rounds.map(round => [round.word, round.position, round.answer])).toEqual([
    ['ram', 'first', 'r'], ['kit', 'first', 'k'], ['van', 'first', 'v'],
  ]);
  expect(rounds.map(round => round.id)).toEqual(['first-in-ram', 'first-in-kit', 'first-in-van']);
  expect(rounds.map(round => round.choices.indexOf(round.answer))).toEqual([1, 2, 0]);
  for (const round of rounds) {
    expect(round.word[0]).toBe(round.answer);
    expect(cueWord(round.referenceCue)).toBe(round.word);
    expect(round.choices).toHaveLength(3);
    expect(new Set(round.choices).size).toBe(3);
    expect(round.choices.every(letter => introduced.includes(letter))).toBe(true);
    expect(readingConsonantsCueText[round.promptCue]).toContain('whole word');
    expect(readingConsonantsCueText[round.promptCue]).toContain('first sound');
    expect(readingConsonantsCueText[round.hintCue]?.toLowerCase()).toContain(round.word);
    expect(readingConsonantsCueText[round.correctCue]?.toLowerCase()).toContain(round.word);
    expect(readingConsonantsCueText[round.hintCue]).not.toBe(readingConsonantsCueText[round.correctCue]);
  }
  const kit = rounds.find(round => round.word === 'kit')!;
  expect(kit.choices).not.toContain('c');
  expect(readingConsonantsCueText[kit.promptCue]).toContain('in the spelling kit');
  expect(readingConsonantsCueText[kit.correctCue]).toContain('Kit and cat begin with the same sound, with different first letters');
  const coach = readingConsonants.sounds.coachText;
  for (const link of ['r represents /r/', 'k represents /k/', 'v represents /v/']) expect(coach).toContain(link);
  for (const concept of [
    'without prescribing one tongue position for r', 'Both k in kit and c in cat can represent /k/',
    'hearing the sound alone does not uniquely choose a spelling', "c is deliberately excluded from that round's choices",
    'while using voice; compare f, which has air without voice', 'Do not add uh or say a letter name',
    'whole words, not isolated phonemes', 'does not assess speech or accent',
  ]) expect(coach).toContain(concept);
  expect(readingConsonantsCueText['reading5:sounds:van:hint']).toContain('van uses voice');
  expect(readingConsonantsCueText['reading5:sounds:van:hint']).toContain('fan has air without voice');
});

test('eight heard CVC spellings form the precise one-letter trail with cumulative solvable tiles', () => {
  const rounds = readingConsonants.builder.rounds;
  expect(rounds.map(round => round.word)).toEqual(targets);
  expect(new Set(rounds.map(round => round.id)).size).toBe(8);
  const changedPositions: number[] = [];
  for (const [index, round] of rounds.entries()) {
    expect(round.word).toMatch(/^[mstpncdgbhflrkv][aeiou][mstpncdgbhflrkv]$/);
    expect(new Set(round.word).size).toBe(3);
    expect(cueWord(round.referenceCue)).toBe(round.word);
    expect(round.tiles).toHaveLength(4);
    expect(new Set(round.tiles).size).toBe(4);
    expect(round.tiles.every(letter => introduced.includes(letter))).toBe(true);
    expect([...round.word].every(letter => round.tiles.includes(letter))).toBe(true);
    expect(round.tiles.filter(letter => !round.word.includes(letter))).toHaveLength(1);
    expect(round.tiles.slice(0, 3).join('')).not.toBe(round.word);
    expect(readingConsonantsCueText[round.correctCue]?.toLowerCase()).toContain(`built ${round.word}`);
    if (index > 0) {
      const previous = rounds[index - 1]!.word;
      const changed = [...round.word].flatMap((letter, position) => letter !== previous[position] ? [position] : []);
      expect(changed).toHaveLength(1);
      changedPositions.push(changed[0]!);
      const position = ['first', 'middle', 'last'][changed[0]!]!;
      expect(readingConsonantsCueText[round.hintCue]).toContain(`Compare ${round.word} with ${previous}`);
      expect(readingConsonantsCueText[round.hintCue]).toContain(position);
      expect(readingConsonantsCueText[round.correctCue]).toContain(`The ${position} letter changed from ${previous}`);
    }
  }
  expect(changedPositions).toEqual([2, 0, 0, 1, 2, 0, 2]);
  expect(readingConsonants.builder.coachText).toContain('these target spellings use k in kit and kid');
  expect(readingConsonants.builder.coachText).toContain('Do not infer a unique sound-to-spelling rule');
  expect(readingConsonants.builder.coachText).toContain('spelling/encoding practice, not evidence of unseen decoding');
  expect(readingConsonants.builder.coachText).toContain('Correct tiles do not measure pronunciation or fluency');
});

test('word meanings use the sheep ram, past run, vehicle van and familiar ordinary senses', () => {
  for (const [word, meaning] of [
    ['ram', 'an adult male sheep'], ['ran', 'Ran is the past of run'],
    ['van', 'a road vehicle that can carry people or things'], ['fan', 'moves air'],
    ['fin', 'a fish part that helps it move through water'], ['fit', 'right size'],
    ['kit', 'a group of things for an activity'], ['kid', 'kid means a child'],
  ]) expect(readingConsonantsCueText[`reading5:builder:${word}:correct`]).toContain(meaning);
  expect(readingConsonants.builder.coachText).toContain('Here kid means a child rather than a young goat');
  expect(readingConsonants.builder.coachText).toContain('richer adult-supported language beyond the target spellings');
  for (const unit of [readingConsonants.builder, readingConsonants.texts]) {
    expect(unit.coachText).toContain('Use a picture of a child-safe art kit; no actual tools are needed');
  }
});

test('two original controlled scenes use only twenty links, with VC words and the function article separated', () => {
  const dictionary = new Set(['Kim', 'had', 'a', 'red', 'van', 'Rob', 'hid', 'bag', 'in', 'it', 'sat', 'kit', 'cap']);
  const seen = new Set<string>();
  expect(readingConsonants.texts.passages.map(passage => passage.text)).toEqual([
    'Kim had a red van. Rob hid a bag in it. Kim sat.',
    'Rob hid a kit in a van. Kim hid a cap in a bag. Rob sat.',
  ]);
  for (const passage of readingConsonants.texts.passages) {
    expect(passage.text).toMatch(/^[A-Za-z .]+$/);
    expect(passage.text.split('.').filter(sentence => sentence.trim())).toHaveLength(3);
    expect(readingConsonantsCueText[passage.referenceCue]).toBe(passage.text);
    for (const word of tokens(passage.text)) {
      seen.add(word);
      expect(dictionary.has(word)).toBe(true);
      expect([...word.toLowerCase()].every(letter => introduced.includes(letter))).toBe(true);
      if (word === 'a') continue;
      if (['in', 'it'].includes(word)) expect(word).toMatch(/^i[nt]$/);
      else expect(word.toLowerCase()).toMatch(/^[mstpncdgbhflrkv][aeiou][mstpncdgbhflrkv]$/);
      if (/^[A-Z]/.test(word)) expect([...earlier, ...readingConsonants.graphemes].some(item => item.capital === word[0])).toBe(true);
    }
    for (const choice of passage.choices) expect([...choice.text.replace(/ /g, '')].every(letter => introduced.includes(letter))).toBe(true);
  }
  expect(seen).toEqual(dictionary);
  for (const word of ['Kim', 'red', 'Rob', 'bag', 'cap', 'in', 'it']) expect(targets).not.toContain(word.toLowerCase());
});

test('adult preparation supports names, pronoun reference, grammar and natural connected forms before reading', () => {
  for (const unit of [readingConsonants.sounds, readingConsonants.builder, readingConsonants.texts]) {
    expect(unit.coachText).toContain('all twenty links: m, a, s, t, p, i, n, o, c, d, g, e, b, h, u, f, l, r, k and v');
    expect(unit.coachText).toContain('Respect home accents');
    expect(unit.coachText).toContain('General American');
    expect(unit.coachText).toContain('without prescribing one tongue position for r');
  }
  const coach = readingConsonants.texts.coachText;
  for (const concept of [
    'Introduce the names Kim and Rob aloud', 'bridge capital K and R to lowercase k and r', 'names start with capitals and periods end sentences',
    'had as possessed earlier', 'hid as the past of hide and sat as the past of sit',
    'it refers to the van, the only possible container introduced before that sentence',
    'the bag is the thing being hidden, not its own hiding place', 'track Rob and Kim separately',
    'In and it are two-sound VC words', 'Functional article a is separately modeled in a whole phrase such as a van',
    'often has a reduced vowel in connected speech, not the short-a sound', 'not a CVC decoding target',
    'Connected had can reduce', 'in it can link across word boundaries', 'written t in sat or it can sound different',
    'Before reading', 'unrelated people and objects without revealing either answer', 'not proof of unseen reading or measured performance',
    'does not show independent reading', 'does not measure decoding, speech or fluency', 'do not infer where either hidden object still is',
  ]) expect(coach).toContain(concept);
  expect(readingConsonantsCueText[readingConsonants.texts.introCue]).toContain('use other people and objects to explain hid and in it');
});

test('the place question resolves it to the van and the object question distinguishes Kim from Rob', () => {
  const [place, object] = readingConsonants.texts.passages;
  expect(readingConsonants.texts.passages.map(passage => passage.id)).toEqual(['red-van', 'kim-cap']);
  expect(readingConsonantsCueText[place!.questionCue]).toBe('Where did Rob hide the bag?');
  expect(place!.text.match(/Kim had a red ([a-z]+)\. Rob hid (a [a-z]+) (in it)\./)?.slice(1)).toEqual(['van', 'a bag', 'in it']);
  expect(place!.choices.map(choice => [choice.id, choice.text, choice.correct])).toEqual([['van', 'in a van', true], ['log', 'on a log', false]]);
  const container = place!.text.match(/Kim had a red ([a-z]+)\./)?.[1];
  expect(place!.choices.find(choice => choice.correct)?.text).toBe(`in a ${container}`);
  expect(readingConsonantsCueText[object!.questionCue]).toBe('What did Kim hide?');
  const hiddenObjects = [...object!.text.matchAll(/(Rob|Kim) hid (a [a-z]+) in (a [a-z]+)\./g)].map(match => match.slice(1));
  expect(hiddenObjects).toEqual([['Rob', 'a kit', 'a van'], ['Kim', 'a cap', 'a bag']]);
  expect(object!.choices.map(choice => [choice.id, choice.text, choice.correct])).toEqual([['kit', 'a kit', false], ['cap', 'a cap', true]]);
  expect(object!.choices.find(choice => choice.correct)?.text).toBe(hiddenObjects.find(row => row[0] === 'Kim')?.[1]);
  for (const passage of readingConsonants.texts.passages) {
    expect(passage.choices).toHaveLength(2);
    expect(passage.choices.filter(choice => choice.correct)).toHaveLength(1);
    expect(new Set(passage.choices.map(choice => choice.id)).size).toBe(2);
    expect(readingConsonantsCueText[passage.hintCue]).toContain('second sentence');
    for (const choice of passage.choices) {
      expect(readingConsonantsCueText[choice.feedbackCue]?.toLowerCase()).toContain(choice.text.toLowerCase());
      expect(readingConsonantsCueText[choice.feedbackCue]).toContain('second sentence');
      expect(readingConsonantsCueText[choice.feedbackCue]).not.toMatch(/you (read|said|spoke)|fluen|independent|accent/i);
    }
  }
  expect(readingConsonants.texts.passages.map(passage => passage.choices.findIndex(choice => choice.correct))).toEqual([0, 1]);
});

test('forty-six ordinary-text cues are all referenced, share word references and leave earlier catalogs untouched', () => {
  const lines = readingConsonantsLines();
  const before = JSON.stringify(readingConsonants);
  const earlierBefore = JSON.stringify(earlierUnits);
  expect(lines).toHaveLength(46);
  expect(new Set(lines.map(line => line.cue)).size).toBe(46);
  expect(new Set(cueReferences(readingConsonants))).toEqual(new Set(lines.map(line => line.cue)));
  const earlierCues = { ...readingCueText, ...readingExtensionCueText, ...readingNextCueText, ...readingShortUCueText };
  expect(Object.keys(earlierCues).some(cue => cue in readingConsonantsCueText)).toBe(false);
  expect(lines.filter(line => line.cue.startsWith('reading5:word:')).map(line => cueWord(line.cue))).toEqual(targets);
  expect(lines.filter(line => line.cue.startsWith('reading5:sounds:'))).toHaveLength(10);
  expect(lines.filter(line => line.cue.startsWith('reading5:builder:'))).toHaveLength(17);
  expect(lines.filter(line => line.cue.startsWith('reading5:texts:'))).toHaveLength(11);
  for (const line of lines) {
    expect(line.cue).toMatch(/^reading5:[a-z0-9-]+(?::[a-z0-9-]+)+$/);
    expect(line.text.trim()).toBe(line.text);
    expect(tokens(line.text).some(word => word.length > 1)).toBe(true);
    expect(line.text).not.toMatch(new RegExp('/[a-zæɛɪɑəɡʌ]+/', 'i'));
    expect(line.text).not.toMatch(/letter name is|say the letter|isolated phoneme/i);
    expect(readingConsonantsCueText[line.cue]).toBe(line.text);
  }
  for (const word of targets) expect(readingConsonantsCueText[`reading5:word:${word}`]).toBe(`${word[0]!.toUpperCase()}${word.slice(1)}.`);
  for (const grapheme of readingConsonants.graphemes) {
    const sound = readingConsonants.sounds.rounds.find(round => round.answer === grapheme.letter)!;
    const build = readingConsonants.builder.rounds.find(round => round.word === sound.word)!;
    expect(grapheme.referenceCue).toBe(sound.referenceCue);
    expect(sound.referenceCue).toBe(build.referenceCue);
    expect(lines.filter(line => line.cue === sound.referenceCue)).toHaveLength(1);
  }
  const second = readingConsonantsLines();
  expect(lines).toEqual(second);
  expect(lines).not.toBe(second);
  expect(lines[0]).not.toBe(second[0]);
  lines[0]!.text = 'Local test draft.';
  lines.pop();
  expect(readingConsonantsLines()).toEqual(second);
  expect(JSON.stringify(readingConsonants)).toBe(before);
  expect(JSON.stringify(earlierUnits)).toBe(earlierBefore);
});
