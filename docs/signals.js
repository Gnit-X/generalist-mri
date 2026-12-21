(() => {
'use strict';
const $=id=>document.getElementById(id);
function signal(container){
 const panel=document.createElement('section');panel.className='mini-evidence';
 panel.innerHTML='<div class="measure-head"><h4>Signal in two regions</h4><div class="tabs" aria-label="Signal sequence"></div></div><div id="intensity"></div><p class="source">Regional medians · Scale varies by sequence.</p>';
 container.append(panel);
 const data={T1:[226,265],T1ce:[423,319],T2:[758,237],FLAIR:[337,226]};
 function change(k){
  const d=data[k];
  panel.querySelectorAll('.tabs button').forEach(b=>b.setAttribute('aria-pressed',String(b.textContent===k)));
  $('intensity').innerHTML=d.map((n,j)=>'<div class="signal-bar"><span>'+(j?'Lateral':'Central')+'</span><div class="trough"><span style="width:'+n/Math.max(...d)*100+'%"></span></div><b>'+n+'</b></div>').join('');
 }
 for(const k of Object.keys(data)){
  const b=document.createElement('button');b.textContent=k;b.onclick=()=>change(k);panel.querySelector('.tabs').append(b);
 }
 change('T2');
}
function firstMask(container,s,selection){
 const trace=Array.from(s.response.matchAll(/\((\d+),\s*(\d+)\)/g),m=>[Number(m[1]),Number(m[2])]);
 if(trace.length!==35||trace.reduce((sum,d)=>sum+d[1],0)!==15697)return;
 const block=document.createElement('section');block.className='mini-evidence';
 block.innerHTML='<div class="mask-figure"><canvas id="candidate" width="320" height="340" aria-label="First mask"></canvas><div><div class="measure-head"><h4>First mask by slice</h4><output id="area-value"></output></div><div id="profile">'+trace.map(([z,n])=>'<span title="z = '+z+' · '+n+' voxels"><i style="height:'+(100*n/753)+'%"></i></span>').join('')+'</div><label class="profile-ctrl"><span>41</span><input type="range" min="41" max="75" value="58" aria-label="Slice in the first mask"><span>75</span></label></div></div><p class="source">T1ce · Reconstructed from the first mask.</p>';
 container.append(block);
 const select=block.querySelector('input'),bars=Array.from(block.querySelectorAll('#profile span'));
 if(selection?.z>=41&&selection.z<=75)select.value=selection.z;
 const render=()=>{
  if(!block.isConnected)return;
  const v=+select.value;
  const n=trace[v-41][1];const count=window.showCandidate($('candidate'),v);
  if(count!==undefined&&count!==n)throw Error('Slice mismatch at '+v);
  $('area-value').textContent='z = '+v+' · '+n+' voxels';
  bars.forEach((b,k)=>b.classList.toggle('chosen',k===v-41));
 };
 bars.forEach((b,k)=>b.onclick=()=>{select.value=k+41;render()});
 select.oninput=render;render();
 if($('atlas-essay').dataset.loaded!=='yes')window.addEventListener('atlas-ready',render,{once:true});
}
window.replayDetails=(container,run,s,index,selection)=>{

 if(run.caseKey!=='P1')return;
 if(s.id===40)signal(container);
 if(s.id===57)firstMask(container,s,selection);
};
})();
