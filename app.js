// Demo marketplace. Everything is saved in this browser only (localStorage).
// No real money moves. See CREATOR_SHARE and RENT_HOURS to change the rules.
{
const CREATOR_SHARE=.8, RENT_HOURS=48, KEY='panelporch-v1', MAX_PAGES=12;
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>'$'+Number(n).toFixed(2), uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const link=p=>window.PREVIEW?'#'+p:(p==='home'?'index':p)+'.html';
let S={users:[],me:null,comics:[],orders:[]};
const load=()=>{try{S={...S,...JSON.parse(localStorage.getItem(KEY)||'{}')}}catch{}};
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));return true}catch{return false}};
load();
const me=()=>S.users.find(u=>u.id===S.me);
const all=()=>[...window.CATALOG,...S.comics.filter(c=>c.live||c.owner===S.me)], find=id=>all().find(c=>c.id===id)||S.comics.find(c=>c.id===id);
const byline=c=>c.by||S.users.find(u=>u.id===c.owner)?.name||'Unknown';
const isFree=c=>!c.buy&&!c.rent;
const order=c=>me()&&(S.orders.find(o=>o.user===S.me&&o.comic===c.id&&o.type==='buy')||S.orders.find(o=>o.user===S.me&&o.comic===c.id&&o.until>Date.now()));
const access=c=>isFree(c)||(c.owner&&c.owner===S.me)||!!order(c);
const pageHTML=(c,p,i)=>p.startsWith('<svg')?p:`<img src="${esc(p)}" alt="${esc(c.title)}, page ${i+1}">`;
const priceText=c=>isFree(c)?'Free':[c.rent&&'Rent '+money(c.rent),c.buy&&'Buy '+money(c.buy)].filter(Boolean).join(', ');
const till=t=>new Date(t).toLocaleString([],{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
let tt;const toast=m=>{const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(tt);tt=setTimeout(()=>t.hidden=true,3500)};

const actions=c=>{const o=order(c),open=`<button class="${access(c)?'m':'w'}" data-read="${c.id}">${access(c)?'Read':'Read preview'}</button><button class="w" data-watch="${c.id}">Watch</button>`;
  if(access(c))return open+(o?`<span class="meta">${o.type==='buy'?'You own this comic':'Rented until '+till(o.until)}</span>`:'')+(o?.type==='rent'&&c.buy?`<button class="w" data-buy="${c.id}">Buy ${money(c.buy)}</button>`:'');
  return (c.rent?`<button class="m" data-rent="${c.id}">Rent ${money(c.rent)}</button>`:'')+(c.buy?`<button class="m" data-buy="${c.id}">Buy ${money(c.buy)}</button>`:'')+open};
const item=(c,extra)=>`<div class="item"><div>${pageHTML(c,c.cover||c.panels[0],0)}</div><div><h3>${esc(c.title)}</h3>${extra}</div></div>`;

const emptyShelf=(h,t,b)=>`<div class="slots"><div><h2>${h}</h2><p class="lead">${t}</p><div class="row">${b}</div></div><div><p class="tag">Start with these, free</p><div class="shelf">${window.CATALOG.filter(isFree).map(c=>`<div class="card"><button class="cv" data-read="${c.id}" aria-label="Read ${esc(c.title)}">${c.cover}</button></div>`).join('')}</div></div></div>`;
const views={
 community(){const l=S.comics.filter(c=>c.live);return l.map(c=>`<div class="card" data-genre="${esc(c.genre)}" data-text="${esc((c.title+' '+c.blurb+' '+byline(c)).toLowerCase())}"><button class="cv" data-read="${c.id}" aria-label="Read ${esc(c.title)}">${pageHTML(c,c.panels[0],0)}</button><h3>${esc(c.title)}</h3><p class="meta">${esc(c.genre)}, by ${esc(byline(c))}</p><p>${esc(c.blurb)}</p><p class="price">${priceText(c)}</p><div class="row">${actions(c)}</div></div>`).join('')},
 account(){const u=me(),old=S.users.filter(x=>!x.hash);return u?`<h2>Hi, ${esc(u.name)}</h2><p>${u.role==='creator'?'Creator account. You can read, buy, rent and publish.':'Reader account. You can read, buy and rent.'}</p>${u.hash?'':'<p class="note">This is an older test account with no email or password. Sign out and create a new one to use them.</p>'}<div class="row"><a class="btn" href="${link(u.role==='creator'?'studio':'library')}">${u.role==='creator'?'Open my studio':'Open my library'}</a>${u.role==='reader'?'<button class="w" data-upgrade>Become a creator</button>':''}<button class="w" data-out>Sign out</button></div>`
  :'<h2>One account for everything</h2><p class="lead">Keep the comics you buy and rent in your library, or publish your own and follow what they earn.</p><div class="roles"><div class="role"><img src="character-the-keeper.webp" alt=""><div><h3>Reader</h3><p>Read, rent and buy comics.</p></div></div><div class="role"><img src="character-stormwire.webp" alt=""><div><h3>Creator</h3><p>All of that, plus publish your own.</p></div></div></div>'+(old.length?'<h3>Older test accounts</h3><div class="row">'+old.map(x=>`<button class="w" data-in="${x.id}">${esc(x.name)}</button>`).join('')+'</div>':'')},
 library(){if(!me())return emptyShelf('Your shelf is waiting','Create an account to keep the comics you buy and rent in one place.','<button class="m" data-signin>Create an account</button>');
  const o=S.orders.filter(o=>o.user===S.me).slice().reverse();if(!o.length)return emptyShelf('Nothing here yet','Comics you buy or rent will appear on this page.',`<a class="btn" href="${link('comics')}">Browse comics</a>`);
  return o.map(o=>{const c=find(o.comic);if(!c)return '';const ok=o.type==='buy'||o.until>Date.now();return item(c,`<p class="meta">${o.type==='buy'?'Bought':ok?'Rented until '+till(o.until):'Rental ended '+till(o.until)}, ${money(o.price)} (demo)</p><div class="row">${actions(c)}</div>`)}).join('')},
 studio(){const u=me(),f=$('#studioForm');const ok=u?.role==='creator';if(f)f.hidden=!ok;if($('#studioSteps'))$('#studioSteps').closest('.band').hidden=ok;
  if(!u)return '<p>Create a creator account to publish and price your own comics.</p><button class="m" data-signin="creator">Create a creator account</button>';
  if(!ok)return '<p>You have a reader account. Switch it to a creator account to publish.</p><button class="m" data-upgrade>Become a creator</button>';
  const mine=S.comics.filter(c=>c.owner===u.id),sold=S.orders.filter(o=>mine.some(c=>c.id===o.comic)),sum=sold.reduce((a,o)=>a+o.price,0);
  return `<div class="nums"><div><b>${mine.length}</b>comics</div><div><b>${sold.filter(o=>o.type==='buy').length}</b>sold</div><div><b>${sold.filter(o=>o.type==='rent').length}</b>rented</div><div><b>${money(sum*CREATOR_SHARE)}</b>your ${CREATOR_SHARE*100}% share (demo)</div></div><h2 style="margin-top:32px">My comics</h2>`+
  (mine.length?mine.map(c=>item(c,`<p class="meta">${c.live?'Published':'Hidden'}, ${priceText(c)}, ${c.panels.length} pages</p><div class="row"><button class="w" data-read="${c.id}">Open</button><button class="w" data-edit="${c.id}">Edit</button><button class="w" data-live="${c.id}">${c.live?'Hide':'Publish'}</button><button class="w" data-del="${c.id}">Delete</button></div>`)).join(''):'<p>You have not published anything yet. Use the form to add your first comic.</p>')}
};
const render=()=>{accountUI();$$('[data-app]').forEach(n=>n.innerHTML=views[n.dataset.app]());$$('[data-actions]').forEach(n=>{const c=find(n.dataset.actions);n.innerHTML=actions(c)});
 $$('.who').forEach(n=>n.textContent=me()?me().name:'Sign in');filter()};
const filter=()=>{const q=($('#q')?.value||'').toLowerCase().trim(),g=$('#genre')?.value||'',f=$('#cost')?.value||'';let n=0;
 $$('#shelf .card').forEach(c=>{const free=c.querySelector('.price').textContent==='Free',ok=(!q||c.dataset.text.includes(q))&&(!g||c.dataset.genre===g)&&(!f||(f==='free')===free);c.hidden=!ok;n+=ok});if($('#none'))$('#none').hidden=n>0};

// ---- reader ----
let R={},timer;
// ---- comic book view: two pages side by side, and pages that turn ----
const canBook=c=>c.full&&innerWidth>=900;
const face=(f,c)=>f==='cover'?c.cover:f==='lock'?R.lock:f==='end'?`<div class="fin"><h2>The end</h2><p>Thank you for reading ${esc(c.title)}.</p><button class="m" data-read="${nextOf(c).id}">Read ${esc(nextOf(c).title)}</button></div>`:f===''?'':pageHTML(c,c.panels[f],f);
const nextOf=c=>{const a=window.CATALOG;return a[(a.findIndex(x=>x.id===c.id)+1)%a.length]};
const side=(f,c,k)=>`<div class="side ${k}${f===''?' none':''}">${face(f,c)}</div>`;
const drawBook=()=>{const {c}=R,ok=access(c),n=ok?c.panels.length:Math.min(c.preview||1,c.panels.length);
 const f=['','cover',...Array.from({length:n},(_,k)=>k)];if(!ok)f.push('lock');f.push('end');if(f.length%2)f.push('');
 R.f=f;R.spreads=f.length/2;R.s=Math.min(R.s||0,R.spreads-1);
 $('#rt').textContent=c.title;$('#reader').classList.add('wide');$('#pages').className='book';
 $('#pages').innerHTML=`<div class="bk">${side(f[2*R.s],c,'L')}${side(f[2*R.s+1],c,'R')}<button class="edge L" aria-label="Previous pages" ${R.s?'':'hidden'}></button><button class="edge R" aria-label="Next pages" ${R.s<R.spreads-1?'':'hidden'}></button></div>`;
 $('#mode').textContent='Show as a list';$('#prev').hidden=$('#next').hidden=false;$('#play').hidden=true;$('#prev').disabled=!R.s;$('#next').disabled=R.s>=R.spreads-1};
const turn=d=>{const to=R.s+d;if(R.busy||to<0||to>=R.spreads)return;const {c,f,s}=R;
 if(matchMedia('(prefers-reduced-motion:reduce)').matches){R.s=to;return drawBook()}
 R.busy=true;const bk=$('#pages .bk'),L=bk.querySelector('.side.L'),Rt=bk.querySelector('.side.R'),fwd=d>0;
 const leaf=document.createElement('div');leaf.className='leaf '+(fwd?'fwd':'back');
 leaf.innerHTML=`<div class="front">${face(f[fwd?2*s+1:2*s],c)}</div><div class="rear">${face(f[fwd?2*s+2:2*s-1],c)}</div>`;
 const under=fwd?Rt:L,nf=f[fwd?2*to+1:2*to];under.innerHTML=face(nf,c);under.classList.toggle('none',nf==='');bk.append(leaf);
 leaf.animate([{transform:'rotateY(0)'},{transform:`rotateY(${fwd?-180:180}deg)`}],{duration:750,easing:'cubic-bezier(.45,.05,.35,1)',fill:'forwards'}).finished.finally(()=>{R.busy=false;if($('#pages').className==='book'&&R.c===c){R.s=to;drawBook()}})};
$('#pages').addEventListener('click',e=>{const b=e.target.closest('.edge');if(b)turn(b.classList.contains('R')?1:-1)});

// ---- POW! ----
{const W=['POW!','ZAP!','BAM!','WOW!','ZOOM!'];let k=0;
 if(!matchMedia('(prefers-reduced-motion:reduce)').matches)// ---- homepage slideshow: changes every 3 seconds ----
if($('#slides')){
 const EVERY=3000,box=$('#slides'),sl=[...box.children],car=$('#car');
 const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
 let at=0,tm=0,seen=true,over=false,touch=false,hold=document.documentElement.classList.contains('intro'),st;
 const mark=()=>sl.forEach((s,i)=>s.inert=i!==at);
 const snap=()=>box.scrollTo({left:at*box.clientWidth,behavior:'instant'});
 const goTo=i=>{const n=(i+sl.length)%sl.length,far=Math.abs(n-at)>1;at=n;mark();box.scrollTo({left:n*box.clientWidth,behavior:still||far?'instant':'smooth'})};
 const tick=()=>{clearInterval(tm);tm=!still&&!hold&&seen&&!over&&!touch?setInterval(()=>{if(!document.hidden&&!$('dialog[open]'))goTo(at+1)},EVERY):0};
 box.addEventListener('scroll',()=>{clearTimeout(st);st=setTimeout(()=>{const n=Math.round(box.scrollLeft/(box.clientWidth||1));if(box.clientWidth&&n!==at){at=n;mark();tick()}},120)});
 // wait while someone is swiping, pointing at a slide or using the keyboard on it
 box.addEventListener('touchstart',()=>{touch=true;tick()},{passive:true});
 for(const t of['touchend','touchcancel'])box.addEventListener(t,()=>{touch=false;tick()});
 car.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){over=true;tick()}});
 car.addEventListener('pointerleave',()=>{over=false;tick()});
 car.addEventListener('focusin',e=>{if(e.target.matches(':focus-visible')){over=true;tick()}});
 car.addEventListener('focusout',()=>{over=car.matches(':hover');tick()});
 car.addEventListener('keydown',e=>{if(e.key==='ArrowRight')goTo(at+1);else if(e.key==='ArrowLeft')goTo(at-1)});
 addEventListener('resize',snap);
 const io=new IntersectionObserver(x=>{const was=seen;seen=x[0].isIntersecting;if(seen&&!was)snap();tick()},{threshold:.3});
 io.observe(car);
 addEventListener('intro-done',()=>{hold=false;tick()});
 mark();tick();
}

// ---- opening animation: remove it when finished, or as soon as someone clicks or presses a key ----
{const r=document.documentElement,n=$('#intro');
 if(n){const done=()=>{r.classList.remove('intro');n.remove();removeEventListener('keydown',done);dispatchEvent(new Event('intro-done'))};
  if(r.classList.contains('intro')){setTimeout(done,2600);n.onclick=done;addEventListener('keydown',done)}else n.remove()}}

// ---- menu: hides 3.5 seconds after you start scrolling down, returns as soon as you scroll up ----
{const bar=$('body>header'),WAIT=3500,TOP=80;let last=scrollY,t=0;
 const busy=()=>bar.classList.contains('on')||bar.matches(':hover')||!!bar.querySelector(':focus-visible');
 const show=()=>bar.classList.remove('away');
 const hide=()=>{t=0;if(scrollY<=TOP)return;if(busy())return later();bar.classList.add('away')};
 const later=()=>{t=setTimeout(hide,WAIT)};
 addEventListener('scroll',()=>{const y=Math.max(0,scrollY),d=y-last;if(Math.abs(d)<4&&y>TOP)return;last=y;
  if(y<=TOP){clearTimeout(t);t=0;return show()}
  if(d<0){show();clearTimeout(t);later()}else if(!t&&!bar.classList.contains('away'))later()},{passive:true});
 bar.addEventListener('focusin',show)}

// ---- menu button on small screens ----
{const bar=$('body>header'),nav=bar.querySelector('nav'),b=document.createElement('button');b.id='menu';b.type='button';
 const set=o=>{bar.classList.toggle('on',o);b.setAttribute('aria-expanded',o);b.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${o?'M5 5L19 19M19 5L5 19':'M3 6H21M3 12H21M3 18H21'}" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/></svg>${o?'Close':'Menu'}`};
 set(false);nav.querySelector('.logo').after(b);document.documentElement.classList.add('js');
 b.onclick=()=>set(!bar.classList.contains('on'));nav.addEventListener('click',e=>{if(e.target.closest('a'))set(false)});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&bar.classList.contains('on')){set(false);b.focus()}});
 document.addEventListener('click',e=>{if(!bar.contains(e.target))set(false)})}

document.addEventListener('click',e=>{const b=e.target.closest('button.m,.btn.m,.logo');if(!b||!e.clientX)return;const p=document.createElement('div');p.className='pow';p.setAttribute('aria-hidden','true');p.textContent=W[k++%W.length];p.style.left=e.clientX+'px';p.style.top=e.clientY+'px';($('dialog[open]')||document.body).append(p);setTimeout(()=>p.remove(),620)})}

const drawReader=()=>{$('#reader').classList.remove('wide');const {c,watch,i}=R,ok=access(c),n=ok?c.panels.length:Math.min(c.preview||1,c.panels.length);
 const lock=`<div class="pg lock"><h2>Keep reading</h2><p>The preview ends here. The full comic has ${c.panels.length} pages.</p><div class="row" style="justify-content:center">${c.rent?`<button data-rent="${c.id}">Rent ${money(c.rent)}</button>`:''}${c.buy?`<button class="m" data-buy="${c.id}">Buy ${money(c.buy)}</button>`:''}</div></div>`;
 R.lock=lock;if(R.book)return drawBook();const pg=k=>k<n?`<div class="pg">${pageHTML(c,c.panels[k],k)}</div>`:lock,total=ok?n:n+1;
 $('#rt').textContent=c.title;$('#pages').className=watch?'watch':'';$('#pages').innerHTML=watch?pg(i):Array.from({length:total},(_,k)=>pg(k)).join('');
 $('#mode').textContent=canBook(c)?'Open as a book':watch?'Show all':'Watch';$('#prev').hidden=$('#next').hidden=$('#play').hidden=!watch;$('#prev').disabled=!i;$('#next').disabled=i>=total-1;R.total=total;$('#play').textContent=timer?'Pause':'Play'};
const stop=()=>{clearInterval(timer);timer=0};
const play=()=>{stop();timer=setInterval(()=>{if(R.i<R.total-1)R.i++;if(R.i>=R.total-1)stop();drawReader()},R.c.full?12000:3500)};
const openReader=(id,watch)=>{const c=find(id);R={c,watch,i:0,s:0,book:canBook(c)&&!watch};stop();if(watch)play();drawReader();if(!$('#reader').open)$('#reader').showModal()};
const step=d=>{if(R.book)return turn(d);stop();R.i=Math.max(0,Math.min(R.total-1,R.i+d));drawReader()};
$('#mode').onclick=()=>{if(!canBook(R.c))return openReader(R.c.id,!R.watch);stop();R.watch=false;R.book=!R.book;drawReader()};$('#prev').onclick=()=>step(-1);$('#next').onclick=()=>step(1);
$('#play').onclick=()=>{if(timer)stop();else{if(R.i>=R.total-1)R.i=0;play()}drawReader()};
$('#reader').addEventListener('close',stop);document.addEventListener('keydown',e=>{if(!$('#reader').open||$('#checkout').open||$('#signin').open||(!R.watch&&!R.book))return;if(e.key==='ArrowRight')step(1);if(e.key==='ArrowLeft')step(-1)});

// ---- checkout ----
let pend;
const checkout=(id,type)=>{const c=find(id);if(!me()){return askAccount('reader',()=>checkout(id,type))}
 pend={id,type};$('#cot').textContent=(type==='buy'?'Buy ':'Rent ')+c.title;$('#cob').textContent=type==='buy'?`${money(c.buy)}, yours to keep in your library.`:`${money(c.rent)} for ${RENT_HOURS} hours, starting now.`;$('#checkout').showModal()};
$('#pay').onclick=()=>{const c=find(pend.id);S.orders.push({id:uid(),user:S.me,comic:c.id,type:pend.type,price:c[pend.type],at:Date.now(),...(pend.type==='rent'?{until:Date.now()+RENT_HOURS*36e5}:{})});
 const ok=save();$('#checkout').close();render();if($('#reader').open)drawReader();toast(ok?(pend.type==='buy'?'Added to your library':'Rental started'):'This browser could not save the order')};

// ---- accounts ----
// DEMO ONLY: runs in the browser. For the live site, replace with a real login service
// that stores passwords on a server and emails the verification code.
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
const hash=async(p,salt)=>hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:new TextEncoder().encode(salt),iterations:200000},await crypto.subtle.importKey('raw',new TextEncoder().encode(p),'PBKDF2',false,['deriveBits']),256));
const newSalt=()=>hex(crypto.getRandomValues(new Uint8Array(16))), mail=v=>v.trim().toLowerCase(), byMail=m=>S.users.find(u=>u.email===m);
const setPass=async(u,p)=>{u.salt=newSalt();u.hash=await hash(p,u.salt)};
let after=null,V=null; // V = the code being checked; kept in memory only
const mode=m=>{for(const f of['up','in','code']){const n=$('#f-'+f);n.hidden=f!==m;n.querySelector('.err').textContent=''}};
const fail=(f,t)=>{$('#f-'+f+' .err').textContent=t};
const sendCode=(u,reset)=>{const n=crypto.getRandomValues(new Uint32Array(1))[0]%1e6;V={id:u.id,reset,code:String(n).padStart(6,'0'),end:Date.now()+6e5,tries:0};
 $('#c-email').textContent=u.email;$('#c-demo').textContent=V.code;$('#c-code').value='';$('#c-pass').value='';$('#c-reset').hidden=!reset;$('#c-pass').required=reset;mode('code')};
const finish=u=>{V=null;S.me=u.id;save();for(const f of['up','in','code'])$('#f-'+f).reset();$$('#auth [type=password], #auth [data-pw]').forEach(i=>i.type='password');mode('in');if($('#signin').open)$('#signin').close();render();if($('#reader').open)drawReader();toast('Welcome, '+u.name);const f=after;after=null;f?.()};
const askAccount=(role,cb)=>{after=cb||null;if(role)$('#u-role').value=role;$('#signin').prepend($('#auth'));mode(S.users.some(u=>u.hash)?'in':'up');$('#signin').showModal()};
$('#signin').addEventListener('close',()=>{accountUI()});
const accountUI=()=>{const u=me(),slot=$('#authSlot');if(slot&&!$('#signin').open)slot.append($('#auth'));if(slot)slot.hidden=!!u;const d=$('#details');if(d){d.hidden=!u?.hash;if(u?.hash){$('#m-full').value=u.full;$('#m-name').value=u.name;$('#m-email').value=u.email;$('#m-country').value=u.country||''}}};
const busy=async(f,fn)=>{const b=f.querySelector('button');b.disabled=true;try{await fn()}catch(e){f.querySelector('.err').textContent='This browser could not do that. Try a current version of Chrome, Edge, Firefox or Safari.'}b.disabled=false};
$('#f-up').onsubmit=e=>{e.preventDefault();busy(e.target,async()=>{fail('up','');const m=mail($('#u-email').value),p=$('#u-pass').value,name=$('#u-name').value.trim(),full=$('#u-full').value.trim();
 if(!name||!full)return fail('up','Enter your full name and a display name.');if(p!==$('#u-pass2').value)return fail('up','The two passwords do not match.');
 const x=byMail(m);if(x?.verified)return fail('up','An account with this email already exists. Sign in instead.');
 const u=x||{id:uid(),email:m};Object.assign(u,{full,name,country:$('#u-country').value,role:$('#u-role').value,verified:false});await setPass(u,p);if(!x)S.users.push(u);if(!save())return fail('up','This browser could not save the account.');sendCode(u,false)})};
$('#f-in').onsubmit=e=>{e.preventDefault();busy(e.target,async()=>{fail('in','');const u=byMail(mail($('#i-email').value)),h=await hash($('#i-pass').value,u?.salt||'x');if(!u||h!==u.hash)return fail('in','That email or password is not right.');u.verified?finish(u):sendCode(u,false)})};
$('#forgot').onclick=()=>{const i=$('#i-email');if(!i.reportValidity())return;const u=byMail(mail(i.value));u?sendCode(u,true):fail('in','No account in this browser uses that email.')};
$('#f-code').onsubmit=e=>{e.preventDefault();busy(e.target,async()=>{fail('code','');if(!V||Date.now()>V.end||V.tries>=5)return fail('code','This code has ended. Get a new one.');
 if($('#c-code').value.trim()!==V.code){V.tries++;return fail('code','That code is not right. Check it and try again.')}const u=S.users.find(x=>x.id===V.id);if(V.reset)await setPass(u,$('#c-pass').value);u.verified=true;finish(u)})};
$('#resend').onclick=()=>{const u=S.users.find(x=>x.id===V?.id);if(u)sendCode(u,V.reset)};
$$('[data-show]').forEach(c=>c.onchange=()=>c.dataset.show.split(' ').forEach(i=>{$('#'+i).type=c.checked?'text':'password';$('#'+i).dataset.pw=1}));
$('#detailsForm')?.addEventListener('submit',e=>{e.preventDefault();const u=me(),n=$('#m-name').value.trim(),f=$('#m-full').value.trim();if(!n||!f)return toast('Enter both names');Object.assign(u,{name:n,full:f,country:$('#m-country').value});save();render();toast('Details saved')});
$('#passForm')?.addEventListener('submit',e=>{e.preventDefault();const f=e.target;busy(f,async()=>{const u=me();$('#m-err').textContent='';if(await hash($('#m-old').value,u.salt)!==u.hash)return $('#m-err').textContent='Your current password is not right.';await setPass(u,$('#m-new').value);save();f.reset();toast('Password changed')})});

// ---- creator studio ----
let files=[],editing=null;const F=$('#studioForm');
const shrink=f=>new Promise((ok,no)=>{const im=new Image,u=URL.createObjectURL(f);im.onload=()=>{const k=Math.min(1,900/im.width,1600/im.height),c=document.createElement('canvas');c.width=im.width*k;c.height=im.height*k;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);ok(c.toDataURL('image/jpeg',.78))};im.onerror=()=>{URL.revokeObjectURL(u);no()};im.src=u});
const thumbs=()=>{$('#thumbs').innerHTML=files.map((p,i)=>`<div><img src="${esc(p)}" alt="Page ${i+1}">Page ${i+1}<br><button type="button" class="w" data-up="${i}" aria-label="Move page ${i+1} earlier" ${i?'':'disabled'}>&larr;</button> <button type="button" class="w" data-rm="${i}" aria-label="Remove page ${i+1}">Remove</button></div>`).join('')};
const reset=()=>{F.reset();files=[];editing=null;thumbs();$('#s-go').textContent='Publish comic';$('#s-cancel').hidden=true;$('#s-h').textContent='Publish a comic';$('#s-err').textContent=''};
if(F){
 $('#s-files').onchange=async e=>{$('#s-err').textContent='';for(const f of e.target.files){if(files.length>=MAX_PAGES){$('#s-err').textContent=`This demo takes up to ${MAX_PAGES} pages.`;break}try{files.push(await shrink(f))}catch{$('#s-err').textContent=f.name+' is not an image this browser can open.'}}e.target.value='';thumbs()};
 $('#thumbs').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.rm)files.splice(+b.dataset.rm,1);else{const i=+b.dataset.up;[files[i-1],files[i]]=[files[i],files[i-1]]}thumbs()};
 $('#s-cancel').onclick=reset;
 F.onsubmit=e=>{e.preventDefault();const v=id=>$(id).value.trim(),err=m=>$('#s-err').textContent=m;if(!files.length)return err('Add at least one page image.');
  const d={title:v('#s-title'),genre:v('#s-genre'),blurb:v('#s-blurb'),rent:Math.round(+v('#s-rent')*100)/100||0,buy:Math.round(+v('#s-buy')*100)/100||0,panels:[...files]};
  const old=S.comics;S.comics=editing?old.map(c=>c.id===editing?{...c,...d}:c):[...old,{...d,id:'u'+uid(),owner:S.me,live:true,preview:1}];
  if(!save()){S.comics=old;return err('This browser is out of demo storage. Remove a few pages or delete an older comic.')}
  const was=editing;reset();render();toast(was?'Changes saved':'Published. It is now on the comics page.')};
}
const edit=id=>{const c=find(id);editing=id;files=[...c.panels];for(const k of['title','genre','blurb','rent','buy'])$('#s-'+k).value=c[k];$('#s-rights').checked=true;$('#s-go').textContent='Save changes';$('#s-cancel').hidden=false;$('#s-h').textContent='Edit '+c.title;thumbs();F.scrollIntoView({behavior:'smooth'})};

document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.read)openReader(d.read,false);else if(d.watch)openReader(d.watch,true);else if(d.buy)checkout(d.buy,'buy');else if(d.rent)checkout(d.rent,'rent');
 else if('signin'in d)askAccount(d.signin);else if(d.mode)mode(d.mode);else if('close'in d)b.closest('dialog').close();
 else if('out'in d){S.me=null;save();mode('in');render()}else if(d.in){const u=S.users.find(x=>x.id===d.in);if(u&&!u.hash){S.me=u.id;save();render();if(F)reset()}}
 else if('delme'in d){if(d.sure){const id=S.me;S.orders=S.orders.filter(o=>o.user!==id&&!S.comics.some(c=>c.owner===id&&c.id===o.comic));S.comics=S.comics.filter(c=>c.owner!==id);S.users=S.users.filter(u=>u.id!==id);S.me=null;save();delete d.sure;b.textContent='Delete account';mode('up');render();toast('Account deleted')}else{d.sure=1;b.textContent='Delete account and comics?'}}
 else if('upgrade'in d){me().role='creator';save();render();toast('You now have a creator account')}
 else if(d.edit)edit(d.edit);else if(d.live){const c=find(d.live);c.live=!c.live;save();render()}
 else if(d.del){if(b.dataset.sure){S.comics=S.comics.filter(c=>c.id!==d.del);S.orders=S.orders.filter(o=>o.comic!==d.del);save();if(editing===d.del)reset();render();toast('Comic deleted')}else{b.dataset.sure=1;b.textContent='Delete for good?'}}
});
for(const id of['#q','#genre','#cost'])$(id)?.addEventListener('input',filter);
// single-page preview: show one page at a time
if(window.PREVIEW){document.addEventListener('click',e=>{const l=e.target.closest('.toc a');if(l){e.preventDefault();l.closest('[id^="p-"]').querySelector('[id="'+l.getAttribute('href').slice(1)+'"]').scrollIntoView({behavior:'smooth'})}});const go=()=>{const id=location.hash.slice(1)||'home',ok=document.getElementById('p-'+id)?id:'home';$$('main>[id^="p-"]').forEach(s=>s.hidden=s.id!=='p-'+ok);$$('nav a').forEach(a=>a.getAttribute('href')==='#'+ok?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));$$('dialog[open]').forEach(d=>d.close());scrollTo(0,0)};addEventListener('hashchange',go);go()}
mode(S.users.some(u=>u.hash)?'in':'up');render();
}
