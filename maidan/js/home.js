import {h,s,L,D,CAT,cat,marble,nm,sn,short,item,nf,calm,LANG,sorter} from './core.js';
import {pattern,cloth,css,wear} from './cloth.js';
import {scene} from './folk.js';
import {thap,drum} from './thap.js';
import {mine} from './quilt.js';
// लेबल की जगह: जहाँ राज्य छोटा है वहाँ रेखा खींचकर बाहर
const OFF={DL:[118,-46],CH:[-150,-44],GA:[-74,30],DN:[-92,22],PY:[74,8],LD:[-46,44],SK:[-26,-56],TR:[-9,96],MZ:[26,84],MN:[108,28],NL:[108,2],ML:[-58,62],AN:[-84,0],KL:[-84,-6],HR:[-134,34],PB:[-138,-4],UK:[100,-14],HP:[112,-28],JK:[-96,6],AS:[-52,-62],WB:[56,46],AR:[-30,-62]};
// छोटे राज्यों में नमूना और बारीक
const Z={GA:.2,SK:.26,TR:.28,DL:.12,CH:.05,DN:.14,PY:.1,LD:.08,AN:.2,NL:.34,MN:.34,MZ:.34,ML:.36,PB:.4,HR:.4,HP:.4,UK:.42,KL:.4};
// राज्य का नाम उसकी अपनी लिपि में
const SCRIPT={PB:'ਪੰਜਾਬ',CH:'ਚੰਡੀਗੜ੍ਹ',GJ:'ગુજરાત',TN:'தமிழ்நாடு',PY:'புதுச்சேரி',KL:'കേരളം',LD:'ലക്ഷദ്വീപ്',KA:'ಕರ್ನಾಟಕ',AP:'ఆంధ్ర ప్రదేశ్',TG:'తెలంగాణ',OD:'ଓଡ଼ିଶା',WB:'পশ্চিমবঙ্গ',TR:'ত্রিপুরা',AS:'অসম',MN:'ꯃꯅꯤꯄꯨꯔ',GA:'गोंय',JK:'جموں و کشمیر',DL:'دہلی',LA:'ལ་དྭགས།',MZ:'Mizoram',NL:'Nagaland',ML:'Meghalaya',AR:'Arunachal Pradesh'};
export const swatch=c=>h('span',{class:'sw',style:`background-image:${css(c,.42)}`,'aria-hidden':'true'});
// पूरा कार्ड ही दरवाज़ा है: छूते ही खेल का पन्ना खुलता है
export const card=(c,g,...kids)=>h('a',{class:'fam',href:'#/g/'+g.i,style:`background-image:${css(c,.9)};--deep:${cloth(c).deep}`},h('span',{class:'in'},scene(g),kids));
// ---------- ढाँचा: नक्शा एक ही बार बनता है। पन्ना बदले तो उसकी तस्वीर सरकती है, रेखाएँ दोबारा नहीं बनतीं ----------
// परतें: नीचे (राज्य), बीच (उठा हुआ टुकड़ा या खुला राज्य), ऊपर (नाम और कंचे)
let F;
const svgL=(c,o,...k)=>s('svg',{class:'map '+c,...o},k);
const box2=b=>b.map(v=>+v.toFixed(3)).join(' ');
const ease=t=>t<.5?4*t**3:1-(2-2*t)**3/2, out=t=>1-(1-t)**3;
const grow=r=>{F.w=r.width;F.h=r.height;F.m=Math.round(Math.max(r.width,r.height)*.16);F.maps.style.setProperty('--m',F.m+'px')};
// नक्शे के नाप से परदे का नाप: [गुणक, x, y]
const tf=(v,b=v.box)=>{const{w,h:H}=F,u=Math.max(b[2]/w,b[3]/H);return[1/u,(v.right?w-b[2]/u:(w-b[2]/u)/2)-b[0]/u,(H-b[3]/u)/2-b[1]/u]};
const pts=d=>d.split('M').slice(1).flatMap(r=>{const n=r.match(/-?\d*\.?\d+/g).map(Number);let x=0,y=0;const o=[];for(let i=0;i<n.length;i+=2){x+=n[i];y+=n[i+1];o.push([x,y])}return o});
// सीमाएँ दो तरह की: दो राज्यों के बीच की (सिलाई) और देश के किनारे की (सीधी साफ़ रेखा)। हर रेखा एक ही बार
function borders(){
  const R=Object.values(D.st).flatMap(x=>x.d.split('M').slice(1).map(r=>{const n=r.match(/-?\d*\.?\d+/g),o=[];let x=0,y=0;for(let i=0;i<n.length;i+=2){x+=+n[i];y+=+n[i+1];o.push(Math.round(x*10)/10+' '+Math.round(y*10)/10)}return o})),N=new Map(),key=(a,b)=>a<b?a+','+b:b+','+a;
  for(const r of R)r.forEach((p,i)=>{const k=key(p,r[(i+1)%r.length]);N.set(k,(N.get(k)||0)+1)});
  const out=['',''];for(const r of R){let was=-1;for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length],k=key(a,b),n=N.get(k),t=n===1?0:n>1?1:-1;if(t<0){was=-1;continue}if(t)N.set(k,-1);out[t]+=(t===was?'L':'M'+a+'L')+b;was=t}}return out}
function frame(){
  const maps=h('div',{class:'maps'}),mv=h('div',{class:'mv'}),head=h('div',{class:'head'}),field=h('div',{class:'field'},h('div',{class:'dood','aria-hidden':'true'}),maps,head),side=h('aside',{class:'side','aria-label':L('राज्य और खेल','States and games')});
  maps.append(mv);F={wrap:h('div',{class:'home'},field,side),field,maps,mv,head,side,w:1,h:1,m:0,v:null};
  // ---- खींचना, चुटकी, पहिया: चलते समय सिर्फ़ तस्वीर सरकती है, हर ज़रा देर में साफ़ बनती है
  const pt=new Map();let moved=0,last,vel=[0,0,0],raf;
  const at=(x,y)=>{const r=maps.getBoundingClientRect(),[k,a,b]=tf(F.v,F.v.want||F.v.box);return[(x-r.x-a)/k,(y-r.y-b)/k]};F.at=at;
  const lim=b=>{const B=F.v.base(),c=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));return[c(b[0],B[0]-b[2]*.5,B[0]+B[2]-b[2]*.5),c(b[1],B[1]-b[3]*.5,B[1]+B[3]-b[3]*.5),b[2],b[3]]};
  const pan=(dx,dy)=>{const b=F.v.want||F.v.box,u=1/tf(F.v,b)[0];F.v.hold(lim([b[0]-dx*u,b[1]-dy*u,b[2],b[3]]))};
  const zoom=(f,x,y,ms)=>{const v=F.v,b=v.goal||v.want||v.box,B=v.base(),w=b[2]*f;if(w>B[2]*1.05||w<B[2]/14)return;const[X,Y]=at(x,y);const n=[X-(X-b[0])*f,Y-(Y-b[1])*f,w,b[3]*f];ms?v.go(n,ms):v.hold(n)};F.zoom=zoom;
  F.still=()=>cancelAnimationFrame(raf);
  maps.addEventListener('pointerdown',e=>{if(e.target.closest('button,a'))return;pt.set(e.pointerId,[e.clientX,e.clientY]);moved=0;last=null;vel=[0,0,e.timeStamp];F.still();F.v.stop()});
  maps.addEventListener('pointermove',e=>{const p=pt.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];pt.set(e.pointerId,[e.clientX,e.clientY]);
    if(pt.size===1){moved+=Math.abs(dx)+Math.abs(dy);if(moved>7){try{maps.setPointerCapture(e.pointerId)}catch{}const dt=Math.max(4,e.timeStamp-vel[2]);vel=[vel[0]*.6+dx/dt*.4,vel[1]*.6+dy/dt*.4,e.timeStamp];pan(dx,dy)}}
    if(pt.size===2){moved=99;const[a,b]=[...pt.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(last)zoom(last/d,(a[0]+b[0])/2,(a[1]+b[1])/2);last=d}});
  const up=e=>{if(!pt.delete(e.pointerId))return;last=null;if(pt.size||moved<=7||calm.matches||e.timeStamp-vel[2]>60||Math.hypot(vel[0],vel[1])<.25)return; // छोड़ने पर ज़रा फिसलकर थमे
    let[x,y]=vel,t0=performance.now();raf=requestAnimationFrame(function f(t){const dt=Math.min(40,t-t0);t0=t;pan(x*dt,y*dt);const q=Math.exp(-dt/150);x*=q;y*=q;if(Math.hypot(x,y)>.02)raf=requestAnimationFrame(f)})};
  maps.addEventListener('pointerup',up);maps.addEventListener('pointercancel',up);
  maps.addEventListener('wheel',e=>{if(!F.v.k&&!e.ctrlKey&&innerWidth<=900)return;e.preventDefault();F.still();F.v.stop();zoom(Math.exp(Math.max(-60,Math.min(60,e.deltaY))*.0026),e.clientX,e.clientY)},{passive:false});
  maps.addEventListener('click',e=>{if(moved<=7)F.v.tap(e)});
  maps.addEventListener('pointerover',e=>{if(e.pointerType!=='touch')F.v.over?.(e)});maps.addEventListener('pointerleave',()=>F.v.over?.(null));maps.addEventListener('focusin',e=>F.v.over?.(e));
  maps.addEventListener('pointermove',e=>{if(e.pointerType!=='touch'&&!pt.size)F.v.hover?.(e)});
  maps.addEventListener('keydown',e=>{const c=e.target.dataset?.k;if((e.key==='Enter'||e.key===' ')&&c){e.preventDefault();F.v.pick?.(c)}});
  const meas=()=>{const r=maps.getBoundingClientRect();if(!r.width||(r.width===F.w&&r.height===F.h))return;grow(r);if(F.v===IND&&IND&&IND.wide!==innerWidth>900)return void dispatchEvent(new Event('hashchange'));F.v?.fitted()};
  new ResizeObserver(meas).observe(maps);return F}
// हर दृश्य (पूरा भारत या एक राज्य) का साझा चलना-फिरना
function view(k,svgs){const v={k,svgs,right:!k&&innerWidth>900,box:null};let raf,tm,t0=0;
  // हर परत परदे से चारों ओर F.m जितनी बड़ी है, ताकि सरकाने पर किनारा ख़ाली न दिखे
  v.set=b=>{v.box=b;v.want=null;clearTimeout(tm);tm=0;const[z,X,Y]=tf(v,b),m=F.m,t=box2([(-m-X)/z,(-m-Y)/z,(F.w+2*m)/z,(F.h+2*m)/z]);for(const x of svgs)x.setAttribute('viewBox',t);if(F.v===v)F.mv.style.transform=''};
  v.commit=()=>{if(!v.want)return;const z=Math.abs(v.want[2]-v.box[2])>1e-3;v.set(v.want);t0=performance.now();if(z)v.size?.()};
  v.hold=b=>{const a=tf(v,v.box),c=tf(v,b),q=c[0]/a[0];v.want=b;F.mv.style.transform=`translate(${c[1]-q*a[1]}px,${c[2]-q*a[2]}px) scale(${q})`;if(performance.now()-t0>170&&tm){v.commit();return}if(!tm){t0=performance.now();tm=1}clearTimeout(tm);tm=setTimeout(v.commit,110)};
  v.stop=()=>{cancelAnimationFrame(raf);v.goal=null};
  v.go=(b,ms=300)=>{v.stop();if(calm.matches||!ms){v.set(b);v.size?.();return}v.goal=b;const a=v.want||v.box,s0=performance.now();raf=requestAnimationFrame(function f(t){const p=Math.min(1,(t-s0)/ms),e=out(Math.max(0,p));v.hold(a.map((x,i)=>x+(b[i]-x)*e));if(p<1)raf=requestAnimationFrame(f);else{v.goal=null;v.commit()}})};
  return v}
// एक दृश्य से दूसरे में उड़ान: दोनों की तैयार तस्वीरें एक ही जगह पर टिकी रहकर बड़ी या छोटी होती हैं
function fly(a,z){
  const[s0,x0,y0]=a.tf0||tf(a),[s1,x1,y1]=tf(z),k=s1/s0,tx=x1-k*x0,ty=y1-k*y0,N=18,A=[],G=[],inn=!!z.k,side=inn&&!!a.k,ms=Math.min(720,430+Math.abs(Math.log(k))*70);
  const at=i=>{const p=ease(i/N),q=k**p,f=Math.abs(k-1)<1e-4?p:(1-q)/(1-k);return[q,tx*f,ty*f]};
  const old=[],neu=[];let cov=1;for(let i=N;i>=0;i--){const[q,x,y]=at(i),r=q/k,X=x-tx*r,Y=y-ty*r;if(X-F.m*r>0||Y-F.m*r>0||X+(F.w+F.m)*r<F.w||Y+(F.h+F.m)*r<F.h)break;cov=i/N} // नई परत कब पूरा परदा ढक लेती है: उससे पहले दिखी तो उसका किनारा रेखा जैसा दिखेगा
  for(let i=0;i<=N;i++){const[q,x,y]=at(i);old.push({transform:`translate(${x}px,${y}px) scale(${q})`});neu.push({transform:`translate(${x-tx*q/k}px,${y-ty*q/k}px) scale(${q/k})`})}
  const mv=(e,f)=>A.push(e.animate(f,{duration:ms,fill:'both'})),fade=(e,o,d,t)=>A.push(e.animate(o.map(opacity=>({opacity})),{delay:ms*d,duration:ms*t,fill:'both',easing:'ease-out'}));
  const[ab,am,at2]=a.svgs,[zb,zm,zt]=z.svgs;G.push(ab,am,at2);a.svgs.forEach(e=>e.classList.add('gone'));
  F.mv.append(...(inn?[ab,am,at2,zb,zm,zt]:[zb,ab,am,zm,zt,at2]));
  mv(ab,old);mv(am,old);mv(at2,old);mv(zb,neu);mv(zm,neu);mv(zt,neu);
  fade(at2,[1,0],0,.16);
  if(side){fade(am,[1,0],0,.3);fade(zb,[0,1],0,.25);fade(zm,[0,1],.03,.35)}
  else if(inn){const c=Math.min(cov,.8);fade(am,[1,0],0,.2);fade(ab,[1,0],.3,.5);fade(zb,[0,1],c,.98-c);fade(zm,[0,1],.03,.35)}
  else{fade(ab,[1,0],0,.28);fade(am,[1,0],.5,.4)}
  // कंचे ऊपर से आकर टिकते हैं, नाम धीरे से उभरते हैं
  A.push(zt.animate(inn?[{opacity:0,translate:'0 -16px'},{opacity:1,translate:'0 0'}]:[{opacity:0},{opacity:1}],{delay:ms*(inn?.66:.72),duration:inn?380:240,fill:'both',easing:'cubic-bezier(.2,1.2,.4,1)'}));
  A.push(F.dood.animate([{transform:`scale(${inn?1:1.12})`},{transform:`scale(${inn?1.12:1})`}],{duration:ms,fill:'both',easing:'ease-in-out'}));
  const end=()=>{if(F.fly!==end)return;F.fly=null;for(const e of G)if(!z.svgs.includes(e)){e.classList.remove('gone')||0;e.remove()}A.forEach(x=>x.cancel())};F.fly=end;
  Promise.all(A.map(x=>x.finished)).then(end,()=>{})}
// पहली बार खुलने पर टुकड़े उड़कर आते हैं और गुदड़ी सिल जाती है
function sew(v){
  try{if(calm.matches||sessionStorage.sewn)return false;sessionStorage.sewn=1}catch{return false}
  const st=D.st,[k,X,Y]=tf(v),bx=h('div',{class:'sewn','aria-hidden':'true'}),A=[],cx=D.map.w*.42,cy=D.map.h*.5,go=(e,f,o)=>A.push(e.animate(f,{fill:'both',...o}));
  Object.keys(st).sort((a,b)=>st[a].c[1]-st[b].c[1]).forEach((c,i)=>{const[a,b,d,e]=st[c].b,w=d-a+4,H=e-b+4,p=s('svg',{viewBox:`${a-2} ${b-2} ${w} ${H}`,style:`left:${(a-2)*k+X}px;top:${(b-2)*k+Y}px;width:${w*k}px;height:${H*k}px`},s('path',{d:st[c].d,fill:`url(#c${c})`,stroke:'#fffaf0','stroke-width':1.6}));bx.append(p);
    const[x,y]=st[c].c;go(p,[{opacity:0,transform:`translate(${(x-cx)*.5*k}px,${((y-cy)*.35-70)*k}px) rotate(${(i%2?1:-1)*(8+i%5*4)}deg) scale(1.18)`},{opacity:1,offset:.35},{opacity:1,transform:'none'}],{delay:i*15,duration:520,easing:'cubic-bezier(.2,1.1,.35,1)'})});
  F.mv.append(bx);const[b,m,t]=v.svgs;go(b,[{opacity:0},{opacity:1}],{delay:900,duration:220});go(t,[{opacity:0},{opacity:1}],{delay:1040,duration:260});go(m,[{opacity:0},{opacity:0}],{duration:1});
  const end=()=>{if(F.fly!==end)return;F.fly=null;bx.remove();A.forEach(x=>x.cancel())};F.fly=end;Promise.all(A.map(x=>x.finished)).then(end,()=>{});return true}
const shine=()=>CAT.map((c,i)=>c&&s('radialGradient',{id:'m'+i,cx:.34,cy:.28,r:.85},s('stop',{offset:0,'stop-color':'#fff'}),s('stop',{offset:.24,'stop-color':c[2]}),s('stop',{offset:1,'stop-color':c[2]})));
const foot=()=>h('div',{class:'foot'},mine(),h('a',{href:'#/all'},L('सारे खेल','All games')),h('a',{href:'#/coverage'},L('क्या-क्या बाक़ी है','What is still missing')),h('a',{href:'#/suggestions'},L('सबके सुझाव','Everyone’s suggestions')),h('a',{href:'#/about'},L('स्रोत और नक्शे के बारे में','Sources and map')));
const famous=c=>{const x=D.st[c],g=x.fg;return card(c,g,h('small',null,sn(c)+L(' का सबसे मशहूर खेल',': most famous game')),h('h2',null,nm(g)),LANG.v==='hi'?h('span',{class:'w'},x.why+'।'):null)};
// ---------- पूरा भारत ----------
let IND;
function india(){
  const st=D.st,W=D.map.w,H=D.map.h,wide=innerWidth>900;
  if(IND?.lang===LANG.v&&IND.wide===wide)return IND;
  const ALL=Object.values(st).map(x=>x.d).join(''),defs=s('defs',null,shine(),s('pattern',{id:'weave',width:3,height:3,patternUnits:'userSpaceOnUse'},s('path',{d:'M0 .5H3M.5 0V3',stroke:'#000','stroke-opacity':.13,'stroke-width':.6}),s('path',{d:'M0 2H3M2 0V3',stroke:'#fff','stroke-opacity':.1,'stroke-width':.6})));
  const[edge,seam]=borders(),gS=s('g'),gL=s('g'),lead=s('g'),base=svgL('low',{role:'group','aria-label':L('भारत का नक्शा','Map of India')}),mid=svgL('lift',{'aria-hidden':'true'}),top=svgL('top',{'aria-hidden':'true'},lead,gL);
  for(const c in st){defs.append(pattern(c,'c'+c,Z[c]||.46,st[c].b[0],st[c].b[1]));gS.append(s('path',{class:'st',d:st[c].d,fill:`url(#c${c})`,tabindex:0,role:'button','aria-label':sn(c),'data-k':c},s('title',null,sn(c)+': '+nm(st[c].fg))))}
  base.append(defs,s('path',{class:'shade',d:ALL,transform:'translate(7 10)'}),gS,s('path',{class:'weave',d:ALL,fill:'url(#weave)','pointer-events':'none'}),s('path',{class:'seam',d:edge+seam}),s('path',{class:'seam2',d:seam}),s('path',{class:'edge',d:edge}));
  const tags=[];for(const c in st){const o=OFF[c],[x,y]=st[c].c,g=st[c].fg;
    gL.append(s('circle',{class:'mk'+(['CH','DL','DN','PY','LD','GA','SK','TR'].includes(c)?'':' sm'),cx:x,cy:y,r:7,fill:`url(#m${g.c})`,stroke:'#fffaf0','stroke-width':1.6}));
    const t=short(nm(g)),lx=x+(o?o[0]:0),ly=y+(o?o[1]:0),tx=s('text',{class:'lb s',x:lx,y:ly+5,'font-size':t.length>13?17:19},t),bg=s('rect',{class:'tag s',rx:5});
    if(o)lead.append(s('path',{class:'ld s',d:`M${x},${y}L${lx},${ly-2}`}));gL.append(bg,tx);tags.push([tx,bg])}
  const v=IND=view(null,[base,mid,top]);v.lang=LANG.v;v.wide=wide;v.sel=null;
  const fit=()=>{if(!wide)return;const B=tags.map(([t])=>t.getBBox());tags.forEach(([,r],i)=>{const b=B[i];if(b.width){r.setAttribute('x',b.x-7);r.setAttribute('y',b.y+1.5);r.setAttribute('width',b.width+14);r.setAttribute('height',b.height-3)}})};
  v.base=()=>wide?[-90,-40,W+185,H+60]:[-10,-14,W+20,H+24];
  v.fitted=()=>v.set(v.base());v.shown=()=>{if(!v.fit1){v.fit1=1;fit();document.fonts?.ready.then(()=>{if(top.isConnected)fit();else v.fit1=0})}};
  v.lift=c=>{mid.classList.remove('up');clearTimeout(v.lt);if(!c){v.lt=setTimeout(()=>mid.replaceChildren(),240);return}const d=st[c].d;mid.replaceChildren(s('path',{d,class:'ls1'}),s('g',{class:'lp'},s('path',{d,fill:`url(#c${c})`}),s('path',{d,class:'lb1'})));mid.getBoundingClientRect();mid.classList.add('up')};
  let hv;v.over=e=>{const c=e?.target.dataset?.k;if(e&&!c&&e.type==='focusin')return;if(c===hv)return;hv=c;v.lift(c||v.sel)};
  v.pick=c=>{v.sel=hv=c;v.lift(c);wear(c);const[a,b]=F.side.children;const f=famous(c),m=more(c);a.replaceWith(f);b.replaceWith(m);rise(f,0);rise(m,40);if(innerWidth<=900)F.side.scrollIntoView({behavior:calm.matches?'auto':'smooth',block:'start'});else F.side.scrollTo({top:0,behavior:calm.matches?'auto':'smooth'})};
  v.tap=e=>{const c=e.target.dataset?.k;if(c)v.pick(c)};
  const more=c=>c?h('a',{class:'more',href:'#/s/'+c},L(`और खेल (${st[c].np})`,`More games (${st[c].np})`)):h('a',{class:'more',href:'#/all'},L('और खेल','More games'));
  const stRow=c=>h('li',null,h('button',{class:'it',onclick:()=>v.pick(c)},swatch(c),h('span',null,h('b',null,sn(c)),h('small',null,nm(st[c].fg))),h('span',{class:'go'},nf(st[c].np))));
  v.head=()=>{F.head.className='head in';F.head.replaceChildren(h('h1',null,L('भारत के खेल, अपनी मिट्टी पर','The games of India, on their own soil')),h('p',null,L(`${nf(D.map.n)} खेल, ${nf(D.map.pl)} यहीं खेलने लायक`,`${nf(D.map.n)} games, ${nf(D.map.pl)} playable here`)));};
  let rows;v.panel=()=>{const all=D.map.day,day=all[Math.floor(Date.now()/864e5)%all.length];
    rows??=h('ul',{class:'ls'},Object.keys(st).sort(sorter(sn)).map(stRow));
    F.side.replaceChildren(v.sel?famous(v.sel):card('IN',day,h('small',null,L('आज का खेल','Game of the day')),h('h2',null,nm(day))),more(v.sel),h('div',{class:'ttl'},h('h2',null,L('राज्य','States')),h('span',null,L('कितने खेल','games'))),rows,foot())};
  return v}
const rise=(e,d=0)=>{if(!calm.matches)e.animate([{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:300,delay:d,fill:'backwards',easing:'cubic-bezier(.2,.8,.3,1)'})};
// ---------- एक राज्य ----------
let LAST; // पिछला राज्य तैयार रहता है: खेल देखकर लौटें तो दोबारा न बनाना पड़े
function state(k){
  const st=D.st,x=st[k],W=D.map.w,H=D.map.h,defs=s('defs',null,shine()),gP=s('g'),base=svgL('low far',{role:'group','aria-label':sn(k)}),mid=svgL('lift one',{'aria-hidden':'true'}),top=svgL('top',null,defs,gP),d=D.shapes[k];
  const v=view(k,[base,mid,top]);v.lang=LANG.v;let pins=[],flt=0,only=false,pickBox;
  // बड़े परदे पर शीर्षक राज्य के ऊपर न चढ़े: जब तक कोई सीमा-बिंदु उसके नीचे है, राज्य को दाएँ सरकाओ
  const P=pts(d),fit=()=>{const[a,b,q,e]=x.b,p=Math.max(q-a,e-b)*.09+.4;let B=[a-p,b-p*1.6,q-a+2*p,e-b+2.6*p];
    if(innerWidth>900)for(let n=0;n<12;n++){const[z,X,Y]=tf(v,B);if(!P.some(([x,y])=>x*z+X<238&&y*z+Y<158))break;B=[B[0]-B[2]*.04,B[1],B[2]*1.04,B[3]]}return B};
  let B0;v.base=()=>B0;v.fitted=()=>{B0=fit();v.stop();v.set(B0);if(v.w!==F.w||v.h!==F.h){v.w=F.w;v.h=F.h;dress()}v.size()};
  const near=e=>{const[X,Y]=F.at(e.clientX,e.clientY),r=26/tf(v,v.want||v.box)[0];let b=null,bd=r*r;for(const p of pins){if(p.off)continue;const d=(p.X-X)**2+(p.Y-Y)**2;if(d<bd){bd=d;b=p}}return b};
  // पड़ोसी राज्य: जो परदे पर दिखेंगे उनकी सीमा बारीक, बाक़ी की हल्की
  const far=()=>{const m=x.b[2]-x.b[0]+x.b[3]-x.b[1],near=b=>b[0]<x.b[2]+m&&b[2]>x.b[0]-m&&b[1]<x.b[3]+m&&b[3]>x.b[1]-m;let D2='';
    for(const c in st){const q=near(st[c].b)?D.shapes[c]:st[c].d;D2+=q;base.append(s('path',{class:'st',d:q,fill:'var(--far)','data-k':c},s('title',null,sn(c))))}base.append(s('path',{class:'seam',d:D2}))};far();
  // राज्य का टुकड़ा: उसका गहरा रंग, कपड़े की हल्की छाप और एक पतली रेखा
  function dress(){const u=1/tf(v)[0],[bx,by]=x.b;mid.replaceChildren(s('defs',null,pattern(k,'cz',u*.9,bx,by)),s('path',{d,class:'big0',transform:`translate(${5*u} ${8*u})`}),s('path',{d,class:'big2'}),s('path',{d,fill:cloth(k).deep}),s('path',{d,fill:'url(#cz)',opacity:.2}),s('path',{d,class:'big1'}))}
  v.size=()=>{if(!pins.length||!v.box)return;const u=1/tf(v,v.goal||v.box)[0],R=x.r,few=pins.length<=40,lo=few?(R*.52<6.5*u?8.5:6.5):3.4;if(!(u>0)||v.u===u)return;v.u=u;let mx=0;
    for(const p of pins){p.r=Math.max(Math.min(R*.52,12*u),lo*u)*(p.g.x===x.f?1.5:1);mx=Math.max(mx,p.r);p.X=p.x;p.Y=p.y}
    // एक-दूसरे पर चढ़े कंचों को ज़रा-ज़रा सरकाओ, ताकि हर एक दिखे और छुआ जा सके। ख़ानों में बाँटकर सिर्फ़ पास वालों को देखो
    const C=mx*2.1,key=(a,b)=>a*4096+b;
    for(let n=0,go=1;go&&n<60;n++){go=0;const M=new Map();for(const p of pins){p.cx=Math.floor(p.X/C);p.cy=Math.floor(p.Y/C);const q=key(p.cx,p.cy),a=M.get(q);a?a.push(p):M.set(q,[p])}
      for(let i=0;i<pins.length;i++){const p=pins[i];for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const q of M.get(key(p.cx+a,p.cy+b))||[]){if(q.n<=p.n)continue;const D=(p.r+q.r)*1.02;let dx=q.X-p.X,dy=q.Y-p.Y,d=Math.hypot(dx,dy);if(d>=D-.05*u)continue;const d0=d;if(d<1e-6){const t=q.n*2.4;dx=Math.cos(t);dy=Math.sin(t);d=1}const m=(D-d0)/2/d;p.X-=dx*m;p.Y-=dy*m;q.X+=dx*m;q.Y+=dy*m;go=1}}}
    for(const p of pins){const c=p.c;c.setAttribute('cx',p.X);c.setAttribute('cy',p.Y);c.setAttribute('r',p.r);c.setAttribute('stroke-width',(p.ex?1.6:.7)*u);if(p.t){p.t.setAttribute('font-size',15*u);p.t.style.strokeWidth=4*u+'px';p.t.setAttribute('x',p.X);let y=p.Y-p.r-5*u;const w=p.t.textContent.length*4*u;if(few)for(let n=0;n<8;n++){const q=pins.find(q=>q!==p&&Math.abs(q.X-p.X)<w+q.r&&q.Y-q.r<y+3*u&&q.Y+q.r>y-13*u);if(!q)break;y=q.Y-q.r-5*u}p.t.setAttribute('y',y)}}};
  function choose(p){pins.forEach(q=>q.el.classList.toggle('sel',q===p));const g=p.g;gP.append(p.el);pickBox?.remove();
    pickBox=h('a',{class:'pick',href:'#/g/'+g.i},marble(g.c),h('span',null,h('b',null,nm(g)),h('small',{role:'status'},(p.ex&&g.pl?L(g.pl[0],g.pl[1]):L('ठीक जगह दर्ज नहीं, राज्य-स्तर पर','exact place not recorded, state level'))+(g.s[0]!==k&&g.s[0]!=='IN'?L(' · पहला ठिकाना: ',' · first home: ')+sn(g.s[0]):''))),h('i',{class:g.g?'tri':'tri no','aria-hidden':'true'}));F.field.append(pickBox);rise(pickBox);
    const[bx,by,bw,bh]=v.box;if(p.X<bx+bw*.08||p.X>bx+bw*.92||p.Y<by+bh*.08||p.Y>by+bh*.8)v.go([p.X-bw/2,p.Y-bh/2,bw,bh],340)}
  v.tap=e=>{const b=near(e);if(b)return choose(b);const c=e.target.dataset?.k;if(c&&c!==k)location.hash='#/s/'+c};
  // माउस ले जाते ही नाम दिखे
  const tip=s('text',{class:'lb tip'});let hot;v.hover=e=>{const p=near(e);if(p===hot)return;hot=p;F.maps.style.cursor=p?'pointer':'';if(!p||p.t)return tip.remove();const u=1/tf(v)[0];tip.textContent=short(nm(p.g));tip.setAttribute('font-size',15*u);tip.style.strokeWidth=4*u+'px';tip.setAttribute('x',p.X);tip.setAttribute('y',p.Y-p.r-5*u);gP.append(tip)};
  v.fill=()=>{if(pins.length)return;pins=x.pins.map(([i,px,py,ex])=>{const g=D.games[i],c=s('circle',{cx:px,cy:py,fill:`url(#m${g.c})`}),e=s('g',{class:'pin'},c),p={g,x:px,y:py,ex,c,el:e};if(i===x.f){p.t=s('text',{class:'lb',x:px,y:py},short(nm(g)));e.append(p.t)}return p});
  pins.sort((a,b)=>(a.g.x===x.f)-(b.g.x===x.f));pins.forEach((p,i)=>p.n=i);gP.append(...pins.map(p=>p.el));v.size()};
  const about=c=>{const t=cloth(c),b=h('button',{class:'line thap',onclick:()=>{const s=thap(c);b.classList.add('on');clearTimeout(b.t);b.t=setTimeout(()=>b.classList.remove('on'),s*1000)}},h('i',{'aria-hidden':'true'}),L(`थाप: ${drum(c)}`,`Beat: ${drum(c)}`));return h('details',{class:'clo'},h('summary',null,swatch(c),L('कपड़ा और थाप: ','Cloth and beat: ')+L(...t.n)),h('p',null,L(...t.t)),b)};
  v.head=()=>{F.head.className='head';F.head.replaceChildren(...[h('a',{class:'back',href:'#/'},'← ',L('पूरा भारत','All India')),h('h1',null,sn(k)),SCRIPT[k]&&SCRIPT[k]!==sn(k)?h('p',{class:'own'},SCRIPT[k]):null,h('p',null,L(`${x.pins.length} खेल`,`${x.pins.length} games`))].filter(Boolean));};
  v.panel=()=>{
    F.field.append(v.zb=h('div',{class:'zb'},[['+',.6,L('बड़ा करें','Zoom in')],['−',1.6,L('छोटा करें','Zoom out')]].map(([t,f,a])=>h('button',{'aria-label':a,onclick:()=>{const r=F.maps.getBoundingClientRect();F.zoom(f,r.x+r.width/2,r.y+r.height/2,260)}},t))));
    const cnt={};pins.forEach(p=>cnt[p.g.c]=(cnt[p.g.c]||0)+1);
    const list=h('ul',{class:'ls'}),chips=h('div',{class:'chips',role:'group','aria-label':L('किस्म','Kind')}),cmp=sorter(nm);let job;
    const draw=()=>{chips.replaceChildren(h('button',{class:'t','aria-pressed':String(only),onclick:()=>{only=!only;draw()}},L('सिर्फ़ खेलने लायक','Playable only')),...Object.keys(cnt).map(c=>h('button',{'aria-pressed':String(flt==c),onclick:()=>{flt=flt==c?0:+c;draw()}},marble(c),cat(c)+' '+cnt[c])));
      pins.forEach(p=>{p.off=(flt&&p.g.c!==flt)||(only&&!p.g.g);p.el.classList.toggle('dim',!!p.off)});
      // लंबी सूची किस्तों में: पहले जितनी दिखे, बाक़ी फ़ुर्सत में
      const G=pins.filter(p=>!p.off).map(p=>p.g).sort((a,b)=>(b.x===x.f)-(a.x===x.f)||(b.s[0]===k)-(a.s[0]===k)||(!!b.g)-(!!a.g)||cmp(a,b)),li=g=>h('li',null,item(g));clearTimeout(job);let n=16;list.replaceChildren(...G.slice(0,n).map(li));
      const rest=()=>{if(n>=G.length||!list.isConnected)return;list.append(...G.slice(n,n+=30).map(li));job=setTimeout(rest,24)};job=setTimeout(rest,v.seen?0:900);v.seen=1};
    F.side.replaceChildren(famous(k),x.also.length?h('p',{class:'also'},L('ये भी मशहूर: ','Also famous: '),x.also.map((i,j)=>[j?', ':'',h('a',{href:'#/g/'+D.games[i].i},nm(D.games[i]))])):'',about(k),h('div',{class:'ttl'},h('h2',null,L('और खेल','More games')),h('span',null,L('चमकीला घेरा: ठीक जगह','thick rim: exact place'))),chips,list,foot());draw()};
  v.leave=()=>{pickBox?.remove();v.zb?.remove();F.maps.style.cursor=''};
  return v}
// ---------- पन्ना ----------
export default function home(root,k){
  if(!F)frame();const from=F.v&&F.wrap.isConnected&&F.wrap.parentNode===root?F.v:null;F.fly?.();F.still();
  if(from){from.stop();from.commit();from.leave?.()}
  F.dood=F.field.querySelector('.dood');
  if(!k&&IND&&IND.sel&&from!==IND)IND.sel=null;
  const v=k?LAST?.k===k&&LAST.lang===LANG.v?LAST:LAST=state(k):india(),go=from&&from!==v&&!calm.matches;if(from&&from!==v)from.tf0=tf(from);if(!k)v.lift(null);
  F.v=v;F.field.classList.toggle('zoomed',!!k);if(from!==v||!v.svgs[0].isConnected){if(go)F.mv.append(...v.svgs);else F.mv.replaceChildren(...v.svgs)}
  // बाक़ी सब (कंचे, सूची, रंग) उड़ान शुरू होने के बाद, ताकि छूते ही नक्शा हिले
  const rest=()=>{if(F.v!==v)return;wear(k);v.fill?.();v.panel();F.side.scrollTop=0;if(from)rise(F.side.children[0])};
  v.head();if(!go)rest();if(!from)root.replaceChildren(F.wrap);
  const r=F.maps.getBoundingClientRect();if(r.width!==F.w||r.height!==F.h){grow(r);if(from&&from!==v)from.tf0=tf(from)}
  v.fitted();v.shown?.();
  if(go){fly(from,v);rise(F.head);requestAnimationFrame(()=>setTimeout(rest))}else if(!k&&!from)sew(v);
  return ()=>{F.still();v.stop()}}
