/* Apple Book Chronicle module — Top 8, profile wall, vinyl player, scoped Custom CSS, bulletins.
 * Requires cloud.js (window.appleBookSupabase), the Chronicle SQL migration, and the core app globals.
 */
(function (window, document) {
  'use strict';
  const db = window.appleBookSupabase;
  const MAX_TOP = 8;
  const MAX_WALL = 100;
  const MAX_BULLETINS = 100;
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  const notify = (m) => { if (typeof window.toast === 'function') window.toast(m); else console.info('[Chronicle]', m); };
  const currentId = async () => {
    if (!db) throw new Error('Supabase client is unavailable.');
    const { data, error } = await db.auth.getUser();
    if (error) throw error;
    if (!data || !data.user) throw new Error('Sign in to use Chronicle.');
    return data.user.id;
  };
  const profileById = (id) => (window.S && Array.isArray(S.users) ? S.users.find(x => String(x.id) === String(id)) : null);
  const displayName = (p) => p ? (p.name || p.username || 'Member') : 'Member';
  const avatarUrl = (p) => p && (p.pic || p.avatar_url) ? (p.pic || p.avatar_url) : '';
  const validHttpsUrl = (value) => {
    try { const u = new URL(String(value), location.href); return u.protocol === 'https:' && (u.origin === location.origin || u.hostname.endsWith('.supabase.co')); }
    catch (_) { return false; }
  };
  const validGifUrl = (value) => {
    try {
      const u = new URL(String(value || '').trim());
      if (u.protocol !== 'https:' || !u.hostname || u.username || u.password || !/\.gif$/i.test(u.pathname)) return false;
      const host = u.hostname.toLowerCase().replace(/^\[|\]$/g, '');
      if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') || host.endsWith('.internal') || host === '0.0.0.0' || host === '::1') return false;
      if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(host)) {
        const a = host.split('.').map(Number);
        if (a.some(n => n < 0 || n > 255) || a[0] === 10 || a[0] === 127 || a[0] === 0 || (a[0] === 169 && a[1] === 254) || (a[0] === 192 && a[1] === 168) || (a[0] === 172 && a[1] >= 16 && a[1] <= 31)) return false;
      }
      if (/^f[cd][0-9a-f:]*$/i.test(host) || /^fe[89ab][0-9a-f:]*$/i.test(host)) return false;
      return true;
    } catch (_) { return false; }
  };
  const timeLabel = (value) => { const d = new Date(value); return Number.isNaN(d.getTime()) ? '' : d.toLocaleString('en-GB'); };
  const cssValueAllowed = (prop, value) => {
    const v = String(value).trim();
    if (!v || /[{}<>;\\]|url\s*\(|expression\s*\(|@import|javascript:|var\s*\(/i.test(v)) return false;
    if (prop === 'color' || prop === 'background-color' || prop === 'border-color') return /^(#[0-9a-f]{3,8}|rgba?\([\d\s.,%]+\)|hsla?\([\d\s.,%deg+-]+\)|[a-z]{3,20})$/i.test(v);
    if (prop === 'font-size') return /^(\d{1,2}(\.\d{1,2})?(px|rem|em|%))$/i.test(v) && parseFloat(v) <= 40;
    if (prop === 'text-align') return /^(left|right|center|justify)$/i.test(v);
    if (prop === 'border-radius') return /^(\d{1,2}(\.\d{1,2})?(px|rem|%))$/i.test(v) && parseFloat(v) <= 40;
    return false;
  };
  function sanitizeCustomCss(input) {
    const allowed = new Set(['color','background-color','border-color','font-size','text-align','border-radius']);
    const result = [];
    String(input || '').slice(0, 12000).split(';').forEach(part => {
      const i = part.indexOf(':'); if (i < 1) return;
      const prop = part.slice(0, i).trim().toLowerCase();
      const value = part.slice(i + 1).trim();
      if (allowed.has(prop) && cssValueAllowed(prop, value)) result.push([prop, value]);
    });
    return result;
  }
  function applyCustomCss(root, input) {
    if (!root) return;
    ['color','background-color','border-color','font-size','text-align','border-radius'].forEach(prop => root.style.removeProperty(prop));
    const declarations = sanitizeCustomCss(input);
    declarations.forEach(([prop, value]) => root.style.setProperty(prop, value));
  }
  function styleOnce() {
    if ($('#ab-chronicle-runtime-css')) return;
    const style = document.createElement('style');
    style.id = 'ab-chronicle-runtime-css';
    style.textContent = `
      .abx-chronicle-actions{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}
      .abx-chronicle-actions button,.abx-chronicle button,.abx-chronicle input[type=button]{border:1px solid var(--ln);border-radius:999px;padding:8px 13px;background:var(--sd);color:var(--tx);cursor:pointer}
      .abx-chronicle{display:grid;gap:14px;margin:16px 0;min-width:0;color:inherit}
      .abx-chronicle .abx-card{min-width:0}
      .abx-chronicle input,.abx-chronicle textarea,.abx-chronicle select{box-sizing:border-box;width:100%;max-width:100%;padding:10px 12px;border:1px solid var(--ab-line,#e7d9df);border-radius:12px;background:var(--ab-paper,#fff);color:inherit;font:inherit}
      .abx-chronicle textarea{min-height:84px;resize:vertical}
      .abx-chronicle .abx-form{display:grid;gap:9px}
      .abx-chronicle .abx-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
      .abx-chronicle .abx-row>*{min-width:0}
      .abx-chronicle .abx-error{color:#b42342;font-size:13px;min-height:1em}
      .abx-chronicle .abx-top8{grid-template-columns:repeat(4,minmax(0,1fr))}
      .abx-chronicle .abx-wall-post p,.abx-chronicle .abx-bulletin p{white-space:pre-wrap;overflow-wrap:anywhere;margin:0}
      .abx-chronicle .abx-inline-actions{display:flex;gap:6px;justify-content:flex-end;margin-top:8px}
      .abx-chronicle .abx-small{font-size:11px;color:var(--mu)}
      .abx-chronicle .abx-empty{padding:18px;text-align:center;color:var(--mu)}
      .abx-chronicle .abx-player-cover{width:68px;height:68px;object-fit:cover;border-radius:12px;background:var(--ab-panel,#f7f0f3)}
      .abx-chronicle .abx-vinyl{flex-wrap:wrap}
      .abx-chronicle .abx-vinyl audio{width:100%;max-width:360px}
      .abx-chronicle .abx-bulletin-feed{display:grid;gap:10px}
      @media(max-width:480px){.abx-chronicle .abx-top8{grid-template-columns:repeat(2,minmax(0,1fr))}}
    `;
    document.head.appendChild(style);
  }
  function createButton(label, action, extra) { return `<button class="abx-action" type="button" data-abx-action="${esc(action)}" ${extra || ''}>${esc(label)}</button>`; }
  async function getTop8(ownerId) {
    const { data, error } = await db.from('ab_chronicle_top_friends').select('friend_id,position').eq('owner_id', ownerId).order('position', { ascending: true }).limit(MAX_TOP);
    if (error) throw error;
    return data || [];
  }
  async function getWall(profileId) {
    const { data, error } = await db.from('ab_chronicle_wall_posts').select('id,profile_id,author_id,body,moderation_status,created_at,updated_at').eq('profile_id', profileId).eq('moderation_status','visible').order('created_at',{ascending:false}).limit(MAX_WALL);
    if (error) throw error;
    return data || [];
  }
  async function getSettings(profileId) {
    const { data, error } = await db.from('ab_chronicle_profile_settings').select('profile_id,player_enabled,player_track_title,player_artist,player_audio_url,player_cover_url,custom_css,layout').eq('profile_id',profileId).maybeSingle();
    if (error) throw error;
    return data || { profile_id:profileId, player_enabled:false, player_track_title:'', player_artist:'', player_audio_url:'', player_cover_url:'', custom_css:'', layout:{} };
  }
  async function getFriends(ownerId) {
    const { data, error } = await db.from('friendships').select('requester_id,recipient_id,status').eq('status','accepted').or(`requester_id.eq.${ownerId},recipient_id.eq.${ownerId}`).limit(500);
    if (error) throw error;
    const ids = (data || []).map(x => x.requester_id === ownerId ? x.recipient_id : x.requester_id);
    if (!ids.length) return [];
    const { data: people, error: pErr } = await db.from('profiles').select('id,username,handle,avatar_url,app_data').in('id',ids).limit(500);
    if (pErr) throw pErr;
    return (people || []).map(p => ({ id:p.id, name:(p.app_data && p.app_data.displayName) || p.username || p.handle || 'Member', username:p.username || '', pic:(p.app_data && p.app_data.pic) || p.avatar_url || '' }));
  }
  function topMarkup(rows, people, isOwner) {
    const map = new Map(people.map(p => [String(p.id),p]));
    const items = rows.map(row => {
      const p = map.get(String(row.friend_id)); if (!p) return '';
      const avatar = p.pic ? `<img src="${esc(p.pic)}" alt="${esc(p.name)}">` : `<div class="abx-friend-placeholder">${esc((p.name || '?').slice(0,1).toUpperCase())}</div>`;
      return `<div class="abx-friend">${avatar}<a href="#" data-abx-open-profile="${esc(p.id)}">${esc(p.name)}</a>${isOwner ? `<div class="abx-inline-actions"><button type="button" data-abx-move-friend="${esc(p.id)}" data-abx-direction="up" aria-label="Move ${esc(p.name)} up">↑</button><button type="button" data-abx-move-friend="${esc(p.id)}" data-abx-direction="down" aria-label="Move ${esc(p.name)} down">↓</button><button type="button" data-abx-remove-friend="${esc(p.id)}" aria-label="Remove ${esc(p.name)}">×</button></div>` : ''}</div>`;
    }).join('');
    return items || '<div class="abx-empty">Your favorites list is empty for now.</div>'; 
  }
  function wallMarkup(posts, ownerId, viewerId) {
    if (!posts.length) return '<div class="abx-empty">Nothing has been posted on this wall yet.</div>';
    return posts.map(post => {
      const author = profileById(post.author_id);
      const canDelete = String(post.author_id) === String(viewerId) || String(ownerId) === String(viewerId) || (window.mod && window.mod());
      return `<article class="abx-wall-post c"><div class="abx-post-meta"><b>${esc(displayName(author))}</b><time>${esc(timeLabel(post.created_at))}</time></div><p>${esc(post.body)}</p>${canDelete ? `<div class="abx-inline-actions"><button type="button" data-abx-delete-wall="${esc(post.id)}">Delete</button></div>` : ''}</article>`;
    }).join('');
  }
  function playerMarkup(settings, isOwner) {
    if (!settings.player_enabled) return isOwner ? '<p class="abx-muted">The music player is hidden. You can configure it below.</p>' : '<p class="abx-muted">This profile does not have a music entry yet.</p>'; 
    const cover = settings.player_cover_url && validHttpsUrl(settings.player_cover_url) ? `<img class="abx-player-cover" src="${esc(settings.player_cover_url)}" alt="Track cover" loading="lazy">` : '<div class="abx-record" aria-hidden="true"></div>';
    const audio = settings.player_audio_url && validHttpsUrl(settings.player_audio_url) ? `<audio controls preload="none" src="${esc(settings.player_audio_url)}"></audio>` : '<span class="abx-small">No audio source has been added yet.</span>'; 
    return `<div class="abx-vinyl">${cover}<div class="abx-player-info"><strong>${esc(settings.player_track_title || 'Untitled')}</strong><span class="abx-muted">${esc(settings.player_artist || 'Unknown artist')}</span>${audio}</div></div>`;
  }
  async function saveSettings(profileId, patch) {
    const uid = await currentId(); if (uid !== profileId) throw new Error('You can only change your own profile settings.');
    const current = await getSettings(profileId);
    const row = Object.assign({}, current, patch, { profile_id:profileId, updated_at:new Date().toISOString() });
    row.custom_css = sanitizeCustomCss(row.custom_css).map(([k,v]) => `${k}: ${v}`).join('; ');
    if (row.player_audio_url && !validHttpsUrl(row.player_audio_url)) throw new Error('Audio must be hosted over HTTPS on this site or in Supabase Storage.');
    if (row.player_cover_url && !validHttpsUrl(row.player_cover_url)) throw new Error('Cover art must be hosted over HTTPS on this site or in Supabase Storage.');
    const { error } = await db.from('ab_chronicle_profile_settings').upsert(row, { onConflict:'profile_id' });
    if (error) throw error;
    return row;
  }
  async function renderProfile(profileId, mount) {
    const viewerId = await currentId();
    const isOwner = viewerId === profileId;
    const [top, wall, settings, friends] = await Promise.all([getTop8(profileId),getWall(profileId),getSettings(profileId),getFriends(profileId)]);
    const root = document.createElement('section');
    root.className = 'abx-chronicle'; root.dataset.abxProfile = profileId;
    root.innerHTML = `
      <div class="abx-chronicle-actions"><strong>Chronicle</strong>${createButton('Bulletins','open-bulletins')}${isOwner ? createButton('Profile settings','toggle-settings') : ''}</div>
      <section class="abx-card c"><h3 class="abx-section-title">Top 8 Friends</h3><div class="abx-top8" data-abx-top8>${topMarkup(top,friends,isOwner)}</div>
        ${isOwner ? `<div class="abx-form" style="margin-top:12px"><label for="abx-add-friend">Add a friend to Top 8</label><div class="abx-row"><select id="abx-add-friend"><option value="">Choose a friend</option>${friends.filter(p=>!top.some(t=>t.friend_id===p.id)).map(p=>`<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}</select>${createButton('Add','add-friend')}</div><small class="abx-small">The order follows the sequence in which friends are added. Up to 8 friends.</small></div>` : ''}
      </section>
      <section class="abx-card c"><h3 class="abx-section-title">Vinyl Player</h3><div data-abx-player>${playerMarkup(settings,isOwner)}</div>
        ${isOwner ? `<form class="abx-form" data-abx-player-form style="margin-top:12px"><label>Track title<input name="title" maxlength="160" placeholder="A title for your music shelf" value="${esc(settings.player_track_title)}"></label><label>Artist<input name="artist" maxlength="160" placeholder="Who is playing on this profile?" value="${esc(settings.player_artist)}"></label><label>HTTPS audio URL<input name="audio" maxlength="2048" placeholder="Direct link to an audio file" value="${esc(settings.player_audio_url)}"></label><label>HTTPS cover image URL<input name="cover" maxlength="2048" placeholder="Image used as the record cover" value="${esc(settings.player_cover_url)}"></label><label><span><input style="width:auto" type="checkbox" name="enabled" ${settings.player_enabled?'checked':''}> Enable player</span></label><button class="abx-action" type="submit">Save player</button></form>` : ''}
      </section>
      <section class="abx-card c"><h3 class="abx-section-title">Profile Wall</h3>
        <form class="abx-form" data-abx-wall-form><label for="abx-wall-body">Leave a post</label><textarea id="abx-wall-body" name="body" maxlength="2000" required placeholder="Leave a note for the profile owner…"></textarea><button class="abx-action" type="submit">Publish</button></form>
        <div class="abx-wall-list" data-abx-wall style="margin-top:12px">${wallMarkup(wall,profileId,viewerId)}</div>
      </section>
      ${isOwner ? `<section class="abx-card c abx-hidden" data-abx-settings><h3 class="abx-section-title">Profile appearance</h3><form class="abx-form" data-abx-css-form><label>Allowed custom CSS<textarea name="css" maxlength="12000" placeholder="color: #6a505b; background-color: #f5f7fa; border-radius: 16px">${esc(settings.custom_css || '')}</textarea></label><small class="abx-small">Only color, background-color, border-color, font-size (up to 40px), text-align, and border-radius (up to 40px) are allowed. Selectors, URLs, imports, and external resources are not allowed.</small><button class="abx-action" type="submit">Save appearance</button></form></section>` : ''}
    `;
    applyCustomCss(root,settings.custom_css || '');
    const cssInput = $('[data-abx-css-form] textarea', root);
    if (cssInput) cssInput.addEventListener('input', () => applyCustomCss(root, cssInput.value));
    mount.appendChild(root);
    return root;
  }
  async function addTopFriend(root) {
    const ownerId = root.dataset.abxProfile; const uid = await currentId();
    if (uid !== ownerId) throw new Error('You do not have permission to do that.');
    const select = $('#abx-add-friend',root); const friendId = select && select.value;
    if (!friendId) throw new Error('Choose a friend.');
    const rows = await getTop8(ownerId);
    if (rows.length >= MAX_TOP) throw new Error('Top 8 already contains eight friends.');
    const friends = await getFriends(ownerId);
    if (!friends.some(p => p.id === friendId)) throw new Error('Only accepted friends can be added to Top 8.');
    const { error } = await db.from('ab_chronicle_top_friends').insert({ owner_id:ownerId, friend_id:friendId, position:rows.length+1 });
    if (error) throw error;
    await refreshProfile(root);
  }
  async function moveTopFriend(root, friendId, direction) {
    const ownerId=root.dataset.abxProfile; const uid=await currentId();
    if(uid!==ownerId) throw new Error('You do not have permission to do that.');
    const rows=await getTop8(ownerId); const index=rows.findIndex(x=>x.friend_id===friendId);
    const next=index+(direction==='up'?-1:1); if(index<0||next<0||next>=rows.length)return;
    const ordered=rows.map(x=>x.friend_id); const tmp=ordered[index]; ordered[index]=ordered[next]; ordered[next]=tmp;
    const {error:delError}=await db.from('ab_chronicle_top_friends').delete().eq('owner_id',ownerId); if(delError)throw delError;
    const inserts=ordered.map((id,i)=>({owner_id:ownerId,friend_id:id,position:i+1}));
    const {error:insertError}=await db.from('ab_chronicle_top_friends').insert(inserts); if(insertError)throw insertError;
    await refreshProfile(root);
  }
  async function removeTopFriend(root, friendId) {
    const ownerId = root.dataset.abxProfile; const uid = await currentId();
    if (uid !== ownerId) throw new Error('You do not have permission to do that.');
    const { error } = await db.from('ab_chronicle_top_friends').delete().eq('owner_id',ownerId).eq('friend_id',friendId);
    if (error) throw error;
    const rows = await getTop8(ownerId);
    for (let i=0;i<rows.length;i++) {
      const { error: updateError } = await db.from('ab_chronicle_top_friends').update({ position:i+1 }).eq('owner_id',ownerId).eq('friend_id',rows[i].friend_id);
      if (updateError) throw updateError;
    }
    await refreshProfile(root);
  }
  async function refreshProfile(root) {
    const mount = root.parentNode; const id = root.dataset.abxProfile;
    if (!mount) return;
    root.remove(); await renderProfile(id,mount);
  }
  async function publishWall(root, body) {
    const profileId = root.dataset.abxProfile; const authorId = await currentId();
    const clean = String(body || '').trim(); if (!clean || clean.length > 2000) throw new Error('A post must contain between 1 and 2,000 characters.');
    const { error } = await db.from('ab_chronicle_wall_posts').insert({ profile_id:profileId, author_id:authorId, body:clean });
    if (error) throw error;
    await refreshProfile(root);
  }
  async function deleteWall(root, postId) {
    const uid = await currentId(); const profileId = root.dataset.abxProfile;
    const { error } = await db.from('ab_chronicle_wall_posts').delete().eq('id',postId).eq('profile_id',profileId);
    if (error) throw error;
    await refreshProfile(root);
  }
  async function renderBulletins(mount) {
    const uid = await currentId();
    const { data, error } = await db.from('ab_chronicle_bulletins').select('id,author_id,title,body,visibility,created_at,updated_at').order('created_at',{ascending:false}).limit(MAX_BULLETINS);
    if (error) throw error;
    const root = document.createElement('section'); root.className='abx-chronicle'; root.dataset.abxBulletins='true';
    root.innerHTML = `<section class="abx-card c"><h2 class="abx-section-title">Create a Bulletin</h2><form class="abx-form" data-abx-bulletin-form><label>Title<input name="title" maxlength="160" required></label><label>Text<textarea name="body" maxlength="5000" required></textarea></label><label>Visibility<select name="visibility"><option value="public">Public</option></select></label><button class="abx-action" type="submit">Publish</button></form></section>
      <section class="abx-card c"><h2 class="abx-section-title">Bulletin Feed</h2><div class="abx-bulletin-feed">${(data||[]).map(b=>{const author=profileById(b.author_id);const own=b.author_id===uid;return `<article class="abx-bulletin c"><div class="abx-post-meta"><b>${esc(displayName(author))}</b><time>${esc(timeLabel(b.created_at))}</time></div><h3>${esc(b.title)}</h3><p>${esc(b.body)}</p>${own?`<div class="abx-inline-actions"><button type="button" data-abx-delete-bulletin="${esc(b.id)}">Delete</button></div>`:''}</article>`}).join('') || '<div class="abx-empty">There are no bulletins yet.</div>'}</div></section>`;
    mount.appendChild(root); return root;
  }
  async function publishBulletin(root, form) {
    const uid=await currentId(); const fd=new FormData(form); const title=String(fd.get('title')||'').trim(); const body=String(fd.get('body')||'').trim(); const visibility='public';
    if(!title||title.length>160||!body||body.length>5000) throw new Error('Check the bulletin title and text.');
    const {error}=await db.from('ab_chronicle_bulletins').insert({author_id:uid,title,body,visibility}); if(error)throw error;
    await refreshBulletins(root);
  }
  async function refreshBulletins(root) { const mount=root.parentNode; if(!mount)return; root.remove(); await renderBulletins(mount); }
  async function deleteBulletin(root,id) { const uid=await currentId(); const {error}=await db.from('ab_chronicle_bulletins').delete().eq('id',id).eq('author_id',uid); if(error)throw error; await refreshBulletins(root); }
  function mountProfileAddon() {
    const ct=$('#ct'); if(!ct || !window.R || R.p!=='prof' || !R.a || !window.appleBookSupabase) return;
    if(ct.querySelector('[data-abx-profile]')) return;
    const user=profileById(R.a); if(!user)return;
    const actions=document.createElement('div'); actions.className='abx-chronicle-actions';
    const button=document.createElement('button'); button.type='button'; button.textContent='Open Chronicle'; button.dataset.abxAction='mount-profile'; actions.appendChild(button);
    const host=document.createElement('div'); host.dataset.abxProfileHost='true';
    const profileContent=ct.querySelector('#lay .lay-main') || ct.querySelector('.profile,.prof,.abx-profile') || ct;
    profileContent.appendChild(actions); profileContent.appendChild(host);
  }
  function renderCustomRoute() {
    if (!window.R || (R.p!=='chronicleBulletins' && R.p!=='chronicleHome')) return false;
    const ct=$('#ct'); if(!ct)return true;
    const oldTheme=document.getElementById('chronicle-route-theme'); if(oldTheme)oldTheme.remove();
    const activeId=(R.a || ((typeof window.cu==='function'&&window.cu())||{}).id || '');
    const activeProfile=profileById(activeId);
    if(R.p==='chronicleHome'){
      ct.innerHTML='<div id="chronicle-home-page" class="abx-chronicle abx-chronicle-home"><section class="abx-card c"><p class="abx-small">APPLE BOOK · PERSONAL NOTES</p><h1>Chronicle</h1><p class="abx-muted">Personal profiles, wall posts, and a shared bulletin feed.</p><div class="abx-chronicle-actions"><button class="abx-action" type="button" data-abx-action="my-profile">My Profile</button><button class="abx-action" type="button" data-abx-action="open-bulletins">Bulletins</button><button class="abx-action" type="button" data-abx-action="open-people">People</button></div></section><section class="abx-card c"><h2 class="abx-section-title">Personal Pages</h2><p class="abx-muted">Choose a member from the People list to open their page and leave a post.</p></section></div>';
      if(activeProfile&&activeProfile.layout&&activeProfile.layout.css&&window.TG&&typeof TG.scopeLayoutCss==='function'){
        const st=document.createElement('style');st.id='chronicle-route-theme';st.textContent=TG.scopeLayoutCss(TG.profileLayoutCss(activeProfile.layout),'#chronicle-home-page');document.head.appendChild(st);
      }
      return true;
    }
    ct.innerHTML='<div id="chronicle-bulletin-page" class="abx-chronicle abx-chronicle-page"><div class="abx-chronicle-actions"><h1>Bulletins</h1><button class="abx-action" type="button" data-abx-action="back-profile">← Back to profile</button></div><div data-abx-bulletin-route></div></div>';
    if(activeProfile&&activeProfile.layout&&activeProfile.layout.css&&window.TG&&typeof TG.scopeLayoutCss==='function'){
      const st=document.createElement('style');st.id='chronicle-route-theme';st.textContent=TG.scopeLayoutCss(TG.profileLayoutCss(activeProfile.layout),'#chronicle-bulletin-page');document.head.appendChild(st);
    }
    renderBulletins($('[data-abx-bulletin-route]',ct)).then(()=>{if(activeProfile&&activeProfile.layout&&window.TG&&typeof TG.layoutPlaceholders==='function')TG.layoutPlaceholders(ct,activeProfile.layout);if(window.TG&&typeof TG.ensureControlContrast==='function')TG.ensureControlContrast(ct)}).catch(e=>{console.error(e);notify(e.message||'Could not load bulletins.');});
    return true;
  }
  function handleClick(event) {
    const target=event.target.closest('[data-abx-action],[data-abx-delete-wall],[data-abx-remove-friend],[data-abx-move-friend],[data-abx-open-profile],[data-abx-delete-bulletin]');
    if(!target)return;
    const root=target.closest('[data-abx-profile],[data-abx-bulletins]');
    const action=target.dataset.abxAction;
    if(target.dataset.abxOpenProfile){event.preventDefault();if(typeof window.A==='function')window.A('go','prof',target.dataset.abxOpenProfile);return;}
    if(action==='mount-profile'){
      const host=target.parentNode.nextElementSibling; const profileId=host && host.parentNode ? (window.R&&R.a) : null;
      if(host && !host.firstChild) renderProfile(profileId,host).catch(e=>notify(e.message||'Could not load Chronicle.'));
      target.disabled=true; target.textContent='Chronicle is open'; return;
    }
    if(action==='open-bulletins'){if(typeof window.A==='function')window.A('go','chronicleBulletins',root&&root.dataset.abxProfile||((typeof window.cu==='function'&&window.cu())||{}).id);return;}
    if(action==='back-chronicle'){if(typeof window.A==='function')window.A('go','chronicleHome');return;}
    if(action==='my-profile'){const me=typeof window.cu==='function'?window.cu():null;if(me&&typeof window.A==='function')window.A('go','prof',me.id);else notify('Could not identify the profile.');return;}
    if(action==='open-people'){if(typeof window.TG==='object'&&typeof TG.tab==='function')TG.tab('contacts');else if(typeof window.A==='function')window.A('go','tgcontacts');return;}
    if(action==='toggle-settings'){const panel=$('[data-abx-settings]',root);if(panel)panel.classList.toggle('abx-hidden');return;}
    if(action==='add-friend'){addTopFriend(root).catch(e=>notify(e.message||'Could not add friend.'));return;}
    if(target.dataset.abxRemoveFriend){removeTopFriend(root,target.dataset.abxRemoveFriend).catch(e=>notify(e.message||'Could not remove friend.'));return;}
    if(target.dataset.abxMoveFriend){moveTopFriend(root,target.dataset.abxMoveFriend,target.dataset.abxDirection).catch(e=>notify(e.message||'Could not reorder friends.'));return;}
    if(target.dataset.abxDeleteWall){deleteWall(root,target.dataset.abxDeleteWall).catch(e=>notify(e.message||'Could not delete the post.'));return;}
    if(target.dataset.abxDeleteBulletin){deleteBulletin(root,target.dataset.abxDeleteBulletin).catch(e=>notify(e.message||'Could not delete the bulletin.'));return;}
    if(action==='back-profile'){if(typeof window.A==='function')window.A('go','prof',(window.R&&R.a)||((typeof window.cu==='function'&&window.cu())||{}).id);return;}
  }
  function handleSubmit(event) {
    const form=event.target;
    if(form.matches('[data-abx-wall-form]')){event.preventDefault();const root=form.closest('[data-abx-profile]');publishWall(root,new FormData(form).get('body')).then(()=>notify('Post published.')).catch(e=>notify(e.message||'Could not publish the post.'));}
    if(form.matches('[data-abx-player-form]')){event.preventDefault();const root=form.closest('[data-abx-profile]');const fd=new FormData(form);const profileId=root.dataset.abxProfile;saveSettings(profileId,{player_enabled:fd.get('enabled')==='on',player_track_title:String(fd.get('title')||'').trim(),player_artist:String(fd.get('artist')||'').trim(),player_audio_url:String(fd.get('audio')||'').trim(),player_cover_url:String(fd.get('cover')||'').trim()}).then(()=>refreshProfile(root)).then(()=>notify('Player saved.')).catch(e=>notify(e.message||'Could not save the player.'));}
    if(form.matches('[data-abx-css-form]')){event.preventDefault();const root=form.closest('[data-abx-profile]');const profileId=root.dataset.abxProfile;const clean=sanitizeCustomCss(new FormData(form).get('css')).map(([k,v])=>`${k}: ${v}`).join('; ');saveSettings(profileId,{custom_css:clean}).then(()=>refreshProfile(root)).then(()=>notify('Appearance saved.')).catch(e=>notify(e.message||'Could not save CSS.'));}
    if(form.matches('[data-abx-bulletin-form]')){event.preventDefault();const root=form.closest('[data-abx-bulletins]');publishBulletin(root,form).then(()=>notify('Bulletin published.')).catch(e=>notify(e.message||'Could not publish the bulletin.'));}
  }
  function init() {
    styleOnce();
    document.addEventListener('click',handleClick);
    document.addEventListener('submit',handleSubmit);
    if(typeof window.render==='function'&&!window.render.__chronicleWrapped){
      const original=window.render;
      const wrapped=function(){
        if(window.R&&(R.p==='chronicleBulletins'||R.p==='chronicleHome')){
          const u=typeof window.cu==='function'?window.cu():null;
          if(!u){window.R={p:'login'};return original.apply(this,arguments);}
          renderCustomRoute();return;
        }
        const result=original.apply(this,arguments);
        setTimeout(mountProfileAddon,0);
        return result;
      };
      wrapped.__chronicleWrapped=true;window.render=wrapped;
    }
  }
  window.AppleBookChronicle={version:'3.0.0',sanitizeCustomCss:sanitizeCustomCss,validGifUrl:validGifUrl,renderProfile:renderProfile,renderBulletins:renderBulletins,openBulletins:function(){if(typeof window.A==='function')window.A('go','chronicleBulletins',((typeof window.cu==='function'&&window.cu())||{}).id);}};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})(window,document);
