import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ConfigBar } from "./components/ConfigBar";
import { Footer } from "./components/Footer";
import { Header } from "./components/Header";
import { Results } from "./components/Results";
import { TypingArea } from "./components/TypingArea";
import { useTheme } from "./hooks/useTheme";
import { useTypingTest } from "./hooks/useTypingTest";
import { buildResult } from "./lib/engine";
import { playClick, preloadClick } from "./lib/sound";
import { loadBests, loadSettings, modeKey, modeLabel, recordBest, saveSettings, type Settings } from "./lib/storage";

const isPrintable = (e: KeyboardEvent) => e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey;

export default function App() {
  const [settings, setSettings] = useState(loadSettings);
  const { theme, toggle: toggleTheme } = useTheme();
  const { state, input, backspaceEmpty, restart } = useTypingTest(settings);
  const inputRef = useRef<HTMLInputElement>(null);
  const key = modeKey(settings);
  const [bestBefore, setBestBefore] = useState(() => loadBests()[key]);

  const result = useMemo(() => (state.status === "finished" ? buildResult(state) : null), [state]);

  useEffect(() => {
    if (result && result.wpm > 0) {
      recordBest(key, { wpm: result.wpm, raw: result.raw, accuracy: result.accuracy });
    }
  }, [result, key]);

  const start = useCallback(
    (next: Settings, repeat = false) => {
      restart(next, repeat);
      setBestBefore(loadBests()[modeKey(next)]);
      requestAnimationFrame(() => inputRef.current?.focus());
    },
    [restart]
  );

  const updateSettings = (patch: Partial<Settings>) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    saveSettings(next);
    if (patch.sound) preloadClick();
    // the sound toggle should not throw away a test in progress
    if (!("sound" in patch)) start(next);
  };

  const handleInput = (value: string) => {
    if (settings.sound && value.length >= (state.typed.at(-1) ?? "").length) void playClick();
    input(value);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const onResults = state.status === "finished" && !(e.target as HTMLElement).closest("button, a");
      if (e.key === "Escape" || (onResults && e.key === "Enter")) {
        e.preventDefault();
        start(settings);
        return;
      }
      // a trailing space typed as the timer ends would otherwise scroll the results page
      if (onResults && e.key === " ") e.preventDefault();
      // typing anywhere (outside the test input) jumps back into the test
      if (state.status !== "finished" && document.activeElement !== inputRef.current && isPrintable(e) && e.key !== " ") {
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [start, settings, state.status]);

  const current = state.typed.length - 1;
  const counter =
    settings.mode === "time"
      ? String(Math.max(0, settings.time - state.samples.length))
      : `${Math.min(current, settings.words)}/${settings.words}`;
  const liveWpm = state.status === "running" && state.samples.length > 0 ? state.samples.at(-1)!.wpm : null;
  const label = modeLabel(settings);

  return (
    <div className="app" data-status={state.status}>
      <Header
        theme={theme}
        onToggleTheme={toggleTheme}
        sound={settings.sound}
        onToggleSound={() => updateSettings({ sound: !settings.sound })}
      />

      <main className="main">
        <ConfigBar settings={settings} onChange={updateSettings} />

        {result ? (
          <Results
            result={result}
            label={label}
            previousBest={bestBefore}
            onNext={() => start(settings)}
            onRepeat={() => start(settings, true)}
          />
        ) : (
          <>
            <TypingArea
              state={state}
              inputRef={inputRef}
              counter={counter}
              liveWpm={liveWpm}
              onInput={handleInput}
              onBackspaceEmpty={backspaceEmpty}
              onRestart={() => start(settings)}
            />
            <p className="pb-hint chrome">
              {bestBefore ? (
                <>
                  best for {label}: <strong>{Math.round(bestBefore.wpm)} wpm</strong> · {Math.round(bestBefore.accuracy)}% acc
                </>
              ) : (
                <>no personal best yet for {label}</>
              )}
            </p>
          </>
        )}
      </main>

      <Footer />
    </div>
  );
}
