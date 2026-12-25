/* Apple Book — refined private chat composer, Duck sticker pack and mobile polish. */
(function(){'use strict';
const $=s=>document.querySelector(s), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const stickers=[['🦆','Duck hello'],['🦆','Duck approved'],['🦆','Duck panic'],['🦆','Duck mode'],['🦆','Duck genius'],['🦆','Duck nope'],['🦆','Duck sleepy'],['🦆','Duck victory'],['🦆','Duck what?'],['🦆','Duck love'],['🦆','Duck loading'],['🦆','Duck bye']];
function css(){if($('#ab-chat-polish-css'))return;const s=document.createElement('style');s.id='ab-chat-polish-css';s.textContent=`
#mb{max-height:58vh!important;padding:16px 12px!important;background:linear-gradient(180deg,transparent,rgba(143,41,71,.025))}
.bm{max-width:min(78%,520px);width:max-content;min-width:74px;padding:10px 13px!important;border-radius:18px!important;margin:7px 0!important;line-height:1.48;box-shadow:0 2px 8px #2410180d;overflow-wrap:anywhere;position:relative;animation:abBubbleIn .18s ease-out}
.bm.me{margin-left:auto!important;border-bottom-right-radius:6px!important;background:linear-gradient(145deg,var(--ab-accent,#8f2947),var(--ab-accent-2,#702039))!important;color:#fff!important}.bm.th{margin-right:auto!important;border-bottom-left-radius:6px!important;background:var(--sd)!important;color:var(--tx)!important}
.bm small{display:block;text-align:right;font-size:10px;opacity:.68;margin-top:5px}
.ab-chat-composer{position:relative;display:flex;align-items:flex-end;gap:8px;padding:10px;margin-top:10px;border:1px solid var(--ln);border-radius:23px;background:var(--cd);box-shadow:0 5px 22px #25121b12}
.ab-chat-tools{display:flex;gap:5px;align-items:center}.ab-chat-icon{width:42px;height:42px;border:0;border-radius:15px;background:var(--sd);color:var(--tx);display:grid;place-items:center;cursor:pointer;transition:transform .16s,background .16s,box-shadow .16s;flex:none}.ab-chat-icon:hover{transform:translateY(-2px);background:#f5e5eb;box-shadow:0 4px 12px #7a294733}.ab-chat-icon svg{width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
#mt.ab-chat-textarea{flex:1;min-width:0;max-height:120px;min-height:42px;resize:none;border:0!important;outline:0!important;box-shadow:none!important;background:transparent!important;padding:10px 6px!important;margin:0!important;font:14px/1.4 system-ui;color:var(--tx)}
.ab-chat-send{width:44px;height:44px;border:0;border-radius:16px;background:linear-gradient(145deg,var(--ab-accent,#8f2947),var(--ab-accent-2,#702039));color:#fff;display:grid;place-items:center;cursor:pointer;box-shadow:0 4px 12px rgba(92,26,51,.24);transition:transform .16s}.ab-chat-send:hover{transform:scale(1.06)}.ab-chat-send svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.ab-mic-icon{position:relative}.ab-mic-icon.recording{background:#c65d68!important;color:#fff}.ab-mic-icon.recording svg{animation:none}.ab-mic-time{position:absolute;bottom:-17px;left:50%;transform:translateX(-50%);font-size:10px;font-weight:700;white-space:nowrap;color:var(--mu)}.ab-mic-icon.recording{animation:ab-mic-pulse 1.3s ease-in-out infinite}@keyframes ab-mic-pulse{0%,100%{box-shadow:0 0 0 0 #c65d6855}50%{box-shadow:0 0 0 7px #c65d6800}}
.abx-voice-msg{display:flex;align-items:center;gap:8px}.abx-voice-msg audio{height:34px;max-width:220px}
.ab-chat-pop{position:absolute;bottom:calc(100% + 10px);left:8px;z-index:30;width:min(330px,calc(100vw - 42px));padding:12px;border:1px solid var(--ln);border-radius:19px;background:var(--cd);box-shadow:0 14px 42px #160b1230;display:none}.ab-chat-pop.open{display:block;animation:abBubbleIn .16s ease-out}.ab-sticker-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}.ab-sticker{border:1px solid transparent;border-radius:13px;background:var(--sd);padding:9px 4px;cursor:pointer;color:var(--tx);min-height:72px}.ab-sticker:hover{border-color:var(--ab-accent,#a94b65);background:color-mix(in srgb,var(--ab-accent,#8f2947) 8%,white)}.ab-sticker span{display:block;font-size:28px;line-height:1.2}.ab-sticker small{font-size:10px;opacity:.7}
.ab-attach-menu{position:absolute;bottom:calc(100% + 9px);left:8px;z-index:31;background:var(--cd);border:1px solid var(--ln);box-shadow:0 14px 42px #160b1230;border-radius:17px;padding:7px;width:205px;opacity:0;visibility:hidden;pointer-events:none;transform:translateY(8px) scale(.97);transform-origin:bottom left;transition:opacity .18s ease,transform .2s cubic-bezier(.2,.8,.2,1),visibility .18s}.ab-attach-menu.open{display:grid;gap:4px;opacity:1;visibility:visible;pointer-events:auto;transform:translateY(0) scale(1)}.ab-attach-menu button{display:flex;align-items:center;gap:7px;border:0;background:transparent;color:var(--tx);text-align:left;padding:11px;border-radius:11px;cursor:pointer;font:600 13px system-ui}.ab-attach-menu button svg{width:18px;height:18px;flex:none;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}.ab-attach-menu button:hover{background:var(--sd)}
.ab-msg-image{display:block;width:auto;max-width:min(320px,100%);max-height:320px;min-width:120px;object-fit:contain;border-radius:14px;margin:3px 0 7px;background:#00000014}.ab-ticks{display:inline-flex;gap:-4px;color:#b7bec9;transition:color .25s,filter .25s}.ab-ticks.read{color:var(--ab-accent,#a94b65);filter:drop-shadow(0 0 4px rgba(143,41,71,.45)) drop-shadow(0 0 8px rgba(143,41,71,.22))}.ab-chat-file-chip{font-size:11px;color:var(--mu);padding:0 8px 4px}.ab-duck-sticker{display:flex;align-items:center;gap:9px;font-size:34px;padding:8px 4px}.abx-sent-sticker{display:flex;align-items:center;gap:9px;font-size:34px;padding:7px 3px}.abx-sent-sticker b{font-size:13px}.abx-community,.abx-card .b{transition:transform .16s,box-shadow .16s,background .16s;border-radius:13px}.abx-community:hover,.abx-card .b:hover{transform:translateY(-1px);box-shadow:0 5px 14px #32101c14}.abx-card input,.abx-card textarea{border-radius:13px!important;padding:11px!important}.ab-duck-sticker b{font-size:13px}
@media(max-width:600px){#mn{padding:0 6px!important}.c{padding:10px!important}.ab-chat-composer{gap:5px;padding:7px;border-radius:20px}.ab-chat-icon{width:39px;height:39px;border-radius:14px}.ab-chat-send{width:41px;height:41px}.bm{max-width:86%}#mb{max-height:62vh!important;padding:12px 5px!important}}
@supports(padding:max(0px)){.ab-chat-composer{padding-bottom:max(8px,env(safe-area-inset-bottom))}}
/* Keep photo bubbles tightly fitted to each image's own aspect ratio. */
.bm:has(.ab-msg-image){width:fit-content!important;min-width:0!important;max-width:min(80%,380px)!important;padding:4px!important}
.ab-msg-image{display:block!important;width:auto!important;height:auto!important;min-width:0!important;max-width:100%!important;max-height:420px!important;object-fit:contain!important;margin:0!important;border-radius:11px!important;background:transparent!important}
.ab-ticks{color:#aeb3ba!important}
.ab-ticks.read{color:var(--ab-accent,#a94b65)!important;filter:drop-shadow(0 0 4px rgba(143,41,71,.45)) drop-shadow(0 0 8px rgba(143,41,71,.22))!important}
@media(max-width:600px){.bm:has(.ab-msg-image){max-width:min(84%,calc(100vw - 72px))!important}.ab-msg-image{max-height:min(55vh,420px)!important}}
/* Unified Apple Book chat states */
#mb{overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:var(--ab-accent,#a94b65) transparent}
.bm{border:1px solid rgba(143,41,71,.08);transition:transform .16s ease,box-shadow .16s ease,opacity .16s ease}
.bm.me{border-color:rgba(255,255,255,.12)}
.bm.cont{margin-top:3px!important}
.bm.nxt{margin-bottom:3px!important}
.bm[ data-message-state="sending" ]{opacity:.72}
.bm[ data-message-state="failed" ]{outline:1px solid #c43c50}
.bm .abx-attachment-card{display:flex;align-items:center;gap:10px;max-width:100%;padding:10px;border-radius:13px;background:var(--sd);border:1px solid var(--ln);overflow:hidden}
.bm .abx-attachment-card img{width:42px;height:42px;object-fit:cover;border-radius:9px;flex:none}
.bm .abx-attachment-card a,.bm .abx-attachment-card span{min-width:0;overflow-wrap:anywhere}
.bm audio{display:block;max-width:min(260px,100%);height:36px}
.bm video{display:block;max-width:100%;max-height:300px;border-radius:12px}
.bm a{overflow-wrap:anywhere}
.ab-chat-composer{border-color:var(--ab-line,var(--ln));background:var(--ab-paper,var(--cd));backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px)}
.ab-chat-icon:focus-visible,.ab-chat-send:focus-visible,.ab-sticker:focus-visible{outline:3px solid var(--ab-accent,#a94b65);outline-offset:2px}
.ab-chat-file-chip{max-width:100%;overflow-wrap:anywhere}
@media(prefers-reduced-motion:reduce){.bm,.ab-chat-icon,.ab-chat-send{animation:none!important;transition:none!important}}

`;document.head.appendChild(s)}
function icon(name){const paths={clip:'<path d="m21 11.5-8.9 8.9a5.5 5.5 0 0 1-7.8-7.8l9.2-9.2a3.7 3.7 0 0 1 5.2 5.2l-9.2 9.2a1.9 1.9 0 0 1-2.7-2.7l8.3-8.3"/>',sticker:'<rect x="3" y="3" width="18" height="18" rx="5"/><path d="M14 3v7h7M8 14s1.2 2 4 2 4-2 4-2"/>',send:'<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',photo:'<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8.5" cy="9" r="1.5"/><path d="m21 15-5-5L5 20"/>',file:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M8 13h8M8 17h8"/>',pin:'<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',mic:'<path d="M12 2a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z"/><path d="M6 11a6 6 0 0 0 12 0M12 17v4M9 21h6"/>',stop:'<rect x="7" y="7" width="10" height="10" rx="2"/>'};return '<svg viewBox="0 0 24 24" aria-hidden="true">'+paths[name]+'</svg>'}
function closePops(){document.querySelectorAll('.ab-chat-pop,.ab-attach-menu').forEach(x=>x.classList.remove('open'))}
function insertSticker(emoji,label){const t=$('#mt');if(!t)return;t.value='[['+'ABSTICKER:'+emoji+'|'+label+']]';t.focus();closePops();$('#ab-send-btn')?.click();}
function decorate(){const mb=$('#mb'),mt=$('#mt');if(!mb||!mt||$('#ab-chat-composer'))return;css();mb.setAttribute('role','log');mb.setAttribute('aria-live','polite');mb.setAttribute('aria-relevant','additions text');const old=mt.parentElement;old.style.display='block';old.style.width='100%';old.style.marginTop='8px';old.querySelectorAll('button').forEach(b=>{if(/^(send|send)$/i.test((b.textContent||'').trim()))b.remove()});document.querySelectorAll('.abx-sticker-toolbar').forEach(x=>x.remove());const wrap=document.createElement('div');wrap.className='ab-chat-composer';wrap.id='ab-chat-composer';
const stickerPop=document.createElement('div');stickerPop.className='ab-chat-pop';stickerPop.id='ab-sticker-pop';stickerPop.innerHTML='<div style="font-weight:750;margin:2px 2px 10px">Duck · Apple Book stickers</div><div class="ab-sticker-grid">'+stickers.map(([e,n])=>'<button class="ab-sticker" type="button" data-sticker="'+esc(e)+'" data-label="'+esc(n)+'"><span>'+e+'</span><small>'+esc(n)+'</small></button>').join('')+'</div>';
const attach=document.createElement('div');attach.className='ab-attach-menu';attach.id='ab-attach-menu';attach.innerHTML='<button type="button" data-action="photo">'+icon('photo')+'　Photo</button><button type="button" data-action="file">'+icon('file')+'　File</button><button type="button" data-action="place">'+icon('pin')+'　Location</button>';
const tools=document.createElement('div');tools.className='ab-chat-tools';tools.innerHTML='<button type="button" class="ab-chat-icon" id="ab-attach-btn" aria-label="Attachments">'+icon('clip')+'</button><button type="button" class="ab-chat-icon" id="ab-sticker-btn" aria-label="Stickers">'+icon('sticker')+'</button><button type="button" class="ab-chat-icon ab-mic-icon" id="ab-mic-btn" aria-label="Voice message">'+icon('mic')+'<span class="ab-mic-time" hidden></span></button>';
const send=document.createElement('button');send.type='button';send.className='ab-chat-send';send.id='ab-send-btn';send.setAttribute('aria-label','Send');send.innerHTML=icon('send');
mt.id='mt';mt.classList.add('ab-chat-textarea');mt.placeholder='Message';mt.rows=1;old.replaceChild(wrap,mt);wrap.append(attach,stickerPop,tools,mt,send);
const file=document.createElement('input');file.type='file';file.id='ab-upload-input';file.hidden=true;wrap.append(file);
$('#ab-attach-btn').onclick=()=>{stickerPop.classList.remove('open');attach.classList.toggle('open')};$('#ab-sticker-btn').onclick=()=>{attach.classList.remove('open');stickerPop.classList.toggle('open');$('#ab-sticker-btn').innerHTML=stickerPop.classList.contains('open')?'<span style="font-size:20px;font-weight:700">⌨</span>':icon('sticker')};
attach.querySelectorAll('button').forEach(b=>b.onclick=()=>{const a=b.dataset.action;closePops();if(a==='photo'){file.accept='image/*';file.click()}else if(a==='file'){file.accept='*/*';file.click()}else{const place=prompt('Enter a city or approximate place (do not send a home address).');if(place&&place.trim()){mt.value='📍 '+place.trim().slice(0,120);send.click()}}});
file.onchange=()=>{if(file.files[0])showChip(wrap,file.files[0].name)};
function showChip(w,n){let c=$('#ab-chat-file-chip');if(!c){c=document.createElement('div');c.id='ab-chat-file-chip';c.className='ab-chat-file-chip';w.insertBefore(c,w.querySelector('#ab-chat-text'))}c.textContent='📎 '+n+'　×';c.onclick=()=>{file.value='';c.remove()}}
send.onclick=()=>{if(!file.files.length&&!mt.value.trim())return;if(!window.R?.a){if(typeof window.toast==='function')window.toast('No recipient selected. Reopen the chat.');return}if(typeof window.A!=='function'){if(typeof window.toast==='function')window.toast('The sending module did not load. Refresh the page.');return}send.disabled=true;send.style.opacity='.65';Promise.resolve().then(()=>window.A('send',window.R.a)).catch(e=>{console.error('Apple Book send:',e);if(typeof window.toast==='function')window.toast('Could not send message: '+(e?.message||e))}).finally(()=>{send.disabled=false;send.style.opacity='1'})};
stickerPop.querySelectorAll('[data-sticker]').forEach(b=>b.onclick=()=>insertSticker(b.dataset.sticker,b.dataset.label));
wireMic($('#ab-mic-btn'),send,file);
mt.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();send.click()}});mt.addEventListener('input',()=>{mt.style.height='42px';mt.style.height=Math.min(mt.scrollHeight,120)+'px'});
}
function enhanceBubbles(){document.querySelectorAll('#mb .bm').forEach(b=>{if(b.dataset.polished)return;b.dataset.polished='1';const raw=b.innerHTML;const stk=raw.match(/\[\[ABSTICKER:([^|]+)\|([^\]]+)\]\]/);const voice=raw.match(/\[\[ABVOICE:(\d{1,4})\|([A-Za-z0-9+/=]+)\]\]/);if(stk)b.innerHTML='<div class="ab-duck-sticker"><span>'+esc(stk[1])+'</span><b>'+esc(stk[2])+'</b></div>'+raw.replace(/\[\[ABSTICKER:[^\]]+\]\]/,'');else if(voice){const dur=parseInt(voice[1],10)||0,mm=Math.floor(dur/60),ss=String(dur%60).padStart(2,'0');b.innerHTML='<div class="abx-voice-msg">'+icon('mic')+'<audio controls preload="none" src="data:audio/webm;base64,'+voice[2]+'"></audio><small style="opacity:.65">'+mm+':'+ss+'</small></div>'+raw.replace(/\[\[ABVOICE:[^\]]+\]\]/,'');}});}
let micRec=null,micChunks=[],micStart=0,micTimer=null;
function wireMic(btn,sendBtn,fileInput){if(!btn)return;const toastSafe=m=>{if(typeof window.toast==='function')window.toast(m);else console.warn('Apple Book voice:',m);};btn.onclick=async()=>{
  if(btn.classList.contains('recording')){if(micRec&&micRec.state!=='inactive')micRec.stop();return;}
  if(!window.isSecureContext){toastSafe('Voice recording only works over HTTPS.');return;}
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){toastSafe('Microphone is not available in this browser.');return;}
  if(typeof MediaRecorder==='undefined'){toastSafe('This browser cannot record audio.');return;}
  let stream;try{stream=await navigator.mediaDevices.getUserMedia({audio:true});}catch(e){toastSafe('No microphone access. Allow it in your browser settings.');return;}
  toastSafe('🎤 Recording... tap again to send.');
  micChunks=[];let mime='audio/webm;codecs=opus';if(!MediaRecorder.isTypeSupported(mime))mime='audio/webm';if(!MediaRecorder.isTypeSupported(mime))mime='';
  micRec=mime?new MediaRecorder(stream,{mimeType:mime,audioBitsPerSecond:32000}):new MediaRecorder(stream);
  micRec.ondataavailable=e=>{if(e.data&&e.data.size)micChunks.push(e.data);};
  micRec.onstop=()=>{stream.getTracks().forEach(t=>t.stop());clearInterval(micTimer);btn.classList.remove('recording');btn.innerHTML=icon('mic')+'<span class="ab-mic-time" hidden></span>';
    const blob=new Blob(micChunks,{type:micRec.mimeType||'audio/webm'});if(blob.size<500){toastSafe('Too short. Try again.');return;}
    const dur=Math.round((Date.now()-micStart)/1000);
    const mt=$('#mt');
    if(window.appleBookSupabase&&fileInput&&typeof DataTransfer!=='undefined'){
      try{
        const ext=(blob.type||'').includes('ogg')?'ogg':'webm';
        const f=new File([blob],'voice-'+Date.now()+'.'+ext,{type:blob.type||'audio/webm'});
        const dt=new DataTransfer();dt.items.add(f);fileInput.files=dt.files;
        if(!fileInput.files.length)throw new Error('DataTransfer is not supported by this browser');
        if(mt)mt.value='';
        toastSafe('Sending voice message…');
        sendBtn.click();
      }catch(e){console.error('Apple Book voice upload:',e);toastSafe('Could not attach voice message: '+(e.message||e)+'. Open the developer console (F12) for details.');}
      return;
    }
    const reader=new FileReader();reader.onload=()=>{const b64=String(reader.result).split(',')[1]||'';if(!mt)return;mt.value='[['+'ABVOICE:'+dur+'|'+b64+']]';sendBtn.click();};reader.readAsDataURL(blob);
  };
  micRec.start();micStart=Date.now();btn.classList.add('recording');btn.innerHTML=icon('stop');const timeEl=document.createElement('span');timeEl.className='ab-mic-time';btn.appendChild(timeEl);
  micTimer=setInterval(()=>{const s=Math.floor((Date.now()-micStart)/1000);const el=btn.querySelector('.ab-mic-time');if(el){el.hidden=false;el.textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0');}if(s>=90&&micRec&&micRec.state!=='inactive')micRec.stop();},250);
};}
function run(){if(!$('#mb'))return;decorate();enhanceBubbles()}
const oldRender=window.render;if(typeof oldRender==='function'){window.render=function(){const r=oldRender.apply(this,arguments);requestAnimationFrame(run);return r}}document.addEventListener('click',e=>{if(!e.target.closest('#ab-chat-composer'))closePops()});window.addEventListener('load',()=>setTimeout(run,100));
})();
