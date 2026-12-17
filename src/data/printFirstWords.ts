import data from './printFirstWords.json';

export const pictureIds = ['map', 'pig', 'pot', 'sad', 'cat', 'cap', 'mat', 'gap', 'pin', 'dig', 'sit', 'mop', 'dot'] as const;
export type WordPictureId = typeof pictureIds[number];
export type WordVowel = 'a' | 'i' | 'o';
export type PrintFirstWordRound = {
  id: string; word: string; vowel: WordVowel; answer: WordPictureId;
  choices: [WordPictureId, WordPictureId]; referenceCue: string; hintCue: string; correctCue: string;
};
export type PrintFirstWordModel = { word: string; picture: WordPictureId; referenceCue: string; explanationCue: string };
export type WordPictureDescription = { id: WordPictureId; description: string };
export type PrintFirstWordsUnit = {
  id: string; title: string; objective: string; introCue: string; guidedIntroCue: string; freshIntroCue: string; endingCue: string; coachText: string;
  pictureIds: WordPictureId[]; pictures: WordPictureDescription[]; lines: Record<string, string>;
  model: PrintFirstWordModel; guided: PrintFirstWordRound[]; freshPool: PrintFirstWordRound[]; blueprint: WordVowel[];
};

function pictureId(value: string): WordPictureId {
  const found = pictureIds.find(item => item === value);
  if (!found) throw new Error(`Unknown word picture: ${value}`);
  return found;
}
function wordVowel(value: string): WordVowel {
  if (value === 'a' || value === 'i' || value === 'o') return value;
  throw new Error(`Unknown print-first vowel: ${value}`);
}
function round(value: typeof data.guided[number]): PrintFirstWordRound {
  if (value.choices.length !== 2) throw new Error(`Expected two pictures for ${value.id}`);
  return { ...value, vowel: wordVowel(value.vowel), answer: pictureId(value.answer), choices: [pictureId(value.choices[0]!), pictureId(value.choices[1]!)] };
}

// All visible/narrated text is authored once in JSON. No model/profile dependency.
export const printFirstWords: PrintFirstWordsUnit = {
  ...data,
  pictureIds: data.pictureIds.map(pictureId),
  pictures: data.pictures.map(item => ({ ...item, id: pictureId(item.id) })),
  model: { ...data.model, picture: pictureId(data.model.picture) },
  guided: data.guided.map(round), freshPool: data.freshPool.map(round), blueprint: data.blueprint.map(wordVowel),
};
export const printFirstWordCueText: Readonly<Record<string, string>> = printFirstWords.lines;
export function printFirstWordLines(): { cue: string; text: string }[] {
  return Object.entries(printFirstWords.lines).map(([cue, text]) => ({ cue, text }));
}

// Selection happens only when the caller starts a fresh form. The pure function
// is deterministic; it does not own or mutate a current form, storage or time.
export function selectFreshWords(previousIds: readonly string[] = []): PrintFirstWordRound[] {
  const previous = new Set(previousIds), selected = new Set<string>();
  return printFirstWords.blueprint.map((vowel): PrintFirstWordRound => {
    const available = printFirstWords.freshPool.filter(item => item.vowel === vowel && !selected.has(item.id));
    const next = available.find(item => !previous.has(item.id)) ?? available[0];
    if (!next) throw new Error(`Fresh word pool cannot fill the ${vowel} blueprint`);
    selected.add(next.id);
    return { ...next, choices: [next.choices[0], next.choices[1]] };
  });
}
