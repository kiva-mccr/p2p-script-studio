// The wiki's locked box (AP-69, src/lib/sandbox.md). This page is framed by the app with sandbox="allow-scripts",
// so it has no origin of its own: it can't read the team's folder, the app's storage or the app's page, and its
// policy (the meta tag) lets it reach no network. The app posts one calculator's HTML; it is put in place here and
// its scripts run. Its height is posted back so the frame fits it.
(function () {
  var started = false;
  addEventListener('message', function (e) {
    if (started || e.source !== parent || !e.data || typeof e.data.html !== 'string') return;
    started = true;
    var doc = new DOMParser().parseFromString(e.data.html, 'text/html');
    var html = document.importNode(doc.documentElement, true);
    // Scripts from a parsed document don't run when moved: each is made again, in order, so it does.
    var scripts = html.querySelectorAll('script');
    document.replaceChild(html, document.documentElement);
    for (var i = 0; i < scripts.length; i++) {
      var old = scripts[i], fresh = document.createElement('script');
      for (var j = 0; j < old.attributes.length; j++) fresh.setAttribute(old.attributes[j].name, old.attributes[j].value);
      fresh.textContent = old.textContent;
      old.replaceWith(fresh);
    }
    // Calculators often wait for the page to load: it has, so they're told again.
    document.dispatchEvent(new Event('DOMContentLoaded', { bubbles: true }));
    dispatchEvent(new Event('load'));
    var tell = function () {
      parent.postMessage({ height: Math.ceil(document.documentElement.scrollHeight) }, '*');
    };
    new ResizeObserver(tell).observe(document.documentElement);
    tell();
  });
  parent.postMessage({ ready: true }, '*');
})();
