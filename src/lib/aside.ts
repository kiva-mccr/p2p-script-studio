// A screen kept alive while another is shown (TS-1, Kiva: switching tabs should feel smooth). `{@attach aside(shown)}`
// on the screen's wrapper: while not shown, everything inside is moved out of the page into a fragment, so the screen
// keeps its rows, heights and state, and the page, `document.querySelector` and the tests see only the tab shown.
// Shown again, it is put back as it was. Not `display: none`: the hidden rows would still be found by selectors and
// labels, and would measure 0 px.
export function aside(shown: boolean): (el: HTMLElement) => (() => void) | void {
  return (el) => {
    if (shown) return;
    for (const media of el.querySelectorAll('audio, video')) (media as HTMLMediaElement).pause(); // nothing plays unseen
    const kept = document.createDocumentFragment();
    kept.append(...el.childNodes);
    return () => el.append(kept);
  };
}
