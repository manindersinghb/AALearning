import { conversationPractice, conversationLines, conversationSentence, conversationFits, type ConversationScenario } from '../src/data/conversationPractice';

const scenarios = [conversationPractice.guided, ...conversationPractice.fresh];
const expectedReplies = {
  'library-book': [
    ['Could I borrow a book, please?'],
    ['The blue book, please.', 'The book about oceans, please.', 'The blue book about oceans, please.'],
    ['I would like it because I want to learn about sea animals.'],
  ],
  'park-game': [
    ['May I join the game, please?'],
    ['The ball game by the big tree.', 'The game with the red ball.', 'The game by the big tree.', 'The ball game with the red ball.', 'The ball game by the big tree with the red ball.', 'The ball game with the red ball by the big tree.', 'The game by the big tree with the red ball.', 'The game with the red ball by the big tree.'],
    ['I would like to join because I enjoy playing with friends.'],
  ],
  'poster-brush': [
    ['Could I borrow a paintbrush, please?'],
    ['The large brush, please.', 'The brush by the paint tray, please.', 'The large brush by the paint tray, please.'],
    ['I need it because I am painting a poster.'],
  ],
};
const isScenarioId = (id: string): id is keyof typeof expectedReplies => id in expectedReplies;

test('one model, guided library exchange and two fresh scenes preserve asking, clarifying and explaining in order', () => {
  expect(conversationPractice.id).toBe('ask-clarify-explain');
  expect(conversationPractice.title).toBe('Ask, clarify and explain');
  expect(conversationPractice.model.turns.map(turn => turn.role)).toEqual(['ask', 'clarify', 'explain']);
  expect(scenarios.map(item => item.id)).toEqual(['library-book', 'park-game', 'poster-brush']);
  const ids = conversationPractice.model.turns.map(turn => turn.id);
  for (const scenario of scenarios) {
    expect(scenario.turns.map(turn => turn.role)).toEqual(['ask', 'clarify', 'explain']);
    expect(scenario.turns.map(turn => turn.id)).toEqual(['ask', 'clarify', 'explain'].map(role => `${scenario.id}-${role}`));
    ids.push(...scenario.turns.map(turn => turn.id));
    expect(scenario.context.text.trim().length).toBeGreaterThan(30);
  }
  expect(new Set(ids).size).toBe(12);
});

test('every accepted reply is a natural scene-specific request, identifying detail or because reason', () => {
  for (const scenario of scenarios) {
    if (!isScenarioId(scenario.id)) throw new Error('Unreviewed conversation scene.');
    expect(scenario.turns.map(turn => turn.acceptedOrders.map(order => conversationSentence(turn, order)))).toEqual(expectedReplies[scenario.id]);
    expect(scenario.turns[0]!.prompt.text).toMatch(/request/);
    expect(scenario.turns[1]!.prompt.text).toMatch(/^Which/);
    expect(scenario.turns[2]!.prompt.text).toMatch(/^Why/);
    expect(scenario.turns[2]!.explanation.text).toMatch(/[Bb]ecause/);
    for (const order of scenario.turns[2]!.acceptedOrders) {
      expect(conversationSentence(scenario.turns[2]!, order)).toMatch(/^I .+ because I .+\.$/);
    }
  }
});

test('single and combined identifying details refer to the same intended item or game', () => {
  const contracts: [ConversationScenario, string[], string[], number][] = [
    [conversationPractice.guided, ['blue book', 'about oceans'], ['blue', 'ocean'], 3],
    [conversationPractice.fresh[0]!, ['by the big tree', 'red ball'], ['place', 'activity'], 8],
    [conversationPractice.fresh[1]!, ['large paintbrush', 'by the paint tray'], ['size', 'place'], 3],
  ];
  for (const [scenario, contextFacts, feedbackFacts, count] of contracts) {
    const clarify = scenario.turns[1]!;
    expect(clarify.acceptedOrders).toHaveLength(count);
    for (const fact of contextFacts) expect(scenario.context.text).toContain(fact);
    for (const fact of feedbackFacts) expect(clarify.explanation.text).toContain(fact);
    expect(new Set(clarify.acceptedOrders.map(order => conversationSentence(clarify, order))).size).toBe(count);
  }
});

test('phrase tasks are solvable, keep an extra phrase, and never accept omissions, duplicate picks, extras or unreviewed order', () => {
  for (const scenario of scenarios) for (const turn of scenario.turns) {
    const ids = turn.tiles.map(tile => tile.id);
    expect(turn.tiles.length).toBeGreaterThanOrEqual(4);
    expect(turn.tiles.length).toBeLessThanOrEqual(7);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(turn.tiles.map(tile => tile.text)).size).toBe(ids.length);
    const used = new Set(turn.acceptedOrders.flat());
    const extra = ids.find(id => !used.has(id));
    expect(extra).toBeDefined();
    expect(conversationFits(turn, [])).toBe(false);
    for (const order of turn.acceptedOrders) {
      expect(order.length).toBeGreaterThanOrEqual(3);
      expect(new Set(order).size).toBe(order.length);
      expect(order.every(id => ids.includes(id))).toBe(true);
      const before = [...order];
      expect(conversationFits(turn, order)).toBe(true);
      expect(conversationFits(turn, order.slice(0, -1))).toBe(false);
      expect(conversationFits(turn, [...order, extra!])).toBe(false);
      expect(conversationFits(turn, [...order, order[0]!])).toBe(false);
      expect(conversationFits(turn, [...order].reverse())).toBe(false);
      expect(conversationFits(turn, ['unreviewed', ...order.slice(1)])).toBe(false);
      expect(order).toEqual(before);
    }
  }
});

test('all thirty-eight ordinary narration lines come from unique authored cues and callers receive detached cue objects', () => {
  const lines = conversationLines();
  expect(lines).toHaveLength(38);
  expect(new Set(lines.map(line => line.cue)).size).toBe(38);
  for (const line of lines) {
    expect(line.cue).toMatch(/^talk:[a-z0-9:-]+$/);
    expect(line.text.trim()).not.toBe('');
    expect(line.text).not.toMatch(/<\/?(?:speak|phoneme)|[ɑɡʌə]/);
  }
  const plain = (value: unknown): { cue: string; text: string }[] => {
    if (Array.isArray(value)) return value.flatMap(plain);
    if (!value || typeof value !== 'object') return [];
    if ('cue' in value && 'text' in value) return [value as { cue: string; text: string }];
    return Object.values(value).flatMap(plain);
  };
  expect(plain(conversationPractice)).toEqual(lines);
  const original = conversationPractice.intro.text;
  lines[0]!.text = 'Changed outside the authored source.';
  lines.pop();
  expect(conversationPractice.intro.text).toBe(original);
  expect(conversationLines()).toHaveLength(38);
  expect(conversationLines()[0]!.text).toBe(original);
});

test('fresh scenes apply the skill in different situations and their full replies are not given in model or guided material', () => {
  const earlier = JSON.stringify({ model: conversationPractice.model, guided: conversationPractice.guided });
  const freshReplies = conversationPractice.fresh.flatMap(scenario => scenario.turns.flatMap(turn => turn.acceptedOrders.map(order => conversationSentence(turn, order))));
  for (const reply of freshReplies) expect(earlier).not.toContain(reply);
  expect(conversationPractice.model.context).toContain('blue pencil');
  expect(conversationPractice.guided.context.text).toContain('library');
  expect(conversationPractice.fresh[0]!.context.text).toContain('friends');
  expect(conversationPractice.fresh[1]!.context.text).toContain('poster');
});

test('coaching distinguishes bounded written checks from speech and respects real-world request and accent differences', () => {
  const coach = conversationPractice.coachText;
  expect(coach).toContain('not the only polite English forms');
  expect(coach).toContain('Direct language can be useful in an emergency');
  expect(coach).toContain('Borrow means use something temporarily and return it');
  expect(coach).toContain('join means take part');
  expect(coach).toContain('not a beginner decoding text');
  expect(coach).toContain('do not establish that the child spoke');
  expect(coach).toContain('no speech recognition or pronunciation score');
  expect(coach).toContain('respect home-accent and dialect differences');
  expect(conversationPractice.intro.text).toContain('grown-up');
  expect(conversationPractice.ending.text).toContain('listen to your own words');
  expect(conversationLines().map(line => line.text).join(' ')).not.toMatch(/I heard|you said|your pronunciation|fluent speaker|speech score|you spoke/i);
});
