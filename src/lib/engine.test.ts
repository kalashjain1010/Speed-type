import { describe, expect, it } from "vitest";
import { buildResult, consistency, countChars, createState, reducer, speedChars, weakKeys, type Action, type TestState } from "./engine";
import { createWordStream } from "./words";

const run = (state: TestState, ...actions: Action[]) => actions.reduce(reducer, state);

/** simulates typing character by character the way an <input> reports values */
function type(state: TestState, text: string, now = 0): TestState {
  let s = state;
  let value = s.typed.at(-1) ?? "";
  for (const ch of text) {
    value += ch;
    s = reducer(s, { type: "input", value, now });
    if (ch === " ") value = "";
  }
  return s;
}

describe("typing engine", () => {
  it("starts on first input and advances words on space", () => {
    let s = createState(["hello", "world"], false);
    s = type(s, "hello ", 1000);
    expect(s.status).toBe("running");
    expect(s.startedAt).toBe(1000);
    expect(s.typed).toEqual(["hello", ""]);
  });

  it("ignores a space on an empty word", () => {
    const s = type(createState(["a", "b"], false), " ");
    expect(s.status).toBe("idle");
    expect(s.typed).toEqual([""]);
  });

  it("counts correct, incorrect, extra and missed characters", () => {
    let s = createState(["abc", "def", "ghi"], false);
    s = type(s, "abx dexyz gh");
    // abx: x wrong; dexyz: x wrong (vs f), y z extra; gh: in progress
    expect(countChars(s)).toEqual({ correct: 6, incorrect: 2, extra: 2, missed: 0 });
    s = type(createState(["abc", "def"], false), "a d");
    expect(countChars(s)).toEqual({ correct: 2, incorrect: 0, extra: 0, missed: 2 });
  });

  it("net characters only include correct words plus their spaces", () => {
    const s = type(createState(["one", "two", "three"], false), "one twx thr");
    // "one " = 4 correct, "twx " wrong, "thr" is a correct prefix = 3
    expect(speedChars(s)).toEqual({ net: 7, raw: 11 });
  });

  it("typing only wrong words yields 0 wpm", () => {
    let s = type(createState(["alpha", "beta", "gamma"], false), "qqqq qqqq ", 0);
    s = reducer(s, { type: "finish", now: 15000 });
    const r = buildResult(s);
    expect(r.wpm).toBe(0);
    expect(r.accuracy).toBe(0);
    expect(r.raw).toBeGreaterThan(0);
  });

  it("computes wpm over the full duration", () => {
    // 10 correct 4-letter words + spaces = 50 chars = 10 words in 30s => 20 wpm
    const words = Array.from({ length: 20 }, () => "abcd");
    let s = type(createState(words, false), "abcd ".repeat(10), 0);
    s = reducer(s, { type: "finish", now: 30000 });
    expect(buildResult(s).wpm).toBeCloseTo(20);
  });

  it("words mode finishes when the last word is typed correctly", () => {
    const s = type(createState(["go", "now"], true), "go now", 0);
    expect(s.status).toBe("finished");
  });

  it("words mode finishes on space after a wrong last word, counting missed letters", () => {
    let s = type(createState(["go", "now"], true), "go n", 0);
    s = reducer(s, { type: "input", value: "n ", now: 500 });
    expect(s.status).toBe("finished");
    expect(buildResult(s).chars.missed).toBe(2);
  });

  it("backspace on an empty word only rewinds into an incorrect previous word", () => {
    let s = type(createState(["ab", "cd", "ef"], false), "ab ");
    expect(reducer(s, { type: "backspaceEmpty" }).typed).toEqual(["ab", ""]);
    s = type(s, "cx ");
    expect(reducer(s, { type: "backspaceEmpty" }).typed).toEqual(["ab", "cx"]);
  });

  it("handles whole-word inserts from mobile keyboards (autocorrect / swipe)", () => {
    let s = createState(["their", "house"], false);
    s = run(s, { type: "input", value: "thier", now: 0 }, { type: "input", value: "their ", now: 100 });
    expect(s.typed).toEqual(["their", ""]);
    expect(speedChars(s).net).toBe(6);
  });

  it("caps runaway extra characters", () => {
    const s = type(createState(["a"], false), "a" + "z".repeat(50));
    expect(s.typed[0]!.length).toBeLessThanOrEqual(13);
  });

  it("records per-second samples and a tail sample on finish", () => {
    let s = type(createState(Array(10).fill("abcd"), false), "abcd abcd ", 0);
    s = run(s, { type: "tick", now: 1000 }, { type: "tick", now: 2000 }, { type: "finish", now: 3000 });
    expect(s.samples.map((x) => x.t)).toEqual([1, 2, 3]);
    expect(s.samples[0]!.raw).toBeCloseTo(10 / 5 / (1 / 60));
  });
});

describe("consistency", () => {
  it("is 100 for perfectly even speed and lower for uneven speed", () => {
    expect(consistency([60, 60, 60])).toBe(100);
    expect(consistency([20, 100, 20, 100])).toBeLessThan(60);
  });
});

describe("word stream", () => {
  it("adds capitals and punctuation when enabled", () => {
    let seed = 1;
    const rng = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    const words = createWordStream({ punctuation: true, numbers: true }, rng)(300);
    expect(words).toHaveLength(300);
    expect(words[0]![0]).toMatch(/[A-Z"(0-9]/);
    expect(words.some((w) => /[.,?!;:]/.test(w))).toBe(true);
    expect(words.some((w) => /^\d+$/.test(w))).toBe(true);
  });

  it("produces plain lowercase words by default", () => {
    const words = createWordStream({ punctuation: false, numbers: false })(200);
    expect(words.every((w) => /^[a-z]+$/.test(w))).toBe(true);
  });
});

describe("weakKeys", () => {
  it("ranks letters by miss rate across committed words and the typed part of the current word", () => {
    const keys = weakKeys({ words: ["there", "three", "tree", "zebra"], typed: ["thwre", "thrwe", "tr", "zx"] });
    // e: one miss each in "there", "three" and "zebra" (typed so far), two left out of "tree"
    expect(keys).toEqual([{ key: "e", misses: 5, seen: 7 }]);
  });

  it("ignores case, punctuation and digits", () => {
    expect(weakKeys({ words: ["Hi,", "42", ""], typed: ["hi.", "41", ""] })).toEqual([]);
  });

  it("counts letters left out of a committed word as misses", () => {
    expect(weakKeys({ words: ["quiz", "x"], typed: ["qu", ""] })).toEqual([
      { key: "i", misses: 1, seen: 1 },
      { key: "z", misses: 1, seen: 1 },
    ]);
  });
});

describe("focused word stream", () => {
  it("only uses words containing a focus letter", () => {
    const words = createWordStream({ punctuation: false, numbers: false, focus: "qz" })(200);
    expect(words.every((w) => /[qz]/.test(w))).toBe(true);
  });
});
