(() => {
'use strict';
const {runs,results}=window.STUDY;
const $=id=>document.getElementById(id);
const all=(selector,root=document)=>Array.from(root.querySelectorAll(selector));
const fmt=value=>Number(value).toLocaleString('en-US');
const fixed=value=>Number(value).toFixed(4);
const esc=value=>String(value??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const btn=(id,fn)=>$(id).addEventListener('click',fn);
const group=(id,key,value)=>all('[data-'+key+']',$(id)).forEach(b=>b.setAttribute('aria-pressed',String(b.dataset[key]===value)));
const listen=(id,key,fn)=>all('[data-'+key+']',$(id)).forEach(b=>b.addEventListener('click',()=>fn(b.dataset[key])));
const fill=(el,list,value)=>{el.replaceChildren(...list.map(([key,title])=>new Option(title,key,false,key===value)));el.disabled=list.length===1;};
const scrollToSection=id=>$(id).scrollIntoView({block:'start'});
const caseByKey=new Map(runs.map(r=>[r.caseKey,r]));
const opening=caseByKey.get('P1');
const cases=key=>runs.filter(r=>r.caseKey.startsWith(key));
function caseOptions(task){
 let number=0;
 return cases(task).map(r=>[r.caseKey,r===opening?'Opening case · Midline tumor':'Case '+String.fromCharCode(65+number++)]);
}
const domain={T:'Segment the adult glioma and its subregions.',I:'Segment ischemic stroke lesions.',W:'Segment white matter hyperintensities.',B:'Assign tissue labels in an infant brain scan.',H:'Label the two hippocampal subregions.',O:'Classify Alzheimer’s disease versus normal cognition.',S:'Predict glioma subtype.',G:'Predict glioma grade.'};
const has=(s,k)=>s.events.some(e=>e[0]===k);
const firstIndex=r=>{const i=r.steps.findIndex(s=>has(s,'candidate_saved'));return i>=0?i:Math.max(0,r.steps.findLastIndex(s=>s.tool==='execute_python'));};
let active=opening,index=0,timer=0,returnAnchor='',transfer=null,deadline=0,remaining=0,playing=false;
const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
function pause(){
 if(!playing)return;
 if(timer){remaining=Math.max(100,deadline-performance.now());clearTimeout(timer);timer=0;}
 playing=false;
 $('play').textContent='Play';$('play').setAttribute('aria-label','Resume replay');
 $('exchange').getAnimations({subtree:true}).forEach(a=>{if(a.playState==='running')a.pause()});
}
function stop(){
 pause();remaining=0;
 $('play').setAttribute('aria-label','Play replay');
}
function schedule(ms){
 clearTimeout(timer);deadline=performance.now()+ms;
 timer=setTimeout(()=>{timer=0;remaining=0;if(index===active.steps.length-1)stop();else go(index+1,true)},ms);
}
function play(){
 if(playing){pause();return;}
 if(index===active.steps.length-1&&!remaining)go(0);
 playing=true;
 $('play').textContent='Pause';$('play').setAttribute('aria-label','Pause replay');
 locationForRun();
 if(remaining){$('exchange').getAnimations({subtree:true}).forEach(a=>{if(a.playState==='paused')a.play()});schedule(remaining);}
 else {
  // Replay the existing exchange without resetting its slice or sequence controls.
  $('exchange').getAnimations({subtree:true}).forEach(a=>a.cancel());
  reveal();
 }
 $('playback').scrollIntoView({block:'start'});
}
function reveal(){
 if(playing)schedule(index===active.steps.length-1?5200:7150);
 if(reduced.matches)return;
 const parent=$('exchange');
 for(const el of parent.querySelectorAll('[data-beat]')){
  const beat=+el.dataset.beat;
  const delay=(playing?[0,1300,3650]:[0,210,440])[beat];
  el.animate([{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{delay,duration:playing?390:230,easing:'ease-out',fill:'backwards'});
 }
}
function go(i,autoplay=false){
 if(!autoplay)stop();
 index=Math.max(0,Math.min(active.steps.length-1,i));show();locationForRun();
}
function labelForStep(s){
 if(s.tool==='execute_python')return s.format==='JSON'?'Parameters & output':'Code & output';
 if(s.tool==='finish')return 'Submission details';
 return 'Request details';
}
function info(s){
 const caption=labelForStep(s);
 const code=s.code?'<section><div class="source">'+(s.format==='JSON'?'Selected parameters':'Python · selected lines')+'</div><pre>'+esc(s.code)+'</pre></section>':'';
 const receipt=s.events.find(e=>['tool_error','tool_return','finish'].includes(e[0]));
 const request='<section><div class="source">GPT · '+esc(s.tool)+' · #'+s.id+'</div><pre>'+esc(s.request)+'</pre></section>';
 const result='<section><div class="source">Sandbox'+(receipt?' · #'+receipt[1]:'')+'</div><pre>'+esc(s.response||'No text returned.')+'</pre></section>';
 return '<details class="support"><summary>'+caption+'</summary><div class="support-grid"><div>'+request+code+'</div>'+result+'</div></details>';
}
function facts(r,s){
 if(s.tool==='finish')return assessment(r);
 if(s.image||s.customImage)return '<figure class="archive" id="montage"></figure>';
 if(r.caseKey==='P1'&&[40,57].includes(s.id))return '';
 const summary=window.visualFacts(r,s);
 if(summary){
  const [title,values,foot]=summary;
  return '<section class="reading-data"><div class="mini">'+esc(title)+'</div>'+values.map(([key,value])=>'<div><span>'+esc(key)+'</span><b>'+esc(value)+'</b></div>').join('')+(foot?'<p class="source">'+esc(foot)+'</p>':'')+'</section>';
 }
 return '<div class="value-extract"><div class="mini">Returned values · excerpt</div><pre>'+esc(s.response.split('\n').slice(0,4).join('\n').slice(0,240))+'</pre></div>';
}
function show(){
 const r=active,s=r.steps[index];
 const [title,ask,reply,bridge]=window.describeTurn(r,index);
 const last=index===r.steps.length-1;
 $('counter').textContent='Step '+(index+1)+' of '+r.steps.length;
 $('stage-title').textContent=title;
 $('prev').disabled=index===0;$('next').disabled=last;
 $('rail').max=r.steps.length;$('rail').value=index+1;
 $('rail').setAttribute('aria-valuetext',(index+1)+' of '+r.steps.length+' · '+title);
 $('rail').style.setProperty('--progress',100*index/(r.steps.length-1)+'%');
 const item=(role,text,cls,beat)=>'<div class="voice '+cls+'" data-beat="'+beat+'"><span class="voice-name">'+role+'</span><p>'+esc(text)+'</p></div>';
 const left=item('GPT',ask,'asks',0)+item('Sandbox',reply,'answers'+(s.status==='error'?' failed':''),1);
 const next=last?'<div class="end-note" data-beat="2">Run complete</div>':'<button id="next-action" data-beat="2"><span class="voice-name">Next request</span><span>'+esc(bridge)+'&nbsp;<i aria-hidden="true">→</i></span></button>';
 const art='<div class="output" id="visual-result" data-beat="1">'+facts(r,s)+'</div>';
 $('exchange').innerHTML='<div class="conversation">'+left+art+next+'</div>'+info(s);
 if(s.image||s.customImage)montage(s);
 window.replayDetails($('visual-result'),r,s,index,transfer);
 if(transfer&&r.caseKey==='P1'&&(s.id===21||s.id===57)){
  const inRange=s.id===21?s.image.slices.includes(transfer.z):transfer.z>=41&&transfer.z<=75;
  const p=document.createElement('div');p.className='carry';
  p.textContent=inRange?'Opening slice · z = '+transfer.z+(s.id===21?' · '+transfer.seq:' · T1ce'):'Selected plane outside this set · showing axial z = 58';
  $('visual-result').prepend(p);
 }
 if(!last)btn('next-action',()=>{go(index+1);if($('playback').getBoundingClientRect().top<0)scrollToSection('playback');});
 $('exchange').querySelector('.support').addEventListener('toggle',e=>{if(e.target.open)pause()});
 reveal();
}
function pathFor(){return '#replay/'+active.caseKey+'/'+active.steps[index].id;}
function locationForRun(){
 const path=pathFor();
 if(location.hash!==path)history.replaceState(null,'',path);
}
function viewRun(run,i=0,anchor=''){
 stop();returnAnchor=anchor;
 choose(run,i);
 if(location.hash!==pathFor())history.pushState(null,'',pathFor());
 scrollToSection('selector');
}
function onHash(){
 stop();
 const [section,key,value,oldStep]=location.hash.split('/');
 if(section==='#review'){history.replaceState(null,'','#harness');scrollToSection('harness');return;}
 if(section==='#programs')$('programs').open=true;
 if(section!=='#replay'||!key)return;
 const run=caseByKey.get(key);
 if(!run)return;
 // Old condition-specific URLs can only retain a step from the same recording.
 const id=oldStep===undefined?value:value===run.condition?oldStep:null;
 returnAnchor='';
 choose(run,id?Math.max(0,run.steps.findIndex(s=>s.id===+id)):0);
 locationForRun();
 scrollToSection('selector');
}
window.selectMainExchange=(id,selection=null)=>{
 transfer=selection;
 viewRun(opening,opening.steps.findIndex(s=>s.id===+id),'explore');
 transfer=null;
};
all('[data-main]').forEach(b=>b.onclick=()=>window.selectMainExchange(b.dataset.main));
function choose(r,i=0){
 stop();active=r;index=Math.max(0,Math.min(r.steps.length-1,i));
 const task=r.caseKey[0];
 fill($('dataset'),results.benchmarks.map(t=>[t.key,t.task+' · '+t.label]),task);
 fill($('case'),caseOptions(task),r.caseKey);
 $('task').textContent=domain[task]||'';
 $('task').hidden=!domain[task];
 $('return-main').hidden=r===opening;
 const saved=has(r.steps[firstIndex(r)],'candidate_saved');
 $('first').textContent=saved?'First mask':r.unscored?'Analysis':'Prediction';
 $('after').innerHTML=r===opening?'<p>After the first mask, GPT used 179,633 more tokens. Mean regional Dice rose by about 0.10 percentage points.</p>':'';
 if(returnAnchor==='results'||returnAnchor==='programs')$('after').insertAdjacentHTML('beforeend','<a href="#'+returnAnchor+'">Back to results ↓</a>');
 show();
}
function className(key,value){
 const table={S:['Glioblastoma, IDH-wildtype','Astrocytoma, IDH-mutant','Astrocytoma, IDH-wildtype','Oligodendroglioma, IDH-mutant and 1p/19q-codeleted'],G:['WHO grade II','WHO grade III','WHO grade IV']};
 return table[key[0]]?.[+value]||value;
}
function assessment(r){
 const outcome=r.unscored?'Unscored':r.correct!==undefined?(r.correct?'Correct':'Incorrect'):r.score!=null?fixed(r.score):'Submitted';
 const txt=r.unscored?'No class was available for scoring.':r.correct!==undefined?'Prediction · '+esc(className(r.caseKey,r.prediction))+'<br>GT · '+esc(className(r.caseKey,r.target)):r.score!=null?esc(r.metric||'Dice')+' · Full volume':'No verified per-scan score available.';
 return '<div class="receipt"><span class="mini">Offline evaluation</span><strong>'+outcome+'</strong><p>'+txt+'</p>'+(r.caseKey==='P1'?'<p>First mask 0.9101 → Submitted 0.9110</p>':'')+(r.totalTokens?'<p>'+fmt(r.totalTokens)+' tokens in this run</p>':'')+'</div>';
}
function montage(s){
 const m=s.image||s.customImage,custom=!!s.customImage,path=(custom?'custom/':'views/')+m.file;
 const title=custom?'Custom image':s.tool==='render_overlay'?'Mask overlay':'MRI slices';
 const desc=custom?'Image created in this run':m.caption;
 const head='<div class="plate-head"><span>'+title+'</span><button class="under" id="full-montage">Full image ↗</button></div>';
 const rowNav='<div class="row-track"><button id="row-back" aria-label="Previous image row">←</button><input id="strip-range" type="range" min="0" max="'+(m.rows-1)+'" aria-label="Returned image row"><output id="slice-now"></output><button id="row-next" aria-label="Next image row">→</button></div>';
 $('montage').innerHTML=head+'<div class="view-dock"><button class="plate '+(custom?'custom-img':'inline-crop')+'" id="expand" aria-label="Inspect full image"><img id="strip" alt="'+esc(desc)+'"></button></div>'+(custom?'':rowNav);
 const img=$('strip');img.src=path;
 btn('full-montage',()=>$('expand').click());
 btn('expand',()=>{pause();$('zoom-caption').textContent=desc;$('zoom-img').classList.remove('large');$('zoom-img').src=path;$('zoom').showModal();$('magnify').scrollTop=0;});
 if(custom)return;
 let j=m.slices.indexOf(active.caseKey==='P1'&&s.id===21?(m.slices.includes(transfer?.z)?transfer.z:58):active.caseKey==='P1'&&s.id===62?60:null);
 if(j<0)j=Math.floor(m.rows/2);
 function row(v){
  j=Math.min(m.rows-1,Math.max(0,+v));
  const [top,bottom]=m.ranges?.[j]||[j/m.rows,(j+1)/m.rows];
  const w=m.cols/(m.rows*(bottom-top));
  $('expand').style.aspectRatio=String(w);$('expand').style.maxWidth=Math.round(314*w)+'px';
  img.style.transform='translateY(-'+(100*top)+'%)';
  $('slice-now').textContent=({axial:'z',coronal:'y',sagittal:'x'}[m.plane]||'slice')+' = '+m.slices[j];
  $('strip-range').value=j;$('strip-range').setAttribute('aria-valuetext',$('slice-now').textContent);
  $('row-back').disabled=j===0;$('row-next').disabled=j===m.rows-1;
 }
 row(j);
 $('strip-range').oninput=e=>{pause();row(e.target.value)};
 btn('row-back',()=>{pause();row(j-1)});btn('row-next',()=>{pause();row(j+1)});
}
btn('close-zoom',()=>$('zoom').close());
btn('zoom-img',()=>$('zoom-img').classList.toggle('large'));
$('zoom').addEventListener('click',e=>{if(e.target===$('zoom'))$('zoom').close();});
btn('prev',()=>go(index-1));btn('next',()=>go(index+1));btn('end',()=>go(active.steps.length-1));btn('start',()=>go(0));btn('first',()=>go(firstIndex(active)));
btn('play',play);
$('rail').oninput=e=>go(+e.target.value-1);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
new IntersectionObserver(([e])=>{if(!e.isIntersecting)pause();}).observe($('playback'));
$('exchange').addEventListener('input',pause);
$('exchange').addEventListener('click',e=>{if(e.target.closest('.mini-evidence'))pause();});
function selectCase(r){
 returnAnchor='';
 choose(r);
 history.replaceState(null,'',pathFor());
}
$('dataset').onchange=e=>selectCase(cases(e.target.value)[0]);
$('case').onchange=e=>selectCase(caseByKey.get(e.target.value));
btn('return-main',()=>selectCase(opening));
choose(opening);window.addEventListener('hashchange',onHash);onHash();

function programStory(){
 const data=results.coverage.slice().sort((a,b)=>a.percent-b.percent);
 $('bars').innerHTML=data.map(d=>'<button data-k="'+d.key+'"><span>'+esc(d.task)+'</span><span class="trough"><span style="width:'+d.percent+'%"></span></span><b>'+d.percent.toFixed(1)+'%</b></button>').join('');
 function display(key){
  const d=data.find(d=>d.key===key);
  group('bars','k',key);
  $('combos').innerHTML='<span class="eyebrow">'+esc(d.task)+'</span><h4>'+d.count+' of '+d.n+' scans</h4>'+d.sets.map(s=>'<p>'+esc(s.name.replaceAll('_',' ').replaceAll('+',' + '))+' <b>× '+s.count+'</b></p>').join('')+(d.tiedSecond.length?'<p>Second place was tied.</p>':'')+'<button class="under" id="inspect-bar">Explore this task ↑</button>';
  btn('inspect-bar',()=>viewRun(cases(key)[0],0,'programs'));
 }
 display('P');listen('bars','k',display);
}
programStory();
const {review}=results;
const {direct,judge}=review.example;
const fpReduction=Math.round(100*(direct.fp-judge.fp)/direct.fp);
$('review-result').innerHTML='Of '+review.group.n+' white matter hyperintensity cases with low initial Dice, this one improved most, from <strong>'+fixed(direct.dice)+' to '+fixed(judge.dice)+'</strong>. GPT reduced false-positive voxels by '+fpReduction+'% but missed more lesion voxels.';
function showReview(layer){
 group('wmh-layers','layer',layer);
 const label={direct:'First mask',judge:'After review',reference:'Ground truth (GT) mask'}[layer];
 $('wmh').src=review.assets[layer];
 $('wmh').alt='White matter hyperintensities · '+label+' · z = 30';
 const metrics=review.example[layer];
 $('wmh-caption').innerHTML=metrics?'Full-volume Dice '+fixed(metrics.dice)+'<br>'+fmt(metrics.fp)+' false-positive voxels · '+fmt(metrics.fn)+' missed lesion voxels':'GT was hidden during review.';
}
listen('wmh-layers','layer',showReview);
showReview('direct');

function table(head,body,caption){
 const note=caption?'<caption class="source">'+esc(caption)+'</caption>':'';
 return '<table>'+note+'<thead><tr>'+head.map(h=>'<th scope="col">'+h+'</th>').join('')+'</tr></thead><tbody>'+body+'</tbody></table>';
}
function resultRow(d){
 const external=d===results.external;
 const score=(mean,sd)=>fixed(mean)+' <small>± '+fixed(sd)+'</small>';
 const detail=text=>'<span class="secondary">'+esc(text)+'</span>';
 const label=external?'Whole tumor · '+d.n+' postoperative scans':d.label;
 const cells=[
  '<span class="name">'+esc(d.task)+(external?' <span class="ext-label">External</span>':'')+'</span>'+detail(label),
  score(d.gpt,d.sd),
  score(d.bestScore,d.bestSd)+detail(d.best),
  external?'<a class="under" href="#external" aria-label="Explore the five MR-RATE cases with the highest Dice">Top 5 ↓</a>':'<button class="under" data-run="'+d.key+'">Replay ↑</button>'
 ];
 return '<tr'+(external?' id="mr-rate-result"':'')+'>'+cells.map(c=>'<td>'+c+'</td>').join('')+'</tr>';
}
function conclusions(){
 $('bench').innerHTML=['Dice','AUC'].map(metric=>{
 const rows=results.benchmarks.filter(d=>d.metric===metric);
 if(metric==='Dice')rows.push(results.external);
 return '<h3>'+(metric==='Dice'?'Segmentation · Dice':'Classification · AUC')+'</h3>'+
 table(['Task','GPT','Best comparator','Record'],rows.map(resultRow).join(''),
       metric==='Dice'?'For MR-RATE, GPT used FLAIR, T1w and T2w. All five baselines also received a zero-filled T1ce channel.':'');
 }).join('');
 listen('bench','run',k=>viewRun(cases(k)[0],0,'results'));
}
conclusions();
})();
