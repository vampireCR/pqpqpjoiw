/* Apple Book — theme-aware visual system. Keeps profile layouts in control of their own palette. */
(function () {
  'use strict';
  const root = document.documentElement;
  const $ = (selector, scope = document) => scope.querySelector(selector);
  const clean = value => String(value || '').trim();
  const validColor = value => {
    const v = clean(value);
    if (!v || /url\s*\(|var\s*\(|expression|javascript/i.test(v)) return '';
    const probe = document.createElement('span');
    probe.style.color = '';
    probe.style.color = v;
    return probe.style.color ? v : '';
  };
  const pickColor = (styles, names) => {
    for (const name of names) {
      const value = validColor(styles.getPropertyValue(name));
      if (value) return value;
    }
    return '';
  };
  const validBackground = value => {
    const v = clean(value).replace(/!important\s*$/i, '');
    if (!v || /url\s*\(|var\s*\(|expression|javascript:|@import/i.test(v)) return '';
    const probe = document.createElement('span');
    probe.style.background = '';
    probe.style.background = v;
    return probe.style.background ? v : '';
  };
  const layoutBackground = (source, kind) => {
    if (!source) return '';
    const blocks = source.matchAll(/([^{}]+)\{([^{}]*)\}/g);
    for (const block of blocks) {
      const selector = block[1].trim();
      const matches = kind === 'surface'
        ? /(^|[,\s>])(?:html|body)(?=$|[,\s.#:[>])/i.test(selector)
        : /(^|[,\s>])(?:\.c|\.profile-info|\.lay-main)(?=$|[,\s.#:[>])/i.test(selector);
      if (!matches) continue;
      const declaration = block[2].match(/(?:^|;)\s*background(?:-color)?\s*:\s*([^;]+)/i);
      const value = validBackground(declaration && declaration[1]);
      if (value) return value;
    }
    return '';
  };
  const isGreenColor = value => {
    const probe = document.createElement('span');
    probe.style.color = '';
    probe.style.color = clean(value);
    if (!probe.style.color) return false;
    probe.style.position = 'absolute';
    probe.style.visibility = 'hidden';
    root.appendChild(probe);
    const computedColor = getComputedStyle(probe).color;
    probe.remove();
    const rgb = computedColor.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i);
    if (!rgb) return false;
    const channels = rgb.slice(1, 4).map(n => Number(n) / 255);
    const max = Math.max(...channels), min = Math.min(...channels), delta = max - min;
    if (delta === 0 || max === 0) return false;
    let hue = 0;
    if (max === channels[1]) hue = 60 * ((channels[2] - channels[0]) / delta + 2);
    else if (max === channels[2]) hue = 60 * ((channels[0] - channels[1]) / delta + 4);
    else hue = 60 * (((channels[1] - channels[2]) / delta) % 6);
    if (hue < 0) hue += 360;
    return hue >= 75 && hue <= 165 && delta / max > .28;
  };
  const css = document.createElement('style');
  css.id = 'applebook-theme-system';
  css.textContent = `
    :root {
      --bl:#8f2947; --bl2:#702039; --ab-accent:#8f2947; --ab-accent-2:#702039;
      --abx-ice:#a94b65; --abx-ice-deep:#702039;
      --tga:#a94b65; --tgb:#100d12; --tgc:#1d1720; --tgc2:#281e29;
      --tgt:#f4edf0; --tgm:#b5a5ad; --ab-theme-glow:rgba(143,41,71,.22);
      accent-color:#8f2947;
    }
    body { background:radial-gradient(ellipse at 50% -20%,rgba(143,41,71,.10),transparent 48%),var(--bg); }
    a,h2,.abx-section-title,.abx-chronicle-page h1 { color:var(--ab-accent)!important; }
    #hd { background:linear-gradient(120deg,#321923,#1b151b 72%,#261720)!important; }
    #lg .i { display:none!important; }
    .b,.tb a.on,.n2,.tg.b,.abx-chronicle .abx-action,.abx-action {
      background:linear-gradient(135deg,var(--ab-accent),var(--ab-accent-2))!important;
      border-color:var(--ab-accent-2)!important;color:#fff!important;
    }
    .b:hover,.abx-action:hover { filter:brightness(1.08); }
    html.tg-on .tghi,html.tg-on .tgletter,html.tg-on .tgdc::after { color:var(--ab-accent)!important; }
    html.tg-on .tgsearch:focus-within { border-color:color-mix(in srgb,var(--ab-accent) 65%,transparent)!important;box-shadow:0 0 0 3px color-mix(in srgb,var(--ab-accent) 14%,transparent)!important; }
    html.tg-on .chip.on { color:#fff!important;border-color:var(--ab-accent)!important;background:linear-gradient(135deg,color-mix(in srgb,var(--ab-accent) 34%,transparent),color-mix(in srgb,var(--ab-accent-2) 25%,transparent))!important;box-shadow:0 5px 16px var(--ab-theme-glow)!important; }
    html.tg-on .tgdc,html.tg-on .tgrow { border-color:color-mix(in srgb,var(--ab-accent) 18%,var(--ln))!important; }
    html.tg-on .tgdc:hover,html.tg-on .tgrow:hover,html.tg-on .tgrow.unr { border-color:color-mix(in srgb,var(--ab-accent) 48%,transparent)!important;background:color-mix(in srgb,var(--ab-accent) 10%,var(--tgc))!important; }
    html.tg-on .tgdc .tgdc-status { color:color-mix(in srgb,var(--ab-accent) 75%,white)!important; }
    html.tg-on .tgun,html.tg-on .tgdown { background:var(--ab-accent)!important;color:#fff!important; }
    html.tg-on .tgempty .big { color:var(--ab-accent)!important;background:color-mix(in srgb,var(--ab-accent) 13%,transparent)!important; }
    .b.g { background:var(--sd)!important;color:var(--tx)!important;border-color:var(--ln)!important; }
    input[type=range],input[type=checkbox],input[type=radio],progress { accent-color:var(--ab-accent); }
    button:focus-visible,a:focus-visible,input:focus-visible,textarea:focus-visible,select:focus-visible { outline-color:var(--ab-accent)!important; }
    .bm.me,.abx-bubble.mine,.ab-chat-send,.abx-chronicle .abx-action {
      background:linear-gradient(140deg,var(--ab-accent),var(--ab-accent-2))!important;
      border-color:color-mix(in srgb,var(--ab-accent) 48%,transparent)!important;
    }
    .ab-chat-send { color:#fff!important;box-shadow:0 5px 15px var(--ab-theme-glow)!important; }
    .ab-chat-icon:hover,.ab-sticker:hover,.abx-inline-actions button:hover { background:color-mix(in srgb,var(--ab-accent) 12%,var(--cd))!important;border-color:var(--ab-accent)!important; }
    .abx-ticks.read,.ab-ticks.read,.abx-message-status.is-read { color:var(--ab-accent)!important;filter:none!important; }
    .abx-chronicle .abx-record::after { background:radial-gradient(circle,#f1dbe2 0 3px,#9c3e5c 4px 14px,#4a1a2b 15px)!important; }
    .abx-chronicle .abx-bulletin h3 { color:var(--ab-accent)!important; }
    .abx-chronicle .abx-wall-post,.abx-chronicle .abx-bulletin { box-shadow:0 9px 26px rgba(0,0,0,.08); }
    .abx-mood-control { display:block;margin:16px 0 6px;color:#c7aeb9;font-size:9px;font-weight:850;letter-spacing:.16em;text-transform:uppercase; }
    .abx-mood-select { width:auto;min-width:190px;max-width:100%;margin:0;padding:9px 34px 9px 12px;border:1px solid rgba(207,158,178,.2);border-radius:999px;background:rgba(14,10,14,.48);color:#f4e8ed;font:600 12px system-ui; }
    .abx-mood-select:focus-visible { outline:2px solid var(--ab-accent);outline-offset:3px; }
    /* Premium edit profile sheet */
    .tgp { background:radial-gradient(ellipse at 100% 0,rgba(143,41,71,.14),transparent 42%),#100d12!important; }
    .tgp-top { background:rgba(28,19,26,.94)!important;border-bottom:1px solid rgba(218,171,188,.12)!important; }
    .tgp-back { border-color:rgba(218,171,188,.18)!important;background:rgba(143,41,71,.14)!important; }
    .tgfield:focus-within { border-color:rgba(194,105,139,.58)!important;box-shadow:0 0 0 3px rgba(143,41,71,.13)!important; }
    .tgchange { color:#e0a0b5!important; }
    .tgp-title { letter-spacing:-.025em!important;font-weight:800!important; }
    .tgp-body { padding:20px clamp(16px,4vw,30px) 36px!important; }
    #tge-av { display:grid;place-items:center;margin:8px auto 12px; }
    #tge-av .tgava { box-shadow:0 0 0 7px rgba(143,41,71,.12),0 12px 30px rgba(0,0,0,.28); }
    #tge-ph { border:1px solid rgba(194,118,145,.35)!important;background:rgba(143,41,71,.14)!important;color:#f2dce4!important;border-radius:999px!important;padding:9px 16px!important; }
    .tgp-body .tgfield { border:1px solid rgba(205,171,185,.13)!important;border-radius:15px!important;background:linear-gradient(145deg,rgba(255,255,255,.045),rgba(255,255,255,.018))!important;padding:5px 12px!important; }
    .tgp-body .tgfield input,.tgp-body .tgfield textarea { background:transparent!important;color:#f4edf0!important;border:0!important;box-shadow:none!important; }
    .tgp-body .tgfield input::placeholder,.tgp-body .tgfield textarea::placeholder { color:#8f7e87!important; }
    .tgp-body .tgcap { color:#b99eaa!important;letter-spacing:.13em!important;font-size:9px!important; }
    .tgp-body .tgdr { border-bottom:1px solid rgba(205,171,185,.1)!important; }
    .tgp-body .tgdr .ic,.tgp-body .tgdr .tgat { color:#c77a94!important; }
    .tgp-body .tgbtn:not(.red) { background:linear-gradient(135deg,#8f2947,#642037)!important;color:#fff!important;border:1px solid rgba(221,157,178,.22)!important; }
    .tgp-body .tgbtn.red { background:rgba(145,45,58,.15)!important;border:1px solid rgba(220,98,108,.28)!important; }
    .abx-myprofile { color:#f2e9ed!important; }
    .abx-myprofile-hero { background:radial-gradient(circle at 90% 0,rgba(143,41,71,.23),transparent 42%),linear-gradient(145deg,#30202a,#171219 68%)!important;border-color:rgba(203,150,171,.18)!important; }
    .abx-myprofile-hero::after { border-color:rgba(198,112,145,.18)!important;box-shadow:0 0 0 22px rgba(143,41,71,.045),0 0 0 46px rgba(143,41,71,.025)!important; }
    .abx-myprofile-kicker { color:#d58da5!important; }
    .abx-myprofile-name { color:#fff1f5!important; }
    .abx-myprofile-handle,.abx-myprofile-foot { color:#b7a3ad!important; }
    .abx-myprofile-mood { border-color:rgba(198,112,145,.25)!important;background:rgba(143,41,71,.12)!important;color:#f0d9e2!important; }
    .abx-myprofile-stat { border-color:rgba(203,150,171,.15)!important;background:linear-gradient(145deg,#2a1c26,#1a141b)!important; }
    .abx-myprofile-stat b { color:#fff0f4!important; }
    .abx-myprofile-stat span { color:#b59eaa!important; }
    .abx-myprofile-bio { border-color:rgba(203,150,171,.15)!important;background:#211720!important;color:#e4d4dc!important; }
    .abx-myprofile-actions button { border-color:rgba(203,150,171,.18)!important;background:#281c25!important;color:#f3e8ed!important; }
    .abx-myprofile-actions button.primary { border-color:rgba(211,132,158,.34)!important;background:linear-gradient(135deg,#8f2947,#642037)!important; }
    /* Login and registration: warm, editorial, no icon badge or tech-blue accents. */
    .ab-auth { color:#f5edf0!important;background:radial-gradient(ellipse at 18% 18%,rgba(143,41,71,.25),transparent 42%),radial-gradient(ellipse at 85% 85%,rgba(104,48,67,.17),transparent 42%),linear-gradient(145deg,#100c11,#21151d 55%,#100d12)!important; }
    .ab-auth::before { opacity:.18!important;background-image:linear-gradient(rgba(226,190,204,.07) 1px,transparent 1px),linear-gradient(90deg,rgba(226,190,204,.07) 1px,transparent 1px)!important; }
    .ab-auth-orbit { border-color:rgba(193,106,137,.16)!important;box-shadow:0 0 0 35px rgba(143,41,71,.025),0 0 0 72px rgba(143,41,71,.018)!important; }
    .ab-auth-brand { color:#f7eaf0!important;letter-spacing:.2em!important; }
    .ab-auth-mark,.ab-auth-brand small { display:none!important; }
    .ab-auth-copy { margin-top:clamp(42px,7vw,72px)!important; }
    .ab-auth-kicker,.ab-auth-aside>span { color:#d28aa2!important; }
    .ab-auth-copy h1 { color:#fff5f8!important;letter-spacing:-.06em!important; }
    .ab-auth-copy p,.ab-auth-aside p { color:#bbaab2!important; }
    .ab-auth-form label { color:#d4c0c9!important; }
    .ab-auth-form input,.ab-auth-form select { background:rgba(15,10,15,.64)!important;border-color:rgba(207,158,178,.2)!important;color:#fff3f7!important; }
    .ab-auth-form input:focus,.ab-auth-form select:focus { border-color:rgba(196,103,137,.72)!important;box-shadow:0 0 0 3px rgba(143,41,71,.16)!important; }
    .ab-auth-primary { background:linear-gradient(120deg,#96304f,#622038)!important;border-color:rgba(221,157,178,.35)!important;box-shadow:0 10px 28px rgba(94,26,50,.3)!important; }
    .ab-auth-switch button,.ab-auth-legal a,.ab-auth-consent a { color:#e1a4b8!important; }
    .ab-auth-consent input { accent-color:#96304f!important; }
    .ab-auth-aside { border-left-color:rgba(207,158,178,.13)!important;background:radial-gradient(circle at 60% 25%,rgba(143,41,71,.18),transparent 40%),linear-gradient(160deg,rgba(47,27,38,.5),rgba(13,10,14,.25))!important; }
    .ab-auth-aside-line { background:linear-gradient(90deg,#c46b89,transparent)!important; }
    /* Glass navigation: no cyan flash or permanent blue glow. */
    html.tg-on .tg-bar { background:linear-gradient(145deg,rgba(49,29,39,.88),rgba(17,12,17,.91))!important;border-color:rgba(224,184,199,.2)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.16),0 18px 48px rgba(0,0,0,.46)!important; }
    html.tg-on .tg-thumb { background:linear-gradient(155deg,rgba(191,91,125,.27),rgba(107,39,65,.24))!important;border-color:rgba(211,132,158,.32)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.16),0 5px 16px rgba(92,26,51,.18)!important; }
    html.tg-on .tg-tab.on .tgi { filter:drop-shadow(0 0 5px rgba(195,111,142,.26))!important; }
    html.tg-on .tg-tab.on { color:#fff1f5!important; }
    html.tg-on .tg-badge { box-shadow:0 0 0 2px #24151e!important; }
    /* Bulletin pages inherit the active profile layout palette; never force burgundy over a layout. */
    #chronicle-bulletin-page,#chronicle-home-page {
      --ab-accent:var(--ab-layout-accent,var(--bl));
      --ab-accent-2:var(--ab-layout-accent-2,var(--bl2));
      background:var(--ab-layout-surface,var(--bg));
    }
    #chronicle-bulletin-page .abx-card.c,#chronicle-bulletin-page .abx-bulletin {
      background:var(--ab-layout-card,var(--cd))!important;
      border-color:var(--ln)!important;
    }
    #chronicle-bulletin-page .abx-action { background:linear-gradient(135deg,var(--ab-accent),var(--ab-accent-2))!important;border-color:var(--ab-accent-2)!important; }
    @media(max-width:700px){.ab-auth{display:block!important;min-height:100svh}.ab-auth-panel{padding:34px 23px 40px!important}.ab-auth-aside{display:none!important}.tgp-body{padding-bottom:calc(32px + env(safe-area-inset-bottom))!important}}
    @media(prefers-reduced-motion:reduce){.tg-bar,.tg-thumb,.ab-auth *,.tgp *{transition-duration:.01ms!important;animation-duration:.01ms!important}}
  `;

  document.head.appendChild(css);

  /*
   * Accent-token normalization:
   * - The application shell defaults to burgundy.
   * - A profile layout may provide its own accent (Matrix green, paper brown,
   *   and other named theme palettes; those colors are scoped to the selected layout.
   * - Components consume the normalized token instead of shipping their own
   *   unrelated blue/cyan defaults.
   */
  const tokenStyle = document.createElement('style');
  tokenStyle.id = 'applebook-theme-token-overrides';
  tokenStyle.textContent = `
    :root {
      --ab-brand:#8f2947;
      --ab-brand-deep:#702039;
      --ab-accent:var(--ab-layout-accent,var(--ab-brand));
      --ab-accent-2:var(--ab-layout-accent-2,var(--ab-brand-deep));
      --tga:var(--ab-accent);
      --ab-theme-glow:color-mix(in srgb,var(--ab-accent) 22%,transparent);
    }
    html.tg-on .tgbtn:not(.red),
    html.tg-on .tga-go,
    html.tg-on .tg-chat .bm.me,
    html.tg-on .tg-chat #ab-chat-composer .ab-chat-send,
    html.tg-on .ab-chat-send,
    html.tg-on .abx-page .b:not(.g),
    html.tg-on .abx-community-icon,
    html.tg-on .abx-bubble.mine,
    html.tg-on .abx-myprofile-actions button.primary,
    html.tg-on .abx-gif-actions button.primary,
    html.tg-on .tgsv-comp #sv-go,
    html.tg-on .tgprompt .pw {
      background:linear-gradient(135deg,var(--ab-accent),var(--ab-accent-2))!important;
      border-color:color-mix(in srgb,var(--ab-accent) 62%,transparent)!important;
      color:#fff!important;
      box-shadow:0 7px 20px var(--ab-theme-glow)!important;
    }
    html.tg-on .tgsb,
    html.tg-on .tgsaved,
    html.tg-on .tgat,
    html.tg-on .tgsv-empty .big,
    html.tg-on .tgl-ic {
      background:linear-gradient(145deg,var(--ab-accent),var(--ab-accent-2))!important;
      color:#fff!important;
    }
    html.tg-on .tgchange,
    html.tg-on .tgdr .ic,
    html.tg-on .tgl-x,
    html.tg-on .tgp-title,
    html.tg-on .abx-section-title,
    html.tg-on .abx-chronicle-page h1 {
      color:var(--ab-accent)!important;
    }
    html.tg-on .tgsw input:checked+i {
      background:linear-gradient(135deg,var(--ab-accent),var(--ab-accent-2))!important;
    }
    html.tg-on .tgsl input[type=range] {
      background:linear-gradient(90deg,var(--ab-accent) var(--p,50%),var(--tgc2) var(--p,50%))!important;
    }
    html.tg-on .tg-chat .bm.me,
    html.tg-on #mb .bm.me,
    html.tg-on .abx-bubble.mine {
      background:linear-gradient(145deg,var(--ab-accent),var(--ab-accent-2))!important;
    }
    html.tg-on .ab-ticks.read,
    html.tg-on .abx-ticks.read,
    html.tg-on .abx-message-status.is-read {
      color:var(--ab-accent)!important;
      filter:none!important;
    }
    html.tg-on .tg-bar {
      background:linear-gradient(145deg,color-mix(in srgb,var(--ab-accent) 9%,#21171e),#100c11)!important;
      border-color:color-mix(in srgb,var(--ab-accent) 28%,transparent)!important;
      box-shadow:inset 0 1px 0 rgba(255,255,255,.14),0 16px 42px rgba(0,0,0,.4)!important;
    }
    html.tg-on .tg-thumb {
      background:linear-gradient(155deg,color-mix(in srgb,var(--ab-accent) 30%,transparent),color-mix(in srgb,var(--ab-accent-2) 26%,transparent))!important;
      border-color:color-mix(in srgb,var(--ab-accent) 45%,transparent)!important;
      box-shadow:inset 0 1px 0 rgba(255,255,255,.16),0 5px 16px var(--ab-theme-glow)!important;
    }
    html.tg-on .tg-tab.on .tgi { filter:drop-shadow(0 0 5px var(--ab-theme-glow))!important; }
    html.tg-on .tg-tab.on { color:#fff1f5!important; }
    .ab-auth { color:#f5edf0!important; }
    .ab-auth::before { opacity:.17!important; }
    .ab-auth-mark { display:none!important; }
    .ab-auth-form input:focus,.ab-auth-form select:focus {
      border-color:color-mix(in srgb,var(--ab-accent) 72%,transparent)!important;
      box-shadow:0 0 0 3px var(--ab-theme-glow)!important;
    }
    .ab-auth-primary,.ab-auth-switch button,.ab-auth-legal a,.ab-auth-consent a {
      border-color:color-mix(in srgb,var(--ab-accent) 55%,transparent)!important;
    }
    .ab-auth-primary {
      background:linear-gradient(120deg,var(--ab-accent),var(--ab-accent-2))!important;
      box-shadow:0 10px 28px var(--ab-theme-glow)!important;
    }
    .ab-auth-switch button,.ab-auth-legal a,.ab-auth-consent a { color:color-mix(in srgb,var(--ab-accent) 68%,white)!important; }
    .ab-auth-consent input { accent-color:var(--ab-accent)!important; }
    .abx-chronicle .abx-action,
    #chronicle-bulletin-page .abx-action {
      background:linear-gradient(135deg,var(--ab-accent),var(--ab-accent-2))!important;
      border-color:var(--ab-accent-2)!important;
    }
    html.tg-on .tgp {
      background:radial-gradient(ellipse at 100% 0,color-mix(in srgb,var(--ab-accent) 17%,transparent),transparent 44%),#100d12!important;
    }
    html.tg-on .tgp-top { border-bottom-color:color-mix(in srgb,var(--ab-accent) 22%,transparent)!important; }
    html.tg-on .tgp-back,
    html.tg-on #tge-ph {
      border-color:color-mix(in srgb,var(--ab-accent) 42%,transparent)!important;
      background:color-mix(in srgb,var(--ab-accent) 15%,transparent)!important;
    }
    html.tg-on .tgfield:focus-within {
      border-color:color-mix(in srgb,var(--ab-accent) 72%,transparent)!important;
      box-shadow:0 0 0 3px var(--ab-theme-glow)!important;
    }
    html.tg-on .tgp-body .tgdr .ic,
    html.tg-on .tgp-body .tgdr .tgat,
    html.tg-on .tgchange { color:var(--ab-accent)!important; }
    html.tg-on .tgp-body .tgbtn:not(.red) {
      background:linear-gradient(135deg,var(--ab-accent),var(--ab-accent-2))!important;
      border-color:color-mix(in srgb,var(--ab-accent) 55%,transparent)!important;
    }
    html.tg-on #tge-av .tgava {
      box-shadow:0 0 0 7px var(--ab-theme-glow),0 12px 30px rgba(0,0,0,.28)!important;
    }
    html.tg-on .abx-myprofile-hero {
      background:radial-gradient(circle at 90% 0,color-mix(in srgb,var(--ab-accent) 26%,transparent),transparent 44%),linear-gradient(145deg,color-mix(in srgb,var(--ab-accent) 20%,#30202a),#171219 68%)!important;
      border-color:color-mix(in srgb,var(--ab-accent) 28%,transparent)!important;
    }
    html.tg-on .abx-myprofile-hero::after {
      border-color:color-mix(in srgb,var(--ab-accent) 24%,transparent)!important;
      box-shadow:0 0 0 22px color-mix(in srgb,var(--ab-accent) 5%,transparent),0 0 0 46px color-mix(in srgb,var(--ab-accent) 3%,transparent)!important;
    }
    html.tg-on .abx-myprofile-kicker { color:color-mix(in srgb,var(--ab-accent) 72%,white)!important; }
    html.tg-on .abx-myprofile-mood {
      border-color:color-mix(in srgb,var(--ab-accent) 35%,transparent)!important;
      background:color-mix(in srgb,var(--ab-accent) 13%,transparent)!important;
    }
    html.tg-on .abx-myprofile-actions button.primary {
      background:linear-gradient(135deg,var(--ab-accent),var(--ab-accent-2))!important;
    }
    html.tg-on .abx-chronicle .abx-record::after {
      background:radial-gradient(circle,color-mix(in srgb,var(--ab-accent) 22%,white) 0 3px,var(--ab-accent) 4px 14px,var(--ab-accent-2) 15px)!important;
    }
    @media(prefers-reduced-motion:reduce) {
      html.tg-on .tg-bar,html.tg-on .tg-thumb { transition:none!important; }
    }
  `;
  document.head.appendChild(tokenStyle);

  const antiBlueStyle = document.createElement('style');
  antiBlueStyle.id = 'applebook-burgundy-shell-guard';
  antiBlueStyle.textContent = `
    /* User names are text, never filled badges. Inline name-color styles are neutralized safely. */
    #ct .pname,#ct .nm,#ct .ph a,#ct .tgmid b,#ct .tgdc-copy b,#ct .bh b,#ct .bcard .bh b,
    #ct .tgm-name,#ct .tgm-name span,#ct .tgmid b span,#ct .tgdc-copy b span,#ct .bh b span,
    #ct .bcard .bh b span,#ct .abx-myprofile-name,#lay .pname,#lay .profile-info h1,#lay .profile-info h2,#lay .profile-info h3 {
      display:inline!important;
      background:transparent!important;
      background-image:none!important;
      background-color:transparent!important;
      color:var(--ab-readable-name,var(--ab-accent))!important;
      -webkit-text-fill-color:currentColor!important;
      -webkit-background-clip:border-box!important;
      background-clip:border-box!important;
      border:0!important;
      box-shadow:none!important;
      padding:0!important;
    }
    :root {
      --tgb:#100d12; --tgc:#1d1720; --tgc2:#281e29;
      --tgl:rgba(203,150,171,.075); --tga:var(--ab-accent);
      --ab-focus:rgba(143,41,71,.22);
    }
    html.tg-on .tg-bar {
      background:linear-gradient(145deg,rgba(72,31,47,.82),rgba(22,14,20,.91) 55%,rgba(53,25,38,.84))!important;
      border-color:rgba(203,150,171,.24)!important;
    }
    html.tg-on .tg-thumb {
      background:linear-gradient(160deg,color-mix(in srgb,var(--ab-accent) 38%,transparent),color-mix(in srgb,var(--ab-accent-2) 42%,transparent))!important;
      box-shadow:inset 0 1px 1px rgba(255,255,255,.7),inset 0 -1px 2px rgba(255,255,255,.18),0 6px 18px var(--ab-theme-glow)!important;
    }
    html.tg-on .tg-badge,html.tg-on .tg-dot { box-shadow:0 0 0 2px #160e14!important; }
    html.tg-on .abx-refine-dialog { background:linear-gradient(145deg,#2a1b24,#171016)!important; }
    html.tg-on .abx-refine-close { color:#f0dce4!important; }
    html.tg-on .abx-refine-body label { color:#c5aeb8!important; }
    html.tg-on .abx-gif-status { color:#b7a3ad!important; }
    html.tg-on .abx-gif-status.success { color:#9bd8b8!important; }
  `;
  antiBlueStyle.textContent += `
    [data-ab-antiblue-pseudo]::before,[data-ab-antiblue-pseudo]::after {
      color:var(--ab-accent)!important;
      background-color:var(--ab-accent)!important;
      border-color:var(--ab-accent)!important;
      box-shadow:0 0 0 1px color-mix(in srgb,var(--ab-accent) 34%,transparent)!important;
      text-shadow:0 0 12px var(--ab-theme-glow)!important;
    }
  `;
  document.head.appendChild(antiBlueStyle);

  /*
   * One authoritative accent map for the standard Apple Book shell.
   * Every component below consumes --ab-accent / --ab-accent-2, so the
   * default shell stays burgundy while an active custom layout keeps its
   * own palette. The audit deliberately skips the user's custom-layout DOM.
   */
  const BASE_FORBIDDEN_ACCENTS = Object.freeze([
    'html.tg-on #ct .bm.me',
    'html.tg-on #ct .abx-bubble.mine',
    'html.tg-on #ct .ab-chat-send',
    'html.tg-on #ct #ab-chat-composer .ab-chat-send',
    'html.tg-on #ct .abx-chat-send',
    'html.tg-on #ct .ab-ticks.read',
    'html.tg-on #ct .abx-ticks.read',
    'html.tg-on #ct .abx-message-status.is-read',
    'html.tg-on #ct .abx-attachment-card',
    'html.tg-on #ct .abx-sent-sticker',
    'html.tg-on #ct .ab-duck-sticker',
    'html.tg-on #ct .ab-sticker',
    'html.tg-on #ct .abx-delete-everyone',
    'html.tg-on #ct #mb .b.d',
    'html.tg-on #ct #mb + div > .b',
    'html.tg-on #ct .delete-everyone',
    'html.tg-on #ct [data-action="delete-everyone"]',
    'html.tg-on #ct [aria-label*="Delete for everyone" i]',
    'html.tg-on #ct [title*="Delete for everyone" i]',
    'html.tg-on #ct #tg-km .chip.on',
    'html.tg-on #ct #tg-bm .chip.on',
    'html.tg-on #ct .tgdc',
    'html.tg-on #ct .tgdc::after',
    'html.tg-on #ct .tgdc .tgdc-status',
    'html.tg-on #ct .tgava',
    'html.tg-on #ct .tgava > *',
    'html.tg-on #ct .tgdc:hover',
    'html.tg-on #ct .tgrow:hover',
    'html.tg-on #ct .tgrow.unr',
    'html.tg-on #ct .tgdc a',
    'html.tg-on #ct .tgdc button',
    'html.tg-on #ct .tgdc .view-profile',
    'html.tg-on #ct .tgsaved',
    'html.tg-on #ct .tgm-t:first-child .stk',
    'html.tg-on #ct .tgprompt .pw',
    'html.tg-on #ct .tgprompt .pk .tgi',
    'html.tg-on #ct .tg-tab.on .stk',
    'html.tg-on #ct .tg-tab.on .tgi',
    'html.tg-on #ct .tg-tab.on .lb',
    'html.tg-on #ct .abx-myprofile-hero',
    'html.tg-on #ct .abx-myprofile-mood',
    'html.tg-on #ct .abx-myprofile-actions button.primary',
    'html.tg-on #ct .tgp-body .tgbtn:not(.red)',
    'html.tg-on #ct #tge-ph'
  ]);
  const baseAccentSelectors = BASE_FORBIDDEN_ACCENTS.join(',\n');
  const shellColorPatch = document.createElement('style');
  shellColorPatch.id = 'applebook-shell-accent-map';
  shellColorPatch.textContent = `
    ${baseAccentSelectors} {
      --ab-shell-accent:var(--ab-accent);
      --ab-shell-accent-2:var(--ab-accent-2);
      --ab-shell-glow:var(--ab-theme-glow);
    }
    html.tg-on #ct .bm.me,
    html.tg-on #ct .abx-bubble.mine,
    html.tg-on #ct .ab-chat-send,
    html.tg-on #ct #ab-chat-composer .ab-chat-send,
    html.tg-on #ct .abx-chat-send,
    html.tg-on #ct .abx-delete-everyone,
    html.tg-on #ct #mb .b.d,
    html.tg-on #ct #mb + div > .b,
    html.tg-on #ct .delete-everyone,
    html.tg-on #ct [data-action="delete-everyone"],
    html.tg-on #ct [aria-label*="Delete for everyone" i],
    html.tg-on #ct [title*="Delete for everyone" i],
    html.tg-on #ct #tg-km .chip.on,
    html.tg-on #ct #tg-bm .chip.on,
    html.tg-on #ct .tgprompt .pw,
    html.tg-on #ct .tgsaved,
    html.tg-on #ct .tgm-t:first-child .stk,
    html.tg-on #ct .abx-myprofile-actions button.primary,
    html.tg-on #ct .tgp-body .tgbtn:not(.red),
    html.tg-on #ct #tge-ph {
      background:linear-gradient(135deg,var(--ab-accent),var(--ab-accent-2))!important;
      border-color:color-mix(in srgb,var(--ab-accent) 58%,transparent)!important;
      color:#fff!important;
      -webkit-text-fill-color:#fff!important;
      box-shadow:0 6px 18px var(--ab-theme-glow)!important;
    }
    html.tg-on #ct .bm.me,
    html.tg-on #ct .abx-bubble.mine {
      border:1px solid color-mix(in srgb,var(--ab-accent) 48%,transparent)!important;
      border-left:3px solid var(--ab-accent-2)!important;
    }
    html.tg-on #ct .ab-ticks.read,
    html.tg-on #ct .abx-ticks.read,
    html.tg-on #ct .abx-message-status.is-read {
      color:var(--ab-accent)!important;
      -webkit-text-fill-color:var(--ab-accent)!important;
      filter:drop-shadow(0 0 4px var(--ab-theme-glow))!important;
    }
    html.tg-on #ct .abx-attachment-card,
    html.tg-on #ct .abx-sent-sticker,
    html.tg-on #ct .ab-duck-sticker,
    html.tg-on #ct .ab-sticker,
    html.tg-on #ct .ab-chat-file-chip {
      border-color:color-mix(in srgb,var(--ab-accent) 30%,var(--ln))!important;
      background-color:color-mix(in srgb,var(--ab-accent) 8%,var(--cd))!important;
      color:var(--tx)!important;
      box-shadow:0 4px 14px color-mix(in srgb,var(--ab-accent) 10%,transparent)!important;
    }
    html.tg-on #ct #tg-km .chip.on,
    html.tg-on #ct #tg-bm .chip.on {
      border:1px solid color-mix(in srgb,var(--ab-accent) 66%,transparent)!important;
      box-shadow:0 4px 14px var(--ab-theme-glow)!important;
    }
    html.tg-on #ct .tgdc,
    html.tg-on #ct .tgdc:hover,
    html.tg-on #ct .tgrow:hover,
    html.tg-on #ct .tgrow.unr {
      border-color:color-mix(in srgb,var(--ab-accent) 42%,var(--ln))!important;
      box-shadow:0 8px 22px rgba(0,0,0,.18),0 0 0 1px color-mix(in srgb,var(--ab-accent) 9%,transparent)!important;
    }
    html.tg-on #ct .tgava { box-shadow:0 0 0 1px color-mix(in srgb,var(--ab-accent) 58%,transparent)!important; }
    html.tg-on #ct .tgava > * { border-color:var(--tgb)!important; }
    html.tg-on #ct .tgdc::after,
    html.tg-on #ct .tgdc .tgdc-status,
    html.tg-on #ct .tgdc a,
    html.tg-on #ct .tgdc button,
    html.tg-on #ct .tgdc .view-profile { color:var(--ab-accent)!important; }
    html.tg-on #ct .tgm-hero,
    html.tg-on #ct .abx-myprofile-hero {
      background:radial-gradient(circle at 88% 0,color-mix(in srgb,var(--ab-accent) 24%,transparent),transparent 44%),linear-gradient(145deg,color-mix(in srgb,var(--ab-accent) 18%,#30202a),#171219 72%)!important;
      border-color:color-mix(in srgb,var(--ab-accent) 34%,transparent)!important;
    }
    html.tg-on #ct .tgm-t:first-child .stk {
      background:linear-gradient(145deg,var(--ab-accent),var(--ab-accent-2))!important;
      color:#fff!important;
      box-shadow:0 7px 18px var(--ab-theme-glow)!important;
    }
    html.tg-on #ct .tgprompt {
      background:radial-gradient(circle at 95% 0,color-mix(in srgb,var(--ab-accent) 20%,transparent),transparent 46%),linear-gradient(135deg,color-mix(in srgb,var(--ab-accent) 16%,#30202a),#211720 78%)!important;
      border-color:color-mix(in srgb,var(--ab-accent) 28%,transparent)!important;
    }
    html.tg-on #ct .tgprompt .pk .tgi { color:var(--ab-accent)!important; }
    html.tg-on #ct .tg-tab.on .stk {
      background:linear-gradient(145deg,color-mix(in srgb,var(--ab-accent) 34%,transparent),color-mix(in srgb,var(--ab-accent-2) 38%,transparent))!important;
      box-shadow:inset 0 1px 1px rgba(255,255,255,.3),0 6px 16px var(--ab-theme-glow)!important;
    }
    html.tg-on #ct .tg-tab.on .tgi,
    html.tg-on #ct .tg-tab.on .lb { color:#fff4f7!important; }
    html.tg-on #ct .abx-myprofile-mood {
      border-color:color-mix(in srgb,var(--ab-accent) 44%,transparent)!important;
      background:color-mix(in srgb,var(--ab-accent) 13%,transparent)!important;
      color:#fff0f4!important;
    }
    html.tg-on #ct .abx-myprofile-mood::before,
    html.tg-on #ct .abx-myprofile-mood .dot,
    html.tg-on #ct .abx-myprofile-mood .status-dot { background:var(--ab-accent)!important;box-shadow:0 0 0 3px var(--ab-theme-glow)!important; }
    html.tg-on #ct .tg-tab:focus-visible,
    html.tg-on #ct .chip:focus-visible,
    html.tg-on #ct .ab-chat-send:focus-visible { outline-color:var(--ab-accent)!important; }
    html.tg-on #ct .tg-tab.on { text-shadow:0 0 12px var(--ab-theme-glow)!important; }
    html.tg-on #ct .abx-myprofile-actions button.primary { color:#fff!important; }
    /* Classic message view shares the same burgundy token system. */
    #ct #mb .bm.me,
    #ct #mb .abx-bubble.mine,
    #ct #mb + div > .ab-chat-send,
    #ct #mb + div > .b,
    #ct #mb .b.d,
    #ct .ab-chat-send {
      background:linear-gradient(135deg,var(--ab-accent),var(--ab-accent-2))!important;
      border-color:color-mix(in srgb,var(--ab-accent) 58%,transparent)!important;
      color:#fff!important;
      -webkit-text-fill-color:#fff!important;
      box-shadow:0 6px 18px var(--ab-theme-glow)!important;
    }
    #ct #mb .ab-ticks.read,
    #ct #mb .abx-ticks.read { color:var(--ab-accent)!important;filter:drop-shadow(0 0 4px var(--ab-theme-glow))!important; }
    #ct #mb .abx-attachment-card,
    #ct #mb .abx-sent-sticker,
    #ct #mb .ab-duck-sticker { border-color:color-mix(in srgb,var(--ab-accent) 30%,var(--ln))!important;background-color:color-mix(in srgb,var(--ab-accent) 8%,var(--cd))!important; }
    #ct #mb .bm.me { border:1px solid color-mix(in srgb,var(--ab-accent) 48%,transparent)!important;border-left:3px solid var(--ab-accent-2)!important; }
  `;
  document.head.appendChild(shellColorPatch);

  const readableTextSelector = [
    '#ct .pname', '#ct .nm', '#ct .ph a', '#ct .tgmid b', '#ct .tgdc-copy b',
    '#ct .bh b', '#ct .bcard .bh b', '#ct .abx-post-meta b', '#ct .person p', '#ct .tgm-name', '#ct .abx-myprofile-name',
    '#ct h1', '#ct h2', '#ct h3', '#ct h4', '#ct .heading',
    '#ct .ab-chat-send', '#ct .chip.on', '#ct .tgbtn', '#ct .tgpill', '#ct .tgprompt .pw',
    '#ct .abx-page .b', '#ct .abx-action', '#ct .tg-tab.on', '#ct .abx-myprofile-actions button',
    '#ct .tgm-t', '#ct .abx-community', '#ct [aria-label*=\"Delete for everyone\" i]',
    '#ct #mb .b.d', '#ct #mb + div > .b', '#ct .abx-attachment-card', '#ct .abx-sent-sticker',
    '#lay .pname', '#lay .person p', '#lay .profile-info h1', '#lay .profile-info h2', '#lay .profile-info h3',
    '#lay h1', '#lay h2', '#lay h3', '#lay h4', '#lay .heading'
  ].join(',');
  const nicknameSelector = [
    '.pname', '.nm', '.ph a', '.tgmid b', '.tgdc-copy b', '.bh b', '.bcard .bh b',
    '.tgm-name', '.tgm-name span', '.tgmid b span', '.tgdc-copy b span', '.bh b span',
    '.bcard .bh b span', '.abx-post-meta b', '.person p', '.abx-myprofile-name'
  ].join(',');
  function colorToRgb(value) {
    const v = clean(value);
    if (!v || v === 'transparent') return null;
    const probe = document.createElement('span');
    probe.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;color:transparent';
    probe.style.color = v;
    if (!probe.style.color) return null;
    (document.body || root).appendChild(probe);
    const computed = getComputedStyle(probe).color;
    probe.remove();
    const match = computed.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,/\s]+([\d.]+))?\s*\)/i);
    return match ? { r:+match[1], g:+match[2], b:+match[3], a:match[4] == null ? 1 : +match[4] } : null;
  }
  function luminance(rgb) {
    const channels = [rgb.r,rgb.g,rgb.b].map(value => {
      const c = value / 255;
      return c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4);
    });
    return .2126 * channels[0] + .7152 * channels[1] + .0722 * channels[2];
  }
  function contrastRatio(a,b) {
    const x = luminance(a), y = luminance(b);
    return (Math.max(x,y) + .05) / (Math.min(x,y) + .05);
  }
  function backgroundSamples(node) {
    const samples = [];
    let current = node;
    while (current && current.nodeType === 1) {
      const style = getComputedStyle(current);
      const bg = colorToRgb(style.backgroundColor);
      if (bg && bg.a > .12) samples.push(bg);
      const image = style.backgroundImage;
      if (image && image !== 'none') {
        const tokens = image.match(/#[0-9a-f]{3,8}\b|rgba?\([^)]{1,100}\)|hsla?\([^)]{1,100}\)/ig) || [];
        tokens.slice(0,12).forEach(token => {
          const color = colorToRgb(token);
          if (color && color.a > .12) samples.push(color);
        });
      }
      if (current === document.body) break;
      current = current.parentElement;
    }
    if (!samples.length) samples.push(colorToRgb('#171016'));
    return samples.filter(Boolean);
  }
  function ensureReadableText(node) {
    if (!node || node.nodeType !== 1 || !node.textContent || !node.textContent.trim()) return false;
    const isNickname = node.matches && node.matches(nicknameSelector);
    if (isNickname) {
      node.style.setProperty('background', 'transparent', 'important');
      node.style.setProperty('background-image', 'none', 'important');
      node.style.setProperty('background-color', 'transparent', 'important');
      node.style.setProperty('-webkit-text-fill-color', 'currentColor', 'important');
      node.style.setProperty('-webkit-background-clip', 'border-box', 'important');
      node.style.setProperty('background-clip', 'border-box', 'important');
    }
    const backgrounds = backgroundSamples(node);
    if (!backgrounds.length) return false;
    const style = getComputedStyle(node);
    const foreground = colorToRgb(style.color);
    const textFill = colorToRgb(style.webkitTextFillColor || style.color);
    const current = textFill && textFill.a > .05 ? textFill : foreground;
    const white = colorToRgb('#fff7fa');
    const dark = colorToRgb('#171016');
    if (!white || !dark) return false;
    const minRatio = candidate => Math.min.apply(null, backgrounds.map(bg => contrastRatio(candidate,bg)));
    const best = minRatio(white) >= minRatio(dark) ? '#fff7fa' : '#171016';
    const bestRatio = minRatio(colorToRgb(best));
    const currentRatio = current && current.a > .05 ? minRatio(current) : 0;
    if (currentRatio >= 4.5 && !isNickname) return false;
    if (currentRatio >= 4.5 && isNickname && foreground && foreground.a > .05) return false;
    node.style.setProperty('--ab-readable-name', best, 'important');
    node.style.setProperty('color', best, 'important');
    if (isNickname) node.style.setProperty('-webkit-text-fill-color', best, 'important');
    return bestRatio >= 4.5;
  }
  function ensureReadableAll(scope) {
    const target = scope || document;
    if (target.matches && target.matches(readableTextSelector)) ensureReadableText(target);
    if (target.querySelectorAll) target.querySelectorAll(readableTextSelector).forEach(ensureReadableText);
  }
  function activeLayoutInfo() {
    let profile = null;
    if (window.R && window.R.p === 'prof' && window.R.a && typeof window.U === 'function') {
      try { profile = window.U(window.R.a); } catch (_) { profile = null; }
    }
    if (!profile && typeof window.cu === 'function') {
      try { profile = window.cu(); } catch (_) { profile = null; }
    }
    const layout = profile && profile.layout ? profile.layout : null;
    const id = clean((layout && (layout.src || layout.id)) || ($('#lay') && $('#lay').dataset.layoutId));
    const title = clean(layout && layout.title);
    const cssText = clean((layout && layout.css) || ($('#lay-css') && $('#lay-css').textContent));
    const meta = [id,title,cssText.slice(0,18000),root.getAttribute('data-theme') || '',root.className || ''].join(' ').toLowerCase();
    let key = '';
    if (/snowfal|snowfall|p-snow/.test(meta)) key = 'snowfall';
    else if (/foresthaze|forest haze|u-forest/.test(meta)) key = 'foresthaze';
    else if (/midnight blue|a-midnight/.test(meta)) key = 'midnight';
    else if (/ocean glass|a-ocean/.test(meta)) key = 'ocean';
    else if (/starry night|p-starry/.test(meta)) key = 'starry';
    else if (/frutiger aero|x-aero|win7 windows/.test(meta)) key = 'aero';
    else if (/windows 98|f-win98/.test(meta)) key = 'win98';
    return { profile, layout, id, title, css:cssText, key };
  }
  const layoutPaletteWhitelist = {
    snowfall: { accent:'#8fd0ff', secondary:'#5fa8e8' },
    foresthaze: { accent:'#8bb7c8', secondary:'#496c7a' },
    midnight: { accent:'#8fb0ff', secondary:'#3b5bdb' },
    ocean: { accent:'#9fe6ff', secondary:'#0b5d8f' },
    starry: { accent:'#9fb6ff', secondary:'#1b2d6b' },
    aero: { accent:'#7eb4d6', secondary:'#1d6f92' },
    win98: { accent:'#0000ee', secondary:'#000080' }
  };
  function isWhitelistedLayout() {
    const info = activeLayoutInfo();
    return info.key ? { key:info.key, palette:layoutPaletteWhitelist[info.key], info } : null;
  }

  function getLayoutRoot() {
    const activeProfile = window.R && window.R.a && typeof window.U === 'function'
      ? window.U(window.R.a)
      : (typeof window.cu === 'function' ? window.cu() : null);
    const hasActiveLayout = !!(activeProfile && activeProfile.layout && typeof activeProfile.layout.css === 'string' && activeProfile.layout.css.trim());
    return $('#lay') || (hasActiveLayout ? ($('#chronicle-bulletin-page') || $('#chronicle-home-page')) : null);
  }
  function deriveAccent(scope) {
    const whitelisted = isWhitelistedLayout();
    if (!scope && !whitelisted) return null;
    const styles = getComputedStyle(scope || root);
    const info = activeLayoutInfo();
    const layout = info.layout;
    const source = info.css || '';
    const layoutMeta = [info.id, info.title, ...(layout && Array.isArray(layout.tags) ? layout.tags : [])].join(' ');
    if (whitelisted && whitelisted.palette) {
      return {
        accent:whitelisted.palette.accent,
        secondary:whitelisted.palette.secondary,
        surface:layoutBackground(source, 'surface'),
        card:layoutBackground(source, 'card')
      };
    }
    let accent = pickColor(styles, ['--accent','--primary','--theme-accent','--color-accent','--link-color']);
    const isMatrix = /matrix/i.test(layoutMeta);
    if (!accent && source) {
      const colorToken = '(#[0-9a-f]{3,8}|rgba?\\([^)]{1,80}\\)|hsla?\\([^)]{1,100}\\)|[a-z]{3,20})';
      const variable = source.match(new RegExp('--(?:accent|primary|theme-accent|color-accent)\\s*:\\s*' + colorToken, 'i'));
      let themedColor = '';
      const blocks = source.matchAll(/([^{}]+)\{([^{}]*)\}/g);
      for (const block of blocks) {
        if (!/(^|[,\\s>])(?:a|h1|h2|h3|button|\\.accent|\\.title)(?=$|[,\\s.#:[>])/i.test(block[1])) continue;
        const match = block[2].match(new RegExp('(?:^|;)\\s*color\\s*:\\s*' + colorToken, 'i'));
        if (match) { themedColor = match[1]; break; }
      }
      const declaration = source.match(new RegExp('(?:^|[;}])\\s*color\\s*:\\s*' + colorToken, 'i'));
      accent = validColor(variable && variable[1]) || validColor(themedColor) || validColor(declaration && declaration[1]);
      if (isMatrix && !accent) accent = '#00ff41';
    }
    if (!accent) {
      const candidates = [$( 'a', scope), $('h1', scope), $('h2', scope), $('.abx-section-title', scope), $('button', scope)].filter(Boolean);
      for (const node of candidates) {
        const value = validColor(getComputedStyle(node).color);
        if (value && value !== 'rgb(23, 35, 45)' && value !== 'rgb(234, 241, 247)') { accent = value; break; }
      }
    }
    if (!accent) return null;
    let secondary = pickColor(styles, ['--accent-dark','--primary-dark','--theme-accent-2','--color-accent-dark']) || accent;
    if (isMatrix) {
      const sourceColors = Array.from(source.matchAll(/(?:--(?:accent|primary|theme-accent|color-accent)(?:-dark)?|color)\s*:\s*(#[0-9a-f]{3,8}|rgba?\([^)]{1,80}\)|hsla?\([^)]{1,100}\)|[a-z]{3,20})/gi), m => validColor(m[1]));
      const green = [accent, ...sourceColors].find(isGreenColor);
      accent = green || '#00ff41';
      secondary = isGreenColor(secondary) ? secondary : '#008f2b';
    }
    return {
      accent,
      secondary,
      surface: layoutBackground(source, 'surface'),
      card: layoutBackground(source, 'card')
    };
  }
  function setRootVar(name, value) {
    let next = String(value == null ? '' : value).trim();
    const colorToken = /^(--ab-layout-accent|--ab-layout-accent-2|--ab-accent|--ab-accent-2|--bl|--bl2|--tga)$/;
    if (colorToken.test(name)) {
      if (/^var\(--bl\)$/.test(next)) next = '#8f2947';
      else if (/^var\(--bl2\)$/.test(next)) next = '#702039';
      else next = validColor(next) || (name.endsWith('2') || name === '--bl2' ? '#702039' : '#8f2947');
    }
    if (root.style.getPropertyValue(name).trim() !== next) root.style.setProperty(name, next);
  }
  function applyPalette() {
    const scope = getLayoutRoot();
    const palette = deriveAccent(scope);
    if (palette) {
      setRootVar('--ab-layout-accent', palette.accent);
      setRootVar('--ab-layout-accent-2', palette.secondary);
      setRootVar('--ab-accent', palette.accent);
      setRootVar('--ab-accent-2', palette.secondary);
      setRootVar('--bl', palette.accent);
      setRootVar('--bl2', palette.secondary);
      setRootVar('--tga', palette.accent);
      setRootVar('--ab-theme-glow', 'color-mix(in srgb,' + palette.accent + ' 24%,transparent)');
      setRootVar('--ab-layout-surface', palette.surface || 'var(--bg)');
      setRootVar('--ab-layout-card', palette.card || 'var(--cd)');
    } else {
      setRootVar('--ab-layout-accent', 'var(--bl)');
      setRootVar('--ab-layout-accent-2', 'var(--bl2)');
      setRootVar('--ab-accent', '#8f2947');
      setRootVar('--ab-accent-2', '#702039');
      setRootVar('--bl', '#8f2947');
      setRootVar('--bl2', '#702039');
      setRootVar('--tga', '#a94b65');
      setRootVar('--ab-theme-glow', 'rgba(143,41,71,.22)');
      setRootVar('--ab-layout-surface', 'var(--bg)');
      setRootVar('--ab-layout-card', 'var(--cd)');
    }
  }
  const BASE_FORBIDDEN_COLOR_NAMES = Object.freeze(['blue','cyan','aqua','turquoise','teal','deepskyblue','dodgerblue','cornflowerblue','royalblue','steelblue','lightskyblue','skyblue','darkcyan','cadetblue','midnightblue','powderblue','aquamarine']);
  function forbiddenBlue(value) {
    const text = String(value || '').toLowerCase();
    const named = new RegExp('\\b(?:' + BASE_FORBIDDEN_COLOR_NAMES.join('|') + ')\\b', 'i');
    if (named.test(text)) return true;
    const colors = [];
    const hex = /#([0-9a-f]{3,8})\b/ig;
    let match;
    while ((match = hex.exec(text))) {
      let h = match[1];
      if (h.length === 3 || h.length === 4) h = h.split('').map(ch => ch + ch).join('');
      if (h.length === 8) h = h.slice(0, 6);
      if (h.length === 6) colors.push([parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16)]);
    }
    const rgb = /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/ig;
    while ((match = rgb.exec(text))) colors.push([+match[1],+match[2],+match[3]]);
    const hsl = /hsla?\(\s*([\d.]+)(?:deg)?[,\s]+([\d.]+)%[,\s]+([\d.]+)%/ig;
    while ((match = hsl.exec(text))) {
      const h = ((+match[1] % 360) + 360) % 360, sat = +match[2] / 100, light = +match[3] / 100;
      const chroma = (1 - Math.abs(2 * light - 1)) * sat, x = chroma * (1 - Math.abs((h / 60) % 2 - 1)), m = light - chroma / 2;
      let c = h < 60 ? [chroma,x,0] : h < 120 ? [x,chroma,0] : h < 180 ? [0,chroma,x] : h < 240 ? [0,x,chroma] : h < 300 ? [x,0,chroma] : [chroma,0,x];
      colors.push(c.map(v => Math.round((v + m) * 255)));
    }
    return colors.some(([r,g,b]) => {
      const max = Math.max(r,g,b), min = Math.min(r,g,b), delta = max - min;
      if (max < 30 || delta < 25) return false;
      let hue = 0;
      if (max === r) hue = 60 * (((g - b) / delta) % 6);
      else if (max === g) hue = 60 * ((b - r) / delta + 2);
      else hue = 60 * ((r - g) / delta + 4);
      if (hue < 0) hue += 360;
      const saturation = delta / max;
      return hue >= 165 && hue <= 255 && saturation >= .20;
    });
  }
  function insideCustomLayout(node, layoutRoot) {
    if (layoutRoot && (node === layoutRoot || layoutRoot.contains(node))) return true;
    return !!(node && node.closest && node.closest('[data-ab-custom-theme],[data-theme-scope],.ab-theme-scope,.tg-theme-scope'));
  }
  function isNicknameNode(node) {
    return !!(node && node.matches && node.matches(nicknameSelector));
  }
  let auditRunning = false;
  function auditColors() {
    if (auditRunning || !document.body) return;
    auditRunning = true;
    ensureReadableAll(document);
    const whitelist = isWhitelistedLayout();
    if (whitelist) {
      console.info('[Apple Book · Theme Audit] Preserved approved palette: ' + whitelist.key + '. Nickname and heading contrast checked.');
      window.__abThemeAuditReady = true;
      auditRunning = false;
      return;
    }
    const layoutRoot = getLayoutRoot();
    const nodes = document.body.querySelectorAll('*');
    let scanned = 0, repaired = 0, foreground = 0, surfaces = 0, borders = 0, shadows = 0;
    const maxNodes = Math.min(nodes.length, 1800);
    for (let i = 0; i < maxNodes; i++) {
      const node = nodes[i];
      if (insideCustomLayout(node, layoutRoot) || node.closest('script,style,svg defs,template')) continue;
      const style = getComputedStyle(node);
      const nickname = isNicknameNode(node);
      scanned++;
      if (nickname) {
        node.style.setProperty('background', 'transparent', 'important');
        node.style.setProperty('background-image', 'none', 'important');
        node.style.setProperty('background-color', 'transparent', 'important');
        node.style.setProperty('-webkit-text-fill-color', 'currentColor', 'important');
        node.style.setProperty('-webkit-background-clip', 'border-box', 'important');
      }
      if (forbiddenBlue(style.color)) {
        node.style.setProperty('color', 'var(--ab-accent)', 'important');
        foreground++; repaired++;
      }
      if (forbiddenBlue(style.accentColor)) {
        node.style.setProperty('accent-color', 'var(--ab-accent)', 'important');
        foreground++; repaired++;
      }
      const foreignToken = ['--accent','--primary','--theme-accent','--color-accent','--link-color','--tga'].some(name => forbiddenBlue(style.getPropertyValue(name)));
      if (foreignToken) {
        node.style.setProperty('--accent', 'var(--ab-accent)', 'important');
        node.style.setProperty('--primary', 'var(--ab-accent)', 'important');
        node.style.setProperty('--theme-accent', 'var(--ab-accent)', 'important');
        node.style.setProperty('--color-accent', 'var(--ab-accent)', 'important');
        node.style.setProperty('--link-color', 'var(--ab-accent)', 'important');
        node.style.setProperty('--tga', 'var(--ab-accent)', 'important');
        foreground++; repaired++;
      }
      if (!nickname && (forbiddenBlue(style.backgroundColor) || forbiddenBlue(style.backgroundImage))) {
        node.style.setProperty('background', 'linear-gradient(135deg,var(--ab-accent),var(--ab-accent-2))', 'important');
        surfaces++; repaired++;
      }
      if (forbiddenBlue(style.fill)) { node.style.setProperty('fill', 'var(--ab-accent)', 'important'); foreground++; repaired++; }
      if (forbiddenBlue(style.stroke)) { node.style.setProperty('stroke', 'var(--ab-accent)', 'important'); borders++; repaired++; }
      if (forbiddenBlue(style.filter) || forbiddenBlue(style.backdropFilter)) { node.style.setProperty('filter', 'none', 'important'); shadows++; repaired++; }
      ['::before','::after'].forEach(pseudo => {
        const ps = getComputedStyle(node, pseudo);
        if (ps && (forbiddenBlue(ps.color) || forbiddenBlue(ps.backgroundColor) || forbiddenBlue(ps.backgroundImage) || forbiddenBlue(ps.borderColor) || forbiddenBlue(ps.boxShadow) || forbiddenBlue(ps.textShadow))) {
          node.setAttribute('data-ab-antiblue-pseudo', '1');
          repaired++; surfaces++;
        }
      });
      const borderValue = [style.borderTopColor,style.borderRightColor,style.borderBottomColor,style.borderLeftColor,style.outlineColor].join(' ');
      if (forbiddenBlue(borderValue)) {
        node.style.setProperty('border-color', 'var(--ab-accent)', 'important');
        node.style.setProperty('outline-color', 'var(--ab-accent)', 'important');
        borders++; repaired++;
      }
      if (forbiddenBlue(style.boxShadow) || forbiddenBlue(style.textShadow)) {
        node.style.setProperty('box-shadow', '0 0 0 1px color-mix(in srgb,var(--ab-accent) 34%,transparent)', 'important');
        node.style.setProperty('text-shadow', '0 0 12px var(--ab-theme-glow)', 'important');
        shadows++; repaired++;
      }
    }
    if (repaired) {
      console.info('[Apple Book · Theme Audit] Repaired ' + repaired + ' blue/cyan style(s): ' +
        foreground + ' text, ' + surfaces + ' surfaces, ' + borders + ' borders, ' + shadows +
        ' shadows. Scanned ' + scanned + ' elements; active custom layout was preserved.');
    } else if (!window.__abThemeAuditReady) {
      console.info('[Apple Book · Theme Audit] Passed: ' + scanned +
        ' app-shell elements scanned; no unauthorized blue/cyan accents found. Active custom layout was preserved.');
    }
    window.__abThemeAuditReady = true;
    auditRunning = false;
  }
  let scheduled = false;
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      applyPalette();
      ensureReadableAll(document);
      auditColors();
    });
  }
  const observer = new MutationObserver(schedule);
  observer.observe(document.documentElement, { childList:true, subtree:true, attributes:true, attributeFilter:['class','style','data-theme'] });
  document.addEventListener('DOMContentLoaded', schedule);
  window.addEventListener('load', schedule);
  window.addEventListener('pageshow', schedule);
  window.ensureReadableText = ensureReadableText;
  window.AppleBookThemeAudit = {
    run: function () { applyPalette(); ensureReadableAll(document); auditColors(); },
    normalize: applyPalette,
    ensureReadableText: ensureReadableText,
    activeWhitelist: function () { var item = isWhitelistedLayout(); return item ? item.key : null; },
    baseForbiddenAccentSelectors: BASE_FORBIDDEN_ACCENTS.slice()
  };
  schedule();
})();
