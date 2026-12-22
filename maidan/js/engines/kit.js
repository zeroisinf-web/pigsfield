// मैदान वाले खेलों का साझा सामान: कैनवास, इनपुट, खिलाड़ी का चित्र
import {h,L,calm} from '../core.js';
export const R=Math.random,rnd=(a,b)=>a+R()*(b-a),pick=a=>a[a.length*R()|0],clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),D=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),TAU=Math.PI*2;
export const CHALK='#fff3dc',INK='#2a1008';
const hx=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),MX={};
export const mix=(a,b,t)=>MX[a+b+t]??='#'+hx(a).map((v,i)=>Math.round(v+(hx(b)[i]-v)*t).toString(16).padStart(2,'0')).join('');
export const COLS=['#ffc72c','#e23b2e','#2b6fe3','#2f9e44','#8a4fd0','#e07b00','#0f8f8f','#c23a85','#5b6770','#7a4b00','#3a7bd5','#b8860b'];
// ज़मीन एक बार बनती है, फिर वही तस्वीर लगती है
const SOIL={};
function soil(k,w,H){const id=k+w+'x'+H;if(SOIL[id])return SOIL[id];const cv=document.createElement('canvas');cv.width=w;cv.height=H;const x=cv.getContext('2d');let sd=7;const r=()=>(sd=(sd*16807)%2147483647)/2147483647;
  const G={clay:['#c8693a','#a9502a'],grass:['#5a9c4a','#3b7d3c'],water:['#2f93bd','#17658f'],sand:['#eccb91','#d3a765'],snow:['#f2f6fa','#d3e0ea'],night:['#22305a','#101736']}[k],g=x.createRadialGradient(w*.45,H*.35,40,w*.5,H*.5,w*.75);g.addColorStop(0,G[0]);g.addColorStop(1,G[1]);x.fillStyle=g;x.fillRect(0,0,w,H);
  const blot=(n,a,R0,R1)=>{for(let i=0;i<n;i++){x.fillStyle=a[r()*a.length|0];x.beginPath();x.ellipse(r()*w,r()*H,R0+r()*R1,(R0+r()*R1)*.55,r()*3,0,7);x.fill()}};
  if(k==='clay'){blot(46,['#ffffff09','#00000009','#ffb07a10'],40,110);blot(1500,['#7a3214','#e79a67','#8d4320','#f0b07e'],.5,1.3);blot(60,['#6f3017','#b98a63','#5a2a16'],1.6,2.4);x.strokeStyle='#7d351822';for(let i=0;i<90;i++){const X=r()*w,Y=r()*H;x.lineWidth=1+r()*2;x.beginPath();x.moveTo(X,Y);x.quadraticCurveTo(X+30,Y+r()*10-5,X+60+r()*70,Y+r()*12-6);x.stroke()}}
  else if(k==='grass'){blot(40,['#ffffff0c','#00300011','#c8e07a14'],50,120);for(let i=0;i<2600;i++){const X=r()*w,Y=r()*H,l=5+r()*8;x.strokeStyle=['#2f6b33','#7fbf5c','#4b8f43','#a7cf6a'][r()*4|0];x.globalAlpha=.55;x.lineWidth=1.3;x.beginPath();x.moveTo(X,Y);x.quadraticCurveTo(X+r()*3-1.5,Y-l*.6,X+r()*8-4,Y-l);x.stroke()}x.globalAlpha=1;blot(46,['#fff3c8','#ffd23f','#f6b8d0'],1.6,1.4)}
  else if(k==='water'||k==='sand'){const W=k==='water';for(let i=0;i<(W?170:120);i++){const X=r()*w,Y=r()*H,l=26+r()*70;x.strokeStyle=W?['#ffffff2e','#bfeaff3a','#0b4c7033'][r()*3|0]:['#ffffff3a','#b0813f2e'][r()*2|0];x.lineWidth=1.5+r()*2;x.beginPath();x.moveTo(X,Y);x.quadraticCurveTo(X+l*.25,Y-6,X+l*.5,Y);x.quadraticCurveTo(X+l*.75,Y+6,X+l,Y);x.stroke()}if(!W){blot(1300,['#b98a4a','#fff1cf','#a9763a'],.5,.9);blot(14,['#fff4e2','#e8a58a'],3,2.5)}}
  else if(k==='snow'){blot(60,['#ffffff55','#a9c3d622'],30,90);blot(500,['#fff','#b9d0e0'],.7,1.4)}
  else{blot(160,['#fff','#ffe9b0'],.5,1.1);blot(20,['#ffffff07'],60,130)}
  return SOIL[id]=cv}
export function arena(c,{w=900,h:H=600,bg='clay'}={}){
  const cv=document.createElement('canvas');cv.className='cv';cv.style.setProperty('--ar',w/H);cv.style.aspectRatio=w+'/'+H;const x=cv.getContext('2d'),box=h('div',{class:'mat',style:'--ar:'+w/H},cv);c.stage.append(box);
  let raf,last,fn,dead=false;const keys=new Set(),A={cv,x,w,h:H,box,t:0,ptr:{x:w/2,y:H/2,on:false,down:false},keys,taps:[]};
  const size=()=>{const r=cv.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);if(!r.width)return;cv.width=Math.round(r.width*d);cv.height=Math.round(r.width*d*H/w);x.setTransform(cv.width/w,0,0,cv.height/H,0,0);if(!raf&&A.paint)A.paint()};const ro=new ResizeObserver(size);ro.observe(cv);
  const P=e=>{const r=cv.getBoundingClientRect();A.ptr.x=(e.clientX-r.left)/r.width*w;A.ptr.y=(e.clientY-r.top)/r.height*H;A.ptr.on=true};
  cv.addEventListener('pointerdown',e=>{e.preventDefault();try{cv.setPointerCapture(e.pointerId)}catch{}P(e);A.ptr.down=true;A.ptr.t0=performance.now();A.down?.(A.ptr);A.tap?.(A.ptr)});cv.addEventListener('pointermove',e=>{P(e);A.move?.(A.ptr)});const up=e=>{A.ptr.down=false;A.up?.(A.ptr)};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);cv.addEventListener('contextmenu',e=>e.preventDefault());
  const kd=e=>{if(/INPUT|SELECT|TEXTAREA|BUTTON|SUMMARY/.test(e.target.tagName)||document.querySelector('dialog[open]'))return;const k=e.key;if(/^Arrow|^ $/.test(k))e.preventDefault();if(!keys.has(k)){keys.add(k);if(k===' '||k==='Enter'){A.ptr.down=true;A.key?A.key():A.tap?.(A.ptr)}A.press?.(k)}},ku=e=>{keys.delete(e.key);if(e.key===' '||e.key==='Enter'){A.ptr.down=false;A.up?.(A.ptr)}};addEventListener('keydown',kd);addEventListener('keyup',ku);
  A.run=f=>{fn=f;last=0;cancelAnimationFrame(raf);const lp=t=>{if(dead)return;const dt=Math.min(.04,last?(t-last)/1000:0);last=t;A.t+=dt;fn(dt);if(fn)raf=requestAnimationFrame(lp)};raf=requestAnimationFrame(lp)};
  A.stop=()=>{fn=null;cancelAnimationFrame(raf);raf=0};
  A.kill=()=>{dead=true;A.stop();ro.disconnect();removeEventListener('keydown',kd);removeEventListener('keyup',ku)};
  A.end=(m,win)=>{A.stop();c.msg(m,win!==false,win!==false);box.append(h('div',{style:'position:absolute;inset:0;display:grid;place-items:center;pointer-events:none'},h('button',{class:'cta',style:'pointer-events:auto;font-size:21px;min-height:56px;padding:0 30px;box-shadow:0 4px 20px #0007',onclick:c.restart},L('फिर से खेलें','Play again'))))};
  // शुरुआत का निर्देश
  A.intro=(t,go)=>{size();A.paint?.();c.msg('');const o=h('div',{style:'position:absolute;inset:0;display:grid;place-items:center;padding:12px'},h('div',{style:'background:#2b0a14ee;color:#fffaf0;border-radius:16px;padding:16px 20px;max-width:440px;text-align:center;font-weight:600;font-size:18px;line-height:1.4'},h('p',{style:'margin:0 0 12px'},t),h('button',{class:'cta',style:'font-size:20px;min-height:52px;padding:0 30px',onclick:()=>{o.remove();go()}},L('शुरू','Start'))));box.append(o)};
  A.steer=(p,sp,dt)=>{let dx=0,dy=0;if(keys.has('ArrowLeft')||keys.has('a'))dx--;if(keys.has('ArrowRight')||keys.has('d'))dx++;if(keys.has('ArrowUp')||keys.has('w'))dy--;if(keys.has('ArrowDown')||keys.has('s'))dy++;let m=1;if(dx||dy)A.ptr.on=false;else if(A.ptr.on){dx=A.ptr.x-p.x;dy=A.ptr.y-p.y;const d=Math.hypot(dx,dy);if(d<8)return p.v=0;m=Math.min(1,d/40)}const l=Math.hypot(dx,dy);if(!l)return p.v=0;p.x+=dx/l*sp*m*dt;p.y+=dy/l*sp*m*dt;p.v=sp*m;if(Math.abs(dx)>4)p.d=Math.sign(dx);p.s=(p.s||0)+sp*m*dt/16};
  A.ground=(k=bg)=>x.drawImage(soil(k,w,H),0,0,w,H);
  A.text=(t,X,Y,z=24,col='#fffaf0',al='center')=>{x.font=`800 ${z}px Mukta, sans-serif`;x.textAlign=al;x.lineWidth=z/5;x.lineJoin='round';x.strokeStyle=col==='#fffaf0'||col==='#ffc72c'?'#2a1206':'#fffaf0';x.strokeText(t,X,Y);x.fillStyle=col;x.fillText(t,X,Y)};
  A.bar=(X,Y,W,v,col='#ffc72c')=>{x.fillStyle='#0008';x.beginPath();x.roundRect(X,Y,W,16,8);x.fill();x.fillStyle=col;x.beginPath();x.roundRect(X+2,Y+2,Math.max(0,(W-4)*clamp(v,0,1)),12,6);x.fill()};
  A.line=(a,b,cc,d,W=5,col='#fffaf0')=>{x.strokeStyle=col;x.lineWidth=W;x.lineCap='round';x.beginPath();x.moveTo(a,b);x.lineTo(cc,d);x.stroke()};
  A.ring=(X,Y,r,W=5,col='#fffaf0',fill)=>{x.beginPath();x.arc(X,Y,r,0,TAU);if(fill){x.fillStyle=fill;x.fill()}if(W){x.strokeStyle=col;x.lineWidth=W;x.stroke()}};
  // खिलाड़ी: शैलचित्र जैसा आदमी, चूने के हाथ-पैर और अपनी टीम के रंग की धोती-पगड़ी। p{x,y,d दिशा,s क़दम,v चाल,c रंग}, o{sit,blind,me,it,ice,sc,arms,reach,hop,rot}
  A.man=(p,o={})=>{const k=(o.sc||1.32)*1.15,mv=p.v>5,ph=(p.s||0)*1.6,C=o.ice?'#a9d8ef':CHALK,W=o.ice?'#cfeaf7':p.c;x.save();x.translate(p.x,p.y);if(o.me){x.beginPath();x.ellipse(0,2,20*k,8*k,0,0,TAU);x.strokeStyle='#ffc72c';x.lineWidth=4;x.stroke()}
    x.fillStyle='#0004';x.beginPath();x.ellipse(0,2,14*k,4.5*k,0,0,TAU);x.fill();x.scale(k*(p.d||1),k);if(o.rot)x.rotate(o.rot);else if(mv&&!o.sit)x.rotate(.1);x.lineCap=x.lineJoin='round';
    const by=o.sit?-14:-24-(mv?Math.abs(Math.cos(ph))*2.5:0),hp=by+9,B=new Path2D(),leg=f=>{const a=Math.sin(ph+f),l=Math.max(0,Math.cos(ph+f));B.moveTo(0,hp);B.lineTo(a*6+3,hp/2-l*3);B.lineTo(a*13,-l*8)};
    if(o.sit){B.moveTo(-3,-7);B.lineTo(9,-10);B.lineTo(10,0);B.moveTo(1,-6);B.lineTo(-9,-1)}else if(o.hop){B.moveTo(-1,hp);B.lineTo(0,0);B.moveTo(2,hp);B.lineTo(10,-11);B.lineTo(1,-8)}else if(mv){leg(0);leg(Math.PI)}else{B.moveTo(-2,hp);B.lineTo(-5,0);B.moveTo(2,hp);B.lineTo(5,0)}
    if(o.arms===0){}else if(o.arms){B.moveTo(-7,by-10);B.lineTo(-14,by-7);B.lineTo(-20,by-13);B.moveTo(7,by-10);B.lineTo(14,by-7);B.lineTo(20,by-13)}else if(o.reach){B.moveTo(6,by-10);B.lineTo(13,by-7);B.lineTo(21,by-10);B.moveTo(-5,by-10);B.lineTo(6,by-3);B.lineTo(18,by-5)}else if(mv){const a=Math.sin(ph)*9;B.moveTo(-6,by-10);B.lineTo(-6-a*.8,by-3);B.lineTo(-1-a,by+1);B.moveTo(6,by-10);B.lineTo(6+a*.8,by-3);B.lineTo(11+a,by-3)}else{B.moveTo(-8,by-10);B.lineTo(-11,by-2);B.lineTo(-8,by+4);B.moveTo(8,by-10);B.lineTo(11,by-2);B.lineTo(8,by+4)}
    B.moveTo(0,by-10);B.lineTo(.6,by-17);x.strokeStyle=INK;x.lineWidth=7;x.stroke(B);x.strokeStyle=C;x.lineWidth=4;x.stroke(B);
    const q=by+(o.sit?7:12);x.beginPath();x.moveTo(-9.5,by-12);x.lineTo(9.5,by-12);x.lineTo(2.4,by);x.lineTo(8.5,q);x.lineTo(-8.5,q);x.lineTo(-2.4,by);x.closePath();x.strokeStyle=INK;x.lineWidth=3;x.stroke();x.fillStyle=W;x.fill();
    x.beginPath();x.arc(1,by-21,7.4,0,TAU);x.stroke();x.fillStyle=C;x.fill();x.fillStyle=W;x.beginPath();x.arc(.6,by-22.5,7.8,Math.PI*1.03,TAU*.985);x.fill();x.beginPath();x.arc(-7.4,by-24,3.3,0,TAU);x.fill();
    if(o.blind){x.strokeStyle='#e23b2e';x.lineWidth=4;x.beginPath();x.moveTo(-6,by-20.500);x.lineTo(8,by-20.500);x.stroke()}else{x.fillStyle=INK;x.beginPath();x.arc(5,by-20,1.3,0,TAU);x.fill()}
    if(o.it){x.fillStyle='#ffc72c';x.strokeStyle=INK;x.lineWidth=2;x.beginPath();x.moveTo(0,by-37);x.lineTo(-7,by-48);x.lineTo(7,by-48);x.closePath();x.stroke();x.fill()}x.restore()};
  // पर्दा: राज्य के रंग का आसमान, चूने के पेड़, और नीचे मिट्टी, घास या पानी। cam से सब सरकता है
  const deep=(getComputedStyle(document.documentElement).getPropertyValue('--deep')||'').trim()||'#8f1430';
  A.tree=(X,Y,z=1,a=.55)=>{x.save();x.translate(X,Y);x.scale(z,z);x.globalAlpha=a;x.strokeStyle=CHALK;x.lineCap='round';x.lineWidth=4;x.beginPath();x.moveTo(0,0);x.lineTo(0,-84);for(let i=0;i<5;i++){const y=-30-i*13,w=25-i*3.6;x.moveTo(-w,y-13);x.lineTo(0,y);x.lineTo(w,y-13)}x.stroke();x.restore()};
  A.sky=(cam,gy,{g='clay',sun=true,trees=true}={})=>{let G=x.createLinearGradient(0,0,0,gy);G.addColorStop(0,mix(deep,'#120408',.3));G.addColorStop(1,mix(deep,CHALK,.2));x.fillStyle=G;x.fillRect(0,0,w,gy+1);
    if(sun&&gy>200){const X=w*.84,Y=Math.min(92,gy*.26);A.ring(X,Y,30,0,'','#ffb52e');for(let i=0;i<14;i++){const a=i/14*TAU+A.t*.05;A.line(X+Math.cos(a)*40,Y+Math.sin(a)*40,X+Math.cos(a)*54,Y+Math.sin(a)*54,4,'#ffb52e')}}
    const z=Math.min(1,gy/330);[[.12,.1,70,300],[.3,.02,42,230]].forEach(([v,m,H1,W1],n)=>{x.fillStyle=n?mix(deep,'#120408',.22):mix(deep,CHALK,.13);const o=cam*v;for(let i=Math.floor(o/W1)-1;i<(o+w)/W1+1;i++){x.beginPath();x.ellipse(i*W1-o+W1/2,gy,W1*.72,H1*z*(1+(i*i%3)*.22),0,Math.PI,TAU);x.fill()}});
    if(trees){const o=cam*.3;for(let i=Math.floor(o/260)-1;i<(o+w)/260+1;i++)A.tree(i*260-o+60+(i*i*47%90),gy-6*z,z*(.8+(i*i%3)*.16),.42)}
    const Q={clay:['#c0623a','#9c4522'],water:['#1f7fa6','#124e70'],grass:['#4f8a45','#2f6334']}[g];if(!Q)return;G=x.createLinearGradient(0,gy,0,H);G.addColorStop(0,Q[0]);G.addColorStop(1,Q[1]);x.fillStyle=G;x.fillRect(0,gy,w,H-gy);x.fillStyle=CHALK;x.fillRect(0,gy-1.5,w,3);
    x.lineCap='round';x.lineWidth=3;x.strokeStyle=g==='water'?'#ffffff40':g==='grass'?'#a7cf6a70':'#6f301666';x.beginPath();for(let i=0;i<26;i++){const X=(((i*173-cam)%(w+80))+w+80)%(w+80)-40,Y=gy+16+(i*61)%Math.max(20,H-gy-20);if(g==='grass'){x.moveTo(X,Y);x.lineTo(X+4,Y-10);x.moveTo(X+6,Y);x.lineTo(X+13,Y-8)}else{x.moveTo(X,Y);x.lineTo(X+(g==='water'?46:18+i%4*7),Y)}}x.stroke()};
  // घेरा डाले बैठे दर्शक
  A.crowd=Y=>{for(let r=0;r<2;r++)for(let i=0;i<14;i++)A.man({x:i*70+(r?34:0)-4,y:Y-16+r*20-Math.abs(Math.sin(A.t*3+i*1.7+r))*4,c:mix(COLS[(i*5+r*3)%12],deep,.35),d:i<7?1:-1,v:0},{sc:1,arms:(i*7+r)%5===0,sit:0})};
  A.guy=(X,Y,i)=>({x:X,y:Y,c:COLS[i%COLS.length],d:1,s:R()*6,v:0});
  A.toward=(p,q,sp,dt,far)=>{let dx=q.x-p.x,dy=q.y-p.y;const l=Math.hypot(dx,dy)||1;if(!far&&l<sp*dt){p.x=q.x;p.y=q.y;p.v=0;return true}const s=far?-1:1;p.x+=dx/l*sp*dt*s;p.y+=dy/l*sp*dt*s;p.v=sp;p.s=(p.s||0)+sp*dt/16;if(Math.abs(dx)>3)p.d=Math.sign(dx)*s;return false};
  // भागना: ख़तरे से दूर, दीवार और भीड़ से बचते हुए
  A.flee=(p,fs,sp,dt,b=[40,60,w-40,H-20])=>{let ax=0,ay=0;for(const f of fs){const d=Math.max(20,D(p,f));if(d<300){ax+=(p.x-f.x)/d*(300-d)/60;ay+=(p.y-f.y)/d*(300-d)/60}}p.wa=(p.wa??R()*TAU)+rnd(-3,3)*dt;ax+=Math.cos(p.wa)*.7;ay+=Math.sin(p.wa)*.7;const m=90;if(p.x<b[0]+m)ax+=(m-(p.x-b[0]))/22;if(p.x>b[2]-m)ax-=(m-(b[2]-p.x))/22;if(p.y<b[1]+m)ay+=(m-(p.y-b[1]))/22;if(p.y>b[3]-m)ay-=(m-(b[3]-p.y))/22;const l=Math.hypot(ax,ay)||1,k=clamp(l/2,.25,1)*sp;p.vx=(p.vx||0)+((ax/l*k)-(p.vx||0))*Math.min(1,dt*7);p.vy=(p.vy||0)+((ay/l*k)-(p.vy||0))*Math.min(1,dt*7);p.x=clamp(p.x+p.vx*dt,b[0],b[2]);p.y=clamp(p.y+p.vy*dt,b[1],b[3]);p.v=Math.hypot(p.vx,p.vy);p.s+=p.v*dt/16;if(Math.abs(p.vx)>12)p.d=Math.sign(p.vx)};
  A.keep=(p,b=[30,55,w-30,H-10])=>{p.x=clamp(p.x,b[0],b[2]);p.y=clamp(p.y,b[1],b[3])};
  A.sort=(a,f)=>a.slice().sort((p,q)=>p.y-q.y).forEach(f);
  A.btn=(t,f,big)=>{const b=h('button',{class:(big?'cta':'line')+' big',onpointerdown:e=>{e.preventDefault();f()},onkeydown:e=>{if((e.key==='Enter'||e.key===' ')&&!e.repeat){e.preventDefault();f()}}},t);(A.ctl||=(()=>{const d=h('div',{class:'ctl'});c.stage.append(d);return d})()).append(b);return b};
  return A}
export const sp=(c,a,b,d)=>[a,b,d][c.level];
