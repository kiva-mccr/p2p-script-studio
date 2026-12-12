// The worker of `stillsAt` and `stillAt` (lib/frames.ts, AR-4, AS-14a; one kept for many asks, each answered by its id): `framesAt` off the page, the stills made `width` px wide and handed
// over as ImageBitmaps. On the page, ten stills of a 4K clip froze it 12 times while the Edit window's filmstrip filled
// (up to 125 ms each, slowed 4×): each frame was drawn at the file's size by the page.
import { framesAt } from './frames';
import type { StillsAsk, StillsGot } from './frames';

self.onmessage = async (e: MessageEvent<StillsAsk & { id: number }>) => {
  const { id, file, at, width } = e.data;
  const got = await framesAt(file, () => at, width);
  const stills = got ? got.frames.map((c) => (c ? (c as unknown as OffscreenCanvas).transferToImageBitmap() : null)) : [];
  const answer: StillsGot = got && { stills, duration: got.duration };
  (self as unknown as Worker).postMessage({ id, got: answer }, stills.filter((s) => s !== null));
};
