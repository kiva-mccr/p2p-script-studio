// The worker of `stillsAt` (lib/frames.ts, AR-4): `framesAt` off the page, the stills made `width` px wide and handed
// over as ImageBitmaps. On the page, ten stills of a 4K clip froze it 12 times while the Edit window's filmstrip filled
// (up to 125 ms each, slowed 4×): each frame was drawn at the file's size by the page.
import { framesAt } from './frames';
import type { StillsAsk } from './frames';

self.onmessage = async (e: MessageEvent<StillsAsk>) => {
  const { file, at, width } = e.data;
  const got = await framesAt(file, () => at, width);
  const stills = got ? got.frames.map((c) => (c ? (c as unknown as OffscreenCanvas).transferToImageBitmap() : null)) : null;
  (self as unknown as Worker).postMessage(stills, (stills ?? []).filter((s) => s !== null));
};
