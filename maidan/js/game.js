import {h,s,$,L,LANG,D,CAT,cat,nm,bring,sn,item,toast,stat,STAT} from './core.js';
import {srcLine} from './pages.js';
import {openSuggest} from './suggest.js';
import {HOW,CATHOW,OWN} from './how.js';
import {wear,cloth} from './cloth.js';
import {scene} from './folk.js';
import {earn} from './quilt.js';
import {snd,petals,mute} from './fun.js';
export const own=g=>g.s[0]==='IN'?'IN':g.s[0];
const CONF={A:['पक्का','Firm'],B:['ठीक-ठाक','Fair'],C:['कच्चा','Weak']};
const FILE={hunt:'graph',war:'graph',tops:'spin',kite:'spin',wheel:'spin',react:'guess',school:'words',aksha:'guess'};
export const parse=k=>{const[a,q]=k.split('?'),[e,v]=a.split(':');return{e,v,p:Object.fromEntries(new URLSearchParams(q||''))}};
export const engine=e=>import(`./engines/${FILE[e]||e}.js`);
function mini(g){
  const k=g.s.find(x=>x!=='IN'); if(!k){const c=D.map;return s('svg',{viewBox:`0 0 ${c.w} ${c.h}`,'aria-hidden':'true'},Object.values(c.states).map(x=>s('path',{d:x.d,fill:'#fffaf0',stroke:'#fffaf0','stroke-width':2})))}
  const x=D.st[k],[a,b,c,d]=x.b,p=Math.max(c-a,d-b)*.06+.3,pin=x.pins.find(q=>q[0]===g.x),W=c-a+2*p,H=d-b+2*p,u=Math.max(W/300,H/230),id='mm'+g.c;
  return s('svg',{viewBox:`${a-p} ${b-p} ${W} ${H}`,role:'img','aria-label':sn(k)},s('path',{d:x.d,fill:'#fffaf0','stroke-linejoin':'round',opacity:pin?.4:.9}),pin?s('circle',{cx:pin[1],cy:pin[2],r:15*u,fill:'#ffc72c',stroke:'#2a1a00','stroke-width':4*u}):null)}
export function rulesOf(g,m){ if(!g.g)return null; const{e,v,p}=parse(g.g); return m?.rules?.(v,p,e)}
const tell=g=>{if(D.story&&!g.told){Object.assign(g,D.story[g.i]);g.told=1}};
const steps=a=>h('ol',{class:'steps'},a.map(t=>h('li',null,t)));
function first(g){
  const a=g.r.map(c=>D.src[c]).filter(x=>x.y&&!['wiki','web','recall','data'].includes(x.k)).sort((a,b)=>a.y-b.y)[0];
  if(!a)return L('इस खेल का तारीख वाला पुराना लिखित ज़िक्र हमें अभी नहीं मिला। जो पता है वह नीचे के स्रोतों से है।','We have not yet found a dated early record of this game. What we know comes from the sources below.');
  return a.k==='ancient'?L(`सबसे पुराना ज़िक्र जो हमें मिला: ${a.t}।`,`Earliest mention we found: ${a.t}.`):a.y<1985?L(`सबसे पुराना लिखित ज़िक्र जो हमें मिला, ${a.y} का है: ${a.t}।`,`The earliest written record we found is from ${a.y}: ${a.t}.`):L(`हमें इसका लिखित ज़िक्र ${a.y} के स्रोत में मिला: ${a.t}। खेल इससे पुराना हो सकता है, पर उसका सबूत अभी नहीं मिला।`,`We found it recorded in a ${a.y} source: ${a.t}. The game may well be older, but we have no proof yet.`)}
export async function history(main,g){
  if(!D.story)await bring('story');tell(g);
  wear(own(g));
  const {e}=g.g?parse(g.g):{}, how=g.i in OWN?OWN[g.i]:(e&&(HOW[g.g.split('?')[0]]||HOW[e]))||(g.p==='S'||g.p==='D'?CATHOW[g.c]:null);
  const st=g.s.filter(x=>x!=='IN'),home=g.pl?L(g.pl[0],g.pl[1])+', '+sn(g.s[0]):st.length?sn(st[0]):null;
  const story=[]; if(g.t)story.push(...L(g.t[0],g.t[1]).split('¶').map(t=>h('p',null,t)));
  if(!g.t||!L(...g.t).match(/\d{3}/))story.push(h('p',null,first(g)));
  if(g.s[0]==='IN'||!home)story.push(h('p',null,L('यह खेल लगभग पूरे देश में मिलता है, इसलिए हम किसी एक जगह को जन्मस्थान नहीं कहते।','It is found across almost the whole country, so we do not name one birthplace.')));
  else if(!g.t)story.push(h('p',null,g.pl?L(`सबसे पुराना दर्ज ठिकाना: ${home}।`,`Oldest recorded place: ${home}.`):L(`${home} से दर्ज है; गाँव या शहर का नाम स्रोत में नहीं मिला।`,`Recorded from ${home}; the source does not name the village or town.`),st.length>1?L(` इसे ${st.slice(1).map(sn).join(', ')} में भी खेलते हैं।`,` Also played in ${st.slice(1).map(sn).join(', ')}.`):''));
  const rb=h('div'); const kitOK=[5,6,7,8,9,10].includes(g.c)&&g.p!=='H';
  const near=D.games.filter(x=>x!==g&&x.c===g.c&&x.g&&x.s[0]===g.s[0]).slice(0,5);
  main.replaceChildren(h('article',{class:'page'},h('header',{class:'hero'},h('div',{class:'wrap'},h('div',{class:'ht'},
      h('a',{class:'back',href:st[0]?'#/s/'+st[0]:'#/'},'← ',st[0]?sn(st[0]):L('नक्शा','Map')),h('h1',null,nm(g)),h('p',{class:'en'},L(g.e,g.h)),
      h('div',{class:'where'},h('div',{class:'mini'},mini(g)),h('p',null,h('b',null,home||sn('IN')),h('small',null,cat(g.c),st.length>1?[L('; ये भी: ','; also '),st.slice(1,7).map((k,i)=>[i?', ':'',h('a',{href:'#/s/'+k},sn(k))]),st.length>7?L(` और ${st.length-7}`,` and ${st.length-7} more`):'']:null))),
      h('div',{class:'playbar'},g.g?h('a',{class:'cta',href:`#/g/${g.i}/play`},L('खेल शुरू करें','Start playing')):null,kitOK?h('a',{class:g.g?'line':'cta',href:`#/g/${g.i}/kit`},L('मैदान सहायक','Field helper')):null)),
      scene(g))),
    h('div',{class:'wrap cols'},h('div',null,
      h('section',null,h('h2',null,L('इतिहास','History')),story),
      g.n?h('section',null,h('h2',null,L('यह खेल क्या है','What it is')),h('p',null,g.n,LANG.v==='en'?h('small',null,' (in Hindi)'):null)):null,
      ['Q','R'].includes(g.p)?h('section',{class:'note'},h('h2',null,L('क्या आपको नियम पता हैं?','Do you know the rules?')),h('p',null,g.p==='R'?L('इस खेल का नाम बचा है, नियम खो गए। हमने अपनी ओर से नियम नहीं गढ़े।','The name survives but the rules are lost. We have not invented any.'):L('नाम और जगह मिली, पूरे नियम अभी नहीं मिले। हमने अपनी ओर से नियम नहीं गढ़े।','We have the name and place but not the full rules, and we have not invented any.')),h('button',{class:'cta',onclick:()=>openSuggest({name:nm(g),state:st[0]})},L('नियम बताएँ','Tell us the rules'))):null,
      g.p==='H'?h('p',{class:'note'},L('इस खेल का सिर्फ़ इतिहास रखा है, खेलने का रूप नहीं: इसमें जानवर, जोखिम या शिकार जुड़ा था।','Kept as history only, with no playable form, because it involved animals, danger or hunting.')):null,
      how?h('section',null,h('h2',null,L('असल में कैसे खेलें','How to play it for real')),h('p',null,h('small',null,g.n&&!g.t?L('इस किस्म के खेलों का आम तरीका। इलाक़े के हिसाब से फ़र्क़ हो सकता है।','The usual way for this kind of game. It varies from place to place.'):L('आम तरीका; इलाक़े के हिसाब से फ़र्क़ हो सकता है।','The usual way; it varies from place to place.'))),steps(L(...how))):null,rb),
     h('div',null,g.a?h('section',null,h('h2',null,L('दूसरे नाम','Other names')),h('ul',{class:'al'},g.a.map(a=>h('li',null,a)))):null,
      h('section',null,h('h2',null,L('स्रोत','Sources')),h('p',null,L('भरोसा: ','Confidence: '),h('b',null,L(...CONF[g.k]))),h('ul',{class:'fact'},g.r.map(srcLine)),h('button',{class:'line',onclick:()=>openSuggest({name:nm(g),state:st[0],how:''})},L('कुछ ग़लत या अधूरा है? बताइए','Something wrong or missing? Tell us'))),
      near.length?h('section',null,h('h2',null,L('ऐसे और खेल','More like this')),h('ul',{class:'ls'},near.map(x=>h('li',null,item(x))))):null))));
  if(g.g)try{const r=rulesOf(g,await engine(e));if(r)rb.replaceChildren(h('section',{style:'margin-top:28px'},h('h2',null,L('इस साइट पर कैसे खेलें','How it plays here')),fit(g),steps(L(...r))))}catch(x){console.error(x)}}
// असली खेल से फ़र्क़: खेल की अपनी पंक्ति, नहीं तो देह वाले खेलों की आम पंक्ति। बिसात और ताश अपने नियमों में ख़ुद बताते हैं
const BODY=/^(chase|aim|goal|dodge|bat|hop|toss|tops|rush|power|rhythm|kite|wheel|react)\b/,fit=g=>{tell(g);const t=g.f||(BODY.test(g.g)?['वह मैदान में पूरी देह से खेला जाता है। यहाँ उसका मुख्य हिस्सा है, बाक़ी नियम स्क्रीन के लिए छोटे किए हैं।','it is played outdoors with the whole body. Here you get the main action; the other rules are cut down for the screen.']:null);return t?h('p',{class:'fit'},h('b',null,L('असली खेल से फ़र्क़: ','How the real game differs: ')),L(...t)):null};
// बोर्ड की लकड़ी के रेशे और मिट्टी के दाने: एक बार बनते हैं, सारे बोर्ड इन्हीं को पहनते हैं
function grain(){let n=11;const r=()=>(n=(n*16807)%2147483647)/2147483647,lines=Array.from({length:22},(_,i)=>{const y=i*7+r()*4,a=r()*5;return s('path',{d:`M0 ${y}C60 ${y-a} 90 ${y+a*1.6} 160 ${y}S270 ${y-a} 320 ${y}`,fill:'none',stroke:i%3?'#4f1f0a':'#a8582c','stroke-width':.8+r()*1.6,opacity:.5})}),
  dots=Array.from({length:150},()=>s('circle',{cx:r()*180,cy:r()*180,r:.7+r()*1.5,fill:['#7a3214','#e59a68','#8d4320','#d9885a'][r()*4|0],opacity:.6}));
  return s('svg',{width:0,height:0,style:'position:absolute','aria-hidden':'true'},s('defs',null,s('pattern',{id:'wood',width:320,height:154,patternUnits:'userSpaceOnUse'},s('rect',{width:320,height:154,fill:'#7a3514'}),lines,s('path',{d:'M210 74c14-7 34-7 44 0s-30 9-44 0ZM216 74c10-4 24-4 32 0',fill:'none',stroke:'#4f1f0a','stroke-width':1.8,opacity:.6})),
    s('pattern',{id:'soil',width:180,height:180,patternUnits:'userSpaceOnUse'},s('rect',{width:180,height:180,fill:'#b4532a'}),dots)))}
export async function play(main,g,live=()=>true){
  if(!g.g)return void(location.hash='#/g/'+g.i); const {e,v,p}=parse(g.g),[m]=await Promise.all([engine(e),D.story||bring('story').catch(()=>{})]); if(!live())return; wear(own(g)); let end,mode,level=1,done=0;
  const patch=()=>{if(!done){done=1;clearTimeout(tm);earn(g)}},begin=()=>{tm??=setTimeout(patch,30000)};let tm; // पहली छुअन के बाद आधा मिनट खेला, या बाज़ी जीती
  const modes=m.modes?.(v,p,e)||['solo']; mode=modes[0]; const stage=h('div',{class:'stage',onpointerdown:e=>{begin();if(e.target.closest('.bd,.ctl button,.stage button'))snd('tok',own(g))},onkeydown:begin}),M={ai:L("कंप्यूटर से","vs computer"),two:L("दो खिलाड़ी","Two players"),four:L("चार खिलाड़ी","Four players"),solo:""},r=m.rules?.(v,p,e);
  const start=()=>{end?.();const msg=h('p',{class:'msg',role:'status','aria-live':'polite'}),sc=h('div',{class:'score'}),body=h('div',{style:'width:100%;display:flex;flex-direction:column;align-items:center;gap:12px'}),dead={v:false};
    stage.replaceChildren(sc,msg,body,...(r?[h('details',{class:'rules',open:true},h('summary',null,L('नियम','Rules')),steps(L(...r)),fit(g))]:[]));
    const c={stage:body,v,p,g,e,mode,level,msg:(t,w,won)=>{if(dead.v)return;msg.textContent=t;msg.classList.toggle('win',!!w);if(w)patch();if(won!=null){snd(won?'win':'lose',own(g));if(won)petals(body.querySelector('.mat')||body)}else if(w)snd('good',own(g))},score:a=>!dead.v&&sc.replaceChildren(...a.map(([t,x,on])=>h('span',{class:on?'on':''},t,x==null?null:h('b',null,String(x))))),restart:start};
    const d=m.default(c); end=()=>{dead.v=true;d?.();end=null}};
  main.replaceChildren(h('div',{class:'arena'},grain(),h('div',{class:'abar'},h('a',{class:'back',href:'#/g/'+g.i,'aria-label':L('इतिहास पर लौटें','Back to history')},'← ',L('इतिहास','History')),h('h1',null,nm(g)),
    modes.length>1?h('select',{'aria-label':L('किसके साथ','Opponent'),onchange:x=>{mode=x.target.value;start()}},modes.map(x=>h('option',{value:x},M[x]))):null,
    (modes.includes('ai')&&m.levels!==false)||m.levels?h('select',{'aria-label':L('कठिनाई','Difficulty'),onchange:x=>{level=+x.target.value;start()}},[[0,L('आसान','Easy')],[1,L('मध्यम','Medium')],[2,L('कठिन','Hard')]].map(([a,b])=>h('option',{value:a,selected:a===1},b))):null,
    m.printable?.(v,e)?h('button',{class:'ghost',onclick:()=>print()},L('बोर्ड छापें','Print board')):null,
    h('button',{class:'ghost',onclick:start},L('नया खेल','New game')),mute()),stage)); start(); return()=>{clearTimeout(tm);end?.()}}
// मैदान सहायक: टीम, टॉस, घड़ी, अंक
export function kit(main,g){
  let t=0,run=0,iv; const T=h('div',{class:'num'},'00:00'),fmt=()=>{T.textContent=String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')};
  const names=h('input',{placeholder:L('नाम, अल्पविराम से अलग','Names, separated by commas'),'aria-label':L('खिलाड़ियों के नाम','Player names')}),teams=h('div'),toss=h('p',{style:'font-size:24px;font-weight:800;margin:0 0 8px;min-height:1.5em',role:'status'});
  const sh=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
  const cnt=n=>{let c=0;const b=h('div',{class:'num'},'0'),z=d=>{c=Math.max(0,c+d);b.textContent=c};return h('div',null,h('b',null,n),b,h('div',{class:'row',style:'margin-top:8px'},h('button',{class:'cta',onclick:()=>z(1),'aria-label':n+' +1'},'+1'),h('button',{class:'line',onclick:()=>z(-1),'aria-label':n+' −1'},'−1')))};
  const start=h('button',{class:'cta',onclick:()=>{run=!run;start.textContent=run?L('रोकें','Pause'):L('चलाएँ','Start');clearInterval(iv);if(run)iv=setInterval(()=>{t++;fmt()},1000)}},L('चलाएँ','Start'));
  const how=OWN[g.i]||(g.g&&(HOW[g.g.split('?')[0]]||HOW[parse(g.g).e]))||CATHOW[g.c];
  main.replaceChildren(h('div',{class:'page'},h('div',{class:'wrap',style:'padding-block:14px 60px;max-width:820px'},h('a',{class:'back',href:'#/g/'+g.i},'← ',nm(g)),h('h1',{style:'font-size:34px;margin-bottom:16px'},L('मैदान सहायक','Field helper')),h('div',{class:'kit'},
    how?h('div',{class:'bx'},h('h3',null,L('कैसे खेलें','How to play')),g.n?h('p',null,g.n):null,steps(L(...how))):null,
    h('div',{class:'bx'},h('h3',null,L('टीम बाँटें','Make teams')),names,h('div',{class:'row',style:'margin-top:10px'},h('button',{class:'cta',onclick:()=>{const a=sh(names.value.split(/[,،\n]/).map(x=>x.trim()).filter(Boolean));if(a.length<2)return toast(L('कम से कम दो नाम लिखें','Write at least two names'));const k=Math.ceil(a.length/2);teams.replaceChildren(h('p',{style:'margin:12px 0 0'},h('b',null,L('टीम 1: ','Team 1: ')),a.slice(0,k).join(', ')),h('p',null,h('b',null,L('टीम 2: ','Team 2: ')),a.slice(k).join(', ')))}},L('दो टीम बनाएँ','Split into two')),h('button',{class:'line',onclick:()=>{const a=names.value.split(',').map(x=>x.trim()).filter(Boolean);teams.replaceChildren(h('p',{style:'margin:12px 0 0'},a.length?L('दाँव देगा: ','It is: '):L('पहले नाम लिखें','Write names first'),h('b',null,a.length?a[Math.floor(Math.random()*a.length)]:'')))}},L('दाँव किसका?','Who is it?'))),teams),
    h('div',{class:'bx'},h('h3',null,L('टॉस','Toss')),toss,h('button',{class:'cta',onclick:()=>{toss.textContent=Math.random()<.5?L('चित (सीधा)','Heads'):L('पट (उल्टा)','Tails')}},L('सिक्का उछालें','Flip'))),
    h('div',{class:'bx'},h('h3',null,L('घड़ी','Timer')),T,h('div',{class:'row',style:'margin-top:10px'},start,h('button',{class:'line',onclick:()=>{t=0;fmt()}},L('शून्य करें','Reset')))),
    h('div',{class:'bx'},h('h3',null,L('अंक','Score')),h('div',{style:'display:grid;grid-template-columns:1fr 1fr;gap:16px'},cnt(L('टीम 1','Team 1')),cnt(L('टीम 2','Team 2'))))))));
  return()=>clearInterval(iv)}
