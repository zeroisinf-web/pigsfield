// रेखाओं वाले बोर्ड: बाघ-बकरी (hunt) और कूदकर मारने वाले (war)
import {s,L,calm} from '../core.js';
import {flow} from '../flow.js';
// ---------- बोर्ड ----------
const line=(a,b,n)=>Array.from({length:n+1},(_,i)=>[a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n]);
const grid=(w,h,q,x0=0,y0=0)=>{const o=[];for(let y=0;y<h;y++)o.push(line([x0,y0+y],[x0+w-1,y0+y],w-1));for(let x=0;x<w;x++)o.push(line([x0+x,y0],[x0+x,y0+h-1],h-1));
  if(q)for(let y=0;y+q<h;y+=q)for(let x=0;x+q<w;x+=q)o.push(line([x0+x,y0+y],[x0+x+q,y0+y+q],q),line([x0+x+q,y0+y],[x0+x,y0+y+q],q));return o};
// (ax,ay) शिखर, (dx,dy) बाहर की दिशा, r पंक्तियाँ
const tri=(ax,ay,dx,dy,r=2,w=1)=>{const P=(i,j)=>[ax+dx*i+dy*j*w,ay+dy*i+dx*j*w],o=[];for(let i=1;i<=r;i++)o.push([P(i,-i),P(i,0),P(i,i)]);for(const j of[-1,0,1])o.push(Array.from({length:r+1},(_,i)=>P(i,i*j)));return o};
const circ=(rings,spokes)=>{const o=[],R=(r,k)=>{const a=Math.PI*k/spokes+Math.PI/2;return[+(r*Math.cos(a)).toFixed(4),+(r*Math.sin(a)).toFixed(4)]};
  for(let r=1;r<=rings;r++)o.push(Object.assign(Array.from({length:2*spokes+1},(_,k)=>R(r,k%(2*spokes))),{arc:r}));
  for(let k=0;k<spokes;k++)o.push([...Array.from({length:rings},(_,i)=>R(rings-i,k)),[0,0],...Array.from({length:rings},(_,i)=>R(i+1,k+spokes))]);return o};
const slant=(ap,xs,ys,by,ext)=>{ // शिखर से उतरती रेखाएँ, आड़ी रेखाएँ, आधार
  const X=(x,y)=>[+(ap[0]+(x-ap[0])*(y-ap[1])/(by-ap[1])).toFixed(3),y],o=xs.map(x=>[ap,...ys.map(y=>X(x,y)),[x,by]]);
  for(const y of ys)o.push([...(ext?[[ext[0],y]]:[]),...xs.map(x=>X(x,y)),...(ext?[[ext[1],y]]:[])]); o.push(xs.map(x=>[x,by])); if(ext)for(const e of ext)o.push(ys.map(y=>[e,y])); return o};
const penta=()=>{const O=Array.from({length:5},(_,i)=>{const a=-Math.PI/2+i*2*Math.PI/5;return[Math.cos(a)*3,Math.sin(a)*3]}),k=.381966*3,I=Array.from({length:5},(_,i)=>{const a=-Math.PI/2+(i+.5)*2*Math.PI/5;return[Math.cos(a)*k,Math.sin(a)*k]});
  const o=[];for(let i=0;i<5;i++)o.push([O[i],I[i],I[(i+1)%5],O[(i+2)%5]]);return o};
const T=(...d)=>d.flatMap(c=>({t:tri(2,0,0,-1),b:tri(2,4,0,1),l:tri(0,2,-1,0),r:tri(4,2,1,0)}[c]));
const small=(ax,ay,dx,dy)=>tri(ax,ay,dx*.5,dy*.5,2);
export const BOARD={
  sq:()=>grid(5,5,2), sq2:()=>[...grid(5,5,2),...T('t','b')], sq1:()=>[...grid(5,5,2),...T('t')], sq2b:()=>[...grid(5,5,2),...[[0,-1],[4,1]].flatMap(([y,d])=>[[[1,y+d],[3,y+d]],[[2,y],[1,y+d],[0,y+2*d]],[[2,y],[3,y+d],[4,y+2*d]],[[0,y+2*d],[4,y+2*d]]])], sq4:()=>[...grid(5,5,2),...T('t','b','l','r')],
  solid:()=>grid(5,5,1), nine:()=>grid(9,9), nine4:()=>grid(9,9,4), nine2:()=>grid(9,9,2),
  sev2:()=>[...grid(7,7,3),...tri(3,0,0,-1),...tri(3,6,0,1)], big:()=>[...grid(5,5),line([0,0],[4,4],4),line([4,0],[0,4],4)],
  r53:()=>grid(5,3,2),
  pam5:()=>[...[0,2,4].map(y=>line([0,y],[4,y],2)),...[1,3].map(y=>line([0,y],[4,y],4)),...[0,2,4].map(x=>line([x,0],[x,4],4)),line([0,0],[4,4],4),line([4,0],[0,4],4),line([2,0],[4,2],2),line([2,0],[0,2],2),line([2,4],[4,2],2),line([2,4],[0,2],2),...T('t','b')],
  dia:()=>[...grid(5,5),line([2,0],[4,2],2),line([4,2],[2,4],2),line([2,4],[0,2],2),line([0,2],[2,0],2),...T('t','b','l','r')],
  oct:()=>[...grid(5,5,2),...T('t','b','l','r'),...[[0,0,-1,-1],[4,0,1,-1],[4,4,1,1],[0,4,-1,1]].flatMap(a=>small(...a))],
  lau:()=>[...tri(0,0,0,-1,3),...tri(0,0,0,1,3)], dash:()=>[...tri(0,0,0,-1,3),...tri(0,0,0,1,3),[[-3,-3],[-3,0],[-3,3]],[[3,-3],[3,0],[3,3]],[[-3,0],[0,0],[3,0]]],
  kaua:()=>[...tri(0,0,0,-2,2,.5),...tri(0,0,0,2,2,.5),line([-2,0],[2,0],4)],
  egara:()=>{const v=[[0,0],[2,0],[4,0],[6,0],[8,0],[2,2],[4,2],[6,2],[3,3],[4,3],[5,3],[4,4],[3,5],[4,5],[5,5],[2,6],[4,6],[6,6],[0,8],[2,8],[4,8],[6,8],[8,8]];return[[0,1,2,3,4],[18,19,20,21,22],[5,6,7],[8,9,10],[12,13,14],[15,16,17],[0,5,8,11,14,17,22],[4,7,10,11,12,15,18],[2,6,9,11,13,16,20],[1,5,15,19],[3,7,17,21]].map(a=>a.map(i=>v[i]))},
  pretwa:()=>circ(3,3), gol:()=>circ(7,3), bih:()=>circ(3,4),
  aadu:()=>slant([3.5,0],[0,2.3,4.7,7],[2.6,3.9,5.2],6.5,[0,7]), puli3:()=>slant([3.5,0],[0,3.5,7],[2.6,3.9,5.2],6.5,[0,7]), huli:()=>slant([2,0],[0,2,4],[1.6,3.2],4.8), mys1:()=>[[[2,0],[1,2],[0,4]],[[2,0],[3,2],[4,4]],[[2,0],[2,2]],[[1,2],[2,2],[3,2]],[[0,4],[4,4]]],
  khla:()=>[[[2,0],[1.4,1.8],[.8,3.6]],[[2,0],[2.6,1.8],[3.2,3.6]],[[2,0],[2,1.8]],[[1.4,1.8],[2,1.8],[2.6,1.8]],[[.8,3.6],[2,3.6],[3.2,3.6]],[[2,3.6],[2,5]],[[.8,5],[2,5],[3.2,5]]],
  sher:()=>[[[2,0],[1,2],[0,4]],[[2,0],[3,2],[4,4]],[[2,0],[2,2.6],[2,4]],[[1,2],[2,2.6],[3,2]],[[0,4],[2,4],[4,4]]],
  star:penta, r38:()=>grid(8,3)};
export function build(id){
  const lines=BOARD[id](),V=[],ix=new Map(),key=p=>p.map(v=>(Math.round(v*100)/100||0).toFixed(2)).join(),N=p=>{const k=key(p);if(!ix.has(k)){ix.set(k,V.length);V.push(p)}return ix.get(k)};
  const E=new Set(),J=[],js=new Set(),adj=[]; const addJ=(a,b,c)=>{for(const[x,z]of[[a,c],[c,a]]){const k=x+','+b+','+z;if(x!==z&&!js.has(k)){js.add(k);J.push([x,b,z])}}};
  const arcs=[]; for(const l of lines){const n=l.map(N); for(let i=1;i<n.length;i++)E.add(Math.min(n[i-1],n[i])+'-'+Math.max(n[i-1],n[i])); if(l.arc){arcs.push(l.arc);const m=n.length-1;for(let i=0;i<m;i++)addJ(n[i],n[(i+1)%m],n[(i+2)%m])}else for(let i=2;i<n.length;i++)addJ(n[i-2],n[i-1],n[i])}
  V.forEach((_,i)=>adj[i]=[]); const eds=[...E].map(e=>e.split('-').map(Number)); eds.forEach(([a,b])=>{adj[a].push(b);adj[b].push(a)});
  V.forEach((p,b)=>{for(const a of adj[b])for(const c of adj[b])if(a<c){const u=[p[0]-V[a][0],p[1]-V[a][1]],w=[V[c][0]-p[0],V[c][1]-p[1]],lu=Math.hypot(...u),lw=Math.hypot(...w);if(Math.abs(u[0]*w[1]-u[1]*w[0])<.02*lu*lw&&u[0]*w[0]+u[1]*w[1]>0)addJ(a,b,c)}});
  const jf=V.map(()=>[]);J.forEach(([a,b,c])=>jf[a].push([b,c])); return{V,adj,jf,eds,arcs,at:(x,y)=>ix.get(key([x,y]))??-1}}
// ---------- खेलों की शुरुआत ----------
const Q=[[1,1],[3,1],[1,3],[3,3]], cor=[[0,0],[4,0],[0,4],[4,4]];
// tg: बाघ की जगहें, tn: कुल बाघ, hand: रखने वाली बकरियाँ, pre: पहले से रखी, need: इतनी खाने पर बाघ जीते, first: 0 बकरी 1 बाघ
const HUNT={aadupuli:{b:'aadu',tg:[[3.5,0],[3.02,2.6],[3.98,2.6]],hand:15,need:10,one:1},'28nayum':{b:'sq2',tg:[[2,2],[1,2]],hand:28,need:25},
 baghbandi:{b:'sq2',tg:'any',tn:2,stack:Q.map(p=>[p,8]),need:29,first:1},baghbatti:{b:'sq',tg:[[2,0],[2,4]],stack:Q.map(p=>[p,5]),need:14},baghguti:{b:'sq',tg:'any',tn:1,stack:[[[2,2],21]],need:17},
 baghbakri:{b:'sq',tg:cor,hand:20,need:11},kulaochal:{b:'sq',tg:cor,fill:[[2,2]],need:11},khla:{b:'khla',tg:[[2,0]],pre:[[.8,5],[2,5],[3.2,5]],need:2,first:1},hulimane:{b:'huli',tg:[[2,0]],hand:5,need:2},
 kaooa:{b:'star',tg:'any',tn:1,hand:7,need:4},mao:{b:'sq2b',tg:[[0,2],[4,2]],stack:Q.map(p=>[p,5]),need:18},mudrunggum:{b:'sq2',tg:cor,hand:16,need:13},mysore1:{b:'mys1',tg:[[2,0]],hand:3,need:1},
 mysore2:{b:'sq4',tg:[[2,2]],tn:2,hand:25,need:22},mysore3:{b:'aadu',tg:[[3.5,0]],tn:3,hand:17,need:12},orissa1:{b:'sq1',tg:[[2,-1]],pre:[...[0,1,2,3,4].flatMap(x=>[[x,4],[x,3]]),[0,2],[4,2]],need:9,first:1},
 orissa4:{b:'sq',tg:[[0,0],[4,0],[1,3],[3,3]],hand:20,free:4,need:11},rongmei:{b:'r53',tg:[[0,1],[4,1]],hand:8,need:3,guess:1},sumi:{b:'sq',tg:cor,hand:20,need:11},sher:{b:'sher',tg:[[2,0]],stack:[[[2,2.6],4]],need:1}};
const WAR={tri18:['sq2',18],mughal16:['sq2',16],smashan:['sq2',16,{left:4}],barahguti:['sq',12],bisgutiya:['solid',12],challis:['nine',40],ramtir:['nine4',40],ratti:['nine2',40],dash:['dash',10],egara:['egara',11],lau:['lau',9],kaua:['kaua',8],
 pampait:['pam5',14],padai:['dia',24],manipur:['big',12,{g:1}],rongmeiwar:['sq2b',16,{g:1}],sumiwar:['sq',11],terhuchu:['oct',9,{oct:1}],pretwa:['pretwa',9,{must:1}],golekuish:['gol',21],cat24:['r38',8,{mid:1,left:3,dbl:1}],mughal20:['sev2',20]};
// स्रोत और इस साइट के बीच जहाँ फ़र्क़ है या अनुमान है, वह यहीं लिखा है
const NT={baghbatti:['स्रोत में यह भी है: एक बाघ घिर जाए तो दूसरा अगली ही चाल में घिरना चाहिए। यह शर्त यहाँ नहीं लगाई।','The source adds that once one tiger is blocked the other must be blocked on the next turn. That condition is not applied here.'],
 baghbakri:['भारत में देखे गए रूप में बाघ को सारी बकरियाँ खानी होती हैं। नेपाल के मशहूर रूप में पाँच पर ही जीत है।','In the form seen in India the tigers must take all the goats. In the well-known Nepali form five are enough.'],
 mudrunggum:['स्रोत में सिर्फ़ बोर्ड, 4 बाघ और 16 भेड़ें दर्ज हैं। शुरू की जगहें और चालें पास के मिलते-जुलते खेलों से ली गई हैं।','The source records only the board, four tigers and sixteen sheep. The starting places and moves are taken from its close relatives.'],
 rongmei:['बोर्ड दर्ज है पर गोटियों की गिनती नहीं मिली। 2 बाघ और 8 बकरियाँ हमारा अनुमान है।','The board is recorded but not the number of pieces. Two tigers and eight goats is our guess.'],
 bisgutiya:['स्रोत में हर तरफ़ 20 गोटियाँ और 25 बिंदु लिखे हैं, जो एक साथ हो नहीं सकते। इसलिए यहाँ 12-12 रखी हैं।','The source says 20 pieces a side on 25 points, which cannot be. We use 12 each.'],
 manipur:['बोर्ड दर्ज है पर गोटियों की गिनती नहीं मिली। यहाँ की गिनती हमारा अनुमान है।','The board is recorded but not the number of pieces; the count here is our guess.'],rongmeiwar:['बोर्ड दर्ज है पर गोटियों की गिनती नहीं मिली। यहाँ की गिनती हमारा अनुमान है।','The board is recorded but not the number of pieces; the count here is our guess.'],
 terhuchu:['नौ-नौ गोटियाँ दर्ज हैं; शुरू में वे किन बिंदुओं पर बैठती हैं, यह साफ़ नहीं लिखा, इसलिए जमावट हमने की है।','Nine pieces a side are recorded, but not clearly where they start; the layout is ours.'],mughal20:null};
export const modes=()=>['ai','two'];
export const printable=()=>true;
export function rules(v,p,e){
  const nt=k=>NT[v]?.[k];
  if(e==='hunt'){const c=HUNT[v],n=c.tn||c.tg.length,on=Array.isArray(c.tg)?c.tg.length:0,g=(c.hand||0)+(c.pre?.length||0)+(c.stack?.reduce((a,x)=>a+x[1],0)||0)||20;
    return[[`एक खिलाड़ी के पास ${n} बाघ, दूसरे के पास ${g} बकरियाँ।`,on<n?(on?`एक बाघ अपनी तय जगह से चलता है, बाक़ी ${n-on>1?n-on+' ':''}आप कहीं भी रख सकते हैं।`:'बाघ वाला पहले अपने बाघ कहीं भी रखता है।'):null,c.free?`पहले ${c.free} बकरियाँ रखी जाती हैं, फिर बाघ चलता है। उसके बाद हर चाल में एक बकरी, और सब रखने के बाद ही बकरियाँ सरकती हैं।`:c.hand?'बकरी वाला हर चाल में एक बकरी खाली बिंदु पर रखता है। सब रखने के बाद ही बकरियाँ सरकती हैं।':c.stack?'बकरियाँ ढेर में शुरू होती हैं और एक-एक करके निकलती हैं। ढेर पर से कूदने पर एक ही बकरी मरती है।':'बकरियाँ पहले से बोर्ड पर हैं।','दोनों की गोटी रेखा पर चलकर पास के खाली बिंदु पर जाती है।','बाघ बगल की बकरी के ऊपर से सीधी रेखा में कूदकर उसे खाता है, अगर उसके पार जगह खाली हो। '+(c.one?'एक चाल में एक ही बकरी।':'कूद के बाद फिर कूद मिल सकती है।'),`बकरियाँ जीतती हैं जब कोई बाघ हिल न सके। ${c.need===1?'बाघ एक बकरी खाते ही जीतता है।':`बाघ ${c.need} बकरियाँ खाते ही जीत जाते हैं, क्योंकि बची हुई बकरियाँ फिर उन्हें घेर नहीं सकतीं।`}`,'दोनों ओर से 35-35 चालों तक कोई बकरी न मरे तो यहाँ बराबरी मानी जाती है।',nt(0)].filter(Boolean),
     [`One player has ${n} tiger${n>1?'s':''}, the other ${g} goats.`,on<n?(on?'One tiger starts on its fixed point; place the rest anywhere.':'The tiger player first places the tigers anywhere.'):null,c.free?`${c.free} goats are placed first, then a tiger moves. After that one goat a turn; goats move only after all are placed.`:c.hand?'The goat player places one goat per turn on an empty point. Goats move only after all are placed.':c.stack?'Goats start in stacks and come out one at a time. A jump over a stack takes only one goat.':'The goats start on the board.','Pieces move along a line to the next empty point.','A tiger captures by jumping in a straight line over a goat to the empty point beyond. '+(c.one?'Only one goat per move.':'Further jumps may follow.'),`Goats win when no tiger can move. ${c.need===1?'The tiger wins with a single capture.':`Tigers win after ${c.need} captures, because the goats left could no longer trap them.`}`,'If neither side changes anything for 35 moves each, we call it a draw.',nt(1)].filter(Boolean)]}
  const[b,n,o={}]=WAR[v],k=v==='bisgutiya'?12:n; return[[`दोनों के पास ${k}-${k} गोटियाँ। ${o.mid?'बीच की पंक्ति खाली रहती है।':'बीच का बिंदु खाली रहता है।'}`,'गोटी रेखा पर चलकर पास के खाली बिंदु पर जाती है।'+(o.fwd?' पीछे सरकना मना है।':''),o.mid?'सिर्फ़ बीच की पंक्ति में खड़ी विरोधी गोटी कूदकर मारी जा सकती है। हर गोटी अपनी पहली चाल में दो घर चल सकती है।':'विरोधी की गोटी के ऊपर से सीधी रेखा में कूदकर उसे मारें। कूद के बाद फिर कूद मिले तो उसी चाल में ले सकते हैं।',o.must?'मारने का मौक़ा हो तो मारना ही पड़ता है। दो मौक़े हों तो कोई भी चुन सकते हैं।':null,o.oct?'त्रिकोणों के भीतर गोटी एक साथ दो कदम भी चल सकती है।':null,o.left?`जो विरोधी को ${o.left} या उससे कम गोटियों पर ले आए, वह जीता।`:'जिसकी सारी गोटियाँ मर जाएँ या जो हिल न सके, वह हारा।','दोनों ओर से 30-30 चालों तक कोई गोटी न मरे तो यहाँ ज़्यादा गोटी वाला जीता माना जाता है।',nt(0)].filter(Boolean),
    [`Each side has ${k} pieces. ${o.mid?'The middle row starts empty.':'The centre starts empty.'}`,'Move along a line to the next empty point.'+(o.fwd?' Moving backwards is not allowed.':''),o.mid?'Only an enemy piece standing in the middle row can be jumped. Each piece may take two steps on its first move.':'Capture by jumping in a straight line over an enemy piece. You may keep jumping in the same turn.',o.must?'If you can capture, you must. With a choice of captures, take either.':null,o.oct?'Inside the triangles a piece may also move two steps.':null,o.left?`Reduce the enemy to ${o.left} pieces or fewer to win.`:'You lose when all your pieces are gone or you cannot move.','If nothing is captured for 30 moves each, the side with more pieces wins.',nt(1)].filter(Boolean)]}
// ---------- नियम-इंजन ----------
export function setup(e,v){
  const c=e==='hunt'?HUNT[v]:null,W=e==='war'?WAR[v]:null,B=build(c?c.b:W[0]),n=B.V.length,b=new Int8Array(n),A=p=>{const i=B.at(...p);if(i<0)throw Error(v+' बिंदु '+p);return i};
  const o=W?.[2]||{}; const S={b,hand:0,th:0,cap:0,turn:0,cont:-1,quiet:0,px:-1,moved:o.dbl?new Uint8Array(n):null};
  if(c){(Array.isArray(c.tg)?c.tg:[]).forEach(p=>b[A(p)]=-1);S.th=Array.isArray(c.tg)?(c.tn||c.tg.length)-c.tg.length:c.tn;(c.pre||[]).forEach(p=>b[A(p)]=1);(c.stack||[]).forEach(([p,k])=>b[A(p)]=k);if(c.fill){const f=c.fill.map(A);for(let i=0;i<n;i++)if(!b[i]&&!f.includes(i))b[i]=1}S.hand=c.hand||0;S.turn=S.th?1:c.first||0}
  else{ // बीच से कटा हुआ बोर्ड: नीचे वाला 1, ऊपर वाला -1, बीच की पंक्ति दाएँ-बाएँ बँटी
    const k=v==='bisgutiya'?12:W[1],ys=B.V.map(p=>p[1]),cy=(Math.min(...ys)+Math.max(...ys))/2,cx=B.V.reduce((a,p)=>a+p[0],0)/n,ord=B.V.map((p,i)=>[p[1]-cy,p[0]-cx,i]);
    const r=x=>Math.round(x*1000)/1000, low=ord.filter(q=>r(q[0])>0||(r(q[0])===0&&r(q[1])>0)).sort((a,q)=>r(q[0]-a[0])||r(q[1]-a[1]));
    if(v==='cat24')B.V.forEach((p,i)=>b[i]=p[1]===2?1:p[1]===0?-1:0); else if(v==='terhuchu'){[[2,6],[2,5],[1,4],[2,4],[3,4],[1,3],[2,3],[3,3]].concat([[0,4]]).forEach(p=>b[A(p)]=1);[[2,-2],[2,-1],[1,0],[2,0],[3,0],[1,1],[2,1],[3,1],[4,0]].forEach(p=>b[A(p)]=-1)}
    else{const pick=low.slice(0,k);pick.forEach(q=>b[q[2]]=1);pick.forEach(q=>{const j=B.V.findIndex(p=>Math.abs(p[0]-(2*cx-B.V[q[2]][0]))<.01&&Math.abs(p[1]-(2*cy-B.V[q[2]][1]))<.01);if(j<0)throw Error(v+' सममित नहीं');b[j]=-1})}}
  const mid=o.mid?B.V.map(p=>p[1]===1):null, tr=o.oct?B.V.map(p=>p[0]<0||p[0]>4||p[1]<0||p[1]>4||[[2,0],[2,4],[0,2],[4,2],[0,0],[4,0],[0,4],[4,4]].some(q=>q[0]===p[0]&&q[1]===p[1])):null;
  const G={B,c,o,e,S};
  G.moves=(S,side)=>{const m=[],b=S.b; // {f,t,x}
    if(e==='hunt'&&side===0){if(S.hand){for(let i=0;i<n;i++)if(!b[i])m.push([-1,i,-1]);return m}for(let i=0;i<n;i++)if(b[i]>0)for(const j of B.adj[i])if(!b[j])m.push([i,j,-1]);return m}
    if(e==='hunt'&&S.th){for(let i=0;i<n;i++)if(!b[i])m.push([-1,i,-1]);return m}
    const me=e==='hunt'?-1:side?-1:1;
    for(let i=0;i<n;i++)if(b[i]===me&&(S.cont<0||S.cont===i)){for(const[x,z]of B.jf[i])if(!b[z]&&b[x]*me<0&&x!==S.px&&(!mid||mid[x]))m.unshift([i,z,x]);
      if(S.cont<0){for(const j of B.adj[i])if(!b[j]&&!(o.fwd&&(B.V[j][1]-B.V[i][1])*me>.01))m.push([i,j,-1]);
        if(tr&&tr[i])for(const[x,z]of B.jf[i])if(!b[x]&&!b[z]&&tr[x]&&tr[z])m.push([i,z,-1]);
        if(S.moved&&!S.moved[i])for(const[x,z]of B.jf[i])if(!b[x]&&!b[z])m.push([i,z,-1])}}
    if(S.cont>=0)m.push([-2,-2,-1]);else if(o.must&&m.some(z=>z[2]>=0))return m.filter(z=>z[2]>=0);return m};
  G.play=(S,[f,t,x])=>{const N={...S,b:S.b.slice(),cont:-1,px:-1};if(S.moved)N.moved=S.moved.slice();const b=N.b;
    if(f===-2){N.turn=1-S.turn;return N}
    if(f===-1){if(e==='hunt'&&S.turn===1){b[t]=-1;N.th--;if(!N.th)N.turn=0;return N}b[t]=1;N.hand--;N.quiet=0;N.turn=c.free&&c.hand-N.hand<c.free?0:1;return N}
    if(e==='hunt'&&S.turn===0){b[f]--;b[t]=1}else{b[t]=b[f];b[f]=0} if(N.moved){N.moved[t]=1;N.moved[f]=0}
    N.quiet++; if(x>=0){N.quiet=0;if(e==='hunt'){b[x]--;N.cap++}else b[x]=0;N.cont=t;N.px=x;if(!c?.one&&G.over(N)==null&&B.jf[t].some(([q,z])=>q!==x&&!b[z]&&b[q]*b[t]<0&&(!mid||mid[q])))return N;N.cont=N.px=-1}
    N.turn=1-S.turn;return N};
  G.over=S=>{if(e==='hunt'){if(S.cap>=c.need)return 1;if(S.turn===1&&S.cont<0&&!S.th&&!G.moves(S,1).length)return 0;if(S.turn===0&&!S.hand&&!G.moves(S,0).length)return 1;return S.quiet>70?2:null}
    let a=0,d=0;for(const x of S.b)if(x>0)a++;else if(x<0)d++;const l=o.left||0;if(a<=l)return 1;if(d<=l)return 0;if(S.cont<0&&!G.moves(S,S.turn).length)return 1-S.turn;return S.quiet>60?(a>d?0:d>a?1:2):null};
  G.eval=S=>{ // पक्ष 0 के लिए अच्छा = धन
    if(e==='hunt'){let mob=0,stuck=0,thr=0,edge=0;for(let i=0;i<n;i++)if(S.b[i]<0){let k=0;for(const j of B.adj[i])if(!S.b[j])k++;for(const[x,z]of B.jf[i])if(!S.b[z]&&S.b[x]>0){k++;thr++}mob+=k;if(!k)stuck++;edge+=B.adj[i].length}return-S.cap*130-mob*5+stuck*45-thr*(S.turn?34:12)-edge*1.5}
    let v=0;for(let i=0;i<n;i++)if(S.b[i])v+=S.b[i]*(100+B.adj[i].length);const m=G.moves(S,S.turn);if(m.length&&m[0][2]>=0)v+=S.turn?-35:35;return v};
  return G}
export function think(G,S,level){
  const ms=[60,350,1100][level],end=performance.now()+ms,maxD=[1,5,20][level];let stop=false,nodes=0;const root=S.turn;
  const ab=(S,d,a,b,q)=>{if((++nodes&127)===0&&performance.now()>end){stop=true;return 0}const w=G.over(S);if(w!=null)return w===2?0:(w===0?1:-1)*(9000+d);
    if(d<=0&&(q<=0||S.cont<0&&false))return G.eval(S); if(d<=0){const m=G.moves(S,S.turn);if(!m.length||m[0][2]<0)return G.eval(S)}
    const max=S.turn===0;let best=max?-1e9:1e9;const M=G.moves(S,S.turn);if(d<=0){best=G.eval(S);if(max)a=Math.max(a,best);else b=Math.min(b,best);if(a>=b)return best}
    for(const m of M){if(d<=0&&m[2]<0)continue;const v=ab(G.play(S,m),d-1,a,b,d<=0?q-1:q);if(stop)return 0;if(max){if(v>best)best=v;if(v>a)a=v}else{if(v<best)best=v;if(v<b)b=v}if(a>=b)break}return best};
  let M=G.moves(S,root);if(M.length<2)return M[0];M.sort(()=>Math.random()-.5);M.sort((x,y)=>(y[2]>=0)-(x[2]>=0));let best=M[0];
  for(let d=1;d<=maxD;d++){let bv=-1e9,bm=null;const sc=[];let a=-1e9;for(const m of M){const v=(root?-1:1)*ab(G.play(S,m),d-1,root?-1e9:a,root?-a:1e9,3);if(stop)break;sc.push([v+(level===0?Math.random()*90:0),m]);if(sc.at(-1)[0]>bv){bv=sc.at(-1)[0];bm=m}if(v>a&&level)a=v}
    if(stop)break;best=bm;sc.sort((x,y)=>y[0]-x[0]);M=sc.map(x=>x[1]);if(Math.abs(bv)>8000)break}
  return best}
// ---------- चित्र ----------
export default function(c){
  const G=setup(c.e,c.v),{V,eds,arcs}=G.B,hunt=c.e==='hunt',ai=c.mode==='ai'; let S=G.S,sel=-1,dead=false,timer,last=null; const hist=[];
  const xs=V.map(p=>p[0]),ys=V.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),dmin=Math.min(...eds.map(([a,b])=>Math.hypot(V[a][0]-V[b][0],V[a][1]-V[b][1]))),k=100/Math.max(dmin,.5)*.8,P=i=>[(V[i][0]-x0)*k+60,(V[i][1]-y0)*k+60],W=(x1-x0)*k+120,H=(y1-y0)*k+120,R=30;
  const svg=s('svg',{class:'bd',viewBox:`0 0 ${W} ${H}`,role:'group','aria-label':L('खेल का बोर्ड','Game board')}); c.stage.append(svg);
  svg.append(s('rect',{width:W,height:H,rx:22,fill:'var(--clay)'}),...arcs.map(r=>s('circle',{cx:-x0*k+60,cy:-y0*k+60,r:r*k,fill:'none',stroke:'#fffaf0','stroke-width':4})),...eds.filter(([a,b])=>!(arcs.length&&Math.abs(Math.hypot(...V[a])-Math.hypot(...V[b]))<.01)).map(([a,b])=>{const[p,q]=[P(a),P(b)];return s('line',{x1:p[0],y1:p[1],x2:q[0],y2:q[1],stroke:'#fffaf0','stroke-width':4,'stroke-linecap':'round'})}));
  const layer=flow(s('g'));svg.append(layer);
  const you=hunt?0:0; // पहला खिलाड़ी: बकरी / नीचे वाला
  const human=t=>!ai||t===me; let me=0;
  const name=t=>hunt?(t?L('बाघ','Tigers'):L('बकरी','Goats')):(t?L('काला','Black'):L('सफ़ेद','White'));
  const btns=document.createElement('div');btns.className='ctl';c.stage.append(btns);
  const mk=(t,f)=>{const b=document.createElement('button');b.className='line';b.textContent=t;b.onclick=f;return b};
  const undo=mk(L('चाल वापस','Undo'),()=>{clearTimeout(timer);do{if(!hist.length)break;S=hist.pop()}while(ai&&S.turn!==me&&hist.length);sel=-1;last=null;step()}); btns.append(undo);
  if(hunt&&ai)btns.append(mk(L('बाघ/बकरी बदलें','Switch sides'),()=>{me=1-me;clearTimeout(timer);S=G.S;hist.length=0;sel=-1;last=null;step()}));
  const pass=mk(L('और नहीं कूदना','Stop jumping'),()=>act([-2,-2,-1]));
  const act=m=>{hist.push(S);S=G.play(S,m);last=m[1]>=0?m:null;sel=S.cont;step()};
  const piece=(i,v)=>{const[x,y]=P(i),g=s('g',{'data-p':v>0?1:-1,'data-n':Math.abs(v),transform:`translate(${x} ${y})`,'pointer-events':'none'});
    if(hunt&&v<0){g.append(s('circle',{r:R+3,fill:'#ff9f1c',stroke:'#2a1a00','stroke-width':3}),s('path',{d:'M-24-14l-3-15 14 6zM24-14l3-15-14 6z',fill:'#ff9f1c',stroke:'#2a1a00','stroke-width':3}),s('path',{d:'M-8-26l3 11M8-26l-3 11M0-30v12M-31-2l12 2M31-2l-12 2M-29 10l11-2M29 10l-11-2',stroke:'#2a1a00','stroke-width':4,'stroke-linecap':'round'}),s('circle',{cx:-10,cy:-3,r:4,fill:'#2a1a00'}),s('circle',{cx:10,cy:-3,r:4,fill:'#2a1a00'}),s('path',{d:'M-6 8h12l-6 6zM0 14c-3 6-9 6-11 3M0 14c3 6 9 6 11 3',fill:'#2a1a00',stroke:'#2a1a00','stroke-width':2.5}))}
    else if(hunt){g.append(s('path',{d:'M-14-20c-14-6-16 6-12 12M14-20c14-6 16 6 12 12',fill:'none',stroke:'#5b4a35','stroke-width':6,'stroke-linecap':'round'}),s('ellipse',{ry:R-3,rx:R-7,fill:'#fffdf7',stroke:'#5b4a35','stroke-width':3}),s('circle',{cx:-8,cy:-6,r:3.5,fill:'#2b2216'}),s('circle',{cx:8,cy:-6,r:3.5,fill:'#2b2216'}),s('path',{d:'M-5 8h10M0 8v6',stroke:'#5b4a35','stroke-width':3,'stroke-linecap':'round'}));if(v>1)g.append(s('circle',{cx:22,cy:-20,r:16,fill:'#1c4a2a'}),s('text',{x:22,y:-13,'text-anchor':'middle','font-size':20,'font-weight':800,fill:'#fff'},String(v)))}
    else g.append(s('circle',{r:R-2,cy:3,fill:'#0004'}),s('circle',{r:R-3,fill:v>0?'#fffdf7':'#22211f',stroke:v>0?'#b9a98c':'#000','stroke-width':3}),s('circle',{r:R-13,fill:'none',stroke:v>0?'#d9ccb4':'#55524d','stroke-width':3}));return g};
  function draw(){const mv=human(S.turn)&&G.over(S)==null?G.moves(S,S.turn):[],src=new Set(mv.map(m=>m[0])),dst=new Map(mv.filter(m=>m[0]===sel||m[0]===-1).map(m=>[m[1],m]));layer.replaceChildren();
    if(last){const[a,b]=last;if(a>=0){const p=P(a),q=P(b);layer.append(s('line',{x1:p[0],y1:p[1],x2:q[0],y2:q[1],stroke:'#ffc72c','stroke-width':9,'stroke-linecap':'round',opacity:.8}))}}
    V.forEach((_,i)=>{const[x,y]=P(i),v=S.b[i];if(!v)layer.append(s('circle',{cx:x,cy:y,r:7,fill:'#fffaf0'}));
      if(i===sel)layer.append(s('circle',{cx:x,cy:y,r:R+9,fill:'none',stroke:'#ffc72c','stroke-width':7})); if(v)layer.append(piece(i,v)); if(dst.has(i))layer.append(s('circle',{cx:x,cy:y,r:S.hand&&S.turn===0?12:18,fill:'#ffc72c',stroke:'#2a1a00','stroke-width':2}));
      const can=dst.has(i)||src.has(i);layer.append(s('circle',{cx:x,cy:y,r:44,fill:'transparent',style:can?'cursor:pointer':'',tabindex:can?0:null,role:can?'button':null,'aria-label':can?L(`बिंदु ${i+1}: `,`Point ${i+1}: `)+(v?name(hunt?+(v<0):+(v<0)):L('खाली','empty')):null,
        onclick:()=>tap(i),onkeydown:e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();tap(i)}}}))})}
  function tap(i){if(!human(S.turn)||G.over(S)!=null)return;const mv=G.moves(S,S.turn),m=mv.find(m=>(m[0]===sel||m[0]===-1)&&m[1]===i);if(m)return act(m);if(mv.some(m=>m[0]===i)){sel=sel===i&&S.cont<0?-1:i;draw()}}
  function step(){if(dead)return;const w=G.over(S);draw();pass.remove();undo.disabled=!hist.length;let a=0,d=0;S.b.forEach(x=>x>0?a+=x:x<0&&d++);
    c.score(hunt?[[L('बकरी','Goats'),a+S.hand,S.turn===0&&w==null],S.hand?[L('हाथ में','In hand'),S.hand]:null,[L('खाई गईं','Eaten'),S.cap+'/'+G.c.need,S.turn===1&&w==null]].filter(Boolean):[[name(0),a,S.turn===0&&w==null],[name(1),d,S.turn===1&&w==null]]);
    if(w!=null)return c.msg(w===2?L('बराबरी: दोनों थक गए','Draw: neither side can break through'):hunt?(w?L('बाघ जीते!','The tigers win!'):L('बकरियों ने घेर लिया! बकरी जीती','Surrounded! The goats win')):L(name(w)+' की जीत!',name(w)+' wins!'),true,w!==2&&(!ai||w===me));
    if(human(S.turn)){if(S.cont>=0)btns.append(pass);c.msg(S.cont>=0?L('फिर कूद सकते हैं','You can jump again'):hunt&&S.turn===0&&S.hand?L('बकरी रखें','Place a goat'):hunt&&S.th?L('बाघ रखें','Place the tiger'):(ai?L('आपकी चाल: ','Your move: '):L('चाल: ','To move: '))+name(S.turn))}
    else{c.msg(L('कंप्यूटर सोच रहा है…','The computer is thinking…'));timer=setTimeout(()=>{if(!dead)act(think(G,S,c.level))},calm.matches?60:320)}}
  step();return()=>{dead=true;clearTimeout(timer)}}
export const _ids={hunt:Object.keys(HUNT),war:Object.keys(WAR)};
