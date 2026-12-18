// A moment of the script, shown again from far off (DR-2: a comment whose picture is a frame of the preview has
// "Show 0:12"). The Timeline on the page says where each row starts now and moves its playhead there; a comment's
// card only knows its row and the seconds into it (lib/framegrab.ts `frameMoment`).
type Timeline = { startOf: (row: string) => number | undefined; show: (row: string, into: number) => void };

let now = $state.raw<Timeline | null>(null);
/** The Timeline on the page (Write's or Review's), null with none. Kept as it was given (never wrapped), so the
 * Timeline that set it can tell its own from the next one's when it goes. */
export const moments = {
  get at() {
    return now;
  },
  set at(timeline: Timeline | null) {
    now = timeline;
  },
};
