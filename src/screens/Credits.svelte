<script lang="ts">
  import { focusNow } from '../lib/focusnow';
  import Icon from './Icon.svelte';
  import IcX from '@lucide/svelte/icons/x';
  import Notice from './Notice.svelte';
  import { opens } from '../lib/opening.svelte';
  import { glide } from '../lib/glide';
  import { problem } from '../lib/problems';
  // Credits (AP-31, board 50): a window in the page, opened from ⋯ in a script. The script's credits pick from the
  // people kept once for the folder (lib/people.ts) and add a short blurb on what each did on this script. Contact
  // details are the folder's, so a change shows in every script. Changing the credits changes the script's front
  // matter, saved like any edit (onChange).
  import { canHelpPicture, creditedOn, helpPicture, listPeople, readCredits, savePerson, shortName, writeCredits, contactLine, type Credit, type Person } from '../lib/people';
  import { PHOTO_KINDS, portrait, unreadWords, working, type Area } from '../lib/portrait';
  import { who } from '../lib/who.svelte';
  import PersonDot from './PersonDot.svelte';
  import { frontList, rows, type Script } from '../lib/script';
  import Contact from './Contact.svelte';
  import Window from './Window.svelte';

  let { root, script = $bindable(), me, onChange, onClose }: {
    root: FileSystemDirectoryHandle; script: Script; me: string; onChange: () => void; onClose: () => void;
  } = $props();
  opens('window: Credits');

  let people = $state<Person[]>([]);
  let on = $state<Map<string, unknown[]>>(new Map()); // the scripts that credit each person, for "On 3 scripts"
  let editing = $state(''); // the person whose contact details are open
  let contact = $state<Contact>();
  let adding = $state(false);
  let query = $state('');
  let newName = $state('');
  let error = $state('');
  let done = $state<HTMLButtonElement>();

  const credits = $derived(readCredits(script.front));
  const byId = $derived(new Map(people.map((p) => [p.id, p])));
  // Not credited yet, the script's writers first, then by name; Find matches a name or a usual role.
  const pickable = $derived.by(() => {
    const writers = frontList(script.front, 'authors').map((a) => a.toLowerCase());
    const q = query.trim().toLowerCase();
    return people
      .filter((p) => !credits.some((c) => c.id === p.id))
      .filter((p) => !q || p.name.toLowerCase().includes(q) || p.role.toLowerCase().includes(q))
      .sort((a, b) => Number(writers.includes(b.name.toLowerCase())) - Number(writers.includes(a.name.toLowerCase())));
  });

  $effect(() => {
    load();
    done?.focus();
  });

  async function load() {
    try {
      people = await listPeople(root);
    } catch (e) {
      error = problem("The people in the folder couldn't be read. If the shared folder is still syncing, wait a moment and try again.", 'reading the people in the folder', e);
    }
    creditedOn(root).then((found) => (on = found));
  }

  function scripts(id: string): string {
    // This script counts even before its first save with the new credit.
    const n = Math.max(on.get(id)?.length ?? 0, credits.some((c) => c.id === id) ? 1 : 0);
    return `${n} ${n === 1 ? 'script' : 'scripts'}`;
  }

  function set(next: Credit[]) {
    script.front = writeCredits(script.front, next);
    onChange();
  }

  // The short name someone speaks rows under in this script (#221). Their rows follow a new name; an empty one makes
  // them no speaker, and their rows go back to the narrator. A name someone else has is refused, the box put back.
  let clash = $state('');
  function speaksAs(id: string, box: HTMLInputElement) {
    const was = credits.find((c) => c.id === id)?.as ?? '';
    const as = shortName(box.value);
    clash = '';
    if (as === was) return void (box.value = as);
    if (as && (as.toLowerCase() === 'narrator' || credits.some((c) => c.id !== id && c.as?.toLowerCase() === as.toLowerCase()))) {
      clash = `"${as}" is taken${as.toLowerCase() === 'narrator' ? ' by the narrator' : ' by someone else here'}: pick another short name.`;
      box.value = was;
      return;
    }
    box.value = as;
    if (was) for (const row of rows(script)) if (row.speaker === was) row.speaker = as;
    set(credits.map((c) => (c.id === id ? { ...c, as } : c)));
  }

  function blurb(id: string, role: string) {
    set(credits.map((c) => (c.id === id ? { ...c, role } : c)));
  }

  // A blurb typed for someone with no usual role yet becomes it, so it fills in the next script's blurb (board 50, choice 4).
  async function settle(id: string) {
    const person = byId.get(id);
    const role = credits.find((c) => c.id === id)?.role.trim();
    if (!person || person.role || !role) return;
    try {
      const saved = await savePerson(root, { ...person, role }, me);
      people = people.map((p) => (p.id === id ? saved : p));
    } catch {
      // Only a convenience: the blurb itself is saved with the script.
    }
  }

  function add(person: Person) {
    set([...credits, { id: person.id, name: person.name, role: person.role }]);
    adding = false;
    query = '';
  }

  // Someone new joins the folder's list and this script's credits, and their contact details open. A name already in
  // the folder (case-blind) is that person.
  async function addNew(event: SubmitEvent) {
    event.preventDefault();
    const name = newName.trim();
    if (!name) return;
    const known = people.find((p) => p.name.toLowerCase() === name.toLowerCase());
    if (known) {
      if (!credits.some((c) => c.id === known.id)) add(known);
      newName = '';
      adding = false;
      return;
    }
    try {
      const person = await savePerson(root, { name, role: '', email: '', linkedin: '' }, me);
      people = [...people, person].sort((a, b) => a.name.localeCompare(b.name));
      add(person);
      newName = '';
      editing = person.id;
    } catch (e) {
      error = problem(`Couldn't add ${name}. If the shared folder is still syncing, wait a moment and try again.`, 'adding a person', e);
    }
  }

  function remove(id: string) {
    if (editing === id) editing = '';
    if (picturing === id) picturing = '';
    set(credits.filter((c) => c.id !== id));
  }

  function saved(person: Person) {
    people = people.map((p) => (p.id === person.id ? person : p));
    editing = '';
  }

  // A picture for someone who has none, or a helper's to change (the user, 2026-12-19: "it should only work to help,
  // not override"): a click on their dot opens Choose a picture… under their row. A picture they chose themselves is
  // theirs alone (lib/people.ts canHelpPicture), and its dot isn't a button.
  let picturing = $state(''); // the person whose picture row is open
  let photo = $state<{ id: string; copy: Blob; address: string } | null>(null); // the photo chosen this visit, for placing
  let placing = $state(false);
  let unread = $state(''); // why the last try gave no picture, in words
  let busy = $state(false);
  let chooser = $state<HTMLInputElement>();
  $effect(() => {
    const address = photo?.address;
    return () => void (address && URL.revokeObjectURL(address));
  });

  // Yours to change: someone else's with none or a helper's, and always your own.
  const mayPicture = (person: Person) => canHelpPicture(person) || person.name.trim().toLowerCase() === me.trim().toLowerCase();

  function togglePicture(id: string) {
    picturing = picturing === id ? '' : id;
    placing = false;
    unread = '';
  }

  async function chosen(id: string, file: File | undefined) {
    if (!file) return;
    unread = '';
    placing = false;
    try {
      const copy = await working(file);
      const picture = await portrait(copy);
      photo = { id, copy, address: URL.createObjectURL(copy) };
      await keepPicture(id, picture);
    } catch (e) {
      unread = unreadWords(e);
    }
  }

  async function placed(area: Area) {
    if (!photo) return;
    try {
      if (await keepPicture(photo.id, await portrait(photo.copy, area))) placing = false;
    } catch (e) {
      unread = unreadWords(e);
    }
  }

  // '' takes a helper's picture away. Read afresh first: someone who chose their own meanwhile keeps it.
  async function keepPicture(id: string, picture: string): Promise<boolean> {
    busy = true;
    unread = '';
    try {
      const saved = await helpPicture(root, id, picture, me);
      if (!saved) {
        people = await listPeople(root);
        unread = 'They have just chosen a picture of their own, so it stays.';
        return false;
      }
      people = people.map((p) => (p.id === id ? saved : p));
      await who.refresh();
      return true;
    } catch {
      unread = "Couldn't save to the team's folder. Check the folder is reachable and try again.";
      return false;
    } finally {
      busy = false;
    }
  }

  // Open contact details are saved on closing too, so nothing typed is lost.
  async function close() {
    if (contact && !(await contact.done())) return;
    onClose();
  }
</script>

<Window labelledby="credits-title" width={760} onClose={close}>
  {#snippet top()}
      <h2 id="credits-title">Credits</h2>
      <span class="count">{credits.length === 1 ? '1 person' : `${credits.length} people`} on this script</span>
  {/snippet}
    <div class="body">
      {#if error}<Notice details={error} --notice-margin="12px 0 0">{error}</Notice>{/if}
      {#each credits as credit (credit.id)}
        {@const person = byId.get(credit.id)}
        {@const name = person?.name ?? credit.name}
        <div class="credit">
          <div class="who">
            {#if person && mayPicture(person)}
              <button class="dot" aria-expanded={picturing === person.id} aria-label="{person.picture ? 'Change' : 'Add'} a picture of {name}"
                title={person.picture ? `Change ${name}'s picture` : `Add a picture of ${name}`} onclick={() => togglePicture(person.id)}><PersonDot {name} /></button>
            {:else}
              <span class="dot" title={person?.picture ? `${name}'s own picture: only they can change it` : undefined}><PersonDot {name} /></span>
            {/if}
            <div class="named">
              <b data-hide>{name}</b>
              <span>{#if person}{#if contactLine(person)}<span data-hide>{contactLine(person)}</span>{:else}No contact details yet{/if}{/if}</span>
            </div>
          </div>
          <label class="blurb">On this script
            <input value={credit.role} placeholder="What they did, or their role" aria-label="What {credit.name} did on this script"
              oninput={(e) => blurb(credit.id, e.currentTarget.value)} onchange={() => settle(credit.id)} />
          </label>
          <label class="blurb">Speaks as
            <input value={credit.as ?? ''} placeholder="Doesn't speak" maxlength="24" aria-label="Short name {credit.name} speaks rows under"
              onchange={(e) => speaksAs(credit.id, e.currentTarget)} onkeydown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
          </label>
          <div class="buttons">
            {#if person}
              <button class="outline small" aria-expanded={editing === credit.id}
                onclick={() => (editing = editing === credit.id ? '' : credit.id)}>Contact details</button>
            {/if}
            <button class="remove" aria-label="Remove {credit.name}" title="Remove from the credits" onclick={() => remove(credit.id)}><Icon of={IcX} /></button>
          </div>
        </div>
        {#if picturing === credit.id && person && mayPicture(person)}
          <div class="picture">
            <div class="set">
              <button class="outline small" disabled={busy} onclick={() => chooser?.click()}>Choose a picture…</button>
              <input type="file" accept={PHOTO_KINDS} hidden aria-label="A photo of {name}" bind:this={chooser}
                onchange={(e) => (chosen(person.id, e.currentTarget.files?.[0]), (e.currentTarget.value = ''))} />
              {#if photo?.id === person.id && person.picture}<button class="outline small" aria-expanded={placing} onclick={() => (placing = !placing)}>Place it…</button>{/if}
              {#if person.picture}<button class="link" disabled={busy} onclick={() => ((photo = null), (placing = false), keepPicture(person.id, ''))}>Remove</button>{/if}
              <span class="help">Everyone on the team sees it. A picture someone chooses for themselves in Settings takes its place.</span>
            </div>
            {#if unread}<Notice --notice-margin="10px 0 0">{unread}</Notice>{/if}
            {#if placing && photo?.id === person.id}
              {#await import('./PlacePicture.svelte')}
                <p class="help">Opening the photo…</p>
              {:then { default: PlacePicture }}
                <PlacePicture photo={photo.address} {busy} onKeep={placed} onClose={() => (placing = false)} />
              {:catch}
                <Notice --notice-margin="10px 0 0">The placing view couldn't be fetched. Check the connection and press Place it again.</Notice>
              {/await}
            {/if}
          </div>
        {/if}
        {#if editing === credit.id && person}
          <div class="details"><Contact bind:this={contact} {root} {person} {me} uses={scripts(person.id)} onSaved={saved} /></div>
        {/if}
      {:else}
        <p class="empty">No credits yet.<span class="help"> Add the people who worked on this script.</span></p>
      {/each}

      {#if clash}<Notice --notice-margin="12px 0 0">{clash}</Notice>{/if}
      {#if credits.length}<p class="speaks help">Speaks as: a short name for someone who says rows in this script. Write then shows a Speaker on each row; rows with none are the narrator's.</p>{/if}

      {#if adding}
        <div class="picker">
          <div class="find">
            <label>Find <input bind:value={query} placeholder="name or role" {@attach focusNow} /></label>
            <button class="outline small" onclick={() => ((adding = false), (query = ''), (newName = ''))}>Cancel</button>
          </div>
          <ul {@attach glide} aria-label="People in the folder">
            {#each pickable as person (person.id)}
              <li><button onclick={() => add(person)}>
                <b data-hide>{person.name}</b><span class="role" data-hide>{person.role}</span><span class="on">On {scripts(person.id)}</span>
              </button></li>
            {:else}
              <li class="none">{query.trim() ? `Nobody in the folder matches "${query.trim()}".` : 'Everyone in the folder is in the credits.'}</li>
            {/each}
          </ul>
          <form class="new" onsubmit={addNew}>
            <label>Someone new<input bind:value={newName} placeholder="Their name" maxlength="80" /></label>
            <button class="primary small" type="submit" disabled={!newName.trim()}>Add to the folder and here</button>
          </form>
        </div>
      {:else}
        <button class="outline add" onclick={() => ((adding = true), (editing = ''))}>+ Add a person</button>
      {/if}
    </div>
    <div class="foot">
      <span>Contact details are shared by every script in the folder.</span>
      <button class="dark" bind:this={done} onclick={close}>Done</button>
    </div>
</Window>

<style>
  .count { flex: 1; font-size: var(--text-m); color: var(--muted); }
  .remove:hover { background: var(--tray); }
  .body { padding: 8px 20px 20px; }
  .credit { display: grid; grid-template-columns: minmax(0, 220px) minmax(0, 1fr) minmax(0, 130px) auto; gap: 14px; align-items: end; padding: 12px 0;
    border-bottom: 1px solid var(--tray); }
  .who { display: flex; align-items: center; gap: 10px; min-width: 0; align-self: center; }
  .named { min-width: 0; }
  .dot { display: grid; place-items: center; flex: none; width: 40px; height: 40px; padding: 0; border: 0; border-radius: var(--round); background: none; }
  .dot :global(.person-dot) { width: 36px; height: 36px; font-size: var(--text-4xl); }
  button.dot:hover, button.dot[aria-expanded='true'] { background: var(--tray); }
  .picture { padding: 0 0 12px 50px; border-bottom: 1px solid var(--tray); }
  .picture .set { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
  .picture .help { font-size: var(--text-s); color: var(--muted); }
  .who b { display: block; font-size: var(--text-l); font-weight: 600; }
  .who span { display: block; margin-top: 3px; font-size: var(--text-s); color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .blurb { display: flex; flex-direction: column; gap: 4px; font-size: var(--text-s); color: var(--muted); }
  .blurb input, .find input, .new input { min-height: 40px; padding: 0 10px; border: 1px solid var(--line-strong); border-radius: var(--radius-m);
    font: inherit; font-size: var(--text-l); color: var(--ink); }
  .buttons { display: flex; gap: 4px; }
  .remove { min-width: 40px; min-height: 40px; border: 0; border-radius: var(--radius-m); background: none; color: var(--muted); font-size: var(--text-2xl); }
  .speaks { margin: 12px 0 0; font-size: var(--text-s); color: var(--muted); }
  .details { padding: 12px 0; border-bottom: 1px solid var(--tray); }
  .empty { margin: 16px 0; font-size: var(--text-l); color: var(--muted); }
  .add { margin-top: 16px; min-height: 44px; }
  .picker { margin-top: 16px; border: 1px solid var(--line); border-radius: var(--radius-xl); overflow: hidden; }
  .find { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; padding: 10px 12px; border-bottom: 1px solid var(--tray); background: var(--surface); }
  .find label { flex: 1; display: flex; align-items: center; gap: 8px; font-size: var(--text-m); color: var(--muted); }
  .find input { flex: 1; min-width: 0; }
  ul { max-height: 260px; overflow-y: auto; margin: 0; padding: 0; list-style: none; }
  li button { display: flex; align-items: center; gap: 12px; width: 100%; min-height: 48px; padding: 8px 12px; border: 0; border-bottom: 1px solid var(--tray);
    background: var(--ground); color: var(--ink); font-size: var(--text-l); text-align: left; }
  li button:hover { background: var(--surface-sunken); }
  li b { flex: 0 0 180px; font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .role { flex: 1; min-width: 0; font-size: var(--text-m); color: var(--muted); }
  .on { font-size: var(--text-s); color: var(--muted); white-space: nowrap; }
  .none { padding: 12px; font-size: var(--text-m); color: var(--muted); }
  .new { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 10px; padding: 12px; background: var(--surface); }
  .new label { flex: 1 1 220px; display: flex; flex-direction: column; gap: 4px; font-size: var(--text-s); color: var(--muted); }
  .new button:disabled { opacity: 0.5; cursor: default; }
  .foot { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 14px 20px; border-top: 1px solid var(--tray);
    font-size: var(--text-s); color: var(--muted); }
</style>
