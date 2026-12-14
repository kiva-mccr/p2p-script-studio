import { describe, expect, it } from 'vitest';
import { plan, Player } from '../../src/lib/play.svelte';
import type { Script } from '../../src/lib/script';

const row = (id: string, dialogue: string) => ({ type: 'row' as const, speaker: '', id, dialogue, onScreen: '', files: [], timeline: '', note: '', more: '' });
const take = (seconds: number) => ({ by: 'Sam', at: 0, seconds, text: '' });
const script: Script = {
  front: null, intro: '',
  blocks: [row('a', 'one two three'), { type: 'section', title: 'Next', note: '' }, row('b', 'one two three four five'), row('c', ''), row('d', '')],
};

describe('plan', () => {
  it('plays the rows in order, each starting where the last one ends', () => {
    expect(plan(script, { a: take(4), d: take(1.5) }, 150)).toEqual([
      { id: 'a', seconds: 4, take: true, start: 0 },
      { id: 'b', seconds: 2, take: false, start: 4 }, // no take: five words at 150 a minute
      { id: 'd', seconds: 1.5, take: true, start: 6 }, // a take with no dialogue still plays
    ]);
  });
  it('skips a row with no take, no dialogue and nothing to show', () => {
    expect(plan(script, {}, 150).map((s) => s.id)).toEqual(['a', 'b']);
  });
  it('plays a row with no dialogue for a placeholder length, in silence (SB-22)', () => {
    const s: Script = { front: null, intro: '', blocks: [{ ...row('a', ''), files: ['assets/a.png'] }, { ...row('b', ''), onScreen: 'Title card' }, row('c', 'one two three four five')] };
    expect(plan(s, {}, 150)).toEqual([
      { id: 'a', seconds: 3, take: false, start: 0 },
      { id: 'b', seconds: 3, take: false, start: 3 },
      { id: 'c', seconds: 2, take: false, start: 6 },
    ]);
  });
});

describe('plan with the storyboard timeline (SB-1)', () => {
  it('plays a hold or placeholder after its row, in silence', () => {
    const s: Script = { front: null, intro: '', blocks: [{ ...row('a', 'one two three'), timeline: 'then hold 2 s' }, { ...row('b', ''), timeline: 'then placeholder 3 s "Drone"' }] };
    expect(plan(s, { a: take(4) }, 150)).toEqual([
      { id: 'a', seconds: 4, take: true, start: 0 },
      { id: 'hold:a', seconds: 2, take: false, start: 4 },
      { id: 'placeholder:b', seconds: 3, take: false, start: 6 }, // row b has no time, its placeholder still plays
    ]);
  });
});

describe('plan with a length set by hand (SB-30)', () => {
  it('marks a row set by hand, so its take is cut or followed by silence; other rows keep their take\'s own end', () => {
    const s: Script = { front: null, intro: '', blocks: [{ ...row('a', 'one two three'), timeline: 'lasts 6 s' }, row('b', 'one two three four five')] };
    expect(plan(s, { a: take(4), b: take(2) }, 150)).toEqual([
      { id: 'a', seconds: 6, take: true, start: 0, set: true },
      { id: 'b', seconds: 2, take: true, start: 6 },
    ]);
  });
});

describe('Player.seek (#207: the timeline\'s playhead dropped somewhere)', () => {
  const steps = [{ id: 'a', seconds: 4, take: false, start: 0 }, { id: 'b', seconds: 2, take: false, start: 4 }, { id: 'c', seconds: 3, take: false, start: 6 }];
  it('jumps part way into the step at that time, keeping playing or paused (AU-13)', async () => {
    const player = new Player();
    await player.start({} as FileSystemDirectoryHandle, steps);
    player.toggle();
    player.following = false;
    await player.seek(5.5);
    expect([player.row, player.elapsed, player.time, player.on, player.following]).toEqual(['b', 1.5, 5.5, false, true]);
    player.toggle();
    await player.seek(1);
    expect([player.row, player.on]).toEqual(['a', true]);
    await player.seek(0);
    expect([player.row, player.time]).toEqual(['a', 0]);
    await player.seek(8.9);
    expect([player.row, player.time]).toEqual(['c', 8.9]);
    player.stop();
  });
  it('does nothing when stopped', async () => {
    const player = new Player();
    await player.seek(3);
    expect(player.started).toBe(false);
  });
});

describe('one player for every ▶ (AU-13)', () => {
  const steps = [{ id: 'a', seconds: 4, take: false, start: 0 }, { id: 'b', seconds: 0.05, take: false, start: 4 }, { id: 'c', seconds: 3, take: false, start: 4.05 }];
  const made = () => {
    const player = new Player();
    player.source = () => ({ dir: {} as FileSystemDirectoryHandle, steps, takes: {} });
    return player;
  };
  it('a row played from: from there on; on the row it is at, pause and carry on', async () => {
    const player = made();
    await player.playFrom('c');
    expect([player.row, player.on, player.only]).toEqual(['c', true, '']);
    player.playFrom('c');
    expect(player.on).toBe(false);
    player.playFrom('c');
    expect(player.on).toBe(true);
    player.stop();
  });
  it("a take's own ▶ plays just its row, waits at its end, and carrying on goes to the next", async () => {
    const player = made();
    await player.playOnly('b');
    expect([player.row, player.only]).toEqual(['b', 'b']);
    await new Promise((r) => setTimeout(r, 300));
    expect([player.row, player.on, player.at]).toEqual(['b', false, 1]);
    player.playPause();
    await Promise.resolve();
    expect([player.row, player.on, player.only]).toEqual(['c', true, '']);
    player.stop();
  });
  it("pressed again after it ended, a take's ▶ plays it again", async () => {
    const player = made();
    await player.playOnly('b');
    await new Promise((r) => setTimeout(r, 300));
    await player.playOnly('b');
    expect([player.row, player.on, player.elapsed]).toEqual(['b', true, 0]);
    player.stop();
  });
  it('a line picked while stopped puts the playhead there, paused; while playing it plays on from its start', async () => {
    const player = made();
    await player.pick('c');
    expect([player.row, player.on, player.time]).toEqual(['c', false, 4.05]);
    player.playPause();
    expect(player.on).toBe(true);
    await player.pick('a');
    expect([player.row, player.on, player.time]).toEqual(['a', true, 0]);
    player.stop();
  });
  it('the timeline cued while stopped waits there, part way in', async () => {
    const player = made();
    await player.cue(2.5);
    expect([player.row, player.on, player.time]).toEqual(['a', false, 2.5]);
    player.stop();
  });
  it('▶ Play and Space start from the top when stopped', async () => {
    const player = made();
    await player.playPause();
    expect([player.row, player.on]).toEqual(['a', true]);
    player.stop();
  });  it('carrying on from paused plays the script as it is now, from the same place (SB-25)', async () => {
    let now = steps;
    const player = new Player();
    player.source = () => ({ dir: {} as FileSystemDirectoryHandle, steps: now, takes: {} });
    await player.cue(5);
    expect([player.row, player.on]).toEqual(['c', false]);
    player.following = false; // scrolled away meanwhile
    now = [{ id: 'a', seconds: 2, take: false, start: 0 }, { id: 'n', seconds: 6, take: false, start: 2 }]; // edited while paused
    player.playPause();
    await Promise.resolve();
    expect([player.row, player.on, player.time, player.following]).toEqual(['n', true, 5, false]);
    player.stop();
  });
  it('a block added since the plan was made is picked from a fresh plan', async () => {
    let now = steps;
    const player = new Player();
    player.source = () => ({ dir: {} as FileSystemDirectoryHandle, steps: now, takes: {} });
    await player.pick('a');
    now = [...steps, { id: 'd', seconds: 2, take: false, start: 7.05 }];
    await player.pick('d');
    expect([player.row, player.on, player.time]).toEqual(['d', false, 7.05]);
    player.stop();
  });
});
