import {h,$,L,D,LANG,setLang,load,find,item,nm,sn,toast,bySlug,cat,CAT,marble,nf} from './core.js';
import home from './home.js';
import {openSuggest,suggestions} from './suggest.js';
import {wear} from './cloth.js';
const main=$('#main'); let off,lastHash='',seq=0,ready=false;
function chrome(){document.documentElement.lang=LANG.v; $('#lang').textContent=L('EN','हिं'); $('#lang').setAttribute('aria-label',L('Switch to English','हिंदी में बदलें')); $('#suggest .tx').textContent=L('खेल सुझाएँ','Suggest game'); $('#q').placeholder=L('खेल खोजें: किसी भी भाषा में','Search games in any language')}
async function route(){
  if(!ready)return; // डेटा आने से पहले कुछ नहीं खुलता; आते ही मौजूदा पन्ना खुलेगा
  const p=decodeURIComponent(location.hash.slice(2)).split('/'); if(typeof off==='function')off(); off=null; const my=++seq,live=()=>my===seq; const same=location.hash===lastHash; lastHash=location.hash;
  if(p[0]!=='all'&&!same&&$('#q').value)$('#q').value='';
  document.body.dataset.at=p[0]==='g'?(p[2]==='play'?'play':'game'):p[0]&&p[0]!=='s'?'page':'map';
  let t='';if(!['s','g','quilt',''].includes(p[0]))wear('IN');
  if(p[0]==='s'&&D.st[p[1]]){t=sn(p[1]);off=home(main,p[1])}
  else if(p[0]==='g'&&bySlug.has(p[1])){const g=bySlug.get(p[1]);t=nm(g);const m=await import('./game.js');if(!live())return;if(p[2]==='play'){const x=await m.play(main,g,live);if(!live())return void x?.();off=x}else if(p[2]==='kit')off=m.kit(main,g);else m.history(main,g).catch(fail)}
  else if(p[0]==='all'){t=L('सारे खेल','All games');all(p[1]||'')}
  else if(p[0]==='coverage'){t=L('कवरेज','Coverage');const m=await import('./pages.js');if(!live())return;m.coverage(main,p[1],p[2])}
  else if(p[0]==='about'){t=L('स्रोत','Sources');const m=await import('./pages.js');if(!live())return;m.about(main)}
  else if(p[0]==='quilt'){t=L('मेरी गुदड़ी','My quilt');const m=await import('./quilt.js');if(!live())return;m.page(main)}
  else if(p[0]==='suggestions'){t=L('सबके सुझाव','Suggestions');suggestions(main)}
  else off=home(main,null);
  document.title=(t?t+' · ':'')+L('मैदान: भारत के खेल','Maidan: games of India');
  if(!same)scrollTo(0,0)}
function all(q){
  const box=h('div',{class:'page'},h('div',{class:'wrap',style:'padding-block:26px 60px'})),w=box.firstChild; let c=0;
  const ttl=h('h1',{style:'font-size:36px'}),chips=h('div',{class:'chips',style:'margin-top:10px'}),list=h('ul',{class:'ls'}),more=h('button',{class:'line',style:'margin:16px auto;display:none',onclick:()=>{n+=120;draw()}}); let n=120;
  const draw=()=>{let g=q?find(q,400):D.games.slice().sort((a,b)=>nm(a).localeCompare(nm(b),LANG.v)); if(c)g=g.filter(x=>x.c===c);
    ttl.textContent=q?L(`"${q}" के लिए ${nf(g.length)} खेल`,`${nf(g.length)} games for “${q}”`):L(`सारे ${nf(g.length)} खेल`,`All ${nf(g.length)} games`);
    chips.replaceChildren(...CAT.map((x,i)=>x&&h('button',{'aria-pressed':String(c===i),onclick:()=>{c=c===i?0:i;n=120;draw()}},marble(i),cat(i))).filter(Boolean));
    list.replaceChildren(...(g.length?g.slice(0,n).map(x=>h('li',null,item(x))):[h('li',{style:'padding:20px 0'},h('p',null,L('यह खेल हमारी सूची में नहीं है। आप जानते हैं तो बताइए।','This game is not on our list. If you know it, tell us.')),h('button',{class:'cta',onclick:()=>openSuggest({name:q})},L('यह खेल सुझाएँ','Suggest this game')))]));
    more.style.display=g.length>n?'flex':'none';more.textContent=L(`और दिखाएँ (${nf(g.length-n)} बाक़ी)`,`Show more (${nf(g.length-n)} left)`)};
  w.append(ttl,chips,list,more);draw();main.replaceChildren(box)}
let qt;$('#q').addEventListener('input',e=>{clearTimeout(qt);qt=setTimeout(()=>{const v=e.target.value.trim();if(v){const u='#/all/'+encodeURIComponent(v);if(location.hash.startsWith('#/all')){history.replaceState(null,'',u);route()}else location.hash=u}else if(location.hash.startsWith('#/all/'))location.hash='#/'},180)});
$('.search').addEventListener('submit',e=>e.preventDefault());
$('#lang').onclick=()=>{setLang(LANG.v==='en'?'hi':'en');chrome();lastHash=location.hash;route()};
$('#suggest').onclick=()=>boot.then(()=>openSuggest({state:/^#\/s\/(\w\w)/.exec(location.hash)?.[1]})).catch(()=>{});
addEventListener('hashchange',()=>route().catch(fail));
const fail=e=>{console.error(e);main.replaceChildren(h('p',{class:'boot'},L('यह पन्ना नहीं खुल पाया। इंटरनेट देखकर दोबारा कोशिश करें। ','This page could not open. Check your connection and try again. '),h('button',{class:'cta',onclick:()=>location.reload()},L('दोबारा खोलें','Reload'))))};
chrome();const boot=load();boot.then(()=>{ready=true;return route()}).catch(fail);
if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost')&&!location.host.includes('claude'))navigator.serviceWorker.register('sw.js').catch(()=>{});
