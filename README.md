# Speed Types

A minimal, themeable typing speed test that runs in the browser. Start typing and it measures your words per minute, accuracy and keystrokes against a countdown.

**Live:** https://speed-type-liart.vercel.app

## Features

- **Timed word test**: 15 / 30 / 60 / 90 second runs, with "normal" (common English words) or "hard" (longer, rarer words) difficulty
- **Results**: WPM (correctly typed words, 5 chars = 1 word), accuracy, correct / incorrect / missing / extra character counts and raw keystrokes per minute
- **Sentence mode**: type full sentences against a stopwatch
- **Quick restart**: press `Tab`, then `Enter` to get new words or `Space` to retry the same words
- **Pacing styles**: a "pulse" underline under the current word, or a character-level caret
- **14 themes**, persisted in `localStorage`
- **Typing sounds** (keyboard, typewriter, cherry switch)
- **Extra modes**: focus mode (hides chrome), free-typing "coffee" mode, an on-screen QWERTY trainer and an embedded Spotify player
- Works with mobile virtual keyboards, including Android/Gboard

## Tech stack

- [React 18](https://react.dev)
- [Vite](https://vite.dev) (dev server and build)
- [MUI 5](https://mui.com) (`@mui/material`, `@mui/icons-material`) with Emotion
- [styled-components](https://styled-components.com) (global theme styles)
- [react-select](https://react-select.com), [use-sound](https://github.com/joshwcomeau/use-sound), [random-words](https://github.com/apostrophecms/random-words)
- Deployed on [Vercel](https://vercel.com)

## Getting started

Requires Node.js 20.19+ or 22.12+.

```bash
git clone https://github.com/kalashjain1010/Speed-type.git
cd Speed-type
npm install
npm run dev       # http://localhost:5173
```

| Script            | What it does                          |
| ----------------- | ------------------------------------- |
| `npm run dev`     | Start the Vite dev server             |
| `npm run build`   | Production build into `dist/`         |
| `npm run preview` | Serve the production build locally    |

## Project structure

```
src/
  App.jsx                      app shell, mode switching, theme state
  components/features/
    TypeBox/                   timed word test + results
    SentenceBox/               sentence mode
    FreeTypingBox.jsx          free typing ("coffee") mode
    Keyboard/                  on-screen keyboard trainer
  constants/                   timers, labels, word lists
  scripts/                     word / sentence generators
  style/                       themes and global styles
```

## Credits

Based on the open-source [Eletypes](https://github.com/gamer-ai/eletypes-frontend) typing test (GPL-3.0).
