import { storyStudio, storyStudioLines, storyReply, storyFits, type StoryScenario, type StoryTurn } from '../src/data/storyStudio';

const scenarios = [storyStudio.guided, ...storyStudio.fresh];
const expected = {
  'rolling-crayons': {
    events: ["Round crayons rolled off Maya's flat tray.", 'Maya put the crayons in a box on the table.', 'The sides of the box kept them from rolling away.'],
    explanation: 'Maya used the box because its sides kept the crayons from rolling away.',
    transfer: ['Leo could use the pouch because a closed pouch keeps the crayons inside.', 'Leo could use the basket because its tall sides keep the crayons from falling out.'],
    constraint: 'no box is available',
  },
  'thirsty-plant': {
    events: ["The soil around the roots of Iris's small plant was dry.", 'Iris poured a little water onto the soil.', 'The water soaked into the soil around the roots.'],
    explanation: 'Iris watered the soil because it was dry around the roots.',
    transfer: ['Sam could move the pot away because moving it stops the drip from reaching its wet soil.', 'Sam could catch the drip in a bowl because the bowl keeps extra water out of the pot.'],
    constraint: 'its soil is already wet',
  },
  'scattered-blocks': {
    events: ["Loose blocks fell from Ben's arms.", 'Ben carried the blocks in a wide box.', 'The box held the blocks together on the way to the play mat.'],
    explanation: 'Ben carried the blocks in a box because loose blocks had fallen from his arms.',
    transfer: ['Jo could ask a grown-up to move the tower on a board because the board supports the tower from below.', 'Jo could build another tower on the mat because it would not need to be moved.'],
    constraint: "Putting this tower into Ben's box would knock it apart",
  },
};
const scenarioContract = (scenario: StoryScenario) => {
  if (!(scenario.id in expected)) throw new Error('Unreviewed story scenario.');
  return expected[scenario.id as keyof typeof expected];
};

test('one narrated model, a guided story and two stable fresh stories retain the three language roles', () => {
  expect(storyStudio.id).toBe('retell-explain-transfer');
  expect(storyStudio.title).toBe('Tell, explain and imagine');
  expect(storyStudio.model.id).toBe('rainy-drawing');
  expect(storyStudio.model.turns.map(turn => turn.role)).toEqual(['retell', 'explain', 'transfer']);
  expect(scenarios.map(scenario => scenario.id)).toEqual(['rolling-crayons', 'thirsty-plant', 'scattered-blocks']);
  const ids = storyStudio.model.turns.map(turn => turn.id);
  for (const scenario of scenarios) {
    expect(scenario.turns.map(turn => turn.role)).toEqual(['retell', 'explain', 'transfer']);
    expect(scenario.turns.map(turn => turn.id)).toEqual(['retell', 'explain', 'transfer'].map(role => `${scenario.id}-${role}`));
    ids.push(...scenario.turns.map(turn => turn.id));
    expect(scenario.title.trim().length).toBeGreaterThan(5);
  }
  expect(new Set(ids).size).toBe(12);
});

test('retelling arranges actual story events with their cause, action and result in order', () => {
  for (const scenario of scenarios) {
    const contract = scenarioContract(scenario), retell = scenario.turns[0]!;
    expect(scenario.story.text).toBe(contract.events.join(' '));
    expect(retell.acceptedOrders).toHaveLength(1);
    expect(retell.acceptedOrders[0]!.map(id => retell.tiles.find(tile => tile.id === id)!.text)).toEqual(contract.events);
    expect(retell.tiles).toHaveLength(4);
    expect(retell.tiles.every(tile => /^[A-Z].+\.$/.test(tile.text))).toBe(true);
    expect(retell.tiles.map(tile => tile.text).join(' ')).not.toMatch(/(?:^|\s)(?:First,|Next,|Finally,)/);
    expect(scenario.story.text).not.toContain(retell.tiles.find(tile => tile.id === 'extra')!.text);
    expect(storyFits(retell, ['action', 'problem', 'result'])).toBe(false);
    expect(storyFits(retell, ['problem', 'result', 'action'])).toBe(false);
    expect(retell.hint.text).toMatch(/before|starting problem/);
    expect(retell.explanation.text).toMatch(/order/);
  }
});

test('because explanations connect each action to a supported clue instead of an unrelated event', () => {
  for (const scenario of scenarios) {
    const explain = scenario.turns[1]!;
    expect(explain.acceptedOrders.map(order => storyReply(explain, order))).toEqual([scenarioContract(scenario).explanation]);
    expect(explain.prompt.text).toMatch(/^Why/);
    expect(explain.prompt.text).toMatch(/because/);
    expect(explain.explanation.text).toMatch(/[Bb]ecause/);
    expect(storyFits(explain, ['action', 'because', 'extra'])).toBe(false);
  }
  expect(storyStudio.guided.story.text).toContain('sides of the box');
  expect(storyStudio.fresh[0]!.story.text).toContain('was dry');
  expect(storyStudio.fresh[1]!.story.text).toContain('fell');
});

test('changed situations require a different useful action and accept two coherent action-reason plans', () => {
  for (const scenario of scenarios) {
    const contract = scenarioContract(scenario), transfer = scenario.turns[2]!;
    expect(scenario.transfer.text).toContain(contract.constraint);
    expect(scenario.transfer.text).not.toBe(scenario.story.text);
    expect(transfer.acceptedOrders).toHaveLength(2);
    expect(transfer.acceptedOrders.map(order => storyReply(transfer, order))).toEqual(contract.transfer);
    const [first, second] = transfer.acceptedOrders;
    expect(first![1]).not.toBe(second![1]);
    expect(first![3]).not.toBe(second![3]);
    expect(storyFits(transfer, [first![0]!, first![1]!, first![2]!, second![3]!])).toBe(false);
    expect(storyFits(transfer, [second![0]!, second![1]!, second![2]!, first![3]!])).toBe(false);
    expect(transfer.hint.text).toMatch(/Match|match|Choose the reason/);
  }
  expect(storyStudio.guided.transfer.text).toContain('pouch that closes');
  expect(storyStudio.guided.transfer.text).toContain('basket with tall sides');
  expect(storyStudio.fresh[0]!.transfer.text).toContain('wet soil does not need more water');
  expect(storyStudio.fresh[1]!.transfer.text).toContain('A grown-up');
});

test('bounded phrase checks reject empty, missing, duplicate, foreign and extra picks without mutating callers', () => {
  for (const scenario of scenarios) for (const turn of scenario.turns) {
    const ids = turn.tiles.map(tile => tile.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(turn.tiles.map(tile => tile.text)).size).toBe(ids.length);
    expect(turn.tiles.length).toBeGreaterThanOrEqual(4);
    expect(turn.tiles.length).toBeLessThanOrEqual(7);
    expect(turn.acceptedOrders.flat()).not.toContain('extra');
    expect(ids).toContain('extra');
    expect(storyFits(turn, [])).toBe(false);
    const original = JSON.stringify(turn);
    for (const order of turn.acceptedOrders) {
      expect(new Set(order).size).toBe(order.length);
      expect(order.every(id => ids.includes(id))).toBe(true);
      const immutableOrder = Object.freeze([...order]);
      expect(storyFits(turn, immutableOrder)).toBe(true);
      expect(storyReply(turn, immutableOrder)).not.toBe('');
      expect(storyFits(turn, order.slice(0, -1))).toBe(false);
      expect(storyFits(turn, [...order, 'extra'])).toBe(false);
      expect(storyFits(turn, [...order, order[0]!])).toBe(false);
      expect(storyFits(turn, ['foreign', ...order.slice(1)])).toBe(false);
      expect(storyFits(turn, [...order].reverse())).toBe(false);
    }
    expect(storyReply(turn, ['foreign'])).toBe('');
    expect(storyReply(turn, [ids[0]!, ids[0]!])).toBe('');
    expect(storyReply(turn, [ids[0]!])).toBe(turn.tiles[0]!.text);
    expect(JSON.stringify(turn)).toBe(original);
  }
  const invalidAccepted: StoryTurn = { ...scenarios[0]!.turns[0]!, acceptedOrders: [['foreign'], ['problem', 'problem']] };
  expect(storyFits(invalidAccepted, ['foreign'])).toBe(false);
  expect(storyFits(invalidAccepted, ['problem', 'problem'])).toBe(false);
});

test('forty-two unique ordinary-text cues exactly cover canonical narration and are detached from the source', () => {
  const lines = storyStudioLines();
  expect(lines).toHaveLength(42);
  expect(new Set(lines.map(line => line.cue)).size).toBe(42);
  const canonicalLines = (value: unknown): { cue: string; text: string }[] => {
    if (Array.isArray(value)) return value.flatMap(canonicalLines);
    if (!value || typeof value !== 'object') return [];
    if ('cue' in value && 'text' in value) return [value as { cue: string; text: string }];
    return Object.values(value).flatMap(canonicalLines);
  };
  expect(lines).toEqual(canonicalLines(storyStudio));
  for (const line of lines) {
    expect(line.cue).toMatch(/^storylab:[a-z0-9:-]+$/);
    expect(line.text.trim()).toBe(line.text);
    expect(line.text.length).toBeGreaterThan(10);
    expect(line.text).not.toMatch(/<\/?(?:speak|phoneme)|[ɑɡʌə]/);
  }
  const before = JSON.stringify(storyStudio);
  lines[0]!.text = 'Caller changed a detached cue.';
  lines.pop();
  expect(storyStudioLines()).toHaveLength(42);
  expect(JSON.stringify(storyStudio)).toBe(before);
});

test('fresh tasks remain different authored applications rather than a claim of unassisted reading or speech', () => {
  const earlier = JSON.stringify({ model: storyStudio.model, guided: storyStudio.guided });
  for (const scenario of storyStudio.fresh) for (const turn of scenario.turns) for (const order of turn.acceptedOrders) {
    expect(earlier).not.toContain(storyReply(turn, order));
  }
  expect(new Set(scenarios.map(scenario => scenario.story.text)).size).toBe(3);
  expect(new Set(scenarios.map(scenario => scenario.transfer.text)).size).toBe(3);
  const support = storyStudio.adultSupport;
  for (const text of ['not a beginner decoding text', 'not a test of the child\'s own spoken retelling', 'not the only grammatical sentences', 'Distinguish a story fact from an imagined addition', 'does not establish that the child spoke', 'no speech recognition', 'parent-observed', 'respect home-accent and dialect differences']) expect(support).toContain(text);
  expect(storyStudio.intro.text).toContain('buttons check written choices');
  expect(storyStudio.ending.text).toContain('listen to your own words');
  expect(storyStudioLines().map(line => line.text).join(' ')).not.toMatch(/I heard|you said|your pronunciation|fluent speaker|speech score|you spoke|you read independently/i);
});
