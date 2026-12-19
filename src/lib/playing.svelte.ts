// An open script's sound (CR-6, out of Editor.svelte): its takes, the one player, the top bar's length, the videos'
// lengths and copies, and "Back to row N" while it plays out of view. See playing.svelte.md.
import { untrack } from 'svelte';
import { readClipLengths } from './cliplength.svelte';
import { floor } from './floor';
import { feedback } from './help.svelte';
import { bring, watchScroll } from './followrow';
import { Player, plan } from './play.svelte';
import { speaking } from './readtime.svelte';
import { rows, type Script } from './script';
import { sense } from './sense';
import { playback } from './speed.svelte';
import { clock } from './time';
import { pictureFiles, stillOf } from './timeline';
import { keepVideos } from './videokeep.svelte';
import { silent, takeLength, VoiceOver } from './voice.svelte';

// What it reads of the script's screen, as getters (so each is followed on its own): `tab` is the Editor's mode, `clash` a clash being shown,
// `busy` a screen over the script (the teleprompter, Credits, Export, Print), where Space and Esc are not the player's.
type Screen = { script: Script | null; dir: FileSystemDirectoryHandle | null; tab: string; clash: boolean; busy: boolean };

const rowOf = (step: string) => step.replace(/^(hold|placeholder):/, ''); // a hold or placeholder step counts as its row

export class Playing {
  // Voice-over takes (AU-1): read with the script and with the 5 s check, so others' takes appear.
  readonly voice = new VoiceOver();
  // Play the script (AU-2): the rows in order with their takes. In Write and Review (AU-9), with or without takes
  // (SB-22): rows with none wait in silence for their read time or placeholder length.
  readonly player = new Player();
  #at: Screen;

  #taken = $derived.by(() => {
    const { script } = this.#at;
    return script ? rows(script).filter((row) => this.voice.takes[row.id]) : [];
  });
  #planned = $derived(sense('editor: planned', () => {
    const { script } = this.#at;
    return script ? plan(script, this.voice.takes, speaking.wpm) : [];
  }));
  // The top bar's length (AP-12), beside Saved: "0:04/13:42", the takes so far and the whole script (takes, plus read
  // time for rows with none, as Play times it). With no take yet, only the whole: "13:42". No "1 of 6" (the user's call).
  readonly length = $derived.by(() => {
    if (!this.#at.script) return '';
    const total = this.#planned.reduce((sum, step) => sum + step.seconds, 0);
    if (!this.#taken.length) return total ? clock(total) : '';
    const seconds = this.#taken.reduce((sum, row) => sum + takeLength(this.voice.takes[row.id]), 0);
    return `${clock(seconds)}/${clock(total)}`;
  });
  readonly can = $derived.by(() => {
    const { tab, clash } = this.#at;
    return (tab === 'write' || tab === 'review') && !clash && this.#planned.length > 0;
  });
  // A clip longer than its row runs on (SB-20): the script's videos' lengths, read once each while it is open, for
  // the timeline, Play and the exports. Read again only when the script's list of videos changes.
  #videos = $derived(sense('editor: videos', () => {
    const { script } = this.#at;
    return script ? [...new Set(rows(script).flatMap((r) => pictureFiles(r).filter((p) => p.video).map((p) => p.path)))].join('\n') : '';
  }));
  // Words lit as they're spoken (AU-14): every take is heard once, in Write, as soon as it is there (just recorded, or
  // never heard), so Play only reads the times kept with it. Takes for cuts on a word (SB-8) are among them.
  #toHear = $derived.by(() => {
    const { tab, clash } = this.#at;
    if (tab !== 'write' || clash) return '';
    return this.#taken.filter((row) => !this.voice.takes[row.id].words && row.id !== this.voice.recording).map((row) => row.id).join(' ');
  });
  away = $state<'' | 'up' | 'down'>(''); // where the playing row is when it is out of view (UX-12)
  // The playing row's number, 0 when it is gone.
  readonly number = $derived.by(() => {
    const { script } = this.#at;
    const id = rowOf(this.player.row);
    return (script ? rows(script).findIndex((r) => r.id === id) : -1) + 1;
  });

  // Made while the screen is being set up: its effects end with the screen.
  constructor(at: Screen) {
    this.#at = at;
    // SB-30: the script's silent row length, for every length worked out while it is open (`rowLength`).
    $effect(() => {
      silent.seconds = stillOf(this.#at.script?.front ?? null);
    });
    $effect(() => {
      if (!this.can || this.voice.recording) untrack(() => this.player.stop());
    });
    // A new speed (AU-15) reaches the take playing at once.
    $effect(() => {
      void playback.rate;
      untrack(() => this.player.retime());
    });
    $effect(() => {
      const { dir } = this.#at;
      if (this.#videos && dir) untrack(() => readClipLengths(dir, this.#at.script!));
    });
    // The drive's addresses for the same videos, for the timeline's preview (PF-22); the Timeline asks for the copies
    // it wants (CR-5). Freed on leaving (`forgetVideos`, the Editor's).
    $effect(() => {
      const list = this.#videos ? this.#videos.split('\n') : [];
      const { dir } = this.#at;
      if (dir) untrack(() => keepVideos(dir, list));
    });
    $effect(() => {
      const { dir } = this.#at;
      if (this.#toHear && dir) this.voice.hearAll(dir, this.#toHear.split(' '));
    });
    // Hearing waits while the script plays or a take is recorded (PB-16): it froze the page during Play.
    $effect(() => {
      const busy = this.player.on || !!this.voice.recording;
      const { dir } = this.#at;
      untrack(() => this.voice.wait(busy, dir));
    });
    // One player for every ▶ (AU-13): it makes its plan from here each time it starts. Rows with no take last their
    // read time at the speaking speed (Settings, shared with the teleprompter).
    this.player.source = () => {
      const { script, dir } = this.#at;
      if (!script || !dir || !this.can) return null;
      return { dir, steps: this.#planned, takes: this.voice.takes };
    };
    // The tour's "Watching it play" card (TR-5) plays the script from the top with its sound off, and stops it when the
    // card goes; the sound is as it was. With reduced motion nothing starts.
    $effect(() => {
      if (feedback.tour !== 'play' || !this.can || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const was = untrack(() => playback.muted);
      playback.muted = true;
      untrack(() => (this.player.stop(), this.player.playPause()));
      return () => untrack(() => (this.player.stop(), (playback.muted = was)));
    });
    // Scrolling yourself while it plays stops the page following the row (UX-12, board 74); a button goes back.
    $effect(() => watchScroll(this.player));
    $effect(() => {
      void this.player.row;
      if (!this.player.following) this.look();
    });
  }

  // Something is sounding or being recorded: the script is in use (for Away, PF-14).
  get sounding(): boolean {
    return this.player.on || !!this.voice.recording;
  }

  // From the top (or pause and carry on), or from a row (its id, the timeline's Play from here).
  play = (from?: string) => (from === undefined ? this.player.playPause() : this.player.playFrom(from));

  #row(): Element | null {
    const id = rowOf(this.player.row);
    return id ? document.querySelector(`[data-row="${id}"], [data-play="${id}"]`) : null;
  }

  // Where the playing row is, on every scroll while not following and on every new row.
  look = () => {
    const el = this.#row();
    if (!el) return void (this.away = '');
    const { top, bottom } = el.getBoundingClientRect();
    const ceiling = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bar-h')) || 0;
    this.away = bottom < ceiling ? 'up' : top > floor() ? 'down' : ''; // below the drawer's top is out of view (SB-4)
  };

  back = () => {
    this.player.following = true;
    const el = this.#row();
    if (el) bring(el);
  };

  // Space plays and pauses from the playhead, starting from the top if stopped (AU-13); Esc pauses. Not while typing
  // (Space on a button is that button's, on a player bar's handle that player's), and not in a dialog.
  keys = (event: KeyboardEvent) => {
    const el = event.target as HTMLElement;
    // Esc while the ring fills round the mic throws the new take away (AU-4).
    if (event.key === 'Escape' && this.voice.cue) return void this.voice.cancel();
    if (!this.can || this.#at.busy || event.ctrlKey || event.metaKey || event.altKey || el.closest?.('input, textarea, select, [contenteditable], dialog, [role="dialog"]')) return;
    if (event.key === 'Escape' && this.player.on) this.player.pause(); // Esc pauses: there is no Stop (SB-25)
    else if (event.key === ' ' && !el.closest?.('button, a, [role="slider"]') && !this.voice.recording) {
      event.preventDefault();
      this.player.playPause();
    }
  };
}
