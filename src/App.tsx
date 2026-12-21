import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ConfigBar } from "./components/ConfigBar";
import { Footer } from "./components/Footer";
import { Header } from "./components/Header";
import { Results } from "./components/Results";
import { TypingArea } from "./components/TypingArea";
import { useTheme } from "./hooks/useTheme";
import { useTypingTest } from "./hooks/useTypingTest";
import { buildResult, weakKeys } from "./lib/engine";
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
  // letters being drilled; practice runs never count toward personal bests
  const [practice, setPractice] = useState<string | null>(null);

  const result = useMemo(() => (state.status === "finished" ? buildResult(state) : null), [state]);
  const weak = useMemo(() => (state.status === "finished" ? weakKeys(state) : []), [state]);

  useEffect(() => {
    if (result && result.wpm > 0 && !practice) {
      recordBest(key, { wpm: result.wpm, raw: result.raw, accuracy: result.accuracy });
    }
  }, [result, key, practice]);

  const start = useCallback(
    (next: Settings, repeat = false, focus: string | null = null) => {
      restart(focus ? { ...next, focus } : next, repeat);
      setPractice(focus);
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
  const label = practice ? `${modeLabel(settings)} · practice ${[...practice].join(" ")}` : modeLabel(settings);

  return (
    <div className="app" data-status={state.status}>
      <Header
        theme={theme}
        onToggleTheme={toggleTheme}
        sound={settings.sound}
        onToggleSound={() => updateSettings({ sound: !settings.sound })}
      />

      <main className="main">
        <h1 className="visually-hidden">Speed Types typing test</h1>
        <ConfigBar settings={settings} onChange={updateSettings} />

        {result ? (
          <Results
            result={result}
            label={label}
            previousBest={bestBefore}
            practice={practice !== null}
            weakKeys={weak}
            onNext={() => start(settings)}
            onRepeat={() => start(settings, true, practice)}
            onPractice={(keys) => start(settings, false, keys)}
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
              onRestart={() => start(settings, false, practice)}
            />
            <p className="pb-hint chrome">
              {practice ? (
                <>practice drill for {[...practice].join(" ")} · not counted toward personal bests</>
              ) : bestBefore ? (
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
