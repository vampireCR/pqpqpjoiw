/* Apple Book — polish behaviour (pairs with applebook-polish.css).
 *  - Chat stays pinned to the newest message while photos, GIFs and voice notes finish loading,
 *    but never yanks a reader who scrolled up.
 *  - Marks media as loaded (data attribute only: the theme auditor ignores it).
 *  - Spring "pop" on like / repost / heart style buttons. */
(function () {
  'use strict';
  if (window.__abPolishLoaded) return;
  window.__abPolishLoaded = true;
  var doc = document;

  /* ---- chat pinning ---- */
  var pinned = true, pinKey = null;
  function chatKey() { return window.R ? String(window.R.p) + ':' + String(window.R.a || '') : ''; }
  function mb() { return doc.getElementById('mb'); }
  function atBottom(el) { return el.scrollHeight - el.scrollTop - el.clientHeight < 96; }
  function toBottom(el) { el.scrollTop = el.scrollHeight; }

  doc.addEventListener('scroll', function (e) {
    var el = e.target;
    if (el && el.id === 'mb') { pinned = atBottom(el); pinKey = chatKey(); }
  }, { passive: true, capture: true });

  function onMediaReady(e) {
    var t = e.target; if (!t || !t.tagName) return;
    var tag = t.tagName;
    if (tag === 'IMG') t.setAttribute('data-abl', '1');
    if (tag !== 'IMG' && tag !== 'VIDEO' && tag !== 'AUDIO') return;
    var el = mb();
    if (!el || !el.contains(t)) return;
    if (pinKey !== chatKey()) { pinned = true; pinKey = chatKey(); }
    if (pinned) requestAnimationFrame(function () { toBottom(el); });
  }
  ['load', 'loadedmetadata', 'loadeddata', 'durationchange'].forEach(function (n) { doc.addEventListener(n, onMediaReady, true); });

  // new messages / re-renders while pinned
  var watched = null, mo = null;
  function watch() {
    var el = mb();
    if (el === watched) return;
    if (mo) mo.disconnect();
    watched = el; if (!el || !window.MutationObserver) return;
    if (pinKey !== chatKey()) { pinned = true; pinKey = chatKey(); }
    mo = new MutationObserver(function () { if (pinned) requestAnimationFrame(function () { toBottom(el); }); });
    mo.observe(el, { childList: true, subtree: true });
  }
  var ct = doc.getElementById('ct');
  if (ct && window.MutationObserver) new MutationObserver(watch).observe(ct, { childList: true });
  watch();

  /* ---- like / repost spring ---- */
  var RE = /(^|[\s_-])(like|liked|repost|reshare|retweet|heart|favou?rite|boost)|[♥♡❤🔁🔄]/i;
  doc.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('button,[role="button"],a,[onclick]');
    if (!b) return;
    var sig = (b.id || '') + ' ' + (b.className && b.className.baseVal === undefined ? b.className : '') + ' ' + (b.getAttribute('aria-label') || '') + ' ' + (b.textContent || '').slice(0, 24);
    if (!RE.test(sig)) return;
    b.removeAttribute('data-abpop'); void b.offsetWidth; b.setAttribute('data-abpop', '1');
    setTimeout(function () { b.removeAttribute('data-abpop'); }, 600);
  }, true);
})();
