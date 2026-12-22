// बिना इंटरनेट भी चले: पहली बार सब कुछ सँभालकर रखो, फिर हर बार पीछे से ताज़ा करते रहो
const C='maidan-8',E='graph align sow race chess snakes pasa solo kit cards chase guess words carrom aim hop bat goal dodge spin power duel rush rhythm toss cue seep lit magdha'.split(' ');
const A=['./','config.js','manifest.webmanifest','icon.svg','icon-180.png','css/app.css','data/games.json','data/map.json',...['app','core','home','pages','suggest','game','how','cloth','folk','thap','quilt','fun'].map(f=>`js/${f}.js`),...E.map(f=>`js/engines/${f}.js`),...['devanagari-400','devanagari-600','devanagari-800','latin-400','latin-600','latin-800','latin-ext-400'].map(f=>`fonts/mukta-${f}-normal.woff2`),'fonts/mukta-mahee-gurmukhi-600-normal.woff2','fonts/mukta-malar-tamil-600-normal.woff2','fonts/mukta-vaani-gujarati-600-normal.woff2'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(A)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('maidan-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  // इंटरनेट हो तो नया, न हो या धीमा हो तो सँभाला हुआ
  e.respondWith((async()=>{const c=await caches.open(C),old=await c.match(r,{ignoreSearch:true});const net=fetch(r).then(x=>{if(x.ok)c.put(r,x.clone());return x});if(!old)return net;return Promise.race([net.catch(()=>old),new Promise(k=>setTimeout(()=>k(old),2500))])})())});
