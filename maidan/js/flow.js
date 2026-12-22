// गोटियों और पत्तों की चाल: खेल हर बार पूरा बोर्ड नए सिरे से बनाते हैं। यहाँ पुरानी और नई जगह मिलाकर बीच का रास्ता दिखाया जाता है
import {calm} from './core.js';
const E='cubic-bezier(.3,.75,.3,1)';
const at=e=>{const t=/translate\(\s*(-?[\d.]+)[ ,]+(-?[\d.]+)/.exec(e.getAttribute('transform')||'');return t?[+t[1],+t[2]]:[+e.getAttribute('cx'),+e.getAttribute('cy')]};
// बोर्ड: हर गोटी पर data-p (किस्म), ढेरी हो तो data-n (गिनती)। g.path = रास्ते के बिंदु, अगर गोटी घर-घर चलती है
export function flow(g){
  const rc=g.replaceChildren.bind(g);let old,seen=false;
  const read=()=>{const m=new Map();for(const el of g.querySelectorAll('[data-p]')){const[x,y]=at(el),k=el.dataset.p,q=x.toFixed(1)+','+y.toFixed(1);if(!m.has(k))m.set(k,new Map());m.get(k).set(q,{el,x,y,n:+el.dataset.n||1})}return m};
  const play=was=>{const now=read(),path=g.path;g.path=null;if(!g.isConnected)return;
    for(const k of new Set([...was.keys(),...now.keys()])){const a=was.get(k)||new Map(),b=now.get(k)||new Map(),out=[],inn=[];
      for(const[q,o]of a){const n=b.get(q)?.n||0;for(let i=n;i<o.n;i++)out.push(o)}for(const[q,o]of b){const n=a.get(q)?.n||0;for(let i=n;i<o.n;i++)inn.push({...o,fresh:!n})}
      for(const n of inn){let j=-1,bd=1e9;out.forEach((o,i)=>{const d=(o.x-n.x)**2+(o.y-n.y)**2;if(d<bd){bd=d;j=i}});
        if(j<0){if(n.fresh)n.el.animate([{translate:'0 -16px',opacity:0},{translate:'0 0',opacity:1}],{duration:190,easing:'ease-in'});continue}
        const[o]=out.splice(j,1),d=Math.sqrt(bd);let e=n.el;if(!n.fresh){e=o.el.cloneNode(true);e.removeAttribute('tabindex');e.removeAttribute('role')}
        // चलती गोटी सबसे ऊपर रहे
        if(!e.hasAttribute('role'))e.setAttribute('pointer-events','none');if(!g.contains(document.activeElement)||!n.fresh)g.append(e);
        const bx=n.fresh?n.x:o.x,by=n.fresh?n.y:o.y,w=path&&path.length>2&&Math.hypot(path.at(-1)[0]-n.x,path.at(-1)[1]-n.y)<60&&Math.hypot(path[0][0]-o.x,path[0][1]-o.y)<60?[[o.x,o.y],...path.slice(1,-1),[n.x,n.y]]:[[o.x,o.y],[n.x,n.y]];
        const an=e.animate(w.map(([x,y])=>({translate:`${x-bx}px ${y-by}px`})),{duration:w.length>2?Math.min(850,120+w.length*75):Math.min(430,130+d*.42),easing:w.length>2?'linear':E});if(!n.fresh)an.onfinish=()=>e.remove()}
      for(const o of out)if(!b.has(o.x.toFixed(1)+','+o.y.toFixed(1))){const e=o.el.cloneNode(true);e.removeAttribute('tabindex');e.removeAttribute('role');e.removeAttribute('data-p');e.setAttribute('pointer-events','none');g.append(e);e.animate([{opacity:1},{opacity:1,offset:.4},{opacity:0,translate:'0 -10px'}],{duration:360,fill:'forwards'}).onfinish=()=>e.remove()}}};
  g.replaceChildren=(...k)=>{if(!old&&seen&&!calm.matches){old=read();queueMicrotask(()=>{const o=old;old=null;play(o)})}seen=true;rc(...k)};return g}
// पत्ते: वही पत्ता नई जगह दिखे तो सरककर पहुँचे, नया आए तो ऊपर से टिके, पहली बार एक-एक कर बँटें
export function glideCards(box){
  const rc=box.replaceChildren.bind(box);let first=true;
  const read=()=>{const m=new Map();for(const e of box.querySelectorAll('[data-c]')){const r=e.getBoundingClientRect(),k=e.dataset.c;if(!m.has(k))m.set(k,[]);m.get(k).push([r.x,r.y,e])}return m};
  box.replaceChildren=(...k)=>{if(calm.matches||!box.isConnected)return rc(...k);const was=read();rc(...k);const now=read();
    if(first&&now.size){first=false;let i=0;for(const a of now.values())for(const[,,e]of a)e.animate([{transform:'translateY(-46px) rotate(-7deg)',opacity:0},{transform:'none',opacity:1}],{duration:260,delay:i++*22,fill:'backwards',easing:E});return}
    for(const[key,a]of now){const o=was.get(key)||[];a.forEach(([x,y,e],i)=>{const p=o[i];if(!p){if(key!=='#')e.animate([{transform:'translateY(-34px) scale(1.08)',opacity:0},{transform:'none',opacity:1}],{duration:220,easing:E});return}
      const dx=p[0]-x,dy=p[1]-y;if(Math.abs(dx)+Math.abs(dy)>2)e.animate([{transform:`translate(${dx}px,${dy}px)`,zIndex:3},{transform:'none',zIndex:3}],{duration:Math.min(380,170+Math.hypot(dx,dy)*.4),easing:E})})}};
  return box}
