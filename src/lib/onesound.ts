// One sound at a time (AU-13): whatever starts playing pauses whatever was playing before, as in music apps. The
// script's player and every <audio> or <video> in the app (file previews, Export's players) take their turn here.
type Pausable = { pause(): void };

let current: Pausable | null = null;

// `who` is starting to play: pause the one before it.
export function claim(who: Pausable) {
  if (current && current !== who) current.pause();
  current = who;
}

// For a media element's onplay: <audio onplay={claimMedia}>.
export function claimMedia(event: Event) {
  claim(event.currentTarget as HTMLMediaElement);
}
