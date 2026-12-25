/* Apple Book — profile/theme export and theme guard controls. */
(function () {
  'use strict';

  const BRAND = '#8f2947';
  const BRAND_DARK = '#702039';
  const safeClone = value => {
    try { return JSON.parse(JSON.stringify(value)); } catch (_) { return null; }
  };
  const stripSecrets = value => {
    if (Array.isArray(value)) return value.map(stripSecrets);
    if (!value || typeof value !== 'object') return value;
    const result = {};
    Object.keys(value).forEach(key => {
      if (/(?:pass(?:word)?|passwordhash|salt|token|secret|credential)/i.test(key)) return;
      result[key] = stripSecrets(value[key]);
    });
    return result;
  };
  const safeProfile = profile => stripSecrets(safeClone(profile) || {});
  const collectThemeSettings = () => {
    const result = {};
    const allow = /(?:^abx-|theme|layout|accent|palette|tg-prefs|profile-style|profile-color|ab2theme)/i;
    const deny = /(?:auth|token|password|secret|session|credential)/i;
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key || !allow.test(key) || deny.test(key)) continue;
      const raw = localStorage.getItem(key);
      if (raw == null || raw.length > 2_000_000) continue;
      try { result[key] = JSON.parse(raw); } catch (_) { result[key] = raw; }
    }
    return result;
  };
  const download = payload => {
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    anchor.href = url;
    anchor.download = 'apple-book-profile-backup-' + stamp + '.json';
    anchor.style.display = 'none';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  };
  const blobAsDataUrl = blob => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error || new Error('Could not read the GIF file.'));
    reader.readAsDataURL(blob);
  });
  const exportBackup = async () => {
    let profile = null;
    try { if (typeof window.cu === 'function') profile = safeProfile(window.cu()); } catch (_) {}
    if (!profile) {
      try {
        const id = localStorage.getItem('ab2me');
        const state = JSON.parse(localStorage.getItem('ab2') || 'null');
        if (state && Array.isArray(state.users)) profile = safeProfile(state.users.find(user => user.id === id));
      } catch (_) {}
    }
    if (!profile) {
      window.alert('Sign in to export your profile and theme settings.');
      return;
    }
    let profileGifAsset = null;
    const gifUrl = profile.profileGifUrl;
    if (typeof gifUrl === 'string' && /^https:\/\//i.test(gifUrl)) {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 8000);
        const response = await fetch(gifUrl, { mode: 'cors', credentials: 'omit', referrerPolicy: 'no-referrer', signal: controller.signal });
        clearTimeout(timeout);
        if (response.ok) {
          const blob = await response.blob();
          const isGif = /image\/gif/i.test(blob.type) || /\.gif(?:$|[?#])/i.test(gifUrl);
          if (isGif && blob.size > 0 && blob.size <= 8 * 1024 * 1024) {
            profileGifAsset = { dataUrl: await blobAsDataUrl(blob), mimeType: blob.type || 'image/gif', bytes: blob.size, sourceUrl: gifUrl };
          }
        }
      } catch (error) {
        console.info('[Apple Book · Backup] GIF could not be embedded; its source URL is preserved.', error && error.name ? error.name : 'fetch failed');
      }
    }
    const payload = {
      format: 'apple-book-profile-backup',
      version: 1,
      exportedAt: new Date().toISOString(),
      note: 'Contains your profile fields, profile GIF URL/style, an embedded GIF copy when CORS permits and the file is at most 8 MB, selected layout and local theme preferences. Passwords and authentication tokens are excluded.',
      profile,
      profileGifAsset,
      themes: collectThemeSettings(),
      brandDefaults: { accent: BRAND, accentDeep: BRAND_DARK }
    };
    download(payload);
    console.info('[Apple Book · Backup] Profile and theme settings exported. Authentication secrets excluded.');
  };

  const addBackupControl = () => {
    const host = document.querySelector('#ct');
    const route = window.R && window.R.p;
    if (!host || !window.cu || !window.cu() || !['tgset', 'set'].includes(route)) return;
    if (host.querySelector('#ab-profile-backup')) return;
    const panel = document.createElement('section');
    panel.id = 'ab-profile-backup';
    panel.className = 'c ab-profile-backup';
    panel.innerHTML = '<div class="ab-backup-copy"><span class="ab-backup-kicker">PERSONAL DATA</span><strong>Profile & theme backup</strong><p>Save your profile details, GIF settings, selected layout and local theme preferences to a JSON file.</p></div><button type="button" class="ab-backup-button" id="ab-backup-export">Export JSON <span aria-hidden="true">↗</span></button>';
    const style = document.createElement('style');
    style.id = 'ab-profile-backup-style';
    style.textContent = `
      #ab-profile-backup{display:flex;align-items:center;justify-content:space-between;gap:18px;margin:16px 0;padding:20px 21px;border:1px solid rgba(203,150,171,.2);border-radius:20px;background:radial-gradient(circle at 100% 0,rgba(143,41,71,.18),transparent 48%),linear-gradient(145deg,#2a1c26,#171219);box-shadow:0 14px 36px rgba(0,0,0,.2)}
      #ab-profile-backup .ab-backup-copy{min-width:0}#ab-profile-backup .ab-backup-kicker{display:block;color:#d28aa2;font-size:9px;font-weight:850;letter-spacing:.18em;margin-bottom:7px}#ab-profile-backup strong{display:block;color:#fff1f5;font-size:16px;letter-spacing:-.02em}#ab-profile-backup p{margin:6px 0 0;color:#bbaab2;font-size:12px;line-height:1.55;max-width:470px}
      #ab-profile-backup .ab-backup-button{flex:none;border:1px solid rgba(221,157,178,.35);border-radius:13px;padding:11px 15px;background:linear-gradient(135deg,#96304f,#622038);color:#fff;font:700 12px system-ui;cursor:pointer;box-shadow:0 8px 22px rgba(94,26,50,.24)}#ab-profile-backup .ab-backup-button:focus-visible{outline:2px solid #d58da5;outline-offset:3px}
      @media(max-width:540px){#ab-profile-backup{align-items:stretch;flex-direction:column}#ab-profile-backup .ab-backup-button{width:100%}}
    `;
    if (!document.getElementById(style.id)) document.head.appendChild(style);
    host.appendChild(panel);
    panel.querySelector('#ab-backup-export').addEventListener('click', exportBackup);
  };

  let queued = false;
  const schedule = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; addBackupControl(); });
  };
  new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('DOMContentLoaded', schedule);
  window.addEventListener('load', schedule);
  window.AppleBookBackup = { export: exportBackup };
  schedule();
})();
