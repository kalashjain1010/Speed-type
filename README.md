# Speed Types

A minimal typing speed test that shows you where you slow down. Pick a mode and start typing. When the test ends you get your WPM, accuracy and a second-by-second chart of your speed and errors.

**Live:** https://speed-type-liart.vercel.app

![Speed Types results screen](docs/screenshots/after-desktop-results.png)

## Features

- **Test modes**: timed (15 / 30 / 60 s) or word count (10 / 25 / 50 words), with optional punctuation and numbers
- **Results**:
  - WPM, raw WPM and accuracy
  - Consistency
  - Correct / incorrect / extra / missed characters
  - An inline SVG chart of WPM, raw WPM and errors for every second
- **Weak-key practice**: the results screen lists the letters you missed most. One click starts a drill made only of words that contain them. Drills never count toward personal bests
- **Personal bests**, kept per mode (for example "time 30s · punctuation") in `localStorage`
- **Keyboard first**: `Tab` then `Enter` restarts, `Esc` resets at any time, `Enter` on the results screen starts the next test, and typing anywhere jumps back into the test
- **Light and dark themes**: follows the system setting by default, and remembers your choice without a flash on load
- **Optional typing sound**
- **Mobile friendly**: input is read from the text field's value rather than key codes, so Android/Gboard, autocorrect and swipe typing all work
- **Accessible**: visible focus rings, `aria-pressed` toggles, `prefers-reduced-motion` support, and every text colour at 4.5:1 contrast or better

### Scoring

The scoring follows the same conventions as Monkeytype:

| Metric      | Definition |
| ----------- | ---------- |
| WPM         | characters of correctly typed words, plus their spaces, divided by 5, per minute |
| Raw WPM     | every typed character, divided by 5, per minute |
| Accuracy    | correct keystrokes / all keystrokes (corrected mistakes still count against you) |
| Consistency | 100 × (1 − standard deviation / mean) of the per-second raw WPM |

## Tech stack

- **Framework**: [React 19](https://react.dev) with [TypeScript](https://www.typescriptlang.org)
- **Build**: [Vite](https://vite.dev)
- **Styling**: plain CSS with custom-property design tokens; no UI library or CSS-in-JS
- **Fonts**: self-hosted [Geist](https://vercel.com/font) for the UI and [JetBrains Mono](https://www.jetbrains.com/lp/mono/) for the words, via Fontsource
- **Chart**: hand-rolled SVG (no chart library)
- **Quality**: [Vitest](https://vitest.dev) unit tests for the typing engine, and ESLint with typescript-eslint and the React Hooks rules
- **Hosting**: deployed on [Vercel](https://vercel.com)

## Getting started

Requires Node.js 20.19+ or 22.12+.

```bash
git clone https://github.com/kalashjain1010/Speed-type.git
cd Speed-type
npm install
npm run dev       # http://localhost:5173
```

| Script              | What it does                          |
| ------------------- | ------------------------------------- |
| `npm run dev`       | Start the Vite dev server             |
| `npm run build`     | Type-check and build into `dist/`     |
| `npm run preview`   | Serve the production build locally    |
| `npm test`          | Run the engine unit tests             |
| `npm run lint`      | Lint with ESLint                      |
| `npm run typecheck` | Type-check with `tsc`                 |

## Project structure

```
src/
  App.tsx                 app shell: settings, shortcuts, personal bests
  lib/
    engine.ts             pure typing-test reducer and scoring (unit tested)
    words.ts              word stream with punctuation / numbers
    storage.ts            settings and personal bests in localStorage
    sound.ts              Web Audio typing click
  hooks/
    useTypingTest.ts      wires the engine to timers and word generation
    useTheme.ts           light / dark theme
  components/             Header, ConfigBar, TypingArea, Results, WpmChart, Footer, Icons
  styles/
    tokens.css            colour, type, spacing, radius and motion tokens
    app.css               layout and components
```

## Credits

Originally based on the open-source [Eletypes](https://github.com/gamer-ai/eletypes-frontend) typing test (GPL-3.0). The app has since been rewritten. The sentence, free-typing and on-screen keyboard modes, the Spotify player and the theme picker were dropped in favour of a focused test.
