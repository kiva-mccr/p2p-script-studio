<script lang="ts">
  import PersonDot from './PersonDot.svelte';
  import Notice from './Notice.svelte';
  import { opens } from '../lib/opening.svelte';
  import { problem } from '../lib/problems';
  // People (AP-31, board 50): everyone in the folder and how to reach them, from the script list's People button, so
  // nobody has to open a script to find someone. A name opens their contact details and the scripts that credit
  // them; someone no script credits can be taken out of the list. People are added from a script's Credits.
  import { canHelpPicture, creditedOn, linkedinUrl, listPeople, removePerson, savePerson, type CreditedScript, type Person } from '../lib/people';
  import { undo } from '../lib/undo.svelte';
  import UndoMessage from './UndoMessage.svelte';
  import { routeHash } from '../lib/route';
  import Contact from './Contact.svelte';
  import Loading from './Loading.svelte';
  import Window from './Window.svelte';

  let { root, me, onClose }: { root: FileSystemDirectoryHandle; me: string; onClose: () => void } = $props();
  opens('window: People', () => !!people || !!error);

  let people = $state<Person[] | null>(null);
  // Which scripts credit whom (AR-10g): read after the people show, so the window never waits on every script.
  let on = $state<Map<string, CreditedScript[]> | null>(null);
  let open = $state('');
  let contact = $state<Contact>();
  let error = $state('');
  let done = $state<HTMLButtonElement>();

  $effect(() => {
    load();
    done?.focus();
  });

  async function load() {
    creditedOn(root).then((found) => (on = found));
    try {
      people = await listPeople(root);
    } catch (e) {
      people = [];
      error = problem("The people in the folder couldn't be read. If the shared folder is still syncing, wait a moment and try again.", 'reading the people in the folder', e);
    }
  }

  function count(id: string): string {
    if (!on) return '';
    const n = on.get(id)?.length ?? 0;
    return `On ${n} ${n === 1 ? 'script' : 'scripts'}`;
  }

  async function toggle(id: string) {
    if (contact && !(await contact.done())) return;
    open = open === id ? '' : id;
  }

  function saved(person: Person) {
    people = people!.map((p) => (p.id === person.id ? person : p));
    open = '';
  }

  // Remove from the folder, with Undo in the window (UX-13, board 72): Undo saves them again, as they were.
  $effect(() => undo.listen());
  async function remove(person: Person) {
    try {
      await removePerson(root, person, me);
      people = people!.filter((p) => p.id !== person.id);
      open = '';
      undo.offer({ name: person.name, what: ' removed from the folder.', back: async () => {
        await savePerson(root, person, me);
        people = [...(people ?? []), person].sort((a, b) => a.name.localeCompare(b.name));
      } });
    } catch (e) {
      error = problem(`Couldn't remove ${person.name}. If the shared folder is still syncing, wait a moment and try again.`, 'removing a person', e);
    }
  }

  async function close() {
    if (contact && !(await contact.done())) return;
    onClose();
  }
</script>


<Window labelledby="people-title" width={640} onClose={close}>
  {#snippet top()}
      <h2 id="people-title">People</h2>
      <span class="count">{#if people}{people.length} in <span data-hide>{root.name}</span>{/if}</span>
  {/snippet}
    <div class="body">
      {#if error}<Notice details={error} --notice-margin="12px 0 0">{error}</Notice>{/if}
      {#if undo.shown}
        <Notice kind="note" row --notice-margin="12px 0 0" aria-live="polite" data-undo><UndoMessage offer={undo.shown} onUndo={() => undo.take().catch((e) => (error = problem("They couldn't be put back. If the shared folder is still syncing, wait a moment and try again.", 'putting a person back', e)))} /></Notice>
      {/if}
      {#if !people && !error}<Loading text="Reading the people…" />{/if}
      {#if people && !people.length && !error}
        <p class="empty">Nobody yet.<span class="help"> People are added from a script: ⋯, then Credits.</span></p>
      {/if}
      {#each people ?? [] as person (person.id)}
        {@const scripts = on?.get(person.id) ?? []}
        <div class="person">
          <button class="name" aria-expanded={open === person.id} onclick={() => toggle(person.id)}>
            <PersonDot name={person.name} /><b data-hide>{person.name}</b><span class="on">{count(person.id)}</span>
          </button>
          <span class="role">{#if person.role}<span data-hide>{person.role}</span>{:else}No usual role{/if}</span>
          <span class="reach">
            {#if person.email}<a href="mailto:{person.email}"><span data-hide>{person.email}</span></a>{/if}
            {#if person.linkedin}<a href={linkedinUrl(person.linkedin)} target="_blank" rel="noopener">LinkedIn</a>{/if}
            {#if !person.email && !person.linkedin}No contact details yet{/if}
          </span>
          {#if open === person.id}
            <div class="details">
              <Contact bind:this={contact} {root} {person} {me} uses={on ? `${scripts.length} ${scripts.length === 1 ? 'script' : 'scripts'}` : 'scripts'} onSaved={saved} />
              {#if !on}
                <p class="credited">Finding the scripts that credit <span data-hide>{person.name}</span>…</p>
              {:else if scripts.length}
                <p class="credited">Credited on
                  {#each scripts as info, i (info.path.join('/'))}{i ? ', ' : ' '}<a href={routeHash(info.path)}><span data-hide>{info.title}</span></a>{/each}
                </p>
              {:else}
                <!-- Someone who changed their name, picked a colour or chose their own picture (ME-1) stays: removing them would undo it for everyone. A picture a helper added (ME-3) doesn't keep them. -->
                <p class="credited">No script credits <span data-hide>{person.name}</span>.
                  {#if !person.was?.length && !person.colour && canHelpPicture(person)}<button class="link" onclick={() => remove(person)}>Remove from the folder</button>{/if}</p>
              {/if}
            </div>
          {/if}
        </div>
      {/each}
    </div>
    <div class="foot">
      <span>Shared by every script in the folder.</span>
      <button class="dark" bind:this={done} onclick={close}>Done</button>
    </div>
</Window>

<style>
  .count { flex: 1; font-size: var(--text-m); color: var(--muted); }
  .body { padding: 4px 20px 16px; }
  .person { padding: 10px 0; border-bottom: 1px solid var(--tray); font-size: var(--text-l); }
  .name { display: flex; align-items: center; gap: 8px; width: 100%; min-height: 32px; padding: 0; border: 0; background: none;
    color: var(--ink); font-size: var(--text-l); text-align: left; }
  .name b { flex: 1; font-weight: 500; }
  .name:hover b { color: var(--accent); }
  .on, .role { font-size: var(--text-s); color: var(--muted); }
  .role, .reach { display: block; }
  .reach { display: flex; flex-wrap: wrap; gap: 4px 12px; margin-top: 2px; font-size: var(--text-s); color: var(--muted); }
  .reach a { color: var(--accent); overflow-wrap: anywhere; }
  .details { margin-top: 10px; }
  .credited { margin: 8px 0 0; font-size: var(--text-m); color: var(--muted); }
  .credited a { color: var(--accent); }
  .empty { margin: 16px 0; font-size: var(--text-l); color: var(--muted); }
  .foot { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 14px 20px; border-top: 1px solid var(--tray);
    font-size: var(--text-s); color: var(--muted); }
</style>
