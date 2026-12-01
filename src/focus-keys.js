export function normalizedFocusKey(value) {
  if (typeof value !== "string" || [...value].length !== 1 || /\s/u.test(value)) return null;
  return value.toLocaleLowerCase();
}

// Save one counter per distinct confusion, not a copy of every keypress.
export function addMistakes(counts, mistakes = []) {
  for (const { expected, typed } of mistakes) {
    const key = JSON.stringify([expected, typed]);
    counts[key] = (counts[key] || 0) + 1;
  }
  return counts;
}

export function lifetimeMistakes(state, name) {
  const id = "racer:" + String(name || "").trim().toLowerCase();
  state.mistakeHistory ||= {};
  if (!Object.hasOwn(state.mistakeHistory, id)) {
    const counts = {};
    for (const race of state.records || []) {
      if ("racer:" + String(race.playerName || "").trim().toLowerCase() === id) addMistakes(counts, race.mistakes);
    }
    state.mistakeHistory[id] = counts;
  }
  return state.mistakeHistory[id];
}

export function countedMistakes(counts) {
  return Object.entries(counts).map(([pair, count]) => {
    const [expected, typed] = JSON.parse(pair);
    return { expected, typed, count };
  });
}

export function focusKeysForRace(counts) {
  const keys = new Map();
  for (const { expected, count } of countedMistakes(counts)) {
    const key = normalizedFocusKey(expected);
    if (key) keys.set(key, (keys.get(key) || 0) + count);
  }
  return [...keys].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 2).map(([key]) => key);
}
