/* Apple Book interface upgrade — chats-first navigation and cloud-backed feature spaces.
   Requires cloud.js (window.appleBookSupabase) and the migration in APPLEBOOK-UPGRADE.sql. */
(function () {
  'use strict';
  const db = window.appleBookSupabase;
  if (!db) { console.error('Apple Book upgrade: Supabase client is missing.'); return; }
  const $ = (s, root=document) => root.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const say = s => typeof toast === 'function' ? toast(s) : alert(s);
  const icons = {
    menu:'<svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h16"/></svg>',
    close:'<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    mic:'<svg viewBox="0 0 24 24"><path d="M12 2a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z"/><path d="M6 11a6 6 0 0 0 12 0M12 17v4M9 21h6"/></svg>',
    stop:'<svg viewBox="0 0 24 24"><rect x="7" y="7" width="10" height="10" rx="2"/></svg>',
    logout:'<svg viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5M21 12H9"/></svg>',
    chats:'<svg viewBox="0 0 24 24"><path d="M20 11.5a7.5 7.5 0 0 1-8 7.5 8.8 8.8 0 0 1-3.5-.7L4 20l1.5-3.5A7.2 7.2 0 0 1 4 12c0-4.1 3.6-7.5 8-7.5s8 3.1 8 7z"/><path d="M8 10h8M8 14h5"/></svg>',
    feed:'<svg viewBox="0 0 24 24"><path d="M4 4h16v16H4zM8 8h8M8 12h8M8 16h5"/></svg>',
    friends:'<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M16 5.5a3 3 0 0 1 0 5.8M18 14c2 .7 3 2.6 3 5"/></svg>',
    groups:'<svg viewBox="0 0 24 24"><circle cx="8" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M2 20c0-3.5 2.5-6 6-6s6 2.5 6 6M15 15c3.5-.5 6 1.5 7 4"/></svg>',
    channels:'<svg viewBox="0 0 24 24"><path d="M4 5h16v14H4zM8 9h8M8 13h5"/></svg>',
    diary:'<svg viewBox="0 0 24 24"><path d="M5 4h14v16H5zM8 8h8M8 12h8M8 16h5"/></svg>',
    soul:'<svg viewBox="0 0 24 24"><path d="M12 20S4 15 4 9a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11z"/></svg>',
    dreams:'<svg viewBox="0 0 24 24"><path d="M16 3a8 8 0 1 0 5 14A9 9 0 0 1 16 3zM5 4v4M3 6h4M18 19v3M16.5 20.5h3"/></svg>',
    gifts:'<svg viewBox="0 0 24 24"><path d="M3 10h18v11H3zM2 6h20v4H2zM12 6v15M12 6H8a2 2 0 1 1 2-2c0 1.1 2 2 2 2zm0 0h4a2 2 0 1 0-2-2c0 1.1-2 2-2 2z"/></svg>'
  };
  const featureDefs = [
    ['soul','Anonymous Soul Room','Share a feeling without a public name. Bullying, threats and pressure are not allowed.','soul'],
    ['diary','Life Diary','Personal notes, key dates, memories and achievements. Visible only to you by default.','diary'],
    ['thoughts','Discussions','Open discussions about school, city life, studies, projects and hobbies.','friends'],
    ['future','Letter to Future Me','Personal letters with an opening date. For now the letter is stored in your account; automatic delivery to other people needs a separate service.','diary'],
    ['interests','People by Interests','Find people by shared interests and their stated city or region. Exact location is never used.','friends'],
    ['real','Real Life Only','A place for everyday, unretouched photos — honesty relies on the author’s own word.','feed'],
    ['voice','Voice Without a Face','Short thoughts and stories. Text posts are available; audio recording needs separate storage.','chats'],
    ['dreams','Dream Room','Goals and plans you can share and get support for.','dreams'],
    ['noads','Ad-free','Apple Book has no ad blocks.','feed'],
    ['stories','Story Calendar','Small moments from life, collected by date.','diary'],
    ['gifts','Secret Gift','An anonymous card or kind wish. The author is hidden from the recipient but visible to moderators.','gifts'],
    ['legacy','Memory Archive','Personal thoughts and memories for the future. Private by default; sharing with family needs separate confirmation and a service.','diary'],
    ['daily','Page of the Day','One question every day — share a thought, see the community’s answers and build your story.','feed']
  ];
  const navGroups = [
    ['Social', [['chats','Chats','chats'],['feed','Feed','feed'],['friends','Friends','friends'],['groups','Groups','groups'],['channels','Channels','channels']]],
    ['Spaces', [['soul','Soul Room','soul'],['diary','Life Diary','diary'],['thoughts','Discussions','friends'],['future','Future Letter','diary'],['interests','People by Interests','friends'],['real','Real Life','feed'],['voice','Voice Without a Face','chats'],['dreams','Dream Room','dreams'],['stories','Story Calendar','diary'],['gifts','Secret Gift','gifts'],['legacy','Memory Archive','diary']]],
    ['Account', [['calls','Calls','chats'],['set','Settings','diary'],['admin','Administration','friends']]]
  ];
  let menuOpen = false, communityCache = [], featureCache = [], activeCommunity = null, communityRealtime = null;
  let originalChrome = window.chrome, originalRender = window.render, originalA = window.A;
  function icon(name){return icons[name] || icons.feed;}
  function ensureShell(){
    const head = $('#hi'), side = $('#sd'), main = $('#mn');
    if (!head || !main) return;
    const brand=$('#lg'); if(brand && !brand.dataset.abxBrand){brand.dataset.abxBrand='1';brand.innerHTML='<img src="./assets/applebook-avatar-3d.png" alt="" style="width:28px;height:28px;object-fit:contain;border-radius:7px;flex:none;vertical-align:middle"/><span>apple<span style="font-weight:400;opacity:.88">book</span></span>';brand.setAttribute('aria-label','Apple Book');}
    if (!$('#abx-menu-button')) {
      const b=document.createElement('button'); b.id='abx-menu-button'; b.type='button'; b.setAttribute('aria-label','Open menu'); b.setAttribute('aria-expanded','false'); b.innerHTML=icon('menu'); b.addEventListener('click',toggleMenu); head.insertBefore(b,head.firstChild);
    }
    if (!$('#abx-menu-overlay')) {
      const overlay=document.createElement('div'); overlay.id='abx-menu-overlay'; overlay.innerHTML='<div id="abx-menu-panel" role="dialog" aria-label="Navigation"><div class="abx-menu-head"><b><img src="./assets/applebook-avatar-3d.png" alt="" style="width:26px;height:26px;object-fit:contain;border-radius:6px;vertical-align:-6px;margin-right:7px"/>apple<span>book</span></b><button type="button" id="abx-menu-close" aria-label="Close">&times;</button></div><div id="abx-menu-items"></div><div class="abx-menu-foot">Apple Book · ad-free</div></div>';
      overlay.addEventListener('click',e=>{if(e.target===overlay)toggleMenu(false)}); document.body.appendChild(overlay); $('#abx-menu-close').addEventListener('click',()=>toggleMenu(false));
    }
    if (side) side.style.display='none';
    main.classList.add('abx-main');
    const items=$('#abx-menu-items');
    items.innerHTML=navGroups.map(([title,links])=>'<section><h4>'+esc(title)+'</h4>'+links.map(([page,label,ico])=>'<button class="abx-nav-item" data-page="'+page+'"><span class="abx-nav-ico">'+icon(ico)+'</span><span>'+esc(label)+'</span></button>').join('')+'</section>').join('');
    items.querySelectorAll('[data-page]').forEach(b=>b.addEventListener('click',()=>{const p=b.dataset.page;toggleMenu(false);if(p==='admin'&&typeof mod==='function'&&!mod()){say('Not enough permissions.');return;}window.A('go',p);}));
  }
  function toggleMenu(force){menuOpen=typeof force==='boolean'?force:!menuOpen;const o=$('#abx-menu-overlay');if(o)o.classList.toggle('open',menuOpen);document.body.classList.toggle('abx-menu-open',menuOpen);const btn=$('#abx-menu-button');if(btn){btn.innerHTML=icon(menuOpen?'close':'menu');btn.setAttribute('aria-expanded',menuOpen?'true':'false');btn.classList.toggle('is-open',menuOpen);}}
  function addStyles(){if($('#abx-styles'))return;const s=document.createElement('style');s.id='abx-styles';s.textContent=`
    :root{--bg:#eee7e8;--cd:#fffdfd;--tx:#30272a;--mu:#827276;--ln:#e2d2d6;--bl:#70263a;--bl2:#4c1727;--sd:#f5e9ec;--ok:#397a58;--er:#b23b4b}
    :root[data-theme="dark"]{--bg:#171216;--cd:#241a20;--tx:#f2e8ec;--mu:#bdaab1;--ln:#49343d;--sd:#34242c;--bl:#b75b76;--bl2:#8e3b55}
    body{font-family:Inter,system-ui,-apple-system,"Segoe UI",sans-serif;background:var(--bg);color:var(--tx)}
    #hd{position:relative;background:linear-gradient(120deg,var(--abx-header,#8a3049) 0%,#5a1d2e 55%,#3c1120 100%);box-shadow:0 6px 28px #2a0b1540;overflow:hidden}
    #hd::before{content:'';position:absolute;inset:0;background:linear-gradient(100deg,transparent 30%,#ffffff14 48%,transparent 66%);pointer-events:none}
    #hd::after{content:'';position:absolute;left:0;right:0;bottom:0;height:1px;background:linear-gradient(90deg,transparent,#ffffff40,transparent)}
    #hi{max-width:1280px;min-height:64px;gap:14px;padding:9px 18px;align-items:center}
    #lg{display:flex!important;align-items:center;gap:9px!important}
    #lg,#lg span{font-family:Georgia,serif!important;font-weight:700!important;font-size:26px!important;letter-spacing:-.7px;background:linear-gradient(100deg,#e7c3cb,#9a97a0,#c6788f,#e7c3cb);background-size:260% auto;-webkit-background-clip:text;background-clip:text;color:transparent;animation:abxShine 6s linear infinite}
    #lg span{font-weight:400!important;opacity:.92}
    @keyframes abxShine{to{background-position:260% center}}
    @media(prefers-reduced-motion:reduce){#lg,#lg span,.abx-menu-head b{animation:none!important}}
    #lg img{width:30px;height:30px;object-fit:contain;border-radius:8px;box-shadow:0 2px 8px #0003;flex:none}
    #abx-menu-button{display:grid;place-items:center;width:42px;height:42px;border:1px solid #ffffff45;border-radius:14px;background:linear-gradient(145deg,#ffffff28,#ffffff0b);color:white;cursor:pointer;box-shadow:inset 0 1px #ffffff25,0 5px 14px #21061130;transition:transform .18s,box-shadow .18s,background .18s;flex:none}
    #abx-menu-button:hover{transform:translateY(-2px);box-shadow:inset 0 1px #ffffff30,0 8px 20px #21061150}
    #abx-menu-button.is-open{background:linear-gradient(145deg,#ffffff3a,#ffffff14)}
    #abx-menu-button svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;transition:transform .22s ease}
    #abx-menu-button.is-open svg{transform:rotate(90deg)}
    #hs{display:flex;align-items:center;height:42px;flex:1;min-width:140px;max-width:320px}
    #hs input{height:42px;box-sizing:border-box;border:1px solid #ffffff2c;border-radius:21px;padding:0 16px;background:#ffffff1c;color:#fff;font-size:13px;transition:background .18s,box-shadow .18s}
    #hs input::placeholder{color:#f3dde3cc}
    #hs input:focus{outline:none;background:#ffffff2c;box-shadow:0 0 0 3px #ffffff22}
    #hi{flex-wrap:nowrap!important}
    #hs{min-width:70px!important;flex-shrink:3}
    #nv{display:flex;gap:6px;align-items:center;flex:none}
    #nv a{flex:none;display:inline-flex;align-items:center;justify-content:center;gap:6px;height:40px;min-width:40px;padding:0 13px;border-radius:13px;background:#ffffff13;border:1px solid #ffffff20;box-shadow:inset 0 1px #ffffff12;color:#fff;font-weight:600;font-size:12.5px;white-space:nowrap;transition:transform .16s,background .16s,box-shadow .16s}
    #nv a[title="Friends"],#nv a[title="Messages"],#nv a[title="Notifications"]{padding:0;width:40px}
    #nv a svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;flex:none}
    #nv a:hover{background:#ffffff28;transform:translateY(-2px);box-shadow:0 6px 14px #21061140}
    @media(max-width:560px){#nv a span:not(.n){display:none}#nv a{min-width:40px;width:40px;padding:0}#hs{display:none}}
    #bn{background:linear-gradient(100deg,#4b1425,#7a3046,#4b1425);color:#fff;letter-spacing:.2px;box-shadow:0 5px 20px #3b10201c}
    #mn.abx-main{max-width:1120px;display:block;margin:22px auto;padding:0 16px}#ct{width:100%;max-width:100%}
    .c,.abx-card{border:1px solid var(--ln);border-radius:16px;box-shadow:0 7px 25px #4b17200b;background:var(--cd)}
    h2{color:var(--bl);font-size:21px;letter-spacing:-.3px}.b{background:var(--bl);border-radius:10px;padding:9px 15px}.b:hover{background:var(--bl2)}.b.g{background:var(--sd);color:var(--tx)}
    #abx-menu-overlay{position:fixed;inset:0;z-index:1000;background:#16080db0;opacity:0;visibility:hidden;transition:opacity .24s ease,visibility .24s ease}#abx-menu-overlay.open{opacity:1;visibility:visible}
    #abx-menu-panel{position:absolute;inset:0 auto 0 0;width:min(350px,88vw);overflow:auto;background:var(--cd);padding:20px 16px;box-shadow:15px 0 50px #0003;transform:translateX(-100%);transition:transform .28s cubic-bezier(.2,.8,.2,1)}#abx-menu-overlay.open #abx-menu-panel{transform:translateX(0)}
    .abx-menu-head{display:flex;align-items:center;justify-content:space-between;padding:4px 4px 18px;border-bottom:1px solid var(--ln)}.abx-menu-head b{display:flex;align-items:center;font:700 23px Georgia,serif;background:linear-gradient(100deg,#9d5368,#8a8690,#682338,#9d5368);background-size:260% auto;-webkit-background-clip:text;background-clip:text;color:transparent;animation:abxShine 6s linear infinite}.abx-menu-head b span{font-weight:400;opacity:.85;margin-left:1px}.abx-menu-head button{display:grid;place-items:center;border:0;background:var(--sd);border-radius:11px;width:38px;height:38px;color:var(--tx);cursor:pointer;transition:background .15s}.abx-menu-head button:hover{background:var(--ln)}.abx-menu-head button svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round}
    #abx-menu-items section{padding:16px 0 8px;border-bottom:1px solid var(--ln)}#abx-menu-items section:last-child{border-bottom:0}#abx-menu-items h4{margin:0 10px 9px;color:var(--mu);font-size:10.5px;font-weight:800;text-transform:uppercase;letter-spacing:1.4px}
    .abx-nav-item{display:flex;align-items:center;gap:13px;width:100%;border:0;background:transparent;color:var(--tx);padding:9px 10px;border-radius:13px;text-align:left;font:600 13.5px system-ui;cursor:pointer;transition:background .16s,transform .16s}
    .abx-nav-item:hover{background:var(--sd);transform:translateX(4px)}
    .abx-nav-item:active{transform:translateX(4px) scale(.98)}
    .abx-nav-item span{flex:1}
    .abx-nav-item .abx-nav-ico{display:grid;place-items:center;width:34px;height:34px;border-radius:11px;background:color-mix(in srgb,var(--bl) 14%,var(--sd));flex:none;transition:background .16s}
    .abx-nav-item:hover .abx-nav-ico{background:color-mix(in srgb,var(--bl) 24%,var(--sd))}
    .abx-nav-item svg{width:18px;height:18px;fill:none;stroke:var(--bl);stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
    .abx-menu-foot{padding:18px 10px 6px;color:var(--mu);font-size:11px;text-align:center}
    #abx-menu-panel{scrollbar-width:thin}#abx-menu-panel::-webkit-scrollbar{width:7px}#abx-menu-panel::-webkit-scrollbar-thumb{background:var(--ln);border-radius:4px}
    .abx-page{animation:abx-enter .25s ease both}.abx-page-head{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;margin:0 0 16px}.abx-page-head h2{margin:0}.abx-sub{color:var(--mu);margin:4px 0 0}.abx-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(235px,1fr));gap:12px}.abx-card{padding:16px;margin-bottom:12px}.abx-card h3{margin:0 0 6px;font-size:15px}.abx-card p{color:var(--mu);margin:5px 0 12px}.abx-field{margin:10px 0}.abx-field label{display:block;color:var(--mu);font-size:12px;font-weight:650;margin-bottom:4px}.abx-field input,.abx-field textarea,.abx-field select{margin:0;border-radius:10px}.abx-row{display:flex;gap:9px;flex-wrap:wrap;align-items:center}.abx-pill{display:inline-flex;align-items:center;border-radius:20px;background:var(--sd);color:var(--bl);padding:4px 9px;font-size:11px;font-weight:700}.abx-empty{padding:28px 14px;text-align:center;color:var(--mu);border:1px dashed var(--ln);border-radius:14px}.abx-item{padding:14px 0;border-bottom:1px solid var(--ln)}.abx-item:last-child{border:0}.abx-item h3{margin:0 0 5px}.abx-item small{color:var(--mu)}.abx-attachment-image{display:block;max-width:min(360px,100%);max-height:300px;object-fit:contain;border-radius:12px;margin:8px 0}.abx-file-link{display:inline-block;margin:8px 0;padding:9px 12px;background:var(--sd);border-radius:10px;color:var(--bl);text-decoration:none}
    .abx-community{display:flex;align-items:center;gap:12px;padding:13px;border:1px solid var(--ln);border-radius:13px;background:var(--cd);cursor:pointer;text-align:left;width:100%;color:var(--tx)}.abx-community:hover{background:var(--sd)}.abx-community-icon{width:42px;height:42px;border-radius:13px;background:var(--sd);display:grid;place-items:center;color:var(--bl)}.abx-community-icon svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.8}.abx-community-main{flex:1;min-width:0}.abx-community-main b{display:block}.abx-community-main small{color:var(--mu)}.abx-chat-log{max-height:52vh;overflow:auto;padding:8px}.abx-bubble{max-width:78%;padding:9px 12px;border-radius:14px;background:var(--sd);margin:7px 0}.abx-bubble.mine{margin-left:auto;background:var(--bl);color:white}.abx-bubble small{display:block;opacity:.7;font-size:10px}.abx-transition{animation:abx-enter .24s ease both}@keyframes abx-enter{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
    #abx-chat-mic{position:relative;overflow:hidden}
    #abx-chat-mic svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;vertical-align:-3px}
    #abx-chat-mic.recording{background:#b23b4b;color:#fff;animation:abx-mic-pulse 1.4s ease-in-out infinite}
    #abx-chat-mic .abx-mic-time{margin-left:6px;font-weight:700;font-variant-numeric:tabular-nums}
    @keyframes abx-mic-pulse{0%,100%{box-shadow:0 0 0 0 #b23b4b55}50%{box-shadow:0 0 0 7px #b23b4b00}}
    .abx-voice-msg{display:flex;align-items:center;gap:8px;margin:4px 0}
    .abx-voice-msg svg{width:18px;height:18px;flex:none;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;opacity:.8}
    .abx-voice-msg audio{height:34px;max-width:240px;border-radius:17px}
    @media(max-width:640px){#hi{padding:8px 10px;gap:8px}#lg{font-size:21px!important}#mn.abx-main{margin:12px auto;padding:0 9px}.abx-page-head{display:block}.abx-bubble{max-width:90%}#abx-chat-mic .abx-mic-time{display:none}}
  `;document.head.appendChild(s);}
  function pageHead(title,desc){return '<div class="abx-page-head"><div><h2>'+esc(title)+'</h2><p class="abx-sub">'+esc(desc||'')+'</p></div></div>';}
  async function userId(){const {data,error}=await db.auth.getUser();if(error||!data.user)throw new Error('Please sign in again.');return data.user.id;}
  function notifyErr(e){console.error('Apple Book feature:',e);say('Action failed: '+(e.message||e));}
  async function loadFeatures(key){let q;if(['diary','future','legacy'].includes(key)){const uid=await userId();q=db.from('applebook_features').select('id,feature_key,title,body,tags,visibility,scheduled_at,created_at,created_by').eq('feature_key',key).eq('created_by',uid);}else{q=db.from('applebook_feature_feed').select('*').eq('feature_key',key);}const {data,error}=await q.order('created_at',{ascending:false}).limit(100);if(error)throw error;featureCache=data||[];return featureCache;}
  async function createFeature(key){
    const title=($('#abx-title')?.value||'').trim().slice(0,100),body=($('#abx-body')?.value||'').trim().slice(0,4000),visibility=$('#abx-visibility')?.value||'public',tags=($('#abx-tags')?.value||'').split(',').map(x=>x.trim().slice(0,32)).filter(Boolean).slice(0,10),scheduled=$('#abx-date')?.value||null;
    if(!body){say('Add some text.');return;}
    if(['diary','future','legacy'].includes(key)&&visibility==='public'){say('Choose private access for a personal section.');return;}
    if(key==='future'&&!scheduled){say('Choose an opening date.');return;}
    if(scheduled&&new Date(scheduled).getTime()<Date.now()+60000){say('The opening date must be in the future.');return;}
    const uid=await userId();
    const {error}=await db.from('applebook_features').insert({feature_key:key,title:title||featureDefs.find(x=>x[0]===key)?.[1]||'Entry',body,visibility,tags,scheduled_at:scheduled?new Date(scheduled).toISOString():null,created_by:uid});
    if(error)throw error;say('Entry saved.');await drawPage(key);
  }
  function featureComposer(key){const privateOnly=['diary','future','legacy'].includes(key);return '<div class="abx-card"><h3>New entry</h3><div class="abx-field"><label>Title</label><input id="abx-title" maxlength="100" placeholder="Short title"></div><div class="abx-field"><label>Text</label><textarea id="abx-body" rows="4" maxlength="4000" placeholder="Write your story..."></textarea></div>'+(key==='thoughts'||key==='interests'?'<div class="abx-field"><label>Interests (comma separated)</label><input id="abx-tags" maxlength="300" placeholder="music, chess, books"></div>':'')+(key==='future'?'<div class="abx-field"><label>Letter opening date</label><input id="abx-date" type="datetime-local"></div>':'')+'<div class="abx-row"><div class="abx-field" style="flex:1;min-width:150px"><label>Who can see it</label><select id="abx-visibility">'+(privateOnly?'<option value="private" selected>Only me</option>':'<option value="public">All members</option><option value="private">Only me</option>')+'</select></div><button class="b" type="button" id="abx-publish">Publish</button></div></div>';}
  function featureItem(x,key){const anonymous=key==='soul'||key==='gifts';const author=anonymous?'Anonymous':(x.created_by?'Only you':(x.author_name||'Member'));const body=key==='future'&&x.scheduled_at&&new Date(x.scheduled_at)>new Date()?'Letter sealed until '+new Date(x.scheduled_at).toLocaleString('en-GB'):x.body;return '<article class="abx-item"><div class="abx-row"><h3>'+esc(x.title||'Untitled')+'</h3><span class="abx-pill">'+(x.visibility==='private'?'Personal':'Community')+'</span></div><small>'+author+' · '+new Date(x.created_at).toLocaleString('en-GB')+'</small><p>'+esc(body)+'</p></article>';}
  function dailyPromptCard(){const prompts=['Which small moment made your day better today?','Which skill would you like to learn this year?','Which book, game or music would you recommend to friends?','What new thing did you learn today?','Which place in your city is underrated?','Which kind act do you remember most?','If you could start one project today, what would it be?'];const day=Math.floor(Date.now()/86400000);const q=prompts[((day%prompts.length)+prompts.length)%prompts.length];return '<div class="abx-card abx-daily-card"><span class="abx-pill">QUESTION OF THE DAY · '+new Date().toLocaleDateString('en-GB')+'</span><h2>'+esc(q)+'</h2><p class="abx-sub">Answer with a post below and see how other members see this question.</p></div>';}
  async function drawFeature(key){const def=featureDefs.find(x=>x[0]===key);if(!def)return false;const root=$('#ct');root.innerHTML='<div class="abx-page">'+pageHead(def[1],def[2])+'<div class="abx-empty">Loading entries…</div></div>';let rows=await loadFeatures(key);const content=rows.length?rows.map(x=>featureItem(x,key)).join(''):'<div class="abx-empty">It’s quiet here. You can be the first.</div>';root.innerHTML='<div class="abx-page">'+pageHead(def[1],def[2])+(key==='daily'?dailyPromptCard():'')+((key==='translation'||key==='noads')?'<div class="abx-card"><h3>'+esc(def[1])+'</h3><p>'+esc(def[2])+'</p>'+(key==='translation'?'<p>Automatic translation will be enabled once a server provider is set up.</p>':'<span class="abx-pill">No ad blocks are used</span>')+'</div>':'')+(!['translation','noads','interests'].includes(key)?featureComposer(key):'')+(key==='interests'?'<div class="abx-card"><h3>My community profile</h3><p class="abx-sub">Tell us your hobbies, where you study and which city or area suits you. Exact location is never requested.</p><div class="abx-field"><label>My interests</label><input id="abx-my-interests" maxlength="300" placeholder="E.g. chess, programming, football, music"></div><div class="abx-field"><label>School or institution (optional)</label><input id="abx-my-school" maxlength="120" placeholder="School / lyceum / university name"></div><div class="abx-field"><label>City or area</label><input id="abx-my-region" maxlength="100" placeholder="E.g. Chernivtsi, center"></div><button class="b" id="abx-save-interests">Save details</button><span id="abx-interest-save-status" class="abx-sub"></span></div><div class="abx-card"><h3>Find members</h3><div class="abx-field"><label>Interest or hobby</label><input id="abx-interest-query" placeholder="E.g. chess, music, books"></div><div class="abx-field"><label>City or area (optional)</label><input id="abx-region-query" placeholder="E.g. Chernivtsi"></div><div class="abx-field"><label>School (optional)</label><input id="abx-school-query" placeholder="School name"></div><button class="b" id="abx-interest-search">Find members</button><div id="abx-interest-results"></div></div>':'')+'<div class="abx-card"><h3>Community posts</h3>'+content+'</div></div>';
    if(key==='interests'){const meUser=typeof cu==='function'?cu():null;$('#abx-my-interests').value=meUser?.interests||'';$('#abx-my-school').value=meUser?.school||'';$('#abx-my-region').value=meUser?.home||'';$('#abx-save-interests').onclick=saveInterestProfile;$('#abx-interest-search').onclick=()=>searchInterests().catch(notifyErr);}
    root.querySelectorAll('[data-support]').forEach(b=>b.remove());return true;}
  async function saveInterestProfile(){const u=typeof cu==='function'?cu():null;if(!u)throw new Error('Please sign in first.');u.interests=$('#abx-my-interests').value.trim();u.school=$('#abx-my-school').value.trim();u.home=$('#abx-my-region').value.trim();if(typeof save==='function')save();if(typeof saveCloudNow==='function')saveCloudNow();$('#abx-interest-save-status').textContent='Details saved.';say('Community profile updated.');}
  async function searchInterests(){const q=($('#abx-interest-query').value||'').trim();const region=($('#abx-region-query').value||'').trim().toLowerCase();const school=($('#abx-school-query').value||'').trim().toLowerCase();if(!q&&!region&&!school){say('Enter at least an interest, city or school.');return;}let query=db.from('profiles').select('id,username,interest,app_data').limit(2000);if(q)query=query.ilike('interest','%'+q.replace(/[%,]/g,' ').replace(/_/g,' ')+'%');const {data:people,error}=await query;if(error)throw error;const selfId=(typeof cu==='function'&&cu())?cu().id:null;const matches=(people||[]).filter(p=>{if(p.id===selfId)return false;const d=p.app_data||{};const home=String(d.home||'').toLowerCase(),schoolName=String(d.school||'').toLowerCase();return (!region||home.includes(region))&&(!school||schoolName.includes(school));});const cards=matches.map(p=>{const d=p.app_data||{};return '<div class="abx-item"><div class="abx-row"><b>'+esc(d.displayName||p.username||'Member')+'</b><span class="abx-pill">Community member</span></div><p>'+esc(p.interest||'No interests listed')+'</p><small>'+esc([d.school,d.home].filter(Boolean).join(' · '))+'</small></div>';});$('#abx-interest-results').innerHTML=cards.length?cards.join(''):'<p class="abx-sub">No matching members yet. Try changing your search.</p>'; }
  async function loadCommunities(type){const {data,error}=await db.from('applebook_communities').select('id,kind,title,description,visibility,owner_id,created_at').eq('kind',type).order('created_at',{ascending:false}).limit(100);if(error)throw error;communityCache=data||[];return communityCache;}
  async function drawCommunities(type){const title=type==='group'?'Groups':'Channels';$('#ct').innerHTML='<div class="abx-page">'+pageHead(title,type==='group'?'Chat in group chats.':'Channel posts and subscriptions.')+'<div class="abx-card"><h3>Create '+(type==='group'?'group':'channel')+'</h3><div class="abx-field"><label>Name</label><input id="abx-community-title" maxlength="60" placeholder="Name"></div><div class="abx-field"><label>Description</label><textarea id="abx-community-desc" rows="2" maxlength="1000" placeholder="What this space is about"></textarea></div><div class="abx-row"><select id="abx-community-visibility" style="max-width:180px"><option value="public">Public</option><option value="private">Private</option></select><button class="b" id="abx-community-create">Create</button></div></div><div class="abx-grid" id="abx-community-list"><div class="abx-empty">Loading…</div></div></div>';
    $('#abx-community-create').onclick=()=>createCommunity(type).catch(notifyErr);const rows=await loadCommunities(type);$('#abx-community-list').innerHTML=rows.length?rows.map(x=>'<button class="abx-community" data-community="'+x.id+'"><span class="abx-community-icon">'+icon(type==='group'?'groups':'channels')+'</span><span class="abx-community-main"><b>'+esc(x.title)+'</b><small>'+esc(x.description||'')+' · '+(x.visibility==='public'?'Public':'Private')+'</small></span><span class="abx-pill">Open</span></button>').join(''):'<div class="abx-empty">No '+(type==='group'?'groups':'channels')+' yet. Create the first space.</div>';$('#abx-community-list').querySelectorAll('[data-community]').forEach(b=>b.onclick=()=>openCommunity(b.dataset.community).catch(notifyErr));
  }
  async function createCommunity(type){const title=$('#abx-community-title').value.trim(),description=$('#abx-community-desc').value.trim(),visibility=$('#abx-community-visibility').value;if(title.length<2){say('Name must be at least 2 characters.');return;}const uid=await userId();const {data,error}=await db.from('applebook_communities').insert({kind:type,title,description,visibility,owner_id:uid}).select('id').single();if(error)throw error;const {error:memberError}=await db.from('applebook_community_members').insert({community_id:data.id,user_id:uid,member_role:'owner'});if(memberError)throw memberError;say('Space created.');await drawCommunities(type);}
  async function openCommunity(id){const uid=await userId();const {data:comm,error}=await db.from('applebook_communities').select('*').eq('id',id).single();if(error)throw error;activeCommunity=comm;const {data:membership,error:me}=await db.from('applebook_community_members').select('member_role').eq('community_id',id).eq('user_id',uid).maybeSingle();if(me)throw me;if(!membership){if(comm.visibility!=='public'){say('This is a private space. An invite link is required.');return;}const {error:joinError}=await db.from('applebook_community_members').insert({community_id:id,user_id:uid,member_role:comm.kind==='channel'?'subscriber':'member'});if(joinError)throw joinError;}
    await drawCommunityChat(comm,uid,membership?.member_role||'member');
  }
  async function drawCommunityChat(comm,uid,memberRole='member'){const {data:msgs,error}=await db.from('applebook_community_messages').select('id,community_id,sender_id,body,created_at,attachment_path,attachment_name,attachment_type').eq('community_id',comm.id).order('created_at',{ascending:true}).limit(500);if(error)throw error;const ids=[...new Set((msgs||[]).map(x=>x.sender_id))];let people=[];if(ids.length){const r=await db.from('profiles').select('id,username,app_data').in('id',ids);if(!r.error)people=r.data||[];}const name=id=>{const p=people.find(x=>x.id===id);return p?.app_data?.displayName||p?.username||'Member'};const rendered=await Promise.all((msgs||[]).map(async m=>{let attachment='';if(m.attachment_path){const r=await db.storage.from('applebook-community-files').createSignedUrl(m.attachment_path,3600);if(!r.error&&r.data?.signedUrl){const isImage=/^image\//.test(m.attachment_type||'');const isAudio=/^audio\//.test(m.attachment_type||'');attachment=isAudio?'<div class="abx-voice-msg">'+icon('mic')+'<audio controls preload="none" src="'+esc(r.data.signedUrl)+'"></audio></div>':isImage?'<a href="'+esc(r.data.signedUrl)+'" target="_blank"><img class="abx-attachment-image" src="'+esc(r.data.signedUrl)+'" alt="'+esc(m.attachment_name||'Image')+'"></a>':'<a class="abx-file-link" href="'+esc(r.data.signedUrl)+'" target="_blank">📎 '+esc(m.attachment_name||'File')+'</a>';}}return '<div class="abx-bubble '+(m.sender_id===uid?'mine':'')+'"><b>'+esc(name(m.sender_id))+'</b><div>'+esc(m.body||'')+'</div>'+attachment+'<small>'+new Date(m.created_at).toLocaleString('en-GB')+'</small></div>';}));$('#ct').innerHTML='<div class="abx-page">'+pageHead(comm.title,comm.description|| (comm.kind==='group'?'Group chat':'Channel'))+'<div class="abx-card"><div class="abx-row"><button class="b g" id="abx-community-back">← Back</button><span class="abx-pill">'+(comm.kind==='group'?'Group':'Channel')+'</span></div><div class="abx-chat-log" id="abx-chat-log">'+rendered.join('')+'</div>'+(comm.kind==='group'||['owner','admin'].includes(memberRole)?'<div class="abx-row"><input id="abx-chat-input" maxlength="4000" placeholder="Message…"><label class="b g" for="abx-chat-file">📎 File</label><input id="abx-chat-file" type="file" accept="image/*,.pdf,.txt,.zip,.docx,.xlsx,.pptx" style="display:none"><button type="button" class="b g abx-mic-btn" id="abx-chat-mic">'+icon('mic')+'<span class="abx-mic-time" hidden>0:00</span></button><button class="b" id="abx-chat-send">Send</button></div><small class="abx-sub">Photos and files up to 20 MB · voice messages up to 2 minutes.</small>':'<p class="abx-sub">This channel is read-only for subscribers.</p>')+'</div></div>';
    $('#abx-community-back').onclick=()=>drawCommunities(comm.kind).catch(notifyErr);const send=$('#abx-chat-send');if(send)send.onclick=()=>sendCommunityMessage(comm,uid,memberRole).catch(notifyErr);const micBtn=$('#abx-chat-mic');if(micBtn)wireVoiceButton(micBtn,blob=>sendCommunityVoice(comm,uid,memberRole,blob).catch(notifyErr));const log=$('#abx-chat-log');if(log)log.scrollTop=log.scrollHeight;if(communityRealtime)db.removeChannel(communityRealtime);communityRealtime=db.channel('ab-community-'+comm.id).on('postgres_changes',{event:'*',schema:'public',table:'applebook_community_messages',filter:'community_id=eq.'+comm.id},()=>{if(activeCommunity&&activeCommunity.id===comm.id)drawCommunityChat(comm,uid,memberRole).catch(notifyErr);}).subscribe();
  }
  async function sendCommunityMessage(comm,uid,memberRole){const body=$('#abx-chat-input').value.trim();const input=$('#abx-chat-file');const file=input?.files?.[0];if(!body&&!file)return;let attachment={};if(file){if(file.size>20*1024*1024)throw new Error('Maximum file size is 20 MB.');const safeName=file.name.replace(/[^a-zA-Z0-9._-]/g,'_').slice(-100)||'file';const path=uid+'/'+comm.id+'/'+Date.now()+'-'+safeName;const up=await db.storage.from('applebook-community-files').upload(path,file,{upsert:false,contentType:file.type||'application/octet-stream'});if(up.error)throw up.error;attachment={attachment_path:path,attachment_name:file.name.slice(0,200),attachment_type:file.type||'application/octet-stream',attachment_size:file.size};}const {error}=await db.from('applebook_community_messages').insert({community_id:comm.id,sender_id:uid,body,...attachment});if(error)throw error;await drawCommunityChat(comm,uid,memberRole);}
  async function sendCommunityVoice(comm,uid,memberRole,blob){if(blob.size>8*1024*1024)throw new Error('Voice message is too long.');const path=uid+'/'+comm.id+'/'+Date.now()+'-voice.webm';const up=await db.storage.from('applebook-community-files').upload(path,blob,{upsert:false,contentType:blob.type||'audio/webm'});if(up.error)throw up.error;const {error}=await db.from('applebook_community_messages').insert({community_id:comm.id,sender_id:uid,body:'',attachment_path:path,attachment_name:'voice.webm',attachment_type:blob.type||'audio/webm',attachment_size:blob.size});if(error)throw error;await drawCommunityChat(comm,uid,memberRole);}
  let voiceRec=null,voiceChunks=[],voiceStart=0,voiceTimer=null;
  function wireVoiceButton(btn,onDone){
    btn.onclick=async()=>{
      if(btn.classList.contains('recording')){
        if(voiceRec&&voiceRec.state!=='inactive')voiceRec.stop();
        return;
      }
      if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){say('Microphone is not available in this browser.');return;}
      let stream;
      try{stream=await navigator.mediaDevices.getUserMedia({audio:true});}catch(e){say('No microphone access. Allow it in your browser settings.');return;}
      voiceChunks=[];
      let mime='audio/webm;codecs=opus';if(!MediaRecorder.isTypeSupported(mime))mime='audio/webm';if(!MediaRecorder.isTypeSupported(mime))mime='';
      voiceRec=mime?new MediaRecorder(stream,{mimeType:mime,audioBitsPerSecond:32000}):new MediaRecorder(stream);
      voiceRec.ondataavailable=e=>{if(e.data&&e.data.size)voiceChunks.push(e.data);};
      voiceRec.onstop=()=>{
        stream.getTracks().forEach(t=>t.stop());
        clearInterval(voiceTimer);
        btn.classList.remove('recording');btn.innerHTML=icon('mic')+'<span class="abx-mic-time" hidden>0:00</span>';
        const blob=new Blob(voiceChunks,{type:voiceRec.mimeType||'audio/webm'});
        if(blob.size>500)onDone(blob);
      };
      voiceRec.start();voiceStart=Date.now();btn.classList.add('recording');btn.innerHTML=icon('stop')+'<span class="abx-mic-time">0:00</span>';
      voiceTimer=setInterval(()=>{
        const s=Math.floor((Date.now()-voiceStart)/1000);
        const el=btn.querySelector('.abx-mic-time');if(el){el.hidden=false;el.textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0');}
        if(s>=120&&voiceRec&&voiceRec.state!=='inactive')voiceRec.stop();
      },250);
    };
  }
  async function drawChats(){const u=typeof cu==='function'?cu():null;if(!u){$('#ct').innerHTML='<div class="abx-empty">Sign in to open chats.</div>';return;}const peers=new Map();(S.msgs||[]).forEach(m=>{if(m.from===u.id)peers.set(m.to,true);if(m.to===u.id)peers.set(m.from,true)});const rows=[...peers.keys()].map(id=>({id,user:(S.users||[]).find(x=>x.id===id),last:(S.msgs||[]).filter(m=>m.from===id&&m.to===u.id||m.from===u.id&&m.to===id).sort((a,b)=>b.t-a.t)[0]})).filter(x=>x.user).sort((a,b)=>(b.last?.t||0)-(a.last?.t||0));$('#ct').innerHTML='<div class="abx-page">'+pageHead('Chats','Private chats and group spaces.')+'<div class="abx-card"><div class="abx-row"><input id="abx-chat-search" placeholder="Find someone to chat with" style="flex:1"><button class="b g" id="abx-open-friends">Friends</button></div><div id="abx-chat-list">'+(rows.length?rows.map(x=>'<button class="abx-community" data-peer="'+x.id+'"><span class="abx-community-icon">'+icon('chats')+'</span><span class="abx-community-main"><b>'+esc(x.user.name)+'</b><small>'+esc((x.last?.txt||'No messages').slice(0,90))+'</small></span><span class="abx-pill">Chat</span></button>').join(''):'<div class="abx-empty">No chats yet. Open your friends and start a conversation.</div>')+'</div></div><div class="abx-card"><h3>Groups and channels</h3><div class="abx-row"><button class="b" id="abx-groups">My groups</button><button class="b g" id="abx-channels">Channels</button></div></div></div>';
    $('#abx-open-friends').onclick=()=>window.A('go','friends');$('#abx-groups').onclick=()=>window.A('go','groups');$('#abx-channels').onclick=()=>window.A('go','channels');$('#abx-chat-list').querySelectorAll('[data-peer]').forEach(b=>b.onclick=()=>window.A('go','msgs',b.dataset.peer));$('#abx-chat-search').onkeydown=e=>{if(e.key==='Enter')window.A('go','search',$('#abx-chat-search').value)};
  }
  const prefDefaults={accent:'#8f2947',language:'en',theme:'dark',text_scale:100,compact:false,reduced_motion:false};
  let currentPrefs={...prefDefaults};
  function applyAccent(value){
    const requested=String(value||'').trim().toLowerCase();
    const allowedBrandAccents=new Set(['#8f2947','#702039']);
    const color=allowedBrandAccents.has(requested)?requested:prefDefaults.accent;
    currentPrefs.accent=color;
    document.documentElement.style.setProperty('--bl',color);
    document.documentElement.style.setProperty('--bl2',color==='#702039'?'#4d1422':'#702039');
    try{localStorage.setItem('abx-accent',color)}catch(_){}
  }
  function shadeColor(hex,percent){const n=parseInt(hex.slice(1),16),t=percent<0?0:255,p=Math.abs(percent)/100;const r=n>>16,g=n>>8&255,b=n&255;return '#'+(0x1000000+(Math.round((t-r)*p+r)<<16)+(Math.round((t-g)*p+g)<<8)+Math.round((t-b)*p+b)).toString(16).slice(1)}
  function applyPrefs(p){currentPrefs={...prefDefaults,...p,theme:'dark',language:'en'};applyAccent(currentPrefs.accent);document.documentElement.setAttribute('data-theme','dark');document.documentElement.style.setProperty('--abx-text-scale',(Number(currentPrefs.text_scale)||100)+'%');document.documentElement.classList.toggle('abx-compact',!!currentPrefs.compact);document.documentElement.classList.toggle('abx-reduced-motion',!!currentPrefs.reduced_motion);try{Object.entries(currentPrefs).forEach(([k,v])=>localStorage.setItem('abx-'+k,String(v)))}catch(_){};}
  async function persistPrefs(){const p={...currentPrefs,updated_at:new Date().toISOString()};try{const {data,error}=await db.auth.getUser();if(error)throw error;const uid=data?.user?.id;if(!uid)throw new Error('Sign in to sync your settings.');const {error:upErr}=await db.from('applebook_user_preferences').upsert({user_id:uid,accent:p.accent,language:p.language,theme:p.theme,text_scale:p.text_scale,compact:p.compact,reduced_motion:p.reduced_motion,updated_at:p.updated_at},{onConflict:'user_id'});if(upErr)throw upErr;say('Settings saved to your account.');}catch(e){console.warn('Preferences cloud sync:',e);say('Settings saved on this device. Cloud sync: '+(e.message||e));}}
  async function loadPrefs(){try{const {data,error}=await db.auth.getUser();if(error||!data?.user?.id)return;const {data:row,error:e}=await db.from('applebook_user_preferences').select('accent,language,theme,text_scale,compact,reduced_motion').eq('user_id',data.user.id).maybeSingle();if(!e&&row)applyPrefs(row);}catch(e){console.warn('Could not load cloud preferences',e)}}
  function ensurePersonalization(){}
  function addSettingsStyles(){if($('#abx-settings-styles'))return;const st=document.createElement('style');st.id='abx-settings-styles';st.textContent=`
  :root{font-size:var(--abx-text-scale,100%)}.abx-settings{background:var(--cd);border:1px solid var(--ln);border-radius:18px;padding:clamp(15px,3vw,25px);margin-bottom:16px;box-shadow:0 12px 35px #2b10180d}.abx-settings-hero{display:flex;justify-content:space-between;align-items:center;padding:4px 2px 20px;border-bottom:1px solid var(--ln)}.abx-settings-hero h2{margin:5px 0;font-size:26px}.abx-settings-hero p,.abx-setting small,.abx-settings-info p{color:var(--mu);margin:4px 0 0}.abx-settings-kicker{font-size:10px;letter-spacing:2px;color:var(--bl);font-weight:800}.abx-settings-mark{width:55px;height:55px;display:grid;place-items:center;border-radius:17px;background:var(--sd);color:var(--bl);font-size:28px}.abx-settings-section{padding:19px 0;border-bottom:1px solid var(--ln)}.abx-settings-section h3{font-size:15px;margin:0 0 12px;color:var(--bl)}.abx-settings-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:9px}.abx-setting{display:flex;align-items:center;justify-content:space-between;gap:15px;padding:13px;border:1px solid var(--ln);border-radius:13px;background:var(--bg);cursor:pointer}.abx-setting span{display:flex;flex-direction:column;gap:3px}.abx-setting b{font-size:13px}.abx-setting small{font-size:11px}.abx-setting input[type=color]{width:48px;height:36px;padding:2px;border:1px solid var(--ln);border-radius:9px;background:var(--cd)}.abx-setting select{max-width:150px;border:1px solid var(--ln);border-radius:9px;padding:8px;background:var(--cd);color:var(--tx)}.abx-setting input[type=checkbox]{width:19px;height:19px;accent-color:var(--bl)}.abx-classic-theme{display:flex;align-items:center;gap:12px;margin-top:10px;padding:12px 15px;border:1px solid color-mix(in srgb,var(--bl) 32%,var(--ln));border-radius:13px;background:linear-gradient(110deg,color-mix(in srgb,var(--bl) 12%,var(--cd)),var(--cd));color:var(--tx);cursor:pointer;text-align:left;width:100%;transition:transform .18s,box-shadow .18s}.abx-classic-theme:hover{transform:translateY(-1px);box-shadow:0 7px 18px #3b10201a}.abx-classic-theme>span:first-child{display:grid;place-items:center;width:34px;height:34px;border-radius:11px;background:var(--bl);color:#fff;font-size:21px;flex:none}.abx-classic-theme>span:last-child{display:grid;gap:3px}.abx-classic-theme small{color:var(--mu);font-size:11px}.abx-preview{margin-bottom:10px}.abx-preview-card{--pv-bg:#eee7e8;--pv-card:#fffdfd;--pv-head:#762b40;--pv-accent:#70263a;display:flex;align-items:center;gap:10px;padding:12px 14px;border-radius:13px;background:var(--pv-bg);border:1px solid var(--ln)}.abx-preview-card i{flex:1;height:10px;border-radius:6px;background:linear-gradient(90deg,var(--pv-head),var(--pv-card))}.abx-preview-card{color:var(--pv-head);font-weight:700}.abx-preview-card .b{background:var(--pv-accent);color:#fff;pointer-events:none}#abx-trait-search{margin:0 0 10px}.abx-trait-selected{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;min-height:24px}.abx-trait-pill{display:inline-flex;align-items:center;gap:6px;background:var(--bl);color:#fff;border-radius:14px;padding:5px 7px 5px 12px;font-size:12px;font-weight:600}.abx-trait-pill button{background:#ffffff2a;border:0;color:#fff;border-radius:50%;width:18px;height:18px;cursor:pointer;font-size:13px;line-height:1;display:grid;place-items:center}.abx-trait-pill button:hover{background:#ffffff45}.abx-trait-grid{display:flex;flex-wrap:wrap;gap:7px;max-height:220px;overflow-y:auto;padding:4px 2px}.abx-trait-chip{border:1px solid var(--ln);background:var(--bg);color:var(--tx);border-radius:14px;padding:6px 13px;font-size:12.5px;font-weight:600;cursor:pointer;transition:background .15s,border-color .15s,transform .15s}.abx-trait-chip:hover{transform:translateY(-1px);border-color:var(--bl)}.abx-trait-chip.on{background:var(--bl);border-color:var(--bl);color:#fff}.abx-settings-info{padding:13px;border:1px solid var(--ln);border-radius:13px;margin:8px 0;background:var(--bg)}.abx-settings-info p{font-size:12px;line-height:1.5;margin-bottom:10px}.abx-settings-actions{display:flex;align-items:center;gap:13px;flex-wrap:wrap;padding-top:18px}.abx-compact .abx-bubble{padding:7px 10px;margin:5px 0}.abx-compact .abx-community{padding:8px}.abx-reduced-motion *, .abx-reduced-motion *:before,.abx-reduced-motion *:after{animation-duration:.01ms!important;transition-duration:.01ms!important;scroll-behavior:auto!important}@media(max-width:600px){.abx-settings-hero h2{font-size:22px}.abx-setting{padding:11px}}

  /* Apple Book signature burgundy refresh */
  :root{--abx-header:linear-gradient(105deg,#842f49,#4a172b);--bl:#762b40!important;--bl2:#571b30!important}
  body{background:#171115!important;color:#f4eaf0}
  #hd{background:linear-gradient(105deg,#842f49 0%,#681f37 58%,#451525 100%)!important}
  #ct>.c,#ct .c{border-radius:18px;border-color:#593342;background:linear-gradient(145deg,#2b1d25,#21171d);box-shadow:0 10px 28px #09050955;transition:transform .28s ease,box-shadow .28s ease,border-color .28s ease}
  #ct>.c:hover,#ct .c:hover{border-color:#805064;box-shadow:0 14px 34px #09050966}
  #ct h2,#ct h3{color:#f4eaf0;letter-spacing:.01em}
  #ct p,#ct small,#ct .mu{color:#c5b4bd}
  #ct input,#ct textarea,#ct select{background:#f7f0f3!important;color:#171116!important;border:1px solid #d8c3cc!important;border-radius:11px!important}
  #ct input::placeholder,#ct textarea::placeholder{color:#75666d!important}
  #ct .b{border-radius:10px;box-shadow:0 3px 10px #09050924}
  #abx-personalization{background:linear-gradient(150deg,#30202a,#241820)!important;color:#fff!important;border:1px solid #684052!important;box-shadow:0 18px 45px #09050955}
  #abx-personalization h2,#abx-personalization h3,#abx-personalization b{color:#fff!important}
  #abx-personalization p,#abx-personalization small,#abx-personalization .abx-sub{color:#d4c0ca!important}
  #abx-personalization .abx-setting{background:linear-gradient(145deg,#3a2632,#2b1d26)!important;border-color:#684052!important;color:#fff!important;box-shadow:0 4px 14px #09050930}
  #abx-personalization .abx-setting b{color:#fff!important}
  #abx-personalization .abx-setting small{color:#d1bdc6!important}
  #abx-personalization .abx-settings-mark{background:#762b40;color:#fff}
  #abx-personalization .abx-settings-kicker{color:#762b40}
  #abx-personalization .abx-trait-chip{background:#382631;color:#fff;border-color:#684052}
  #abx-personalization .abx-trait-chip.on,#abx-personalization .abx-trait-pill{background:#762b40;color:#fff;border-color:#762b40}
  #abx-personalization .abx-classic-theme{background:linear-gradient(110deg,#4b2939,#30202a);color:#fff;border-color:#805064}
  #abx-personalization .abx-classic-theme small{color:#d1bdc6}
  #abx-personalization .abx-preview-card{background:#21171d;color:#fff;border-color:#684052}
  #abx-personalization .abx-profile-tools{border-top:1px solid #dfcbd3}
  #ct table{border-collapse:separate;border-spacing:0 7px;width:100%}
  #ct table tr{background:linear-gradient(110deg,#382631,#2c1d26);color:#fff}
  #ct table td{padding:10px 12px;border-top:1px solid #654052;border-bottom:1px solid #654052}
  #ct table td:first-child{border-left:1px solid #654052;border-radius:14px 0 0 14px;color:#f0c8d5;font-weight:750;width:32%}
  #ct table td:last-child{border-right:1px solid #654052;border-radius:0 14px 14px 0;color:#fff;font-weight:550}
  #ct [style*="linear-gradient(120deg"]{border-radius:18px!important;box-shadow:0 15px 35px #09050966;overflow:hidden}
  html[data-profile-style="glass"] #ct table tr{background:#ffffffdf;backdrop-filter:blur(12px)}
  html[data-profile-style="soft"] #ct table tr{background:#f4e8ed}
  html[data-avatar-ring="gold"] #ct img{outline:2px solid #c8a45a;outline-offset:3px}
  html[data-avatar-ring="none"] #ct img{outline:0}
  html[data-cover-style="glow"] #ct [style*="linear-gradient(120deg"]{box-shadow:0 0 34px #a64b6d66}
  html[data-cover-style="minimal"] #ct [style*="linear-gradient(120deg"]{filter:saturate(.65)}
  /* restrained scroll reveal */
  @media(prefers-reduced-motion:no-preference){#ct>.c{animation:ab-rise .48s cubic-bezier(.2,.7,.2,1) both}#ct>.c:nth-child(2){animation-delay:.035s}#ct>.c:nth-child(3){animation-delay:.07s}@keyframes ab-rise{from{opacity:.72;transform:translateY(9px)}to{opacity:1;transform:translateY(0)}}}
  *{touch-action:manipulation}
  @media(max-width:700px){#hi{gap:6px;padding:7px 9px;flex-wrap:nowrap}#lg{font-size:19px;white-space:nowrap}#hs{min-width:0;flex:1}#nv{gap:2px;flex:none}#nv a{padding:6px;font-size:0}#nv a .i{width:18px;height:18px}#mn{padding:0 8px;margin:9px auto}#ct>.c,#ct .c{padding:12px;border-radius:15px}#ct table td{padding:8px 9px;font-size:12px}#ct table td:first-child{width:36%}#abx-personalization{padding:14px!important}#abx-personalization .abx-settings-grid{grid-template-columns:1fr}#abx-personalization .abx-setting{min-width:0}#abx-personalization .abx-settings-actions{align-items:stretch;flex-direction:column}#abx-personalization .abx-settings-actions .b{width:100%}}
  @media(max-width:420px){#lg{font-size:0}#lg img{width:26px!important}#hi{gap:5px}#nv a{padding:5px 6px}#ct table td:first-child{width:39%}}
  /* Stability, burgundy controls and rounded profile/admin surfaces */
  #abx-personalization input:not([type=color]),#abx-personalization textarea,#abx-personalization select{background:#241820!important;color:#fff!important;border:1px solid #684052!important;border-radius:12px!important;min-height:40px}
  #abx-personalization input::placeholder,#abx-personalization textarea::placeholder{color:#bda8b2!important}
  #abx-personalization option{background:#241820;color:#fff}
  #abx-personalization .abx-settings-section{border-color:#553544}
  #abx-personalization .abx-settings-actions .b{border-radius:12px;padding:11px 18px}
  #ct table{border-spacing:0 9px!important}
  #ct table tr{border-radius:16px;overflow:hidden}
  #ct table td:first-child{border-radius:14px 0 0 14px!important}
  #ct table td:last-child{border-radius:0 14px 14px 0!important}
  #ct input:not([type="color"]):not([type="checkbox"]):not([type="radio"]),#ct textarea,#ct select{background:#2b1d26!important;color:#fff!important;border:1px solid #684052!important;border-radius:12px!important}
  #ct input::placeholder,#ct textarea::placeholder{color:#bda8b2!important}
  #ct select option{background:#241820!important;color:#fff!important}
  #ct .c input,#ct .c textarea,#ct .c select,#ct input,#ct textarea,#ct select{border-radius:12px}
  #ct input:focus,#ct textarea:focus,#ct select:focus{outline:2px solid #a85c78;outline-offset:1px;box-shadow:0 0 0 4px #a85c7826}
  #ct .c{border-radius:20px!important}
  #ct .b,.abx-nav-item,.abx-community{border-radius:13px!important}
  #ct .abx-admin input,#ct .abx-admin select,#ct .abx-admin textarea{background:#2b1d26!important;color:#fff!important;border:1px solid #684052!important;border-radius:12px!important}
  html[data-profile-style="glass"] #ct table tr{background:linear-gradient(110deg,#3b2b37,#2b2029)!important;backdrop-filter:blur(12px)}
  html[data-profile-style="soft"] #ct table tr{background:linear-gradient(110deg,#432936,#30212b)!important}
  html[data-cover-style="gradient"] #ct [style*="linear-gradient(120deg"]{background-image:linear-gradient(120deg,#842f49,#5c2036,#3e1728)!important}
  html[data-cover-style="glow"] #ct [style*="linear-gradient(120deg"]{box-shadow:0 0 34px #a64b6d66,0 15px 35px #09050966!important}
  html[data-cover-style="minimal"] #ct [style*="linear-gradient(120deg"]{background-image:linear-gradient(120deg,#552538,#321923)!important;filter:none!important}
  html[data-avatar-ring="burgundy"] #ct img{outline:2px solid #a85c78;outline-offset:3px}
  html[data-avatar-ring="gold"] #ct img{outline:2px solid #c8a45a;outline-offset:3px}
  html[data-avatar-ring="none"] #ct img{outline:0}
  @media(max-width:700px){#abx-personalization .abx-setting select{max-width:48%;min-width:120px}}
  `;document.head.appendChild(st);}
  const translations={};
  function applyLanguage(){const lang='en';const dict=translations.en||{};const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);const nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);nodes.forEach(n=>{if(!n.__abxOriginal)n.__abxOriginal=n.nodeValue;const original=n.__abxOriginal.trim();if(dict[original])n.nodeValue=n.__abxOriginal.replace(original,dict[original]);});document.querySelectorAll('input[placeholder],textarea[placeholder],button[title],a[title]').forEach(el=>['placeholder','title'].forEach(k=>{if(!el.hasAttribute(k))return;const key='__abx_'+k;if(!el.dataset[key])el.dataset[key]=el.getAttribute(k);const value=el.dataset[key];if(dict[value])el.setAttribute(k,dict[value]);}));document.documentElement.lang=lang;}
  function installLanguageObserver(){try{localStorage.setItem('abx-language','en')}catch(_){}applyLanguage('en');if(window.__abxLangObserver)return;window.__abxLangObserver=new MutationObserver(()=>applyLanguage('en'));window.__abxLangObserver.observe(document.body,{childList:true,subtree:true});}
  async function drawPage(page){if(page==='calls'){ $('#ct').innerHTML='<div class="abx-page">'+pageHead('Calls and video calls','Secure voice and video connection.')+'<div class="abx-card"><h3>Calls are not enabled yet</h3><p>Reliable calls need WebRTC signaling and a TURN server. No fake call button is added: without server setup the connection would fail for some users.</p><span class="abx-pill">Separate server setup required</span></div></div>';return true;}if(page==='chats')return drawChats();if(page==='groups')return drawCommunities('group');if(page==='channels')return drawCommunities('channel');if(featureDefs.some(x=>x[0]===page))return drawFeature(page);return false;}
  function restoreProfileCustomization(){try{['profile-style','avatar-ring','cover-style'].forEach(k=>{const v=localStorage.getItem('abx-'+k);if(v)document.documentElement.dataset[k]=v;});const legacy=['#171115','#241820','#35252d','#76263a','#4e1425','#762b40','#70263a','#641b2b','#4d1422'];const clean=v=>v&&!legacy.some(c=>String(v).toLowerCase().includes(c))?v:'';const page=clean(localStorage.getItem('abx-surface-page')),card=clean(localStorage.getItem('abx-surface-card')),header=clean(localStorage.getItem('abx-surface-header'));if(page)document.documentElement.style.setProperty('--bg',page);else localStorage.removeItem('abx-surface-page');if(card)document.documentElement.style.setProperty('--cd',card);else localStorage.removeItem('abx-surface-card');if(header)document.documentElement.style.setProperty('--abx-header',header);else localStorage.removeItem('abx-surface-header');}catch(_){}}
  function install(){addStyles();addSettingsStyles();restoreProfileCustomization();if(typeof originalChrome==='function'){window.chrome=function(){originalChrome();ensureShell();};}window.render=function(){const result=originalRender.apply(this,arguments);ensureShell();const page=window.R?.p;if(page==='set')ensurePersonalization();if(['chats','groups','channels','calls',...featureDefs.map(x=>x[0])].includes(page)){drawPage(page).catch(notifyErr);}return result;};
    window.A=function(action,x,y){if(action==='go'&&x==='home')return originalA('go','chats');if(action==='go'&&['chats','groups','channels','calls',...featureDefs.map(x=>x[0])].includes(x)){const r=originalA(action,x,y);return r;}if(action==='go'&&x==='feed'){const r=originalA(action,'home',y);return r;}if(action==='go'&&x==='friends')return originalA(action,'friends',y);return originalA.apply(this,arguments);};
    if(window.me&&typeof cu==='function'&&cu())window.R={p:'chats'};ensureShell();document.documentElement.setAttribute('data-theme','dark');try{applyAccent(localStorage.getItem('abx-accent')||'#70263a')}catch(_){}loadPrefs();
  }
  install();
})();
