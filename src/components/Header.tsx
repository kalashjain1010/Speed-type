import { GitHubIcon, LogoMark, MoonIcon, SoundOffIcon, SoundOnIcon, SunIcon } from "./Icons";
import type { Theme } from "../hooks/useTheme";

interface HeaderProps {
  theme: Theme;
  onToggleTheme: () => void;
  sound: boolean;
  onToggleSound: () => void;
}

export function Header({ theme, onToggleTheme, sound, onToggleSound }: HeaderProps) {
  return (
    <header className="header">
      <a className="brand" href="/" aria-label="Speed Types home">
        <LogoMark />
        <span className="brand__name">
          speed<span className="brand__dim">types</span>
        </span>
      </a>
      <div className="header__actions chrome">
        <button
          type="button"
          className="icon-button"
          onClick={onToggleSound}
          aria-pressed={sound}
          aria-label="Typing sound"
          title={sound ? "Typing sound on" : "Typing sound off"}
        >
          {sound ? <SoundOnIcon /> : <SoundOffIcon />}
        </button>
        <button
          type="button"
          className="icon-button"
          onClick={onToggleTheme}
          aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
          title={theme === "dark" ? "Light theme" : "Dark theme"}
        >
          {theme === "dark" ? <SunIcon /> : <MoonIcon />}
        </button>
        <a
          className="icon-button"
          href="https://github.com/kalashjain1010/Speed-type"
          target="_blank"
          rel="noreferrer"
          aria-label="Source code on GitHub"
          title="Source on GitHub"
        >
          <GitHubIcon />
        </a>
      </div>
    </header>
  );
}
