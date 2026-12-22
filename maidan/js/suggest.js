import {h,L,LANG,D,sn,find,nm,toast} from './core.js';
import CFG from '../config.js';
export const ONLINE=!!(CFG.projectId&&CFG.apiKey);
const DB=`https://firestore.googleapis.com/v1/projects/${CFG.projectId}/databases/(default)/documents`, KEY='?key='+CFG.apiKey, LS='maidanSuggest';
const mine=()=>{try{return JSON.parse(localStorage[LS]||'[]')}catch{return[]}};
const keep=a=>{try{localStorage[LS]=JSON.stringify(a);return true}catch{return false}};
const F=['name','aka','state','place','how','by'];
async function list(){
  if(!ONLINE)return mine();
  const r=await fetch(DB+':runQuery'+KEY,{method:'POST',body:JSON.stringify({structuredQuery:{from:[{collectionId:'suggestions'}],orderBy:[{field:{fieldPath:'at'},direction:'DESCENDING'}],limit:200}})});
  if(!r.ok)throw Error(r.status);
  return (await r.json()).filter(x=>x.document).map(({document:d})=>{const o={id:d.name.split('/').pop(),at:+new Date(d.fields.at?.timestampValue||d.createTime),reports:+(d.fields.reports?.integerValue||0),ok:!!d.fields.ok?.booleanValue};F.forEach(k=>o[k]=d.fields[k]?.stringValue||'');return o}).filter(o=>o.reports<5||o.ok)}
async function add(o){
  if(!ONLINE){const a=mine();a.unshift({...o,at:Date.now(),id:'m'+Date.now()});if(!keep(a))throw Error('storage');return}
  const id=[...crypto.getRandomValues(new Uint8Array(12))].map(b=>b.toString(36).padStart(2,'0')).join('').slice(0,20), fields={reports:{integerValue:'0'},ok:{booleanValue:false}}; F.forEach(k=>fields[k]={stringValue:o[k]});
  const r=await fetch(DB+':commit'+KEY,{method:'POST',body:JSON.stringify({writes:[{update:{name:`projects/${CFG.projectId}/databases/(default)/documents/suggestions/${id}`,fields},updateTransforms:[{fieldPath:'at',setToServerValue:'REQUEST_TIME'}],currentDocument:{exists:false}}]})});
  if(!r.ok)throw Error(r.status)}
async function report(o){
  const r=await fetch(DB+':commit'+KEY,{method:'POST',body:JSON.stringify({writes:[{transform:{document:`projects/${CFG.projectId}/databases/(default)/documents/suggestions/${o.id}`,fieldTransforms:[{fieldPath:'reports',increment:{integerValue:'1'}}]}}]})}); if(!r.ok)throw Error(r.status)}
const when=t=>new Date(t).toLocaleDateString(LANG.v==='en'?'en-IN':'hi-IN',{day:'numeric',month:'long',year:'numeric',numberingSystem:'latn'});
const where=()=>ONLINE?h('p',{style:'margin:0 0 12px;color:var(--mu)'},L('आपका सुझाव तुरंत सबको दिखेगा और गूगल के फ़ायरबेस में रखा जाएगा। फ़ोन नंबर या घर का पता न लिखें।','Your suggestion becomes public at once and is stored in Google Firebase. Please leave out phone numbers and home addresses.')):h('p',{class:'note'},L('अभी सुझाव सिर्फ़ इसी फ़ोन या कंप्यूटर में सहेजे जा रहे हैं। सबको दिखाने वाला डिब्बा चालू होना बाक़ी है।','For now suggestions are saved only on this device. The public box has not been switched on yet.'));
// डिब्बा चालू होने से पहले जो सुझाव इसी फ़ोन में सहेजे गए थे: खोएँ नहीं, और बिना पूछे सबको दिखें भी नहीं
const waiting=(ul,n)=>ONLINE?mine().map(o=>h('li',null,h('b',null,o.name),h('span',{class:'badge'},L('सिर्फ़ इस फ़ोन में','Only on this device')),h('p',null,o.how),
  h('button',{onclick:e=>{e.target.disabled=true;add(o).then(()=>{keep(mine().filter(x=>x.id!==o.id));drawList(ul,n)}).catch(()=>{e.target.disabled=false;toast(L('सुझाव नहीं पहुँचा, दोबारा करें','It did not go through, try again'))})}},L('सबको दिखाएँ','Make public')),
  h('button',{onclick:()=>{keep(mine().filter(x=>x.id!==o.id));drawList(ul,n)}},L('हटाएँ','Remove')))):[];
export function drawList(ul,n=200){
  ul.replaceChildren(h('li',null,L('सुझाव आ रहे हैं…','Loading suggestions…')));
  list().then(a=>{ul.replaceChildren(...waiting(ul,n),...(a.length?a.slice(0,n).map(o=>h('li',null,h('b',null,o.name),h('span',{class:'badge'},o.ok?L('जाँचा हुआ','Checked'):L('असत्यापित','Unverified')),
      h('p',null,[o.aka&&L('दूसरे नाम: ','Also called: ')+o.aka+'\n',o.how]),h('small',null,[o.state&&sn(o.state),o.place,o.by&&L('बताया: ','told by ')+o.by,when(o.at)].filter(Boolean).join(' · ')),
      ONLINE?h('button',{onclick:e=>{e.target.disabled=true;report(o).then(()=>{e.target.textContent=L('शिकायत दर्ज हुई','Reported')}).catch(()=>{e.target.disabled=false;toast(L('शिकायत नहीं पहुँची, दोबारा करें','Report failed, try again'))})}},L('शिकायत करें','Report')):
             h('button',{onclick:()=>{keep(mine().filter(x=>x.id!==o.id));drawList(ul,n)}},L('हटाएँ','Remove')))):[h('li',null,L('अभी कोई सुझाव नहीं है। पहला आप दीजिए।','No suggestions yet. Be the first.'))]))})
   .catch(()=>ul.replaceChildren(h('li',null,L('सुझाव नहीं आ पाए। ','Could not load suggestions. '),h('button',{onclick:()=>drawList(ul,n)},L('दोबारा कोशिश करें','Try again')))))}
export function openSuggest(pre={}){
  const t0=Date.now(), ul=h('ul',{class:'sg'}), dup=h('div',{class:'w'}), err=h('p',{class:'w',role:'alert',style:'margin:0;font-weight:600;color:light-dark(#b3261e,#ffb4a8)'});
  const inp=(k,a)=>h('input',{name:k,maxlength:120,value:pre[k]||'',...a});
  const send=h('button',{class:'cta w',type:'submit'},L('सुझाव भेजें','Send suggestion'));
  const name=inp('name',{required:true,maxlength:80,autocomplete:'off'});
  const chk=()=>{const v=name.value.trim(),g=v.length>2?find(v,3):[];dup.replaceChildren(...(g.length?[h('small',null,L('सूची में मिलते-जुलते: ','Already on the list: '),g.map((x,i)=>[i?', ':'',h('a',{href:'#/g/'+x.i,onclick:()=>dlg.close()},nm(x))]))]:[]))};
  name.addEventListener('input',chk);
  const form=h('form',{class:'f',onsubmit:async e=>{e.preventDefault(); const f=new FormData(form),o={};F.forEach(k=>o[k]=(f.get(k)||'').trim());
      if(f.get('website')||Date.now()-t0<2500)return err.textContent=L('कृपया एक पल रुककर दोबारा भेजें।','Please wait a moment and send again.');
      if(/https?:|www\.|\.com\b/i.test(F.map(k=>o[k]).join(' ')))return err.textContent=L('सुझाव में वेबसाइट का पता न लिखें।','Please leave out web links.');
      if(/\d[\d\s-]{8,}\d/.test(F.map(k=>o[k]).join(' ')))return err.textContent=L('सुझाव सबको दिखता है, इसलिए फ़ोन नंबर न लिखें।','Suggestions are public, so please leave out phone numbers.');
      if(o.how.length<8)return err.textContent=L('खेल के बारे में एक-दो वाक्य ज़रूर लिखें।','Please write a sentence or two about the game.');
      let last=0;try{last=+localStorage.maidanLast||0}catch{} if(Date.now()-last<30000)return err.textContent=L('अगला सुझाव आधे मिनट बाद भेजें।','Please wait half a minute before the next one.');
      send.disabled=true;err.textContent='';
      try{await add(o);try{localStorage.maidanLast=Date.now()}catch{};form.reset();dup.replaceChildren();toast(ONLINE?L('सुझाव सबको दिख रहा है। शुक्रिया!','Your suggestion is now public. Thank you!'):L('सुझाव इस फ़ोन में सहेजा गया','Suggestion saved on this device'));drawList(ul,30)}
      catch{err.textContent=L('सुझाव नहीं पहुँचा। इंटरनेट देखकर दोबारा भेजें; आपका लिखा यहीं है।','It did not go through. Check your connection and send again; your text is still here.')}
      send.disabled=false}},
    h('label',null,L('खेल का नाम','Name of the game'),name),h('label',null,L('दूसरे नाम','Other names'),inp('aka')),dup,
    h('label',null,L('राज्य','State'),h('select',{name:'state'},h('option',{value:''},L('पता नहीं','Not sure')),Object.keys(D.st).sort((a,b)=>sn(a).localeCompare(sn(b),LANG.v)).map(k=>h('option',{value:k,selected:pre.state===k},sn(k))))),
    h('label',null,L('गाँव, शहर या ज़िला','Village, town or district'),inp('place')),
    h('label',{class:'w'},L('कैसे खेलते हैं? बचपन की याद भी लिख सकते हैं','How is it played? Childhood memories welcome'),h('textarea',{name:'how',maxlength:1500,required:true},pre.how||'')),
    h('label',{class:'w'},L('आपका नाम (मर्ज़ी हो तो, सबको दिखेगा)','Your name (optional, shown publicly)'),inp('by',{maxlength:60})),
    h('label',{class:'hp','aria-hidden':'true'},'Website',h('input',{name:'website',tabindex:-1,autocomplete:'off'})),err,send);
  const dlg=h('dialog',{'aria-label':L('खेल सुझाएँ','Suggest a game')},h('div',{class:'dg'},h('div',{class:'dgh'},h('h2',null,L('खेल सुझाएँ','Suggest a game')),h('button',{class:'x','aria-label':L('बंद करें','Close'),onclick:()=>dlg.close()},'✕')),
    h('div',{class:'dgb'},where(),form,h('h3',{style:'font-size:21px;margin:26px 0 6px'},L('अब तक के सुझाव','Suggestions so far')),ul)));
  dlg.addEventListener('close',()=>dlg.remove());dlg.addEventListener('click',e=>e.target===dlg&&dlg.close());document.body.append(dlg);dlg.showModal();chk();drawList(ul,30)}
export function suggestions(main){const ul=h('ul',{class:'sg'});main.replaceChildren(h('div',{class:'page'},h('div',{class:'wrap',style:'padding-block:26px 60px;max-width:780px'},h('h1',{style:'font-size:36px;margin-bottom:14px'},L('सबके सुझाव','Everyone’s suggestions')),where(),h('button',{class:'cta',style:'margin-bottom:16px',onclick:()=>openSuggest()},L('खेल सुझाएँ','Suggest a game')),ul)));drawList(ul)}
