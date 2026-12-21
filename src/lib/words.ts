import english from "../assets/english.json";

export interface WordOptions {
  punctuation: boolean;
  numbers: boolean;
}

export type Rng = () => number;

const pick = <T>(list: readonly T[], rng: Rng): T => list[Math.floor(rng() * list.length)]!;

const capitalize = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

const randomNumber = (rng: Rng) => {
  const digits = 1 + Math.floor(rng() * 4);
  const min = digits === 1 ? 0 : 10 ** (digits - 1);
  return String(min + Math.floor(rng() * (10 ** digits - min)));
};

/**
 * Returns a generator that keeps sentence state (capitalisation after a full stop)
 * across calls, so time-mode tests can keep appending words seamlessly.
 */
export function createWordStream(options: WordOptions, rng: Rng = Math.random) {
  let capitalizeNext = true;
  let previous = "";

  const nextWord = () => {
    let word: string;
    if (options.numbers && rng() < 0.1) {
      word = randomNumber(rng);
    } else {
      do {
        word = pick(english, rng);
      } while (word === previous);
    }
    previous = word;

    if (!options.punctuation) {
      return word;
    }

    if (capitalizeNext) {
      word = capitalize(word);
      capitalizeNext = false;
    }

    const roll = rng();
    if (roll < 0.08) {
      capitalizeNext = true;
      return word + ".";
    }
    if (roll < 0.1) {
      capitalizeNext = true;
      return word + "?";
    }
    if (roll < 0.11) {
      capitalizeNext = true;
      return word + "!";
    }
    if (roll < 0.2) return word + ",";
    if (roll < 0.215) return word + ";";
    if (roll < 0.23) return word + ":";
    if (roll < 0.255) return `"${word}"`;
    if (roll < 0.27) return `(${word})`;
    if (roll < 0.285) return word + "'s";
    if (roll < 0.3) return word + " -";
    return word;
  };

  return (count: number) => {
    const words: string[] = [];
    while (words.length < count) {
      // "word -" yields a standalone dash token
      words.push(...nextWord().split(" "));
    }
    return words.slice(0, count);
  };
}
