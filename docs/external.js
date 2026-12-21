(() => {
'use strict';
const {cols,edge}=window.EXTERNAL;
// Label by rank, keeping the original IDs for image paths and saved links.
const cases=window.EXTERNAL.cases.map((r,i)=>({...r,label:'Case '+String.fromCharCode(65+i)}));
const $=id=>document.getElementById('ext-'+id);
const root=document.getElementById('external');
const layers=['input','gpt','gt'];
const channels=['FLAIR','T1w','T2w'];
let current=cases[0], sequence='FLAIR', mode='input', frame=0, active=false;
let bank=new Map(), loaded=null, request=0;
const clamp=(v,n)=>Math.max(0,Math.min(n-1,v));
const click=(name,action)=>$(name).addEventListener('click',action);
const tabs=(name,key,value)=>{
 for(const b of $(name).querySelectorAll('button')){
  b.setAttribute('aria-pressed',String(b.dataset[key]===value));
 }
};
for(const r of cases) $('case').add(new Option(r.label,r.id));
function setURL(){
 const path=['#external',current.id,sequence,current.z[frame],mode].join('/');
 if(location.hash!==path)history.replaceState(null,'',path);
}
function update(remember=true){
 if(remember)setURL();
 tabs('mode','mode',mode);tabs('sequence','sequence',sequence);
 $('case').value=current.id;
 $('score').textContent=current.dice.toFixed(5);
 $('range').max=current.z.length-1;
 $('range').value=frame;
 $('range').setAttribute('aria-valuetext','Axial slice '+current.z[frame]+', '+(frame+1)+' of '+current.z.length+' selected slices');
 $('z').textContent='z = '+current.z[frame];
 $('prev').disabled=frame===0;
 $('next').disabled=frame===current.z.length-1;
 $('difference').hidden=mode!=='diff';
 const [a,b]=current.difference[frame];
 $('extra').textContent=a.toLocaleString('en-US');
 $('missed').textContent=b.toLocaleString('en-US');
 const [outsideGT,outsideGPT]=current.outsideSignal;
 $('qc').hidden=!outsideGT&&!outsideGPT;
 $('qc').textContent=$('qc').hidden?'':'Slices without signal in all three inputs are omitted from this view. Full-volume scoring retains all labels on those slices ('+outsideGT+' GT, '+outsideGPT+' GPT voxels).';
 if(loaded)paint();
}
function paint(){
 const x=frame%cols*edge, y=Math.floor(frame/cols)*edge;
 for(const key of layers){
  const el=$(key), ctx=el.getContext('2d');
  ctx.clearRect(0,0,edge,edge);
  ctx.drawImage(loaded[sequence],x,y,edge,edge,0,0,edge,edge);
  const layer=key==='input'?mode:key;
  if(layer!=='input')ctx.drawImage(loaded[layer],x,y,edge,edge,0,0,edge,edge);
  const name={input:'MRI input',gpt:'GPT mask in amber',gt:'Expert mask in turquoise',diff:'Disagreement between masks'}[layer];
  el.setAttribute('aria-label',current.label+' · '+sequence+' · axial slice '+current.z[frame]+' · '+name);
 }
}
function image(key){
 if(!bank.has(key)){
  const src='external/'+current.id.toLowerCase()+'-'+key+(channels.includes(key)?'.webp':'.png');
  const img=new Image();
  img.src=src;
  bank.set(key,img.decode().then(()=>img));
 }
 return bank.get(key);
}
async function load(){
 const id=++request;
 loaded=null;
 $('plates').setAttribute('aria-busy','true');
 $('load').textContent='Loading images…';
 $('load').hidden=false;
 try{
  const keys=[sequence,'gpt','gt','diff'];
  const imgs=await Promise.all(keys.map(image));
  if(id!==request)return;
  loaded=Object.fromEntries(keys.map((k,i)=>[k,imgs[i]]));
  paint();
  $('plates').setAttribute('aria-busy','false');
  $('load').hidden=true;
 } catch(err){
  if(id!==request)return;
  bank.clear();
  $('load').replaceChildren('Image unavailable. ');
  const retry=document.createElement('button');
  retry.textContent='Retry';retry.className='under';retry.onclick=load;
  $('load').append(retry);
 }
}
function select(r,ch,z,m,remember){
 if(r!==current)bank.clear();
 loaded=null;
 current=r; sequence=ch; mode=m;
 frame=r.z.indexOf(r.z.includes(z)?z:(m==='diff'?r.delta:r.peak));
 update(remember);
 if(active)load();
}
function activate(){
 if(active)return;
 active=true;load();
}
function navigate(){
 const [section,letter,ch,z,m]=location.hash.split('/');
 if(section!=='#external')return;
 if(letter){
  const r=cases.find(d=>d.id===letter);
  if(r)select(r,channels.includes(ch)?ch:'FLAIR',Number(z),m==='diff'?'diff':'input',false);
  else select(cases[0],'FLAIR',null,'input',true);
  root.scrollIntoView({block:'start'});
 }
 activate();
}
function seek(i){frame=clamp(i,current.z.length);update();}
$('case').onchange=e=>select(cases.find(r=>r.id===e.target.value),sequence,null,mode,true);
for(const b of $('sequence').querySelectorAll('button')){
 b.onclick=()=>select(current,b.dataset.sequence,current.z[frame],mode,true);
}
for(const b of $('mode').querySelectorAll('button')){
 b.onclick=()=>{mode=b.dataset.mode;update();};
}
click('peak',()=>{mode='input';seek(current.z.indexOf(current.peak));});
click('delta',()=>{mode='diff';seek(current.z.indexOf(current.delta));});
click('prev',()=>seek(frame-1));click('next',()=>seek(frame+1));
$('range').oninput=e=>seek(Number(e.target.value));
select(current,sequence,current.peak,mode,false);
window.addEventListener('hashchange',navigate);navigate();
const observer=new IntersectionObserver(([entry])=>{
 if(entry.isIntersecting){activate();observer.disconnect();}
},{rootMargin:'450px'});
observer.observe(root);
})();
