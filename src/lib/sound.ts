import clickUrl from "../assets/click.wav";

let context: AudioContext | null = null;
let buffer: Promise<AudioBuffer | null> | null = null;

function load() {
  context ??= new AudioContext();
  const ctx = context;
  buffer ??= fetch(clickUrl)
    .then((res) => res.arrayBuffer())
    .then((data) => ctx.decodeAudioData(data))
    .catch(() => null);
  return buffer;
}

/** Low-latency key click via Web Audio; an <audio> element is too slow for fast typing. */
export async function playClick() {
  const audio = await load();
  if (!audio || !context) return;
  if (context.state === "suspended") await context.resume();
  const source = context.createBufferSource();
  const gain = context.createGain();
  gain.gain.value = 0.35;
  source.buffer = audio;
  source.connect(gain).connect(context.destination);
  source.start();
}

export const preloadClick = () => void load();
