// बिना इंटरनेट भी चले और दोबारा आने पर तुरंत खुले: सब कुछ सँभालकर रखो, वहीं से दो। कोई फ़ाइल बदले तो मुहर (C) बदलती है और पूरा नया सेट आता है (tools/stamp.py)
const C='maidan-fa1b5cef68',E='graph align sow race chess snakes pasa solo kit cards chase guess words carrom aim hop bat goal dodge spin power duel rush rhythm toss cue seep lit magdha'.split(' ');
const A=['./','config.js','manifest.webmanifest','icon.svg','icon-180.png','css/app.css','doodle.svg','data/map.json','data/games.json','data/shapes.json','data/story.json',...['app','core','home','pages','suggest','game','how','cloth','folk','thap','quilt','fun','flow'].map(f=>`js/${f}.js`),...E.map(f=>`js/engines/${f}.js`),...['devanagari-400','devanagari-600','devanagari-800','latin-400','latin-600','latin-800','latin-ext-400'].map(f=>`fonts/mukta-${f}-normal.woff2`),'fonts/mukta-mahee-gurmukhi-600-normal.woff2','fonts/mukta-malar-tamil-600-normal.woff2','fonts/mukta-vaani-gujarati-600-normal.woff2'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(A.map(u=>new Request(u,{cache:'no-cache'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('maidan-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  e.respondWith(caches.open(C).then(c=>c.match(r,{ignoreSearch:true}).then(x=>{
    // सेटिंग वाली फ़ाइल पीछे से ताज़ा होती रहे, ताकि बिना मुहर बदले भी अगली बार नई मिले
    if(r.url.includes('/config.js')){const n=fetch(r.url,{cache:'no-cache'}).then(y=>{if(y.ok)c.put(r,y.clone());return y});e.waitUntil(n.catch(()=>{}));return x||n}
    return x||fetch(r)})))});
