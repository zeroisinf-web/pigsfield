// साझा चीज़ें: भाषा, DOM बनाना, डेटा
export const LANG={v:(()=>{try{return localStorage.maidanLang}catch{}})()||'hi'};
export const L=(hi,en)=>LANG.v==='en'?en:hi;
export const setLang=v=>{LANG.v=v;try{localStorage.maidanLang=v}catch{};document.documentElement.lang=v};
export function h(tag,props,...kids){
  const e=document.createElement(tag);
  for(const k in props||{}){const v=props[k]; if(v==null||v===false)continue;
    if(k==='class')e.className=v; else if(k==='style')e.style.cssText=v; else if(k.startsWith('on'))e.addEventListener(k.slice(2),v); else e.setAttribute(k,v===true?'':v)}
  for(const c of kids.flat(9)) if(c!=null&&c!==false) e.append(c.nodeType?c:document.createTextNode(c));
  return e}
export function s(tag,props,...kids){
  const e=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(const k in props||{}){const v=props[k]; if(v==null||v===false)continue; if(k.startsWith('on'))e.addEventListener(k.slice(2),v); else e.setAttribute(k,v)}
  for(const c of kids.flat(9)) if(c!=null&&c!==false) e.append(c.nodeType?c:document.createTextNode(c));
  return e}
export const $=(q,r=document)=>r.querySelector(q);
export const nf=n=>n.toLocaleString(LANG.v==='en'?'en-IN':'en-IN');
let tt;export function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),2800)}
export const calm=matchMedia('(prefers-reduced-motion: reduce)');
export const CAT=[null,
 ['बोर्ड','Board','#2b6fe3','M4 4h16v16H4zM4 12h16M12 4v16'],
 ['पासा-दौड़','Race and dice','#d92b2b','M5 5h14v14H5zM9 9h.01M15 15h.01M15 9h.01M9 15h.01'],
 ['गड्ढे-बीज','Sowing','#6b3fa0','M4 9a3 3 0 0 0 6 0M14 9a3 3 0 0 0 6 0M4 16a3 3 0 0 0 6 0M14 16a3 3 0 0 0 6 0'],
 ['ताश-गंजीफ़ा','Cards','#a87400','M5 6l9-2 3 14-9 2zM17 7l3 1-3 11'],
 ['पकड़म-पकड़ाई और दल','Tag and team','#007d7d','M14 5h.01M7 21l4-6-2-5 4-2 3 3h3M13 14l3 3v4M9 10l-3 2'],
 ['गेंद, डंडा, निशाना','Ball, stick, aim','#c2500a','M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 12h.01'],
 ['कंचे, लट्टू, पतंग','Marbles, tops, kites','#177a45','M12 3l6 7-6 8-6-8zM12 18c-3 2 3 2 0 4M6 10h12M12 3v15'],
 ['कुश्ती-युद्धकला','Wrestling, martial','#8c1c13','M5 19L18 6M15 5l4 4M6 5l13 14M5 9l4-4'],
 ['जल, पशु, त्योहार','Water, animal, festival','#0f79b0','M3 14h18l-3 5H6zM12 14V4l6 7h-6'],
 ['गीत और हाथ के खेल','Songs and hand games','#c23a85','M8 21c-3-3-4-6-4-9l3 2V5a1.5 1.5 0 0 1 3 0v6-7a1.5 1.5 0 0 1 3 0v7-5a1.5 1.5 0 0 1 3 0v8c0 4-2 5-2 7z']];
export const cat=(c)=>L(CAT[c][0],CAT[c][1]);
export const D={};           // games, map, src
export const bySlug=new Map();
// तीन किस्तें: नक्शा पहले, बाक़ी उसके दिखते ही पीछे-पीछे। जिस पन्ने को जो चाहिए, वही रुकता है
const P={},get=u=>fetch(`data/${u}.json`,{credentials:'same-origin',mode:'cors'}).then(r=>{if(!r.ok)throw Error(u+' '+r.status);return r.json()});
const once=(k,f)=>()=>P[k]??=get(k).then(f).then(()=>{once.ok[k]=1},e=>{P[k]=null;throw e});once.ok={};
export const load=once('map',m=>{D.map=m;D.st=m.states});
export const need={games:once('games',g=>{const{st,...o}=g;Object.assign(D,o);D.games.forEach((x,i)=>{x.x=i;bySlug.set(x.i,x)});for(const k in st)Object.assign(D.st[k],st[k])}),
  shapes:once('shapes',s=>{D.shapes=s}),story:once('story',s=>{D.story=s})};
export const has=(...k)=>k.every(x=>once.ok[x]);
export const bring=(...k)=>Promise.all(k.map(x=>need[x]()));
export const nm=g=>L(g.h,g.e);
export const sn=k=>k==='IN'?L('अखिल भारतीय','All India'):L(D.st[k].hi,D.st[k].en);
export const sorter=f=>{const c=new Intl.Collator(LANG.v==='en'?'en':'hi').compare;return(a,b)=>c(f(a),f(b))};
export const short=t=>t.split(/ [\/(:]/)[0];
export const STAT={D:['यहीं खेलें','Play here'],S:['खेलें','Play'],Q:['नियम चाहिए','Rules wanted'],R:['नियम खो गए','Rules lost'],H:['सिर्फ़ इतिहास','History only']};
export const stat=g=>g.g?L('खेलें','Play'):g.p==='S'||g.p==='D'?L('मैदान में','Outdoors'):L(...STAT[g.p]);
export function marble(c){const m=h('span',{class:'mb',style:'--c:'+CAT[c][2],'aria-hidden':'true'});m.append(s('svg',{viewBox:'0 0 24 24'},s('path',{d:CAT[c][3]})));return m}
export function item(g,sub){
  return h('a',{class:'it',href:'#/g/'+g.i},marble(g.c),h('span',null,h('b',null,nm(g)),h('small',null,sub||(g.n&&LANG.v==='hi'?g.n:g.s.slice(0,4).map(sn).join(', ')+(g.s.length>4?'…':'')))),g.g?h('i',{class:'tri',role:'img','aria-label':stat(g)}):h('span',{class:'go'},stat(g)))}
// खोज: नाम, दूसरे नाम, टिप्पणी
const fold=t=>t.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f़्ंँ\s\-'’.]/g,'').replace(/aa/g,'a').replace(/ee/g,'i').replace(/oo/g,'u').replace(/(.)\1/g,'$1');
export function find(q,max=60){
  const f=fold(q.trim()); if(!f)return[]; const out=[];
  for(const g of D.games){ g._f??=[g.h,g.e,...(g.a||[])].map(fold); let b=0;
    for(const n of g._f){ if(n===f)b=Math.max(b,100); else if(n.startsWith(f))b=Math.max(b,70); else if(n.includes(f))b=Math.max(b,40)}
    if(!b&&g.n&&f.length>2&&fold(g.n).includes(f))b=12;
    if(b)out.push([b+(g.g?3:0)-g.h.length/40,g])}
  return out.sort((a,b)=>b[0]-a[0]).slice(0,max).map(x=>x[1])}
