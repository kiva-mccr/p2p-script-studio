// The speaker list (AR-7d, the user's pick 5C): a click on a row's speaker opens the cast as a list, and with the
// speaker focused a first letter picks without opening it. One list for the whole app (screens/SpeakerList.svelte,
// on Bits UI, loaded after the page is up); a row asks for it here. Until it has loaded a click steps to the next
// speaker, as before.

type SpeakerAsk = {
  chip: HTMLElement; // what the list opens under, and gets the focus back
  names: string[]; // the cast, the narrator ('') first
  tints: string[]; // each one's dot colour, as on the rows
  current: string;
  pick: (name: string) => void;
  hint?: boolean; // "Type a letter to pick" atop the list; left out, the `speaker-list` helper says (HP-5)
};

class SpeakerList {
  ask = $state.raw<SpeakerAsk | null>(null);
  ready = $state(false);

  open(ask: SpeakerAsk): boolean {
    if (!this.ready) return false;
    this.ask = ask;
    return true;
  }
}

export const speakerList = new SpeakerList();

// What a speaker is called on screen: the narrator has no name of their own.
export const shown = (name: string) => name || 'Narrator';

// The speaker a first letter picks: the next one after `current` whose name starts with it, so pressing the same
// letter again goes round the speakers sharing it. Null when none does.
export function byLetter(names: string[], current: string, key: string): string | null {
  const k = key.toLocaleLowerCase();
  const at = names.indexOf(current);
  for (let step = 1; step <= names.length; step++) {
    const name = names[(at + step + names.length) % names.length];
    if (shown(name).toLocaleLowerCase().startsWith(k)) return name;
  }
  return null;
}
