// A busy sign that waits before showing and, once shown, stays a while (KP-44, Kiva's pick A, 2026-12-14): work that
// ends quickly shows nothing, and a sign that does show never flickers off at once. The pattern of spin-delay (a React
// hook only), written for plain TS.
export function patience(after: number, stay: number, show: (on: boolean) => void): { busy: (on: boolean) => void; stop: () => void } {
  let busy = false, on = false, since = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const set = (next: boolean) => {
    if (next !== on) (on = next), next && (since = Date.now()), show(next);
  };
  return {
    busy(next) {
      if (next === busy) return;
      busy = next;
      clearTimeout(timer);
      if (busy && !on) timer = setTimeout(() => set(true), after);
      else if (!busy && on) timer = setTimeout(() => set(false), Math.max(0, since + stay - Date.now()));
    },
    stop() {
      clearTimeout(timer);
      busy = false;
      set(false);
    },
  };
}
