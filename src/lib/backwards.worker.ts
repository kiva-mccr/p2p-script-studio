// The worker of lib/backwards.ts: decodes a video off the page, one stretch between two key frames at a time (a
// stretch can only be decoded from its key frame, so one at a time wastes nothing), and hands its frames over as
// ImageBitmaps at the size shown, at most one every `gap` seconds of the file (the rest are decoded, never drawn).
// Off the page so the playhead and the page stay smooth while it works (Kiva, 2026-12-10).
import { ALL_FORMATS, BlobSource, EncodedPacketSink, Input, VideoSampleSink, type VideoSample } from 'mediabunny';
import type { Ask, Answer } from './backwards';

let sink: VideoSampleSink | null = null;
let keys: number[] = [];
let size = { width: 2, height: 2 }; // the frames handed over, px
const say = (answer: Answer, moved: Transferable[] = []) => (self as unknown as Worker).postMessage(answer, moved);

self.onmessage = async (e: MessageEvent<Ask>) => {
  const ask = e.data;
  if (ask.kind === 'open') {
    try {
      const input = new Input({ source: new BlobSource(ask.file), formats: ALL_FORMATS });
      const track = await input.getPrimaryVideoTrack();
      if (!track || !(await track.canDecode())) return say({ kind: 'keys', keys: null, length: 0 });
      // Where each stretch starts: the key frames' times (read from the file's index, not decoded).
      const packets = new EncodedPacketSink(track);
      let p = (await packets.getKeyPacket(0, { metadataOnly: true })) ?? (await packets.getFirstPacket({ metadataOnly: true }));
      while (p) {
        keys.push(p.timestamp);
        p = await packets.getNextKeyPacket(p, { metadataOnly: true });
      }
      // Its shape as shown (a phone's video turned upright), never wider than the file.
      const width = Math.max(2, Math.min(track.displayWidth, Math.round(ask.width / 2) * 2));
      size = { width, height: Math.max(2, Math.round((width * track.displayHeight) / track.displayWidth / 2) * 2) };
      sink = new VideoSampleSink(track);
      say({ kind: 'keys', keys, length: await track.computeDuration() });
    } catch {
      say({ kind: 'keys', keys: null, length: 0 });
    }
    return;
  }
  // From the key frame up to `hi`; only the frames from `lo` on are made into pictures (and the one just before `lo`,
  // on show there): making a picture of each frame was a third of the work (2026-12-11).
  const { k, gap, lo, hi } = ask;
  const frames: { at: number; image: ImageBitmap }[] = [];
  const picture = (s: VideoSample) => {
    const canvas = new OffscreenCanvas(size.width, size.height);
    s.drawWithFit(canvas.getContext('2d')!, { fit: 'fill' });
    frames.push({ at: s.timestamp, image: canvas.transferToImageBitmap() });
  };
  const stop = keys[k + 1] ?? Infinity;
  let last = -Infinity, before: VideoSample | null = null;
  try {
    for await (const sample of sink!.samples(keys[k], hi < stop ? hi + 0.001 : stop)) {
      if (sample.timestamp < lo - 0.0001) {
        before?.close();
        before = sample;
        continue;
      }
      if (before) {
        if (sample.timestamp > lo + 0.0001) (picture(before), (last = before.timestamp));
        before.close();
        before = null;
      }
      if (sample.timestamp - last >= gap - 0.0001) {
        picture(sample);
        last = sample.timestamp;
      }
      sample.close();
    }
    if (before && !frames.length) picture(before); // every frame before `lo`: the last is the one on show
  } catch {
    // undecodable (or a picture that couldn't be made): what there is, never nothing said
  }
  before?.close();
  say({ kind: 'frames', k, frames }, frames.map((f) => f.image));
};
