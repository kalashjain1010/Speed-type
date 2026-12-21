import { memo, useCallback, useLayoutEffect, useRef, useSyncExternalStore, type RefObject } from "react";
import type { TestState } from "../lib/engine";
import { RestartIcon } from "./Icons";

interface WordProps {
  word: string;
  index: number;
  input: string | undefined;
  current: boolean;
  wrong: boolean;
}

const Word = memo(function Word({ word, index, input, current, wrong }: WordProps) {
  const className = ["word", current && "is-current", wrong && "is-wrong"].filter(Boolean).join(" ");
  return (
    <span className={className} data-index={index}>
      {word.split("").map((ch, j) => {
        let state = "";
        if (input !== undefined && j < input.length) state = input[j] === ch ? " is-correct" : " is-incorrect";
        return (
          <span key={j} className={"letter" + state}>
            {ch}
          </span>
        );
      })}
      {input !== undefined &&
        input.length > word.length &&
        input
          .slice(word.length)
          .split("")
          .map((ch, j) => (
            <span key={"x" + j} className="letter is-extra">
              {ch}
            </span>
          ))}
    </span>
  );
});

const subscribeFocus = (onChange: () => void) => {
  document.addEventListener("focusin", onChange);
  document.addEventListener("focusout", onChange);
  return () => {
    document.removeEventListener("focusin", onChange);
    document.removeEventListener("focusout", onChange);
  };
};

/** only render a window of upcoming words; the rest are off-screen anyway */
const LOOKAHEAD = 80;

interface TypingAreaProps {
  state: TestState;
  inputRef: RefObject<HTMLInputElement | null>;
  counter: string;
  liveWpm: number | null;
  onInput: (value: string) => void;
  onBackspaceEmpty: () => void;
  onRestart: () => void;
}

export function TypingArea({ state, inputRef, counter, liveWpm, onInput, onBackspaceEmpty, onRestart }: TypingAreaProps) {
  const wordsRef = useRef<HTMLDivElement>(null);
  const caretRef = useRef<HTMLSpanElement>(null);
  // read from document.activeElement: focus events don't fire for autofocus in a background window
  const focused = useSyncExternalStore(subscribeFocus, () => inputRef.current !== null && document.activeElement === inputRef.current);
  const current = state.typed.length - 1;
  const value = state.typed[current] ?? "";

  const placeCaret = useCallback(() => {
    const wordsEl = wordsRef.current;
    const caret = caretRef.current;
    const wordEl = wordsEl?.querySelector<HTMLElement>(`[data-index="${current}"]`);
    if (!wordsEl || !caret || !wordEl) return;

    const letters = wordEl.children;
    const pos = value.length;
    let left = wordEl.offsetLeft;
    if (pos < letters.length) {
      left += (letters[pos] as HTMLElement).offsetLeft;
    } else if (letters.length > 0) {
      const last = letters[letters.length - 1] as HTMLElement;
      left += last.offsetLeft + last.offsetWidth;
    }

    // keep the active line as the second visible line once the first is done
    const rowGap = parseFloat(getComputedStyle(wordsEl).rowGap) || 0;
    const step = wordEl.offsetHeight + rowGap;
    const shift = Math.max(0, wordEl.offsetTop - step);
    wordsEl.style.transform = `translate3d(0, ${-shift}px, 0)`;

    const top = wordEl.offsetTop + (wordEl.offsetHeight - caret.offsetHeight) / 2;
    caret.style.transform = `translate3d(${left}px, ${top}px, 0)`;
  }, [current, value]);

  useLayoutEffect(placeCaret, [placeCaret, state.words]);

  useLayoutEffect(() => {
    const el = wordsRef.current?.parentElement;
    if (!el) return;
    const observer = new ResizeObserver(() => placeCaret());
    observer.observe(el);
    // web fonts change glyph widths once loaded
    document.fonts?.ready.then(() => placeCaret());
    return () => observer.disconnect();
  }, [placeCaret]);

  const visible = state.words.slice(0, current + LOOKAHEAD);

  return (
    <section className="test" data-status={state.status} aria-label="Typing test">
      <div className="test__live" aria-hidden>
        <span className="test__counter">{counter}</span>
        {liveWpm !== null && <span className="test__wpm">{Math.round(liveWpm)} wpm</span>}
      </div>

      <div className={"words-viewport" + (focused ? "" : " is-blurred")}>
        <div className="words" ref={wordsRef}>
          {visible.map((word, i) => (
            <Word
              key={i}
              word={word}
              index={i}
              input={i <= current ? state.typed[i] : undefined}
              current={i === current}
              wrong={i < current && state.typed[i] !== word}
            />
          ))}
          <span className="caret" ref={caretRef} aria-hidden />
        </div>
        <input
          ref={inputRef}
          className="words-input"
          value={value}
          onChange={(e) => onInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Backspace" && e.currentTarget.value === "") onBackspaceEmpty();
            if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(e.key)) e.preventDefault();
          }}
          onSelect={(e) => {
            const el = e.currentTarget;
            if (el.selectionStart !== el.value.length) el.setSelectionRange(el.value.length, el.value.length);
          }}
          autoFocus
          type="text"
          inputMode="text"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          enterKeyHint="next"
          aria-label="Type the words shown"
        />
        {!focused && (
          <div className="focus-hint" aria-hidden>
            <span className="focus-hint__pointer">Click here or press any key to focus</span>
            <span className="focus-hint__touch">Tap to start typing</span>
          </div>
        )}
      </div>

      <button type="button" className="restart" onClick={onRestart} aria-label="Restart test" title="Restart test (Tab, then Enter)">
        <RestartIcon />
      </button>
    </section>
  );
}
