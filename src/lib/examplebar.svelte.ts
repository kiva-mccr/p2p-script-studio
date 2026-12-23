// The example's tag (RM-1, Kiva's Go 2026-12-23): "Example ▾" beside the name in the top bar, in place of the blue
// strip that took a line of its own (issue #203). App.svelte sets it while the example is open; the tag's menu
// (ExampleTag.svelte) calls back into App for Take the tour, Start over and Open your scripts folder.
export const exampleBar = $state<{ on: boolean; big: boolean; inScript: boolean; tour: () => void; restart: () => void; leave: () => void }>({
  on: false, big: false, inScript: false, tour: () => {}, restart: () => {}, leave: () => {},
});
