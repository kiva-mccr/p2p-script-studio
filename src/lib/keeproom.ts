// KP-115: an attachment for a row of buttons that keeps the room of the widest it has been on each tab, so what sits
// before it stays put while its buttons come and go (Header's right side: Send back, Approve and Play show on some
// tabs only). The room is an empty first child (`.room`) as wide as is missing: the row's least width stays its
// content's, so it never wraps or squeezes its buttons. Measured a frame after `when()` changes (the tab), never on
// every change of size: Play turning into its time mid-click moved the row under a double-click (RM-2's test).
export function keepRoom(when: () => unknown) {
  let most = 0;
  return (el: HTMLElement) => {
    when();
    const frame = requestAnimationFrame(() => {
      const room = el.firstElementChild as HTMLElement | null;
      const kids = ([...el.children] as HTMLElement[]).filter((kid) => kid !== room);
      if (!room?.matches('.room') || !kids.length) return;
      const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
      const now = kids.reduce((sum, kid) => sum + kid.getBoundingClientRect().width, 0) + gap * (kids.length - 1);
      most = Math.max(most, now);
      room.style.width = `${most - now}px`;
    });
    return () => cancelAnimationFrame(frame);
  };
}
