// Tiny synthesized sound effects (no audio files, works offline).
let ctx: AudioContext | null = null;
function ac() {
  if (typeof window === "undefined") return null;
  if (localStorage.getItem("eq_sound") === "off") return null;
  ctx ??= new (window.AudioContext || (window as any).webkitAudioContext)();
  return ctx;
}
function tone(freq: number, start: number, dur: number, type: OscillatorType = "sine", vol = 0.15) {
  const c = ac();
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(vol, c.currentTime + start);
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + start + dur);
  o.connect(g).connect(c.destination);
  o.start(c.currentTime + start);
  o.stop(c.currentTime + start + dur);
}
export const sfx = {
  correct: () => { tone(660, 0, 0.12, "triangle"); tone(990, 0.1, 0.2, "triangle"); },
  wrong: () => { tone(220, 0, 0.18, "sine", 0.1); tone(180, 0.12, 0.22, "sine", 0.1); },
  coin: () => { tone(1320, 0, 0.08, "square", 0.06); tone(1760, 0.07, 0.15, "square", 0.06); },
  levelUp: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.25, "triangle")),
  click: () => tone(800, 0, 0.05, "sine", 0.05),
  buy: () => [784, 988, 1175].forEach((f, i) => tone(f, i * 0.08, 0.18, "triangle")),
};
export function soundOn() { return typeof window !== "undefined" && localStorage.getItem("eq_sound") !== "off"; }
export function setSound(on: boolean) { localStorage.setItem("eq_sound", on ? "on" : "off"); }
