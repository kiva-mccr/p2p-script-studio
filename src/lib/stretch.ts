// Faster or slower with the voice at its own pitch (AU-15): WSOLA, the way browsers time-stretch a playing
// <audio>. Overlapping 30 ms pieces are taken from the input at `rate` times the output's pace, each nudged (up to
// 8 ms) to where it best carries on the piece before it, and joined with a Hann window.

const FRAME = 0.03; // seconds a piece lasts
const SEEK = 0.008; // seconds a piece may move to fit
const COARSE = 4; // the first look tries every 4th place, on every 4th sample

// The channels, played at `rate` (2: twice as fast, half as long). Each output channel is new.
export function stretch(input: Float32Array[], sampleRate: number, rate: number): Float32Array<ArrayBuffer>[] {
  const n = input[0]?.length ?? 0;
  if (rate === 1 || !n) return input.map((c) => c.slice());
  const N = 2 * Math.round((FRAME * sampleRate) / 2);
  const H = N / 2;
  const tol = Math.round(SEEK * sampleRate);
  const length = Math.round(n / rate);
  const out = input.map(() => new Float32Array(length + N));
  const win = new Float32Array(N);
  for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N); // halves overlapped add to 1
  const mono = input.length === 1 ? input[0] : mix(input);
  let prev = 0;
  for (let o = 0; o < length; o += H) {
    const ideal = Math.round(o * rate);
    const at = o === 0 ? 0 : fit(mono, prev + H, ideal, tol, N);
    for (let c = 0; c < input.length; c++) {
      const from = input[c];
      const to = out[c];
      for (let i = 0; i < N; i++) {
        const j = at + i;
        if (j >= n) break;
        to[o + i] += from[j] * (o === 0 && i < H ? 1 : win[i]); // the first piece doesn't fade in
      }
    }
    prev = at;
  }
  return out.map((c) => c.slice(0, length));
}

function mix(input: Float32Array[]): Float32Array {
  const m = new Float32Array(input[0].length);
  for (const c of input) for (let i = 0; i < m.length; i++) m[i] += c[i] / input.length;
  return m;
}

// Where near `ideal` the piece looks most like the one at `want` (what would have followed the last piece).
function fit(x: Float32Array, want: number, ideal: number, tol: number, N: number): number {
  const lo = Math.max(0, ideal - tol);
  const hi = Math.max(lo, Math.min(x.length - 1, ideal + tol));
  let best = Math.min(Math.max(ideal, lo), hi);
  let top = -Infinity;
  for (let c = lo; c <= hi; c += COARSE) {
    const s = alike(x, want, c, N, COARSE);
    if (s > top) (top = s), (best = c);
  }
  const near = best;
  top = -Infinity;
  for (let c = Math.max(lo, near - COARSE); c <= Math.min(hi, near + COARSE); c++) {
    const s = alike(x, want, c, N, 2);
    if (s > top) (top = s), (best = c);
  }
  return best;
}

// How alike two stretches of the signal are: their correlation, scaled by the candidate's energy.
function alike(x: Float32Array, a: number, b: number, N: number, step: number): number {
  let dot = 0;
  let energy = 1e-9;
  for (let i = 0; i < N; i += step) {
    const u = x[a + i] ?? 0;
    const v = x[b + i] ?? 0;
    dot += u * v;
    energy += v * v;
  }
  return dot / Math.sqrt(energy);
}
