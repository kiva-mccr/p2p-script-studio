# Plugins

A plugin is an HTML tool someone else wrote (or one written for this site), run inside the site in a locked box. The
site gains tools without growing, and nobody has to rebuild what already exists. Built in steps: PL-1a (this page) is
the folder, the Plugins window and running an app; PL-1b hands a file in and catches the app's download; PL-1c lets a
plugin read the script's words and suggest changes.

## The folder

Plugins live in `plugins/` in the shared folder, beside the scripts. Each plugin is its own folder:

```
plugins/
  word-counter/
    plugin.json
    counter.html      the app, exactly as its author published it
```

`plugin.json`:

```json
{
  "name": "Word counter",
  "licence": "MIT",
  "source": "https://github.com/someone/word-counter",
  "show": "tab",
  "app": "counter.html"
}
```

- `name` and `licence` are needed (`license` is read too). Plugins must be open source under an MIT-like licence; the
  licence shows before anyone adds the plugin.
- `source` is optional: the web address the app came from (http or https).
- `show` is `"tab"` (the side panel's Plugins tab, beside the script) or `"window"` (a wide window over the page).
- `app` is the .html file in the same folder; left out, it is `index.html`.

⋯ › Plugins in a script lists the folder, and can make this folder for you from an .html file you drop or choose.

## What an app must be

One self-contained .html file. The locked box loads nothing, so an app that fetches a library from a CDN, its own
.js or .css files, fonts or a server won't work until it is bundled into a single file. `localStorage` and
`sessionStorage` are stand-ins that forget everything when the plugin closes.

## Adding, and what is agreed

Everyone who opens the folder sees the same plugins; each person adds the ones they want, once per browser. Adding
shows the licence, the source and what a plugin can't do, then Allow. The site keeps a fingerprint (SHA-256) of
plugin.json and the app: if either changes, the plugin isn't run until it is agreed to again. Remove forgets the
agreement in that browser; the folder stays for everyone else.

## The locked box

A plugin runs in `sandbox.html`, in a frame with `sandbox="allow-scripts"` and its own Content Security Policy:

- no origin, so no reach into the site's page, the folder, IndexedDB or the browser's storage;
- no network sources at all: nothing is fetched, no forms, no pop-ups, no downloads, no top navigation;
- the site's own policy does not loosen for it.

One limit to know: browsers do not let a page's policy switch off WebRTC, so code written to do harm could still send
out what it is given. Today (PL-1a) a plugin is given nothing. From PL-1b on it is given the file or the words the
person chooses to hand it, which is why plugins are open source, added by a person who has seen the licence and
source, and pinned by fingerprint.

The downloaded (sealed) file has no locked box: it shows a note instead of plugins.
