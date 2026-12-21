export type Mode = "time" | "words";

export const TIME_OPTIONS = [15, 30, 60] as const;
export const WORD_OPTIONS = [10, 25, 50] as const;

export interface Settings {
  mode: Mode;
  time: (typeof TIME_OPTIONS)[number];
  words: (typeof WORD_OPTIONS)[number];
  punctuation: boolean;
  numbers: boolean;
  sound: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  mode: "time",
  time: 30,
  words: 25,
  punctuation: false,
  numbers: false,
  sound: false,
};

export interface PersonalBest {
  wpm: number;
  raw: number;
  accuracy: number;
  date: string;
}

const SETTINGS_KEY = "speedtype:settings";
const BESTS_KEY = "speedtype:bests";
export const THEME_KEY = "speedtype:theme";

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage full or disabled (private mode): settings just won't persist
  }
}

export function loadSettings(): Settings {
  const stored = read<Partial<Settings>>(SETTINGS_KEY, {});
  const settings = { ...DEFAULT_SETTINGS, ...stored };
  if (!TIME_OPTIONS.includes(settings.time)) settings.time = DEFAULT_SETTINGS.time;
  if (!WORD_OPTIONS.includes(settings.words)) settings.words = DEFAULT_SETTINGS.words;
  if (settings.mode !== "time" && settings.mode !== "words") settings.mode = DEFAULT_SETTINGS.mode;
  return settings;
}

export const saveSettings = (settings: Settings) => write(SETTINGS_KEY, settings);

export function modeKey(s: Pick<Settings, "mode" | "time" | "words" | "punctuation" | "numbers">) {
  const amount = s.mode === "time" ? s.time : s.words;
  return [s.mode, amount, s.punctuation && "punctuation", s.numbers && "numbers"].filter(Boolean).join("-");
}

export function modeLabel(s: Pick<Settings, "mode" | "time" | "words" | "punctuation" | "numbers">) {
  const base = s.mode === "time" ? `time ${s.time}s` : `words ${s.words}`;
  return [base, s.punctuation && "punctuation", s.numbers && "numbers"].filter(Boolean).join(" · ");
}

export const loadBests = () => read<Record<string, PersonalBest>>(BESTS_KEY, {});

/** Saves the result if it beats the stored best; returns the previous best (if any) and whether it was beaten. */
export function recordBest(key: string, result: Omit<PersonalBest, "date">) {
  const bests = loadBests();
  const previous = bests[key];
  const isBest = !previous || result.wpm > previous.wpm;
  if (isBest) {
    bests[key] = { ...result, date: new Date().toISOString() };
    write(BESTS_KEY, bests);
  }
  return { previous, isBest };
}
