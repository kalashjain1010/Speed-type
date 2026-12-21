export type Status = "idle" | "running" | "finished";

export interface Sample {
  /** seconds since start (may be fractional for the last sample) */
  t: number;
  /** cumulative net WPM at time t */
  wpm: number;
  /** raw WPM within this interval */
  raw: number;
  /** incorrect keystrokes within this interval */
  errors: number;
}

export interface TestState {
  words: string[];
  /** typed[i] is what was typed for words[i]; the last entry is the word in progress */
  typed: string[];
  status: Status;
  startedAt: number | null;
  finishedAt: number | null;
  correctKeys: number;
  incorrectKeys: number;
  /** keystrokes since the last sample, used for the per-second chart */
  intervalChars: number;
  intervalErrors: number;
  samples: Sample[];
  /** words mode: test ends when the last word is completed */
  endOnLastWord: boolean;
}

export type Action =
  | { type: "input"; value: string; now: number }
  | { type: "backspaceEmpty" }
  | { type: "tick"; now: number }
  | { type: "finish"; now: number }
  | { type: "appendWords"; words: string[] }
  | { type: "reset"; words: string[]; endOnLastWord: boolean };

/** words longer than this are almost certainly stuck keys; stop growing the word */
const MAX_EXTRA = 12;

export function createState(words: string[], endOnLastWord: boolean): TestState {
  return {
    words,
    typed: [""],
    status: "idle",
    startedAt: null,
    finishedAt: null,
    correctKeys: 0,
    incorrectKeys: 0,
    intervalChars: 0,
    intervalErrors: 0,
    samples: [],
    endOnLastWord,
  };
}

const minutes = (ms: number) => ms / 60000;

export const toWpm = (chars: number, ms: number) => (ms > 0 ? chars / 5 / minutes(ms) : 0);

export interface CharCounts {
  correct: number;
  incorrect: number;
  extra: number;
  missed: number;
}

/**
 * Character breakdown. Words before the current one are committed, so untyped
 * letters count as missed; the word in progress only counts what was typed
 * (unless the test is finished in words mode, where every word is committed).
 */
export function countChars(state: Pick<TestState, "words" | "typed">, includeCurrentMissed = false): CharCounts {
  const counts: CharCounts = { correct: 0, incorrect: 0, extra: 0, missed: 0 };
  const current = state.typed.length - 1;
  state.typed.forEach((input, i) => {
    const target = state.words[i] ?? "";
    for (let j = 0; j < Math.max(input.length, target.length); j++) {
      if (j >= target.length) counts.extra++;
      else if (j >= input.length) {
        if (i < current || includeCurrentMissed) counts.missed++;
      } else if (input[j] === target[j]) counts.correct++;
      else counts.incorrect++;
    }
  });
  return counts;
}

export interface WeakKey {
  key: string;
  misses: number;
  seen: number;
}

/**
 * Letters most often left wrong or missed, from the final typed text.
 * shortcut: mistakes fixed with backspace are not counted; track keystrokes per letter if drills need them.
 */
export function weakKeys(state: Pick<TestState, "words" | "typed">, limit = 3): WeakKey[] {
  const stats = new Map<string, WeakKey>();
  const current = state.typed.length - 1;
  state.typed.forEach((input, i) => {
    const target = (state.words[i] ?? "").toLowerCase();
    const checked = i < current ? target.length : Math.min(input.length, target.length);
    for (let j = 0; j < checked; j++) {
      const key = target[j]!;
      if (key < "a" || key > "z") continue;
      const entry = stats.get(key) ?? { key, misses: 0, seen: 0 };
      entry.seen++;
      if (input[j]?.toLowerCase() !== key) entry.misses++;
      stats.set(key, entry);
    }
  });
  return [...stats.values()]
    .filter((s) => s.misses > 0)
    .sort((a, b) => b.misses / b.seen - a.misses / a.seen || b.misses - a.misses || a.key.localeCompare(b.key))
    .slice(0, limit);
}

/**
 * Net characters (correct words + the space after each) and raw characters (everything typed).
 * The word in progress counts its correctly typed prefix.
 */
export function speedChars(state: Pick<TestState, "words" | "typed">) {
  let net = 0;
  let raw = 0;
  const current = state.typed.length - 1;
  state.typed.forEach((input, i) => {
    const target = state.words[i] ?? "";
    if (i < current) {
      raw += input.length + 1;
      if (input === target) net += target.length + 1;
    } else {
      raw += input.length;
      if (target.startsWith(input)) net += input.length;
    }
  });
  return { net, raw };
}

export function consistency(raws: number[]): number {
  if (raws.length < 2) return 100;
  const mean = raws.reduce((a, b) => a + b, 0) / raws.length;
  if (mean === 0) return 0;
  const sd = Math.sqrt(raws.reduce((a, b) => a + (b - mean) ** 2, 0) / raws.length);
  return Math.max(0, Math.min(100, 100 * (1 - sd / mean)));
}

export interface TestResult {
  wpm: number;
  raw: number;
  accuracy: number;
  consistency: number;
  chars: CharCounts;
  durationMs: number;
  samples: Sample[];
}

export function buildResult(state: TestState): TestResult {
  const durationMs = (state.finishedAt ?? 0) - (state.startedAt ?? 0);
  const { net, raw } = speedChars(state);
  const keys = state.correctKeys + state.incorrectKeys;
  return {
    wpm: toWpm(net, durationMs),
    raw: toWpm(raw, durationMs),
    accuracy: keys === 0 ? 0 : (state.correctKeys / keys) * 100,
    consistency: consistency(state.samples.map((s) => s.raw)),
    chars: countChars(state, state.endOnLastWord),
    durationMs,
    samples: state.samples,
  };
}

function sample(state: TestState, now: number): Sample {
  const elapsed = now - (state.startedAt ?? now);
  const last = state.samples.at(-1);
  const intervalMs = elapsed - (last ? last.t * 1000 : 0);
  return {
    t: elapsed / 1000,
    wpm: toWpm(speedChars(state).net, elapsed),
    raw: toWpm(state.intervalChars, intervalMs),
    errors: state.intervalErrors,
  };
}

function finish(state: TestState, now: number): TestState {
  if (state.status !== "running") return state;
  const last = state.samples.at(-1);
  const elapsed = now - (state.startedAt ?? now);
  // keep a trailing partial second only if it carries meaningful data
  const addTail = !last || elapsed - last.t * 1000 >= 250;
  return {
    ...state,
    status: "finished",
    finishedAt: now,
    samples: addTail ? [...state.samples, sample(state, now)] : state.samples,
    intervalChars: 0,
    intervalErrors: 0,
  };
}

function typeInto(state: TestState, value: string): TestState {
  const index = state.typed.length - 1;
  const target = state.words[index] ?? "";
  const before = state.typed[index] ?? "";
  const next = value.slice(0, target.length + MAX_EXTRA);

  let prefix = 0;
  while (prefix < before.length && prefix < next.length && before[prefix] === next[prefix]) prefix++;

  let correct = 0;
  let incorrect = 0;
  for (let j = prefix; j < next.length; j++) {
    if (next[j] === target[j]) correct++;
    else incorrect++;
  }

  const typed = state.typed.slice();
  typed[index] = next;
  return {
    ...state,
    typed,
    correctKeys: state.correctKeys + correct,
    incorrectKeys: state.incorrectKeys + incorrect,
    intervalChars: state.intervalChars + correct + incorrect,
    intervalErrors: state.intervalErrors + incorrect,
  };
}

function commitWord(state: TestState, now: number): TestState {
  const index = state.typed.length - 1;
  const ok = state.typed[index] === state.words[index];
  const committed: TestState = {
    ...state,
    correctKeys: state.correctKeys + (ok ? 1 : 0),
    incorrectKeys: state.incorrectKeys + (ok ? 0 : 1),
    intervalChars: state.intervalChars + 1,
    intervalErrors: state.intervalErrors + (ok ? 0 : 1),
  };
  if (state.endOnLastWord && index === state.words.length - 1) {
    return finish(committed, now);
  }
  return { ...committed, typed: [...state.typed, ""] };
}

export function reducer(state: TestState, action: Action): TestState {
  switch (action.type) {
    case "reset":
      return createState(action.words, action.endOnLastWord);

    case "appendWords":
      return { ...state, words: [...state.words, ...action.words] };

    case "input": {
      if (state.status === "finished") return state;
      let next = state;
      const spaceAt = action.value.indexOf(" ");
      const head = spaceAt === -1 ? action.value : action.value.slice(0, spaceAt);

      // a space on an empty word is ignored (no skipping words)
      if (spaceAt !== -1 && head === "" && (state.typed.at(-1) ?? "") === "") return state;

      if (next.status === "idle") {
        next = { ...next, status: "running", startedAt: action.now };
      }
      next = typeInto(next, head);
      if (spaceAt !== -1) {
        return commitWord(next, action.now);
      }

      const index = next.typed.length - 1;
      if (next.endOnLastWord && index === next.words.length - 1 && next.typed[index] === next.words[index]) {
        return finish(next, action.now);
      }
      return next;
    }

    case "backspaceEmpty": {
      if (state.status !== "running") return state;
      const index = state.typed.length - 1;
      if (index === 0 || (state.typed[index] ?? "") !== "") return state;
      // only allow going back into a word that was typed incorrectly
      if (state.typed[index - 1] === state.words[index - 1]) return state;
      return { ...state, typed: state.typed.slice(0, -1) };
    }

    case "tick": {
      if (state.status !== "running") return state;
      return {
        ...state,
        samples: [...state.samples, sample(state, action.now)],
        intervalChars: 0,
        intervalErrors: 0,
      };
    }

    case "finish":
      return finish(state, action.now);
  }
}
