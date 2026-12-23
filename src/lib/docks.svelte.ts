// The side panels as tabs that dock left or right (DK-1, lib/docks.svelte.md): which side each of Planning, Comments,
// Wiki and Plugins (PL-1a, only while a plugin that shows as a tab is added) is on, and each side's open tab, whether it is open and whether it is grown to the middle. This browser's,
// like folded columns; never in the script.
import { keep, recall } from './remember';

export type SideTab = 'planning' | 'comments' | 'wiki' | 'plugins';
export type Side = 'left' | 'right';
/** The tabs' order, on either side, open or folded (the user, 2026-12-11): never the order they were dropped in. */
export const SIDE_TABS: readonly SideTab[] = ['planning', 'comments', 'wiki', 'plugins'];
export const SIDES: readonly Side[] = ['left', 'right'];
export const DOCK_WIDTH = 380;
const EDGE_WIDTH = 34; // a folded side: its tabs on the window's edge

const isTab = (t: string): t is SideTab => (SIDE_TABS as readonly string[]).includes(t);

export class Docks {
  /** The tabs docked on the left; every other one is on the right, where they all start. */
  left = $state<SideTab[]>([]);
  open = $state({ left: false, right: false });
  at = $state<Record<Side, SideTab>>({ left: 'planning', right: 'planning' });
  wide = $state({ left: false, right: false });
  /** The tabs there are now (Write has all three, Review only Planning, a published script no Planning): set by the
   * panel while it is drawn, empty without it. */
  have = $state<SideTab[]>([]);
  /** The tab last asked for: the tour's ring goes round its side. */
  last = $state<SideTab>('planning');

  constructor() {
    this.read();
    this.last = this.at.right;
  }

  /** The kept sides as the browser has them now: when made, and again when Settings changed one (AR-8b). */
  read = () => {
    this.left = SIDE_TABS.filter((t) => recall('side-left').split(',').includes(t));
    this.open = { left: recall('side-left-open') === '1', right: recall('planning-open') === '1' };
    const tab = (key: string) => [recall(key)].find(isTab) ?? 'planning';
    this.at = { left: tab('side-left-tab'), right: tab('side-tab') };
    const wide = recall('side-wide').split(',');
    this.wide = { left: wide.includes('left'), right: wide.includes('right') };
  };

  side = (tab: SideTab): Side => (this.left.includes(tab) ? 'left' : 'right');

  /** A side's tabs, of those there are now, in the one order. */
  tabs = (side: Side): SideTab[] => SIDE_TABS.filter((t) => this.have.includes(t) && this.side(t) === side);

  /** The tab a side shows: its own, or its first when that one is on the other side or isn't there now. */
  showing = (side: Side): SideTab | null => {
    const tabs = this.tabs(side);
    return tabs.includes(this.at[side]) ? this.at[side] : (tabs[0] ?? null);
  };

  /** Opens the side a tab is on, at that tab. */
  show = (tab: SideTab) => {
    const side = this.side(tab);
    this.at[side] = tab;
    this.open[side] = true;
    this.last = tab;
    this.remember();
  };

  /** Docks a tab on a side, as that side is (DK-2): a folded side stays folded, the tab among those on its edge; an
   * open one shows it. A side with no tab yet opens, or the tab would seem to go nowhere. */
  move = (tab: SideTab, to: Side) => {
    if (this.side(tab) === to) return; // put down on its own side: nothing moves, nothing opens
    const folded = this.tabs(to).length > 0 && !this.open[to];
    const rest = this.left.filter((t) => t !== tab);
    this.left = SIDE_TABS.filter((t) => rest.includes(t) || (t === tab && to === 'left'));
    if (folded) (this.last = tab), this.remember();
    else this.show(tab);
  };

  /** Folds a side to its tabs on the edge; grown, it comes back at its own width. */
  fold = (side: Side) => {
    this.open[side] = false;
    this.wide[side] = false;
    this.remember();
  };

  grow = (side: Side, wide = !this.wide[side]) => {
    this.wide[side] = wide;
    this.remember();
  };

  /** A side as it is, to put back later (the tour's Wiki step). */
  snap = (side: Side) => ({ side, open: this.open[side], at: this.at[side] });
  put = (was: ReturnType<Docks['snap']>) => {
    this.open[was.side] = was.open;
    this.at[was.side] = was.at;
    this.remember();
  };

  /** The room a side takes beside the script: grown, it lies over the script from its own 380 px place. */
  taken = (side: Side): number => (!this.tabs(side).length ? 0 : this.open[side] ? DOCK_WIDTH : EDGE_WIDTH);

  /** The width left for the script on a page `width` wide while a panel is open on either side (KP-111), else null:
   *  Write folds columns for now to fit it (lib/folds.svelte.md). 32: the page's margins. */
  room = (width: number): number | null =>
    SIDES.some((s) => this.open[s] && this.tabs(s).length > 0) ? width - this.taken('left') - this.taken('right') - 32 : null;

  private remember() {
    keep('side-left', this.left.join(','));
    keep('side-left-open', this.open.left ? '1' : '');
    keep('planning-open', this.open.right ? '1' : '');
    keep('side-left-tab', this.at.left === 'planning' ? '' : this.at.left);
    keep('side-tab', this.at.right === 'planning' ? '' : this.at.right);
    keep('side-wide', SIDES.filter((s) => this.wide[s]).join(','));
  }
}
