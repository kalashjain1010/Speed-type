import { TIME_OPTIONS, WORD_OPTIONS, type Mode, type Settings } from "../lib/storage";

interface ConfigBarProps {
  settings: Settings;
  onChange: (patch: Partial<Settings>) => void;
}

interface OptionProps {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  label?: string;
}

const Option = ({ active, onClick, children, label }: OptionProps) => (
  <button type="button" className="seg__option" aria-pressed={active} aria-label={label} onClick={onClick}>
    {children}
  </button>
);

export function ConfigBar({ settings, onChange }: ConfigBarProps) {
  const amounts = settings.mode === "time" ? TIME_OPTIONS : WORD_OPTIONS;
  const activeAmount = settings.mode === "time" ? settings.time : settings.words;

  return (
    <div className="config chrome" role="toolbar" aria-label="Test settings">
      <div className="seg" role="group" aria-label="Extras">
        <Option active={settings.punctuation} onClick={() => onChange({ punctuation: !settings.punctuation })}>
          <span className="seg__glyph" aria-hidden>
            @
          </span>
          punctuation
        </Option>
        <Option active={settings.numbers} onClick={() => onChange({ numbers: !settings.numbers })}>
          <span className="seg__glyph" aria-hidden>
            #
          </span>
          numbers
        </Option>
      </div>

      <div className="seg" role="group" aria-label="Mode">
        {(["time", "words"] as Mode[]).map((mode) => (
          <Option key={mode} active={settings.mode === mode} onClick={() => onChange({ mode })}>
            {mode}
          </Option>
        ))}
      </div>

      <div className="seg" role="group" aria-label={settings.mode === "time" ? "Duration in seconds" : "Number of words"}>
        {amounts.map((amount) => (
          <Option
            key={amount}
            active={activeAmount === amount}
            label={settings.mode === "time" ? `${amount} seconds` : `${amount} words`}
            onClick={() => onChange(settings.mode === "time" ? { time: amount as Settings["time"] } : { words: amount as Settings["words"] })}
          >
            {amount}
          </Option>
        ))}
      </div>
    </div>
  );
}
