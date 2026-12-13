// Help for whoever builds a wiki calculator, a person or an assistant (WK-1; Kiva, 2026-12-13: "a prompt brief or
// even basic framework to help people or LLMs build them"): the brief to copy, and a starter file that already
// follows it. The locked box loads nothing (lib/sandbox.md), so a starter file is all the framework there can be.

/** The rules a calculator must keep to run in the wiki's locked box, written to be pasted into an assistant. */
export const CALC_BRIEF = `Build one self-contained .html file: a calculator or simulation for a P2P Script Studio wiki page.

Rules
- Everything in the one file: no CDN links, no fetch, no outside fonts, pictures or scripts. It runs in a locked box with no internet, no folder and no storage that lasts.
- No alert, confirm, prompt, pop-up windows or forms that submit.
- Fit any width from 320 to 900 px. The box grows to the page's height.
- System fonts, #141414 on white, #2a5bd7 for the accent.
- If it draws something, add a "Download picture" button. It makes a PNG and downloads it through a link with a download name and a blob: address. The site catches that and offers to save it.
- Name the picture after what it shows, like "tide-heights.png".

What to build
[say what it should work out or show]`;

/** A blank calculator that follows the brief: one slider, one canvas and a working Download picture button. */
export const CALC_STARTER = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<style>
  body { margin: 0; padding: 16px 18px; font: 14px/1.5 system-ui, sans-serif; color: #141414; background: #fff; }
  label { display: block; margin-bottom: 10px; }
  input { width: 100%; accent-color: #2a5bd7; }
  canvas { display: block; width: 100%; height: auto; border: 1px solid #e6e6e6; border-radius: 6px; }
  .row { display: flex; align-items: center; gap: 10px; margin-top: 10px; }
  output { flex: 1; font-size: 28px; font-weight: 600; }
  button { padding: 6px 12px; border: 1px solid #c9c9c9; border-radius: 6px; background: #fff; font: inherit; cursor: pointer; }
</style>
</head>
<body>
<label>Value: <b id="shown"></b><input id="value" type="range" min="0" max="100" value="40"></label>
<canvas id="picture" width="1200" height="400"></canvas>
<div class="row"><output id="answer"></output><button id="download">Download picture</button></div>
<script>
  const value = document.getElementById('value');
  const picture = document.getElementById('picture');

  // Work it out and draw it. Change this part.
  function show() {
    const v = Number(value.value);
    document.getElementById('shown').textContent = v;
    document.getElementById('answer').textContent = v + '%';
    const g = picture.getContext('2d');
    g.fillStyle = '#fff';
    g.fillRect(0, 0, picture.width, picture.height);
    g.fillStyle = '#2a5bd7';
    g.fillRect(40, 160, (picture.width - 80) * (v / 100), 80);
  }
  value.addEventListener('input', show);
  show();

  // Download picture: a link with a download name and a blob: address. Keep this part; rename the file.
  document.getElementById('download').addEventListener('click', () => {
    picture.toBlob((blob) => {
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = 'my-calculator.png';
      link.click();
    }, 'image/png');
  });
</script>
</body>
</html>
`;
