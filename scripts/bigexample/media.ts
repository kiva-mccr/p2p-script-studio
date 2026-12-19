// The big example's footage and photos (BX-1): every file comes from NASA's image library (public domain), is cut and
// encoded here with ffmpeg, and is listed with its source in CREDITS.md. Run by hand, never in the deploy:
//   node --experimental-strip-types scripts/bigexample/media.ts <folder>
// writes <folder>/assets/… and <folder>/CREDITS.md. Downloads are kept in .bigexample-cache/ between runs.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { cutsIn } from './cuts.ts';
import { KEYS, keyGap } from './keyframes.ts';

const NASA = 'https://images-assets.nasa.gov';
const CACHE = '.bigexample-cache';

type Source = { id: string; title: string; kind: 'video' | 'image' };
// The NASA items used, each one checked by hand (2026-12-09): made by NASA, no third-party footage, logo or music in
// the parts taken (the videos' sound is dropped, except the wind in the OLYMPEX b-roll, which is the location's own).
const SOURCES: Record<string, Source> = {
  earth: { id: 'jsc2022m000172_Earth_in_4K_Expedition_65_Edition', title: 'Earth from Space in 4K – Expedition 65 Edition', kind: 'video' },
  olympex: { id: 'GSFC_20151111_OLYMPEX_m12053_Landscape_BROLL', title: 'OLYMPEX Field Campaign B-Roll: Washington State Landscape', kind: 'video' },
  raindrop: { id: 'GSFC_20130531_GPM_m11288_Raindrop_Only', title: 'Anatomy of a Raindrop: Animation 2', kind: 'video' },
  snow: { id: 'GSFC_20120703_GPM_m11067_Snow_montage', title: "GPM: What We Don't Know About Snow: Snowfall B-Roll", kind: 'video' },
  harvey: { id: 'GSFC_20170830_GPM_m4458_Harvey', title: "NASA Captures Hurricane Harvey's Rainfall: Visualization", kind: 'video' },
  glacier: { id: 'GSFC_20120723_Landsat_m11030_Columbia_Timelapse', title: 'Columbia Glacier, Alaska, 1986-2011', kind: 'video' },
  amazon: { id: 'STS046-80-009', title: 'Mouths of the Amazon River, Brazil, South America', kind: 'image' },
  sunglint: { id: 'ast-19-1555', title: 'Sunglint in South Western Pacific Ocean', kind: 'image' },
  thunderheads: { id: 'iss040e088891', title: 'Earth Observation (thunderheads)', kind: 'image' },
  cupola: { id: 'iss028e028791', title: 'Earth Observation through Cupola Windows', kind: 'image' },
  helene1: { id: 'iss072e001649', title: 'Hurricane Helene pictured from the space station', kind: 'image' },
  helene2: { id: 'iss072e001650', title: 'Hurricane Helene pictured from the space station', kind: 'image' },
  milton: { id: 'iss072e057797_alt', title: 'Hurricane Milton is pictured as a category 4 storm in the Gulf of Mexico', kind: 'image' },
  sunrise: { id: 'iss073e0028091', title: 'An orbital sunrise breaks above the clouds', kind: 'image' },
  // For "Ask an expert" (2026-12-18): the opening globe of the GPM film (NASA's own data, before any stock footage).
  rain: { id: 'GSFC_20150331_GPM_m11829_LifeOfRain', title: 'A Week in the Life of Rain', kind: 'video' },
  // For the globe to fly round (BX-18b): a flat map of the whole Earth (Mollweide), 13 years of MODIS cloud cover.
  cloudy: { id: 'cloudy-earth_16810027983_o', title: 'Cloudy Earth', kind: 'image' },
  mississippi: { id: 'iss073e0880658', title: 'The Mississippi River separates Arkansas from Mississippi', kind: 'image' },
};

// H.264 (MP4) and VP9 (WebM) at 720p unless said otherwise: the browsers the app supports play both, and the
// test browser (Chromium without H.264) plays only the WebMs, which is part of what the example tests. Each has a key
// frame every second (KEYS, BX-11), so reversed and sought clips start fast.
const h264 = (height = 720, fps = 30) => ['-vf', `scale=-2:${height},fps=${fps}`, '-c:v', 'libx264', '-preset', 'slow', '-crf', '22', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', ...KEYS];
const vp9 = (height = 720) => ['-vf', `scale=-2:${height}`, '-c:v', 'libvpx-vp9', '-crf', '34', '-b:v', '0', '-row-mt', '1', '-deadline', 'good', '-cpu-used', '2', ...KEYS];

type Made = { file: string; from: keyof typeof SOURCES; what: string };
type Clip = Made & { at: number; seconds: number; encode: string[]; sound?: string[] };
const CLIPS: Clip[] = [
  // The one big file: 30 s of 4K straight from NASA's master, not re-encoded (about 40 MB).
  { file: 'earth-from-orbit-4k.mp4', from: 'earth', what: '30 s from 39:50, as filmed (4096×2160)', at: 2390, seconds: 30, encode: ['-c', 'copy'] },
  { file: 'surf-on-the-beach.mp4', from: 'olympex', what: '1:00.5 to 1:12.5, the waves', at: 60.5, seconds: 12, encode: h264() },
  { file: 'wind-over-the-valley.mp4', from: 'olympex', what: '0:18 to 0:32, with its own sound (raised 18 dB)', at: 18, seconds: 14, encode: h264(),
    sound: ['-c:a', 'aac', '-b:a', '128k', '-af', 'volume=18dB'] },
  { file: 'misty-forest.webm', from: 'olympex', what: '0:21 to 0:37', at: 21, seconds: 16, encode: vp9() },
  { file: 'forest-upright.mp4', from: 'olympex', what: '0:24 to 0:34, cropped upright (9:16) at 60 frames a second', at: 24, seconds: 10,
    encode: ['-vf', 'crop=ih*9/16:ih,scale=720:1280,fps=60', '-c:v', 'libx264', '-preset', 'slow', '-crf', '22', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', ...KEYS] },
  { file: 'clouds-over-forest.mp4', from: 'olympex', what: '0:37.5 to 0:49, at 25 frames a second', at: 37.5, seconds: 11.5, encode: h264(720, 25) },
  { file: 'coast.webm', from: 'olympex', what: '0:49.5 to 1:00, the sea from the hill', at: 49.5, seconds: 10.5, encode: vp9() },
  { file: 'raindrop.mp4', from: 'raindrop', what: '0:00 to 0:20', at: 0, seconds: 20, encode: h264() },
  // Apple ProRes in a .mov: no browser plays it, so the app names it as a file it can't play.
  { file: 'raindrop-camera-original.mov', from: 'raindrop', what: '0:00 to 0:04 as Apple ProRes (no browser plays it)', at: 0, seconds: 4,
    encode: ['-vf', 'scale=640:360', '-c:v', 'prores_ks', '-profile:v', '0'] },
  { file: 'winter-lake.mp4', from: 'snow', what: '0:43.5 to 0:59.5', at: 43.5, seconds: 16, encode: h264() },
  // One shot, the crossing sign: 0:12 to 0:22 also held a street sign before 0:13.2 and a branch after 0:18.6 (cuts.md).
  { file: 'snow-on-the-sign.webm', from: 'snow', what: '0:13.4 to 0:18.4, the crossing sign', at: 13.4, seconds: 5, encode: vp9() },
  { file: 'snowplough.mp4', from: 'snow', what: '0:29.5 to 0:37.5', at: 29.5, seconds: 8, encode: h264() },
  { file: 'snowy-sunset.mp4', from: 'snow', what: '1:08 to 1:16', at: 68, seconds: 8, encode: h264() },
  { file: 'harvey-swirl.webm', from: 'harvey', what: '0:03 to 0:18 (1080p)', at: 3, seconds: 15, encode: vp9(1080) },
  { file: 'harvey-rainfall.mp4', from: 'harvey', what: '0:22 to 1:10 (1080p)', at: 22, seconds: 48, encode: h264(1080) },
  { file: 'rain-around-the-world.mp4', from: 'rain', what: '0:01 to 0:12, the globe of a week of rain', at: 1, seconds: 11, encode: h264() },
  { file: 'forest-canopy.mp4', from: 'olympex', what: '1:14 to 1:24, the forest from the hill', at: 74, seconds: 10, encode: h264() },
  { file: 'columbia-glacier.mp4', from: 'glacier', what: '0:00 to 0:25 (before the closing card)', at: 0, seconds: 25, encode: h264() },
];

type Photo = Made & { encode?: string[] };
const PHOTOS: Photo[] = [
  { file: 'amazon-mouths.jpg', from: 'amazon', what: 'as published' },
  { file: 'sunglint.jpg', from: 'sunglint', what: 'as published' },
  { file: 'thunderheads.jpg', from: 'thunderheads', what: 'as published' },
  // Two saved on their sides (BX-18b), as a phone does: their rows turn them back (`turned left`, `turned right`).
  { file: 'helene-1.jpg', from: 'helene1', what: 'saved on its side (turned right)', encode: ['-vf', 'transpose=1'] },
  { file: 'helene-2.jpg', from: 'helene2', what: 'as published' },
  { file: 'milton-through-the-window.jpg', from: 'milton', what: 'saved on its side (turned left)', encode: ['-vf', 'transpose=2'] },
  { file: 'sunrise-over-clouds.jpg', from: 'sunrise', what: 'as published' },
  { file: 'mississippi-from-orbit.jpg', from: 'mississippi', what: 'as published' },
  { file: 'cloudy-earth.jpg', from: 'cloudy', what: 'as published; also wrapped round the globe in cloudy-earth.ply' },
];

// A video made from a photo: a slow push-in on the Cupola's windows, seen at an angle, for the flatten edit.
const STILL_CLIPS: (Made & { seconds: number })[] = [
  { file: 'cupola-windows.mp4', from: 'cupola', what: 'a 10 s slow push-in made from the photo', seconds: 10 },
];

const page = (s: Source) => `https://images.nasa.gov/details/${s.id}`;
const ff = (...args: string[]) => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: 'inherit' });

async function json(url: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  return res.json();
}

// The address of an item's file: the master video (read in place, only the part needed), or the large photo.
async function fileOf(s: Source): Promise<string> {
  const list = (await json(`${NASA}/${s.kind}/${s.id}/collection.json`)) as string[];
  const want = s.kind === 'video' ? /~orig\.mp4$/ : /~large\.jpg$/;
  const url = list.find((u) => want.test(u)) ?? list.find((u) => /~orig\.jpg$/.test(u));
  if (!url) throw new Error(`No file for ${s.id}`);
  return url.replace(/^http:/, 'https:');
}

async function photo(s: Source): Promise<string> {
  const kept = join(CACHE, `${s.id}.jpg`);
  if (!existsSync(kept)) {
    const res = await fetch(await fileOf(s));
    if (!res.ok) throw new Error(`${s.id}: ${res.status}`);
    mkdirSync(CACHE, { recursive: true });
    writeFileSync(kept, new Uint8Array(await res.arrayBuffer()));
  }
  return kept;
}

async function main(out: string) {
  const assets = join(out, 'assets');
  mkdirSync(assets, { recursive: true });
  for (const c of CLIPS) {
    const to = join(assets, c.file);
    if (existsSync(to)) continue;
    console.log(c.file);
    ff('-ss', String(c.at), '-i', await fileOf(SOURCES[c.from]), '-t', String(c.seconds), ...c.encode, ...(c.sound ?? ['-an']), to);
    // Each clip is one shot (BX-5): a cut inside it would show half of the next shot under its row.
    const cuts = cutsIn(to);
    if (cuts.length) {
      rmSync(to);
      throw new Error(`${c.file} holds a shot cut at ${cuts.map((t) => t.toFixed(2)).join(', ')} s: move its start (at) or shorten it`);
    }
    // A key frame every second (BX-11), except where nothing is encoded: the 4K copy and ProRes (all key frames).
    const gap = c.encode.includes(KEYS[1]) ? keyGap(to) : 0;
    if (gap > 1.1) {
      rmSync(to);
      throw new Error(`${c.file} goes ${gap.toFixed(2)} s without a key frame: check its encode has KEYS`);
    }
  }
  for (const p of PHOTOS) {
    const to = join(assets, p.file);
    if (!existsSync(to)) ff('-i', await photo(SOURCES[p.from]), ...(p.encode ?? []), '-q:v', '3', to);
  }
  for (const c of STILL_CLIPS) {
    const to = join(assets, c.file);
    if (existsSync(to)) continue;
    const frames = c.seconds * 30;
    ff('-loop', '1', '-i', await photo(SOURCES[c.from]), '-vf',
      `scale=2560:-2,zoompan=z='1+0.12*on/${frames}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${frames}:s=1280x720:fps=30`,
      '-t', String(c.seconds), ...h264().slice(2), to);
  }
  const made: Made[] = [...CLIPS, ...PHOTOS, ...STILL_CLIPS];
  const lines = made.map((m) => {
    const s = SOURCES[m.from];
    return `| \`assets/${m.file}\` | [${s.title}](${page(s)}) (${s.id}) | ${m.what} |`;
  });
  writeFileSync(join(out, 'CREDITS.md'), `# Credits

The big example is made up: its people, comments and History are invented, and its voice-overs are a made-up voice
(Kokoro, Apache 2.0). Its footage and photos are NASA's.

## Footage and photos

All from NASA's image and video library. NASA's own material is not protected by copyright in the United States
(the NASA Media Usage Guidelines, https://www.nasa.gov/nasa-brand-center/images-and-media/). Credit: NASA. Using it
here doesn't mean NASA endorses this app. No NASA logo or insignia is used, and the footage was checked for
third-party material (the parts taken have none). The videos' sound is left out, except in
\`wind-over-the-valley.mp4\`, which keeps the location's own wind.

| File | Source | What was taken |
|------|--------|----------------|
${lines.join('\n')}

## Made for the example

The drawings, the handout, the notes, the slides and the music bed were made for the example (the music bed is the
small example's), and so were the moving graphics (\`title.webm\`, \`water-loop.webm\`, \`end-card.webm\`, drawn with
Manim, MIT) and the two 3D captures (\`cloudy-earth.ply\`, NASA's Cloudy Earth map wrapped round a ball, and
\`water-molecule.ply\`). They are free to use like the app itself.
`);
}

await main(process.argv[2] ?? '.bigexample-out');
