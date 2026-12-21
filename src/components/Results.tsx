import { useEffect, useRef } from "react";
import type { TestResult } from "../lib/engine";
import type { PersonalBest } from "../lib/storage";
import { ArrowRightIcon, RepeatIcon, TrophyIcon } from "./Icons";
import { WpmChart } from "./WpmChart";

interface ResultsProps {
  result: TestResult;
  label: string;
  previousBest: PersonalBest | undefined;
  onNext: () => void;
  onRepeat: () => void;
}

const r = Math.round;

export function Results({ result, label, previousBest, onNext, onRepeat }: ResultsProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const isBest = result.wpm > 0 && (!previousBest || result.wpm > previousBest.wpm);
  const { correct, incorrect, extra, missed } = result.chars;

  // focus the panel, not a button: a space typed right as the timer ends must not start a new test
  useEffect(() => sectionRef.current?.focus({ preventScroll: true }), []);

  return (
    <section className="results" aria-labelledby="results-title" ref={sectionRef} tabIndex={-1}>
      <h2 id="results-title" className="visually-hidden">
        Results
      </h2>

      <div className="results__main">
        <dl className="results__headline">
          <div className="metric metric--hero">
            <dt>wpm</dt>
            <dd>{r(result.wpm)}</dd>
          </div>
          <div className="metric metric--hero">
            <dt>accuracy</dt>
            <dd>
              {r(result.accuracy)}
              <small>%</small>
            </dd>
          </div>
        </dl>
        <WpmChart samples={result.samples} />
      </div>

      <dl className="results__stats">
        <div className="metric">
          <dt>raw</dt>
          <dd>{r(result.raw)}</dd>
        </div>
        <div className="metric metric--chars">
          <dt>characters</dt>
          <dd className="chars" aria-label={`${correct} correct, ${incorrect} incorrect, ${extra} extra, ${missed} missed`}>
            <span className="chars__correct">{correct}</span>/<span className="chars__incorrect">{incorrect}</span>/
            <span className="chars__extra">{extra}</span>/<span className="chars__missed">{missed}</span>
          </dd>
          <dd className="chars__key" aria-hidden>
            correct / incorrect / extra / missed
          </dd>
        </div>
        <div className="metric">
          <dt>consistency</dt>
          <dd>
            {r(result.consistency)}
            <small>%</small>
          </dd>
        </div>
        <div className="metric">
          <dt>time</dt>
          <dd>
            {(result.durationMs / 1000).toFixed(result.durationMs % 1000 === 0 ? 0 : 1)}
            <small>s</small>
          </dd>
        </div>
        <div className="metric">
          <dt>test</dt>
          <dd className="metric__text">{label}</dd>
        </div>
      </dl>

      <p className={"best" + (isBest ? " best--new" : "")} role="status">
        <TrophyIcon width={16} height={16} />
        {isBest ? (
          <>
            New personal best
            {previousBest && <span className="best__prev">up from {r(previousBest.wpm)} wpm</span>}
          </>
        ) : previousBest ? (
          <>
            Personal best <span className="best__prev">{r(previousBest.wpm)} wpm · {r(previousBest.accuracy)}%</span>
          </>
        ) : (
          "No personal best yet for this mode"
        )}
      </p>

      <div className="results__actions">
        <button type="button" className="button button--primary" onClick={onNext}>
          Next test
          <ArrowRightIcon width={18} height={18} />
          <kbd className="button__kbd">enter</kbd>
        </button>
        <button type="button" className="button" onClick={onRepeat}>
          <RepeatIcon width={18} height={18} />
          Repeat
        </button>
      </div>
    </section>
  );
}
