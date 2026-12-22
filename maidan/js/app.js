import {h,$,L,D,LANG,setLang,load,bring,has,calm,find,item,nm,sn,toast,bySlug,cat,CAT,marble,nf,sorter} from './core.js';
import home from './home.js';
import {openSuggest,suggestions} from './suggest.js';
import {wear} from './cloth.js';
const game=()=>import('./game.js'),pages=()=>import('./pages.js');
const main=$('#main'); let off,lastHash='',seq=0,ready=false,at='';
function chrome(){document.documentElement.lang=LANG.v; $('#lang').textContent=L('EN','हिं'); $('#lang').setAttribute('aria-label',L('Switch to English','हिंदी में बदलें')); $('#suggest .tx').textContent=L('खेल सुझाएँ','Suggest game'); $('#q').placeholder=L('खेल खोजें: किसी भी भाषा में','Search games in any language')}
// वही खेल दोनों पन्नों पर हो तो उसका कार्ड ही फैलकर (या सिमटकर) अगला पन्ना बनता है
const morph=(kind,hash)=>{const e=kind==='game'?$('.hero'):kind==='map'?[...document.querySelectorAll('.fam')].find(x=>x.getAttribute('href')===hash):null;if(e&&e.getBoundingClientRect().bottom>0&&e.getBoundingClientRect().top<innerHeight)e.style.viewTransitionName='hero';else return null;return e};
async function route(){
  if(!ready)return; // डेटा आने से पहले कुछ नहीं खुलता; आते ही मौजूदा पन्ना खुलेगा
  const p=decodeURIComponent(location.hash.slice(2)).split('/'); const my=++seq,live=()=>my===seq; const prev=lastHash,same=location.hash===lastHash; lastHash=location.hash;
  if(p[0]!=='all'&&!same&&$('#q').value)$('#q').value='';
  const want=!p[0]?[]:p[0]==='s'?['games','shapes']:p[0]==='g'?p[2]?['games']:['games','story']:['games'];
  if(!has(...want)){document.body.classList.add('wait');try{await bring(...want)}finally{if(live())document.body.classList.remove('wait')}if(!live())return}else document.body.classList.remove('wait');
  if(p[0]==='g')await game();else if(['coverage','about'].includes(p[0]))await pages();if(!live())return;
  // एक पन्ने से दूसरे पर: पुराना घुलता है, नया उठकर आता है। नक्शे के भीतर का ज़ूम home.js ख़ुद करता है
  const now=document.body.dataset.at,to=p[0]==='g'?(p[2]==='play'?'play':'game'):p[0]&&p[0]!=='s'?'page':'map';
  if(at&&document.startViewTransition&&!calm.matches&&!same&&!(now==='map'&&to==='map')&&!(p[0]==='all'&&(p[1]||at==='all'))){
    at=p[0]||'map';const from=morph(now,location.hash);let on;
    const v=document.startViewTransition(async()=>{if(!live())return;await show(p,same,live);if(from){from.style.viewTransitionName='';on=morph(to,prev)}});
    v.ready.catch(()=>{});v.finished.catch(()=>{}).then(()=>{if(on)on.style.viewTransitionName='';if(from)from.style.viewTransitionName=''});return v.updateCallbackDone}
  at=p[0]||'map';return show(p,same,live)}
async function show(p,same,live){
  document.body.dataset.at=p[0]==='g'?(p[2]==='play'?'play':'game'):p[0]&&p[0]!=='s'?'page':'map';
  if(typeof off==='function')off(); off=null;
  let t='';if(!['s','g','quilt',''].includes(p[0]))wear('IN');
  if(p[0]==='s'&&D.st[p[1]]){t=sn(p[1]);off=home(main,p[1])}
  else if(p[0]==='g'&&bySlug.has(p[1])){const g=bySlug.get(p[1]);t=nm(g);const m=await game();if(!live())return;if(p[2]==='play'){const x=await m.play(main,g,live);if(!live())return void x?.();off=x}else if(p[2]==='kit')off=m.kit(main,g);else m.history(main,g).catch(fail)}
  else if(p[0]==='all'){t=L('सारे खेल','All games');all(p[1]||'')}
  else if(p[0]==='coverage'){t=L('कवरेज','Coverage');const m=await pages();if(!live())return;m.coverage(main,p[1],p[2])}
  else if(p[0]==='about'){t=L('स्रोत','Sources');const m=await pages();if(!live())return;m.about(main)}
  else if(p[0]==='quilt'){t=L('मेरी गुदड़ी','My quilt');const m=await import('./quilt.js');if(!live())return;m.page(main)}
  else if(p[0]==='suggestions'){t=L('सबके सुझाव','Suggestions');suggestions(main)}
  else off=home(main,null);
  document.title=(t?t+' · ':'')+L('मैदान: भारत के खेल','Maidan: games of India');
  if(!same)scrollTo(0,0)}
let srt={};const az=()=>srt[LANG.v]??=D.games.slice().sort(sorter(nm));
function all(q){
  const box=h('div',{class:'page'},h('div',{class:'wrap',style:'padding-block:26px 60px'})),w=box.firstChild; let c=0;
  const ttl=h('h1',{style:'font-size:36px'}),chips=h('div',{class:'chips',style:'margin-top:10px'}),list=h('ul',{class:'ls'}),more=h('button',{class:'line',style:'margin:16px auto;display:none',onclick:()=>{n+=120;draw()}}); let n=120;
  const draw=()=>{let g=q?find(q,400):az(); if(c)g=g.filter(x=>x.c===c);
    ttl.textContent=q?L(`"${q}" के लिए ${nf(g.length)} खेल`,`${nf(g.length)} games for “${q}”`):L(`सारे ${nf(g.length)} खेल`,`All ${nf(g.length)} games`);
    chips.replaceChildren(...CAT.map((x,i)=>x&&h('button',{'aria-pressed':String(c===i),onclick:()=>{c=c===i?0:i;n=120;draw()}},marble(i),cat(i))).filter(Boolean));
    list.replaceChildren(...(g.length?g.slice(0,n).map(x=>h('li',null,item(x))):[h('li',{style:'padding:20px 0'},h('p',null,L('यह खेल हमारी सूची में नहीं है। आप जानते हैं तो बताइए।','This game is not on our list. If you know it, tell us.')),h('button',{class:'cta',onclick:()=>openSuggest({name:q})},L('यह खेल सुझाएँ','Suggest this game')))]));
    more.style.display=g.length>n?'flex':'none';more.textContent=L(`और दिखाएँ (${nf(g.length-n)} बाक़ी)`,`Show more (${nf(g.length-n)} left)`)};
  w.append(ttl,chips,list,more);draw();main.replaceChildren(box)}
let qt;$('#q').addEventListener('input',e=>{clearTimeout(qt);qt=setTimeout(()=>{const v=e.target.value.trim();if(v){const u='#/all/'+encodeURIComponent(v);if(location.hash.startsWith('#/all')){history.replaceState(null,'',u);route()}else location.hash=u}else if(location.hash.startsWith('#/all/'))location.hash='#/'},180)});
$('#q').addEventListener('keydown',e=>{if(e.key==='Enter')e.target.blur()});
$('#lang').onclick=()=>{setLang(LANG.v==='en'?'hi':'en');chrome();lastHash=location.hash;route()};
$('#suggest').onclick=()=>boot.then(()=>bring('games')).then(()=>openSuggest({state:/^#\/s\/(\w\w)/.exec(location.hash)?.[1]})).catch(()=>{});
addEventListener('hashchange',()=>route().catch(fail));
const fail=e=>{console.error(e);main.replaceChildren(h('p',{class:'boot'},L('यह पन्ना नहीं खुल पाया। इंटरनेट देखकर दोबारा कोशिश करें। ','This page could not open. Check your connection and try again. '),h('button',{class:'cta',onclick:()=>location.reload()},L('दोबारा खोलें','Reload'))))};
chrome();if(!/^(#\/?)?$/.test(location.hash))main.replaceChildren();
const boot=load();boot.then(()=>{ready=true;return route()}).then(()=>{
  // नक्शा दिख गया: अब बाक़ी सब पीछे-पीछे, ताकि अगला हर क्लिक तुरंत खुले
  const idle=window.requestIdleCallback||(f=>setTimeout(f,60));setTimeout(()=>bring('games').then(()=>bring('shapes','story')).then(()=>idle(()=>{game();pages()})).catch(()=>{}),30);
  if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost')&&!location.host.includes('claude'))setTimeout(()=>navigator.serviceWorker.register('sw.js').catch(()=>{}),4000)}).catch(fail);
