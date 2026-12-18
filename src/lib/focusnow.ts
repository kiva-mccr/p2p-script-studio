/** `{@attach focusNow}`: the cursor goes into a box as it appears. Not the `autofocus` attribute: Svelte only honours
 * it when nothing has the focus, and the button that opened the box still has it. */
export const focusNow = (box: HTMLElement) => box.focus();
