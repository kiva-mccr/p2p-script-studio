import { describe, expect, it } from 'vitest';
import example from '../../docs/example/Episode 03 - How Photosynthesis Works/script.md?raw';
import { summary, touched, type Version } from '../../src/lib/history';
import { parseScript } from '../../src/lib/script';
import { styled } from '../../src/lib/styled';

const VIDEO = '- assets/leaf-push-in.mp4';
const version = (text: string, id: string): Version => ({ v: 1, id, parents: [], who: 'Sam', when: '2026-12-10T14:41:00Z', kind: 'edit', note: '', sha256: '', text });
// History's title for the save that turned `before` into `after`.
const title = (before: string, after: string) => summary(version(after, 'after'), version(before, 'before'));
const cut = example.replace(VIDEO, `${VIDEO} (edit: 0:01 to 0:03)`);

describe('styled (HI-5)', () => {
  it('says what a video\'s edit did', () => {
    expect(title(example, cut)).toBe('Cut the video in row 1');
    expect(title(cut, example)).toBe('Cut the video in row 1');
    expect(title(example, example.replace(VIDEO, `${VIDEO} (edit: 2×)`))).toBe('Sped up the video in row 1');
    expect(title(example, example.replace(VIDEO, `${VIDEO} (edit: 0.5×)`))).toBe('Slowed down the video in row 1');
    expect(title(example, example.replace(VIDEO, `${VIDEO} (edit: muted)`))).toBe('Muted the video in row 1');
    expect(title(example.replace(VIDEO, `${VIDEO} (edit: muted)`), example)).toBe('Unmuted the video in row 1');
    expect(title(example, example.replace(VIDEO, `${VIDEO} (edit: reversed)`))).toBe('Reversed the video in row 1');
    expect(title(example, example.replace(VIDEO, `${VIDEO} (edit: crop 15% 9% 72% 82%)`))).toBe('Cropped the video in row 1');
    expect(title(cut, example.replace(VIDEO, `${VIDEO} (edit: 0:01 to 0:03, muted)`))).toBe('Muted the video in row 1');
    expect(title(example, example.replace(VIDEO, `${VIDEO} (edit: 0:01 to 0:03, 2×)`))).toBe('Edited the video in row 1');
  });

  it('says what a picture\'s turn and crop did (AS-6)', () => {
    const PIC = '- assets/leaf-closeup.jpg';
    expect(title(example, example.replace(PIC, `${PIC} (edit: turned right)`))).toBe('Turned the picture in row 1');
    expect(title(example, example.replace(PIC, `${PIC} (edit: crop 10% 10% 80% 80%)`))).toBe('Cropped the picture in row 1');
    expect(title(example, example.replace(PIC, `${PIC} (edit: turned left, crop 10% 10% 80% 80%)`))).toBe('Edited the picture in row 1');
    // Turning a cropped picture turns its crop's numbers too: still the same part of the photo, so only Turned.
    expect(title(example.replace(PIC, `${PIC} (edit: crop 10% 20% 30% 40%)`), example.replace(PIC, `${PIC} (edit: turned right, crop 40% 10% 40% 30%)`))).toBe('Turned the picture in row 1');
  });

  it('says a row\'s timeline changed: its line, or a file added only for it', () => {
    expect(title(example, example.replace(VIDEO, `${VIDEO}\n- assets/icon-water.png (timeline)`))).toBe('Changed the timeline of row 1');
    const line = example.replace('Timeline: clip runs', 'Timeline: clip runs, anything a copy wrote');
    expect(parseScript(line).blocks.some((b) => b.type === 'row' && b.timeline)).toBe(true);
    expect(title(example, line)).toBe('Changed the timeline of row 1');
    expect(title(example, line.replace(VIDEO, `${VIDEO} (edit: muted)`))).toBe('Styled row 1');
  });

  it('says a video setting changed', () => {
    const upright = example.replace('---\n', '---\nshape: upright\n');
    expect(title(example, upright)).toBe('Changed the shape to upright');
    expect(title(upright, example)).toBe('Changed the shape to wide');
    expect(title(example, example.replace('---\n', '---\npreview text: dialogue\n'))).toBe('Changed the text over the preview');
    expect(title(example, upright.replace('---\n', '---\npreview text: dialogue\n'))).toBe('Changed the video settings');
    expect(title(example, example.replace('---\n', '---\nlayers: [top left small]\n'))).toBe('Changed which clips on top show in front');
    expect(title(example, upright.replace(VIDEO, `${VIDEO} (edit: muted)`))).toBe('Muted the video in row 1, changed the shape to upright');
  });

  it('names the rows when several were styled', () => {
    const two = cut.replace('- assets/music-bed.mp3', '- assets/music-bed.mp3\n- assets/icon-water.png (timeline)');
    expect(title(example, two)).toBe('Styled rows 1 and 2');
  });

  it('is not style once anything else changed, or nothing did', () => {
    const scripts = (a: string, b: string) => styled(parseScript(a), parseScript(b));
    expect(scripts(example, example)).toBeNull();
    expect(scripts(example, cut.replace('Slow push-in on a sunlit leaf.', 'Wide shot.'))).toBeNull(); // words too
    expect(scripts(example, example.replace(VIDEO, '- assets/another.mp4'))).toBeNull(); // another file
    expect(scripts(example, example.replace(`${VIDEO}\n`, ''))).toBeNull(); // a file taken off
    expect(scripts(example, example.replace(VIDEO, `${VIDEO} [@okafor-leaf]`))).toBeNull(); // a credit
    expect(scripts(example, cut.replace('status: in review', 'status: approved'))).toBeNull(); // the status
    expect(scripts(example, cut.replace(/## 2 <!-- id: p8x2m -->[\s\S]*?(?=# Inside)/, ''))).toBeNull(); // a row removed
    expect(title(example, cut.replace('Slow push-in on a sunlit leaf.', 'Wide shot.'))).toBe('Edited row 1');
  });

  it('tells the timeline which saves are style', () => {
    expect(touched(example, cut)).toEqual({ numbers: [1], ids: ['k3f9a'], style: true });
    expect(touched(example, example.replace('---\n', '---\nshape: upright\n'))).toMatchObject({ numbers: [], style: true });
    expect(touched(example, example.replace('Slow push-in on a sunlit leaf.', 'Wide shot.')).style).toBe(false);
  });

  it('numbers a row far down a script, read as a stretch', () => {
    const low = example.replace('- assets/glucose-model.png', '- assets/glucose-model.png (edit: muted)');
    expect(title(example, low)).toBe('Muted the picture in row 4');
  });
});
