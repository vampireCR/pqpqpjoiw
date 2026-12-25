/* Apple Book — winter atmosphere v2.
 *  1. Snow: continuous-depth particles with inertia, divergence-free swirl (curl of an analytic
 *     stream function), gusts, pointer wind, scroll parallax, soft halo on near flakes.
 *  2. Frost: toggles html.ab-winter-on, which switches on the hairline frost edge on cards
 *     (see applebook-polish.css).
 *  3. Archive stamp: "2026 closes in N days" on the feed, Dec 1 – Jan 7, dismissible per day.
 * Rules kept: pointer-events:none, auto-pause on hidden tab, prefers-reduced-motion, localStorage
 * toggle, graphite / silver / ice colours only (saturation < .20, so the anti-blue audit ignores them).
 * No per-frame style writes: the theme auditor watches style mutations on <html>'s subtree. */
(function () {
  'use strict';
  if (window.__abWinterLoaded) return;
  window.__abWinterLoaded = true;

  var STORE_KEY = 'applebook-winter';
  var STAMP_KEY = 'applebook-winter-stamp';
  var doc = document, root = doc.documentElement;
  var TAU = Math.PI * 2;

  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function mq(q) { return window.matchMedia ? matchMedia(q) : null; }
  function listen(m, fn) { if (!m) return; if (m.addEventListener) m.addEventListener('change', fn); else if (m.addListener) m.addListener(fn); }

  var motionQ = mq('(prefers-reduced-motion: reduce)');
  var darkQ = mq('(prefers-color-scheme: dark)');
  var coarseQ = mq('(pointer: coarse)');

  var enabled = lsGet(STORE_KEY) !== 'off';
  var reduced = !!(motionQ && motionQ.matches);
  var isDark = true, isMobile = false;

  function detectDark() {
    var a = root.getAttribute('data-theme');
    if (a === 'light') return false;
    if (a === 'dark') return true;
    return darkQ ? darkQ.matches : true;
  }

  var PAL = {
    dark:  { dust: '214,220,228', flake: '236,240,245', halo: '226,232,240', spark: '246,248,251', a: { dust: .42, flake: .82, bokeh: .30, halo: .16 } },
    light: { dust: '112,122,134', flake: '124,134,148', halo: '128,138,150', spark: '146,156,168', a: { dust: .32, flake: .56, bokeh: .22, halo: .10 } }
  };

  /* ---------------- DOM ---------------- */
  var glow, canvas, ctx, btn;

  function injectStyle() {
    var s = doc.createElement('style');
    s.id = 'applebook-winter-style';
    s.textContent =
      '#ab-winter-glow,#ab-winter-canvas{position:fixed;left:0;top:0;width:100%;pointer-events:none!important;user-select:none;-webkit-user-select:none;contain:strict}' +
      '#ab-winter-glow{height:56vh;max-height:560px;z-index:0;overflow:hidden;opacity:0;transition:opacity 1s ease;-webkit-mask-image:linear-gradient(to bottom,#000 30%,transparent);mask-image:linear-gradient(to bottom,#000 30%,transparent)}' +
      '#ab-winter-glow.on{opacity:1}' +
      '#ab-winter-glow i{position:absolute;display:block;border-radius:50%;filter:blur(46px);will-change:transform}' +
      '#ab-winter-glow .g1{left:-14%;top:-34%;width:74%;height:92%;background:radial-gradient(closest-side,rgba(206,212,220,.20),rgba(206,212,220,.06) 60%,transparent);animation:abWinterA 38s ease-in-out infinite alternate}' +
      '#ab-winter-glow .g2{right:-18%;top:-40%;width:70%;height:96%;background:radial-gradient(closest-side,rgba(190,208,222,.15),rgba(190,208,222,.05) 62%,transparent);animation:abWinterB 46s ease-in-out infinite alternate}' +
      '#ab-winter-glow .g3{left:22%;top:-52%;width:56%;height:80%;background:radial-gradient(closest-side,rgba(170,176,186,.14),transparent 70%);animation:abWinterC 54s ease-in-out infinite alternate}' +
      ':root[data-theme="light"] #ab-winter-glow .g1{background:radial-gradient(closest-side,rgba(120,128,140,.17),rgba(120,128,140,.05) 60%,transparent)}' +
      ':root[data-theme="light"] #ab-winter-glow .g2{background:radial-gradient(closest-side,rgba(150,166,180,.17),rgba(150,166,180,.05) 62%,transparent)}' +
      ':root[data-theme="light"] #ab-winter-glow .g3{background:radial-gradient(closest-side,rgba(140,146,156,.14),transparent 70%)}' +
      '@media (prefers-color-scheme:light){:root:not([data-theme="dark"]) #ab-winter-glow .g1{background:radial-gradient(closest-side,rgba(120,128,140,.17),rgba(120,128,140,.05) 60%,transparent)}:root:not([data-theme="dark"]) #ab-winter-glow .g2{background:radial-gradient(closest-side,rgba(150,166,180,.17),rgba(150,166,180,.05) 62%,transparent)}:root:not([data-theme="dark"]) #ab-winter-glow .g3{background:radial-gradient(closest-side,rgba(140,146,156,.14),transparent 70%)}}' +
      '@keyframes abWinterA{from{transform:translate3d(-4%,0,0) scale(1)}to{transform:translate3d(9%,7%,0) scale(1.12)}}' +
      '@keyframes abWinterB{from{transform:translate3d(5%,2%,0) scale(1.08)}to{transform:translate3d(-8%,9%,0) scale(.96)}}' +
      '@keyframes abWinterC{from{transform:translate3d(-7%,4%,0) scale(.94)}to{transform:translate3d(8%,-2%,0) scale(1.1)}}' +
      '@media (prefers-reduced-motion:reduce){#ab-winter-glow i{animation:none!important}}' +
      /* lvh keeps the backing store stable while mobile browser bars slide in and out */
      '#ab-winter-canvas{height:100vh;height:100lvh;z-index:2;opacity:0;transition:opacity .7s ease}' +
      '#ab-winter-canvas.on{opacity:1}' +
      '#ab-winter-toggle{position:fixed;left:max(12px,env(safe-area-inset-left,0px));bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:31;width:36px;height:36px;padding:0;display:grid;place-items:center;border-radius:50%;cursor:pointer;color:#d6dce4;background:rgba(30,26,30,.62);border:1px solid rgba(255,255,255,.18);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);box-shadow:0 4px 14px rgba(0,0,0,.28);opacity:.62;transition:opacity .2s,transform .35s cubic-bezier(.34,1.56,.64,1),background .2s;-webkit-tap-highlight-color:transparent;touch-action:manipulation}' +
      'html.tg-on #ab-winter-toggle{bottom:calc(98px + env(safe-area-inset-bottom,0px))}' +
      '#ab-winter-toggle:hover,#ab-winter-toggle:focus-visible{opacity:1}' +
      '#ab-winter-toggle:focus-visible{outline:2px solid rgba(236,240,245,.8);outline-offset:2px}' +
      '#ab-winter-toggle:active{transform:scale(.9)}' +
      '#ab-winter-toggle svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;display:block;transition:opacity .2s,transform .6s cubic-bezier(.2,.8,.2,1)}' +
      '#ab-winter-toggle[aria-pressed="true"] svg{transform:rotate(60deg)}' +
      '#ab-winter-toggle[aria-pressed="false"] svg{opacity:.45}' +
      '#ab-winter-toggle[aria-pressed="false"]::after{content:"";position:absolute;width:22px;height:1.6px;background:currentColor;border-radius:2px;transform:rotate(-45deg)}' +
      ':root[data-theme="light"] #ab-winter-toggle{color:#4a5059;background:rgba(246,244,246,.78);border-color:rgba(0,0,0,.14);box-shadow:0 4px 14px rgba(0,0,0,.12)}' +
      '@media (prefers-color-scheme:light){:root:not([data-theme="dark"]) #ab-winter-toggle{color:#4a5059;background:rgba(246,244,246,.78);border-color:rgba(0,0,0,.14);box-shadow:0 4px 14px rgba(0,0,0,.12)}}' +
      '@media print{#ab-winter-glow,#ab-winter-canvas,#ab-winter-toggle,.ab-winter-stamp{display:none!important}}';
    doc.head.appendChild(s);
  }

  function icon() {
    var ns = 'http://www.w3.org/2000/svg', svg = doc.createElementNS(ns, 'svg'), p = doc.createElementNS(ns, 'path');
    svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true');
    p.setAttribute('d', 'M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M9.5 4.6 12 7l2.5-2.4M9.5 19.4 12 17l2.5 2.4M3.6 10.6 7 11.2 6 14.4M20.4 13.4 17 12.8l1 3.2M20.4 10.6 17 11.2l1 3.2M3.6 13.4 7 12.8 6 9.6');
    svg.appendChild(p); return svg;
  }

  function build() {
    glow = doc.createElement('div'); glow.id = 'ab-winter-glow'; glow.setAttribute('aria-hidden', 'true');
    glow.innerHTML = '<i class="g1"></i><i class="g2"></i><i class="g3"></i>';
    canvas = doc.createElement('canvas'); canvas.id = 'ab-winter-canvas'; canvas.setAttribute('aria-hidden', 'true');
    ctx = canvas.getContext('2d');
    btn = doc.createElement('button'); btn.id = 'ab-winter-toggle'; btn.type = 'button'; btn.title = 'Winter background';
    btn.appendChild(icon());
    btn.addEventListener('click', function () { setEnabled(!enabled); });
    doc.body.appendChild(glow); doc.body.appendChild(canvas); doc.body.appendChild(btn);
  }

  /* ---------------- sprites ---------------- */
  var sprites = {};
  function sprite(size, paint) {
    var c = doc.createElement('canvas'); c.width = c.height = size;
    paint(c.getContext('2d'), size); return c;
  }
  function dot(rgb, a, hard) {
    return sprite(64, function (g, n) {
      var r = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
      if (hard) { // bokeh disc: hollow centre, brighter rim
        r.addColorStop(0, 'rgba(' + rgb + ',' + a * .5 + ')'); r.addColorStop(.72, 'rgba(' + rgb + ',' + a * .72 + ')');
        r.addColorStop(.9, 'rgba(' + rgb + ',' + a + ')'); r.addColorStop(1, 'rgba(' + rgb + ',0)');
      } else {
        r.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); r.addColorStop(.42, 'rgba(' + rgb + ',' + a * .55 + ')'); r.addColorStop(1, 'rgba(' + rgb + ',0)');
      }
      g.fillStyle = r; g.fillRect(0, 0, n, n);
    });
  }
  function crystal(rgb, a, rot) {
    return sprite(64, function (g, n) {
      g.translate(n / 2, n / 2); g.rotate(rot); g.strokeStyle = 'rgba(' + rgb + ',' + a + ')'; g.lineWidth = 2.2; g.lineCap = 'round';
      for (var i = 0; i < 3; i++) {
        g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(-n * .36, 0); g.lineTo(n * .36, 0);
        g.moveTo(n * .2, 0); g.lineTo(n * .27, -n * .08); g.moveTo(n * .2, 0); g.lineTo(n * .27, n * .08);
        g.moveTo(-n * .2, 0); g.lineTo(-n * .27, -n * .08); g.moveTo(-n * .2, 0); g.lineTo(-n * .27, n * .08); g.stroke();
      }
      var r = g.createRadialGradient(0, 0, 0, 0, 0, n * .16);
      r.addColorStop(0, 'rgba(' + rgb + ',' + a * .8 + ')'); r.addColorStop(1, 'rgba(' + rgb + ',0)');
      g.fillStyle = r; g.beginPath(); g.arc(0, 0, n * .16, 0, TAU); g.fill();
    });
  }
  function buildSprites() {
    var p = isDark ? PAL.dark : PAL.light;
    sprites = {
      dust: dot(p.dust, p.a.dust), flake: dot(p.flake, p.a.flake), bokeh: dot(p.flake, p.a.bokeh, true),
      halo: dot(p.halo, p.a.halo),
      crystals: [crystal(p.flake, p.a.flake, 0), crystal(p.flake, p.a.flake, .35), crystal(p.flake, p.a.flake, .7)]
    };
  }

  /* ---------------- simulation ---------------- */
  var W = 0, H = 0, dpr = 1, PAD = 70;
  var P = [];                 // particles, sorted far -> near, objects are recycled
  var quality = 1;            // adaptive 0.4 .. 1
  var wind = 0, windTarget = 0, pvx = 0, pvy = 0, px = -9999, py = -9999, lastPtr = 0;
  var scrollPending = 0, scrollSpeed = 0, bloom = 0;
  var rafId = 0, lastT = 0, simT = 0, emaDt = 16;

  function rnd(a, b) { return a + Math.random() * (b - a); }

  function reset(p, anywhere) {
    p.x = rnd(-PAD, W + PAD);
    p.y = anywhere ? rnd(-PAD, H + PAD) : rnd(-PAD * 1.4, -p.r * 2);
    return p;
  }
  function make(z) {
    var kind = z < .34 ? 0 : z < .8 ? 1 : 2;     // dust, flake, bokeh
    var p = {
      z: z, kind: kind, vx: 0, vy: 0, ph: rnd(0, TAU), fr: rnd(.3, .8),
      a: kind === 2 ? rnd(.5, 1) : rnd(.6, 1),
      tau: .35 + z * .9,                         // inertia: nearer = heavier, lazier response
      spark: kind === 1 && Math.random() < .09 ? rnd(0, 7) : -1, sr: rnd(.5, 1.1),
      cr: kind === 1 && z > .62 ? (Math.random() * 3) | 0 : -1, rot: 0
    };
    p.r = kind === 0 ? .5 + z * 2.4 : kind === 1 ? 1.3 + (z - .34) * 4.2 : 9 + (z - .8) * 70;
    p.fall = kind === 0 ? 9 + z * 22 : kind === 1 ? 18 + (z - .34) * 60 : 34 + (z - .8) * 150;
    p.vy = p.fall; p.x = 0; p.y = 0;
    return reset(p, true);
  }

  function targetCount() {
    var f = (isMobile ? .5 : 1) * quality, area = W * H;
    return {
      dust: Math.max(14, Math.min(Math.round(area / 5000 * f), 260)),
      flake: Math.max(10, Math.min(Math.round(area / 10500 * f), 170)),
      bokeh: Math.max(3, Math.min(Math.round(area / 110000 * f), 12))
    };
  }
  function sync(initial) {
    var t = targetCount(), have = [0, 0, 0], i;
    for (i = 0; i < P.length; i++) have[P[i].kind]++;
    var want = [t.dust, t.flake, t.bokeh], bounds = [[0, .34], [.34, .8], [.8, 1]];
    for (var k = 0; k < 3; k++) {
      while (have[k] < want[k]) { P.push(make(rnd(bounds[k][0], bounds[k][1]))); have[k]++; }
      for (i = P.length - 1; i >= 0 && have[k] > want[k]; i--) if (P[i].kind === k) { P.splice(i, 1); have[k]--; }
    }
    P.sort(function (a, b) { return a.z - b.z; });
  }

  var rsT = 0;
  function measure() {
    isMobile = !!(coarseQ && coarseQ.matches) || Math.min(window.innerWidth, window.innerHeight) < 700;
    var nW = window.innerWidth, nH = Math.round(canvas.getBoundingClientRect().height) || window.innerHeight;
    var nd = Math.min(window.devicePixelRatio || 1, 2);
    if (nW === W && Math.abs(nH - H) < 2 && nd === dpr) return;
    var sx = W ? nW / W : 1, sy = H ? nH / H : 1;
    W = nW; H = nH; dpr = nd;
    for (var i = 0; i < P.length; i++) { P[i].x *= sx; P[i].y *= sy; }   // keep the field, don't re-roll it
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    sync();
    if (enabled && !rafId) frame(0);                                      // repaint in the same task: no flash
  }
  function onResize() { clearTimeout(rsT); rsT = setTimeout(measure, 90); }

  /* flow: three drifting eddies (curl of a stream function => divergence-free swirl) */
  var E = [
    { kx: TAU / 520, ky: TAU / 760, w: .21, a: 20 },
    { kx: -TAU / 880, ky: TAU / 430, w: -.15, a: 15 },
    { kx: TAU / 1300, ky: -TAU / 960, w: .09, a: 11 }
  ];

  function frame(dt) {
    var pal = isDark ? PAL.dark : PAL.light, i, p;
    if (!reduced) simT += dt;
    var t = simT;

    // pointer wind with idle decay, plus slow global gusts
    var idle = (performance.now() - lastPtr) / 1000;
    var calm = idle > 1.5 ? Math.max(0, 1 - (idle - 1.5) / 2) : 1;
    var gust = Math.sin(t * .13) * Math.sin(t * .071 + 1.3) * .22;
    var wt = reduced ? 0 : windTarget * calm + gust;
    wind += (wt - wind) * (1 - Math.exp(-dt / .9));
    pvx *= Math.exp(-dt / .25); pvy *= Math.exp(-dt / .25);

    // scroll: eased consumption keeps parallax free of jumps
    var take = scrollPending * (1 - Math.exp(-dt / .14));
    scrollPending -= take;
    var sp = dt > 0 ? Math.abs(take) / dt : 0;
    scrollSpeed += (sp - scrollSpeed) * (1 - Math.exp(-dt / .25));
    bloom += (Math.min(1, scrollSpeed / 1400) - bloom) * (1 - Math.exp(-dt / .5));

    ctx.clearRect(0, 0, W, H);

    // cold bloom at the top that swells a little while the page moves
    var ba = (isDark ? .05 : .035) + bloom * (isDark ? .07 : .045);
    var gr = ctx.createRadialGradient(W * .5, -H * .08, 0, W * .5, -H * .08, Math.max(W, H) * .62);
    gr.addColorStop(0, 'rgba(' + pal.halo + ',' + ba + ')'); gr.addColorStop(1, 'rgba(' + pal.halo + ',0)');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H * .75);

    var additive = isDark;
    for (i = 0; i < P.length; i++) {
      p = P[i];
      if (dt) {
        var tx = wind * (14 + p.z * 62), ty = p.fall;
        for (var k = 0; k < 3; k++) {
          var e = E[k], c = Math.cos(e.kx * p.x + e.ky * p.y + e.w * t + k * 1.7);
          tx += e.a * e.ky * c * (.35 + p.z); ty -= e.a * e.kx * c * (.35 + p.z) * .6;
        }
        tx += Math.sin(t * p.fr + p.ph) * (4 + p.z * 12);                      // personal flutter
        var dx = p.x - px, dy = p.y - py, d2 = dx * dx + dy * dy;               // pointer wake
        if (d2 < 24000) { var f = (1 - d2 / 24000) * (.25 + p.z * .75); tx += pvx * f * .35; ty += pvy * f * .25; }
        var a = 1 - Math.exp(-dt / p.tau);
        p.vx += (tx - p.vx) * a; p.vy += (ty - p.vy) * a;
        p.x += p.vx * dt; p.y += p.vy * dt - take * (.04 + p.z * .34);
        if (p.cr >= 0) p.rot += p.vx * dt * .01;
        if (p.spark >= 0) p.spark += dt * p.sr;
        if (p.y > H + PAD) { p.y -= H + PAD * 2.2; p.x = rnd(-PAD, W + PAD); }
        else if (p.y < -PAD * 1.6) p.y += H + PAD * 2.6;
        if (p.x < -PAD) p.x += W + PAD * 2; else if (p.x > W + PAD) p.x -= W + PAD * 2;
      }
      var d = p.r * 2;
      if (p.kind === 2) {
        // near bokeh: soft halo first, disc second
        ctx.globalCompositeOperation = additive ? 'lighter' : 'source-over';
        ctx.globalAlpha = p.a * .8; ctx.drawImage(sprites.halo, p.x - p.r * 1.9, p.y - p.r * 1.9, d * 1.9, d * 1.9);
        ctx.globalAlpha = p.a; ctx.drawImage(sprites.bokeh, p.x - p.r, p.y - p.r, d, d);
      } else if (p.kind === 1) {
        ctx.globalCompositeOperation = additive ? 'lighter' : 'source-over';
        ctx.globalAlpha = p.a;
        if (p.cr >= 0 && p.r > 2.6) { ctx.drawImage(sprites.crystals[p.cr], p.x - p.r * 1.6, p.y - p.r * 1.6, p.r * 3.2, p.r * 3.2); }
        else ctx.drawImage(sprites.flake, p.x - p.r, p.y - p.r, d, d);
        if (p.z > .55) { ctx.globalAlpha = p.a * .5; ctx.drawImage(sprites.halo, p.x - p.r * 2.2, p.y - p.r * 2.2, p.r * 4.4, p.r * 4.4); }
        if (p.spark >= 0) {
          var s = p.spark % 7;
          if (s < .6) {
            var q = Math.sin(s / .6 * Math.PI), len = p.r * (3 + q * 5);
            ctx.globalAlpha = q * (isDark ? .8 : .5); ctx.strokeStyle = 'rgba(' + pal.spark + ',1)'; ctx.lineWidth = .7;
            ctx.beginPath(); ctx.moveTo(p.x - len, p.y); ctx.lineTo(p.x + len, p.y); ctx.moveTo(p.x, p.y - len); ctx.lineTo(p.x, p.y + len); ctx.stroke();
          }
        }
      } else {
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = p.a; ctx.drawImage(sprites.dust, p.x - p.r, p.y - p.r, d, d);
      }
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }

  var slowStreak = 0, fastStreak = 0, lastAdapt = 0;
  function loop(ts) {
    rafId = requestAnimationFrame(loop);
    var raw = ts - lastT; lastT = ts;
    if (raw <= 0 || raw > 250) raw = 16.7;                                   // tab resume / hiccup: don't teleport
    var dt = Math.min(.05, raw / 1000);
    emaDt += (raw - emaDt) * .06;
    frame(dt);
    // adaptive quality: shed particles if we are persistently slow, win them back when comfortable
    if (ts - lastAdapt > 1500) {
      lastAdapt = ts;
      if (emaDt > 22) { slowStreak++; fastStreak = 0; } else if (emaDt < 17.5) { fastStreak++; slowStreak = 0; } else { slowStreak = fastStreak = 0; }
      if (slowStreak >= 2 && quality > .4) { quality = Math.max(.4, quality - .2); sync(); slowStreak = 0; }
      else if (fastStreak >= 6 && quality < 1) { quality = Math.min(1, quality + .1); sync(); fastStreak = 0; }
    }
  }

  function shouldRun() { return enabled && !reduced && !doc.hidden; }
  function start() { if (rafId || !shouldRun()) return; lastT = performance.now(); rafId = requestAnimationFrame(loop); }
  function stop() { if (rafId) { cancelAnimationFrame(rafId); rafId = 0; } }

  /* ---------------- state ---------------- */
  function applyState() {
    glow.classList.toggle('on', enabled); canvas.classList.toggle('on', enabled);
    root.classList.toggle('ab-winter-on', enabled);
    btn.setAttribute('aria-pressed', enabled ? 'true' : 'false');
    btn.setAttribute('aria-label', enabled ? 'Turn winter background off' : 'Turn winter background on');
    if (enabled) { if (reduced) frame(0); else start(); }
    else { stop(); setTimeout(function () { if (!enabled) ctx.clearRect(0, 0, W, H); }, 720); }
  }
  function setEnabled(on) { enabled = !!on; lsSet(STORE_KEY, enabled ? 'on' : 'off'); applyState(); }

  function refreshTheme() {
    var d = detectDark(); if (d === isDark && sprites.flake) return;
    isDark = d; buildSprites(); if (enabled && !rafId) frame(0);
  }

  /* ---------------- input ---------------- */
  function onPointer(e) {
    if (!enabled || reduced) return;
    var now = performance.now(), dtp = Math.max(8, now - lastPtr);
    if (px > -9000) {
      pvx += ((e.clientX - px) / dtp * 1000 - pvx) * .35; pvy += ((e.clientY - py) / dtp * 1000 - pvy) * .35;
      pvx = Math.max(-900, Math.min(900, pvx)); pvy = Math.max(-900, Math.min(900, pvy));
    }
    px = e.clientX; py = e.clientY; lastPtr = now;
    windTarget = Math.max(-1, Math.min(1, (e.clientX / (W || 1)) * 2 - 1)) * .75 + Math.max(-.5, Math.min(.5, pvx / 1800));
  }
  function onLeave() { windTarget = 0; px = py = -9999; }

  // page scroll and any inner scroller (chat list, sheets). scroll doesn't bubble, so capture it.
  var tops = (typeof WeakMap === 'function') ? new WeakMap() : null;
  function onScroll(e) {
    if (!enabled || reduced) return;
    var t = e.target, y;
    if (t === doc || t === root || t === doc.body || t === window) { y = window.pageYOffset; t = doc; }
    else if (t && t.scrollTop !== undefined) y = t.scrollTop; else return;
    if (tops) { var prev = tops.get(t); tops.set(t, y); if (prev === undefined) return;
      scrollPending = Math.max(-900, Math.min(900, scrollPending + (y - prev))); }
  }

  /* ---------------- archive stamp ---------------- */
  var STAMP_ROUTES = { chronicleHome: 1, tgblogs: 1, home: 1 };
  function stampInfo(now) {
    var y = now.getFullYear(), m = now.getMonth(), d = now.getDate();
    if (m === 11 && d >= 1) {
      var ny = new Date(y + 1, 0, 1), ms = ny - now, days = Math.ceil(ms / 864e5);
      if (ms <= 864e5) { var h = Math.max(0, Math.floor(ms / 36e5)); return { vol: y, big: String(h), unit: h === 1 ? 'hour' : 'hours', line: 'until this volume is sealed' }; }
      return { vol: y, big: String(days), unit: days === 1 ? 'day' : 'days', line: 'until this volume is sealed' };
    }
    if (m === 0 && d <= 7) return { vol: y, big: String(y), unit: '', line: 'volume ' + y + ' is open. First entry is yours.' };
    return null;
  }
  function todayKey(n) { return n.getFullYear() + '-' + (n.getMonth() + 1) + '-' + n.getDate(); }

  function ensureStamp() {
    var ct = doc.getElementById('ct'); if (!ct) return;
    var route = window.R && window.R.p, existing = ct.querySelector('.ab-winter-stamp');
    var now = new Date(), info = stampInfo(now);
    var ok = info && STAMP_ROUTES[route] && lsGet(STAMP_KEY) !== todayKey(now);
    if (!ok) { if (existing) existing.remove(); return; }
    if (existing) return;
    var el = doc.createElement('aside');
    el.className = 'ab-winter-stamp'; el.setAttribute('role', 'note');
    el.innerHTML = '<span class="ab-ws-seal" aria-hidden="true"><b>' + info.big + '</b>' + (info.unit ? '<em>' + info.unit + '</em>' : '') + '</span>' +
      '<span class="ab-ws-text"><span class="ab-ws-vol">Archive, volume ' + info.vol + '</span><span class="ab-ws-line">' + info.line + '</span></span>' +
      '<button type="button" class="ab-ws-x" aria-label="Hide until tomorrow">×</button>';
    el.setAttribute('aria-label', info.big + (info.unit ? ' ' + info.unit + ' ' : ' ') + info.line);
    el.querySelector('.ab-ws-x').addEventListener('click', function () { lsSet(STAMP_KEY, todayKey(new Date())); el.classList.add('out'); setTimeout(function () { el.remove(); }, 260); });
    ct.insertBefore(el, ct.firstChild);
  }
  var stampT = 0;
  function scheduleStamp() { clearTimeout(stampT); stampT = setTimeout(ensureStamp, 60); }

  /* ---------------- init ---------------- */
  function init() {
    if (!doc.body) return;
    injectStyle(); build(); isDark = detectDark(); buildSprites(); measure(); applyState();

    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('orientationchange', onResize, { passive: true });
    window.addEventListener('pointermove', onPointer, { passive: true });
    doc.addEventListener('pointerleave', onLeave, { passive: true });
    window.addEventListener('blur', onLeave);
    doc.addEventListener('scroll', onScroll, { passive: true, capture: true });
    doc.addEventListener('visibilitychange', function () { if (doc.hidden) stop(); else start(); });
    listen(motionQ, function () { reduced = !!motionQ.matches; if (reduced) { stop(); wind = windTarget = 0; scrollPending = 0; } applyState(); });
    listen(darkQ, refreshTheme); listen(coarseQ, onResize);
    if (window.MutationObserver) {
      new MutationObserver(refreshTheme).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
      var ct = doc.getElementById('ct');
      if (ct) new MutationObserver(function (m) {
        for (var i = 0; i < m.length; i++) { var n = m[i].addedNodes; for (var j = 0; j < n.length; j++) if (!(n[j].classList && n[j].classList.contains('ab-winter-stamp'))) { scheduleStamp(); return; } }
      }).observe(ct, { childList: true });
    }
    ensureStamp();
    setInterval(function () { var s = doc.querySelector('.ab-winter-stamp'); if (s && !doc.hidden) { s.remove(); ensureStamp(); } }, 60000);

    window.AppleBookWinter = {
      enable: function () { setEnabled(true); }, disable: function () { setEnabled(false); },
      toggle: function () { setEnabled(!enabled); }, isEnabled: function () { return enabled; }
    };
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init); else init();
})();
