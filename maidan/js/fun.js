// जीत की ख़ुशी और आवाज़: उसी राज्य की थाप, और गेंदे की पंखुड़ियाँ
import {h,s,L,calm} from './core.js';
import {thap,audio} from './thap.js';
let off;try{off=localStorage.maidanSound==='0'}catch{}
let lt=0;
const S={tok:(a,t)=>{a.hit(t,1700,.3,1.6);a.tone(t,190,.05,.16,'triangle')},
 good:(a,t)=>{a.tone(t,a.hi,.12,.3,'triangle');a.hit(t,1500,.3);a.tone(t+.11,a.lo,.26,.7);a.hit(t+.11,420,.25)},
 lose:(a,t)=>[0,.26,.6].forEach((d,i)=>a.tone(t+d,a.lo*(1-i*.12),.34,.7-i*.12))};
export const snd=(n,k)=>{if(off)return;const now=performance.now();if(n!=='lose'&&now-lt<90)return;lt=now;try{if(n==='win')return void thap(k);const a=audio(k);S[n](a,a.now()+.01)}catch(e){console.warn(e)}};
export function petals(box){if(calm.matches)return;const w=h('div',{class:'petals','aria-hidden':'true'});for(let i=0;i<34;i++)w.append(h('i',{style:`left:${Math.random()*100}%;--x:${(Math.random()*120-60)|0}px;--t:${(2+Math.random()*1.8).toFixed(2)}s;--d:${(Math.random()*.9).toFixed(2)}s;--r:${(Math.random()*720-360)|0}deg;background:${['#ff9d00','#ffc72c','#ff7a00','#fff3dc'][i%4]}`}));box.append(w);setTimeout(()=>w.remove(),5200)}
export function mute(){const ic=()=>s('svg',{viewBox:'0 0 24 24',width:20,height:20,fill:'none',stroke:'currentColor','stroke-width':2.2,'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'},s('path',{d:'M4 9.5v5h3.5L12 18.500V5.500L7.500 9.500z',fill:'currentColor'}),s('path',{d:off?'m16 9.500 5 5m0-5-5 5':'M15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11'}));
  const b=h('button',{class:'ghost ic','aria-pressed':String(!off),'aria-label':L('आवाज़','Sound'),title:L('आवाज़','Sound'),onclick:()=>{off=!off;try{localStorage.maidanSound=off?'0':'1'}catch{}b.setAttribute('aria-pressed',String(!off));b.replaceChildren(ic());snd('good')}},ic());return b}
