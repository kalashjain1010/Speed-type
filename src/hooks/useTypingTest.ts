import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { createState, reducer } from "../lib/engine";
import { createWordStream, type WordOptions } from "../lib/words";
import type { Settings } from "../lib/storage";

/** time mode keeps this many upcoming words buffered */
const TIME_BUFFER = 60;

function initialWords(settings: Settings, stream: (n: number) => string[]) {
  return stream(settings.mode === "time" ? TIME_BUFFER * 2 : settings.words);
}

export function useTypingTest(settings: Settings) {
  const [initial] = useState(() => {
    const stream = createWordStream(settings);
    return { stream, state: createState(initialWords(settings, stream), settings.mode === "words") };
  });
  const streamRef = useRef(initial.stream);
  const [state, dispatch] = useReducer(reducer, initial.state);

  const restart = useCallback((next: Settings & Pick<WordOptions, "focus">, repeat = false) => {
    if (repeat) {
      dispatch({ type: "reset", words: state.words, endOnLastWord: next.mode === "words" });
      return;
    }
    streamRef.current = createWordStream(next);
    dispatch({ type: "reset", words: initialWords(next, streamRef.current), endOnLastWord: next.mode === "words" });
  }, [state.words]);

  const input = useCallback(
    (value: string) => {
      dispatch({ type: "input", value, now: performance.now() });
      if (settings.mode === "time" && state.typed.length + TIME_BUFFER > state.words.length && streamRef.current) {
        dispatch({ type: "appendWords", words: streamRef.current(TIME_BUFFER) });
      }
    },
    [settings.mode, state.typed.length, state.words.length]
  );

  const backspaceEmpty = useCallback(() => dispatch({ type: "backspaceEmpty" }), []);

  const { status, startedAt } = state;
  const duration = settings.mode === "time" ? settings.time : null;

  useEffect(() => {
    if (status !== "running" || startedAt === null) return;
    let second = 1;
    const id = window.setInterval(() => {
      const now = performance.now();
      while (now - startedAt >= second * 1000) {
        const at = startedAt + second * 1000;
        if (duration !== null && second >= duration) {
          dispatch({ type: "finish", now: at });
          return;
        }
        dispatch({ type: "tick", now: at });
        second++;
      }
    }, 50);
    return () => window.clearInterval(id);
  }, [status, startedAt, duration]);

  return { state, input, backspaceEmpty, restart };
}
