
(() => {
  const root=document.getElementById('atlas-essay');
  const pick=s=>root.querySelector(s), many=s=>Array.from(root.querySelectorAll(s));
  const ref=pick('#ax-context'), flat=pick('#ax-slice'), cube=pick('#ax-volume'), rail=pick('#ax-scroll');
  const guide=pick('.plate-guide'), glyph=pick('#ax-message');
  const planes=['Sagittal','Coronal','Axial'], names=['T1ce','T2','FLAIR'];
  const base=[88,80,32], dims=[64,68,53], stride=[1,64,64*68], us=[1,0,0], vs=[2,2,1];
  const N=64*68*53, positions=Array.from({length:13},(_,i)=>40+3*i);
  const cap=(x,a,b)=>Math.max(a,Math.min(b,x)), fraction=(num,w)=>num/w;
  const palette={accent:'#f0bb84',spacing:1.0};
  // Expert whole-tumor outline on the fixed 180 × 208 T1ce crop at z=58.
  // Used only in the locator, independently of the saved GPT candidate.
  const gtOutline=new Path2D('M85 89H94V90H97V91H99V92H100V94H101V95H102V106H101V111H100V116H99V119H98V121H97V124H96V126H95V127H94V128H93V129H90V128H87V127H84V125H83V121H82V117H81V114H80V111H79V105H78V97H79V95H80V93H81V92H82V91H83V90H85Z');
  const state={plane:2,pos:[120,114,58],seq:0,stage:0,filter:false,theta:.64,phi:.57};
  let bytes=null,ctxPhoto=null,frame=0;
  const current=()=>state.pos[state.plane];
  const immediate=()=>state.filter?positions.indexOf(current()):current()-base[state.plane];
  const maxN=()=>state.filter?positions.length-1:dims[state.plane]-1;
  const memo=new Map();
  function save(){ glyph.textContent=rail.getAttribute('aria-valuetext')||''; }
  function photo(w,h,indexer,locator=false,sequence=state.seq){
    const image=document.createElement('canvas');image.width=w;image.height=h;
    const cx=image.getContext('2d'), grid=cx.createImageData(w,h), pixels=grid.data;
    let count=0;
    const mask=new Uint8Array(w*h);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const pixel=x+w*y,idx=indexer(x,y),grey=bytes[idx+(locator?4*N:sequence*N)];
      const p=pixel*4;
      pixels[p]=pixels[p+1]=pixels[p+2]=grey;
      pixels[p+3]=locator&&grey===0?0:255;
      if(!locator&&bytes[3*N+idx]){mask[pixel]=1;count++;}
    }
    cx.putImageData(grid,0,0);
    const edge=new Path2D();
    if(!locator){
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const t=x+w*y;if(!mask[t])continue;
        if(x===0||!mask[t-1]){edge.moveTo(x,y);edge.lineTo(x,y+1);}
        if(x===w-1||!mask[t+1]){edge.moveTo(x+1,y);edge.lineTo(x+1,y+1);}
        if(y===0||!mask[t-w]){edge.moveTo(x,y);edge.lineTo(x+1,y);}
        if(y===h-1||!mask[t+w]){edge.moveTo(x,y+1);edge.lineTo(x+1,y+1);}
      }
    }
    return {image,count,edge};
  }
  function texture(p,k){
    const u=us[p],v=vs[p],w=dims[u],h=dims[v],key=state.seq+'-'+p+'-'+k;
    if(!memo.has(key)){
      if(memo.size>=55)memo.delete(memo.keys().next().value);
      memo.set(key,photo(w,h,(x,y)=>k*stride[p]+x*stride[u]+(h-1-y)*stride[v]));
    }
    return memo.get(key);
  }
  function surface(canvas){
    const bounds=canvas.getBoundingClientRect(),w=bounds.width,h=bounds.height;
    const scale=Math.min(3,Math.max(2,window.devicePixelRatio||1));
    const a=Math.max(1,Math.round(w*scale)),b=Math.max(1,Math.round(h*scale));
    if(canvas.width!==a||canvas.height!==b){canvas.width=a;canvas.height=b;}
    const ctx=canvas.getContext('2d');
    ctx.setTransform(scale,0,0,scale,0,0);ctx.clearRect(0,0,w,h);
    ctx.lineJoin='round';ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
    return {ctx,w,h,bounds};
  }
  function outline(ctx,map,scale,enabled=state.stage){
    if(!enabled||!map.count)return;
    ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
    ctx.strokeStyle='rgba(43,22,14,.88)';ctx.lineWidth=3.3/scale;ctx.stroke(map.edge);
    ctx.strokeStyle=palette.accent;ctx.lineWidth=1.8/scale;ctx.stroke(map.edge);ctx.restore();
  }
  window.showCandidate=(el,z)=>{
    if(!bytes||!Number.isInteger(z)||z<32||z>84)return;
    const map=photo(64,68,(x,y)=>x+(67-y)*64+(z-32)*64*68,false,0);
    const ctx=el.getContext('2d');el.width=320;el.height=340;
    ctx.scale(5,5);ctx.drawImage(map.image,0,0);outline(ctx,map,2,true);
    el.setAttribute('aria-label','Reconstructed local T1ce at z = '+z+', first mask with '+map.count+' labeled voxels');
    return map.count;
  };
  function locator(){
    const {ctx,w,h,bounds}=surface(ref),s=Math.min(w/192,h/216);
    const x=(w-180*s)/2,y=(h-208*s)/2;
    ctx.drawImage(ctxPhoto.image,x,y,180*s,208*s);
    ctx.save();ctx.translate(x,y);ctx.scale(s,s);
    ctx.fillStyle='rgba(74,226,219,.22)';ctx.fill(gtOutline);
    ctx.strokeStyle='#4ae2db';ctx.lineWidth=1.6/s;ctx.stroke(gtOutline);
    ctx.restore();
    const x0=x+58*s,y0=y+76*s,d=64*s,e=68*s;
    ctx.strokeStyle=palette.accent;ctx.lineWidth=1.2;
    ctx.strokeRect(x0,y0,d,e);
    let intersection=null;
    if(state.plane!==2){
      ctx.beginPath();
      if(state.plane===0){
        const a=x0+(state.pos[0]-88+.5)*s;
        ctx.moveTo(a,y0);ctx.lineTo(a,y0+e);
        intersection=[bounds.left+a,bounds.top+y0+e];
      }else{
        const b=y0+(147-state.pos[1]+.5)*s;
        ctx.moveTo(x0,b);ctx.lineTo(x0+d,b);
        intersection=[bounds.left+x0+d,bounds.top+b];
      }
      ctx.stroke();
    }
    return {right:bounds.left+x0+d,top:bounds.top+y0,bottom:bounds.top+y0+e,intersection};
  }
  function detail(){
    const {ctx,w,h,bounds}=surface(flat),p=state.plane;
    const data=texture(p,current()-base[p]),a=data.image.width,b=data.image.height;
    const sc=Math.min(w*.82/a,h*.922/b),dw=a*sc,dh=b*sc,x=(w-dw)/2,y=(h-dh)/2;
    ctx.save();ctx.translate(x,y);ctx.scale(sc,sc);ctx.drawImage(data.image,0,0);
    outline(ctx,data,sc);ctx.restore();
    ctx.strokeStyle=palette.accent;ctx.lineWidth=1.05;
    for(const i of [0,1])for(const j of [0,1]){
      const xx=x+dw*i+(i?4:-4), yy=y+dh*j+(j?4:-4);
      ctx.beginPath();ctx.moveTo(xx+(i?-8:8),yy);ctx.lineTo(xx,yy);ctx.lineTo(xx,yy+(j?-8:8));ctx.stroke();
    }
    pick('#ax-result').textContent=data.count.toLocaleString('en-US')+' voxels';
    pick('#ax-mask p').textContent=data.count?'The amber outline traces the first whole-tumor mask on this slice.':'The first mask contains no labeled voxels on this slice.';
    return {left:bounds.left+x-4,top:bounds.top+y-4,bottom:bounds.top+y+dh+4,gutter:bounds.left};
  }
  function joins(a,b){
    if(!guide.clientWidth)return;
    const {ctx,bounds}=surface(guide);
    ctx.save();ctx.translate(-bounds.left,-bounds.top);
    ctx.strokeStyle=palette.accent;ctx.globalAlpha=.9;ctx.lineWidth=1.1;ctx.setLineDash([4,3]);
    const mid=(b.top+b.bottom)/2;
    function connect(x,y,endY){
      ctx.moveTo(x,y);
      // The two-column layout puts the GT caption below the locator.
      if(mid>a.bottom && endY>a.bottom){
        ctx.lineTo(b.gutter,y);
        ctx.lineTo(b.gutter,endY);
      }
      ctx.lineTo(b.left,endY);
    }
    ctx.beginPath();
    if(a.intersection){
      // The locator's z=58 intersects the central row of both orthogonal views.
      connect(...a.intersection,mid);
      ctx.lineTo(b.left+5,mid);
    }else{
      // The in-plane extent of the crop is shared by every axial slice.
      connect(a.right,a.top,b.top);
      connect(a.right,a.bottom,b.bottom);
    }
    ctx.stroke();ctx.restore();
  }
  function locate3d(){
    if(!bytes)return;
    const {ctx,w,h}=surface(cube),p=state.plane,u=us[p],v=vs[p];
    const t=state.theta,b=state.phi;
    const m=Math.cos(t),n=Math.sin(t),a=Math.sin(b),z=Math.cos(b);
    const unit=Math.min(w/105,h/112)*palette.spacing;
    const dirs=[[m,n*a],[n,-m*a],[0,-z]];
    function proj(xyz){
      const [x,y,f]=xyz.map((e,j)=>e-dims[j]/2);
      return [w/2+unit*(m*x+n*y),h/2+unit*(a*(n*x-m*y)-z*f)];
    }
    function plane(k,focus){
      const ptr=[0,0,0];ptr[p]=k+.5;ptr[v]=dims[v];
      const [x,y]=proj(ptr),U=dirs[u],V=dirs[v];
      const dw=dims[u],dh=dims[v];
      const det=Math.abs(U[0]*V[1]-U[1]*V[0]);
      const map=texture(p,k);
      if(det>.012){
        ctx.save();ctx.transform(unit*U[0],unit*U[1],-unit*V[0],-unit*V[1],x,y);
        ctx.globalAlpha=focus ? .98 : .19;ctx.drawImage(map.image,0,0);
        if(focus)outline(ctx,map,unit);
        ctx.restore();
      }
      ctx.beginPath();ctx.moveTo(x,y);
      ctx.lineTo(x+U[0]*unit*dw,y+U[1]*unit*dw);
      ctx.lineTo(x+U[0]*unit*dw-V[0]*unit*dh,y+U[1]*unit*dw-V[1]*unit*dh);
      ctx.lineTo(x-V[0]*unit*dh,y-V[1]*unit*dh);ctx.closePath();
      ctx.strokeStyle=focus?palette.accent:'rgba(232,201,177,.49)';
      ctx.lineWidth=focus?1.75:.85;ctx.stroke();
    }
    ctx.save();ctx.setLineDash([2.4,3.6]);ctx.strokeStyle='rgba(225,207,184,.32)';ctx.lineWidth=.85;
    for(const i of [0,dims[u]])for(const j of [0,dims[v]]){
      const point=[0,0,0];point[u]=i;point[v]=j;point[p]=.5;
      ctx.beginPath();ctx.moveTo(...proj(point));point[p]=dims[p]-.5;ctx.lineTo(...proj(point));ctx.stroke();
    }
    ctx.restore();
    const k=current()-base[p];
    const slices=[0,1,2,3,4].map(i=>Math.round((dims[p]-1)*i/4)).filter(j=>Math.abs(j-k)>1);
    if([n*z,-m*z,a][p]<0)slices.reverse();
    slices.forEach(j=>plane(j,false));plane(k,true);
  }
  function paint(){
    if(!bytes||!root.clientWidth)return;
    if(!ctxPhoto)ctxPhoto=photo(180,208,(x,y)=>x+180*(207-y),true);
    const a=locator(),b=detail();joins(a,b);locate3d();
  }
  function schedule(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;paint();});}
  function update(){
    const p=state.plane,axis='xyz'[p],position=current(),txt=names[state.seq]+' · '+axis+' = '+position;
    pick('#ax-plane').textContent=planes[p];
    pick('#ax-position').textContent='↕  '+txt;
    flat.setAttribute('aria-label',planes[p]+' local section, '+txt+(state.stage?', with first mask outline':''));
    rail.min=0;rail.max=maxN();rail.value=immediate();
    rail.setAttribute('aria-label',planes[p]+' slice');
    rail.setAttribute('aria-valuetext',planes[p]+' '+axis+' = '+position+', '+names[state.seq]+(state.filter?', requested position '+(immediate()+1)+' of 13':''));
    rail.style.setProperty('--portion',100*fraction(immediate(),maxN())+'%');
    pick('#ax-low').textContent=state.filter?40:base[p];
    pick('#show-exchange').textContent=state.stage?'Replay the first mask ↓':'Replay this request ↓';pick('#ax-high').textContent=state.filter?76:base[p]+dims[p]-1;
    for(const [sel,key,s] of [['[data-p]','p',p],['[data-q]','q',state.seq],['[data-stage]','stage',state.stage]]){
      many(sel).forEach(el=>el.setAttribute('aria-pressed',String(Number(el.dataset[key])===s)));
    }
    pick('#ax-request').hidden=state.stage!==0;pick('#ax-mask').hidden=!state.stage;
    pick('#ax-mode').textContent=state.filter?'All 53 slices':'View 13 slices';
    pick('#ax-request-title').textContent=state.filter?'Requested position '+(immediate()+1)+' of 13':'Which slices did GPT request?';
    const inSet=p===2&&positions.includes(position);
    pick('#ax-request-text').textContent=state.filter?'Reconstructed at the 13 requested positions.':
      'GPT requested 13 axial positions. '+(p===2?'Slice '+position+(inSet?' was among them.':' was outside this set.'):'This '+planes[p].toLowerCase()+' view is a reconstruction.');
    schedule();
  }
  function move(i){i=cap(Math.round(i),0,maxN());state.pos[state.plane]=state.filter?positions[i]:base[state.plane]+i;update();}
  rail.addEventListener('input',()=>move(rail.valueAsNumber));
  rail.addEventListener('change',save);
  many('[data-p]').forEach(btn=>btn.onclick=()=>{state.plane=Number(btn.dataset.p);if(state.plane!==2)state.filter=false;update();save();});
  many('[data-q]').forEach(btn=>btn.onclick=()=>{state.seq=Number(btn.dataset.q);update();save();});
  many('[data-stage]').forEach(btn=>btn.onclick=()=>{state.stage=Number(btn.dataset.stage);if(state.stage)state.filter=false;update();save();});
  pick('#ax-filter').onclick=()=>{
    state.filter=!state.filter;state.plane=2;
    if(state.filter)state.pos[2]=positions[cap(Math.round((state.pos[2]-40)/3),0,12)];
    update();save();
  };
  function draggable(el,respond){
    let d=null;
    el.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.button!==0)return;
      el.setPointerCapture(e.pointerId);
      d={id:e.pointerId,x:e.clientX,y:e.clientY,i:immediate(),theta:state.theta,phi:state.phi};
    });
    el.addEventListener('pointermove',e=>{if(d&&d.id===e.pointerId)respond(d,e.clientX-d.x,e.clientY-d.y);});
    const finish=e=>{if(d&&d.id===e.pointerId){d=null;save();}};
    el.addEventListener('pointerup',finish);el.addEventListener('pointercancel',finish);el.addEventListener('lostpointercapture',finish);
  }
  draggable(flat,(d,dx,dy)=>move(d.i-dy*maxN()/Math.max(180,flat.clientHeight)));
  draggable(cube,(d,dx,dy)=>{
    state.theta=d.theta+dx*4/Math.max(100,cube.clientWidth);
    state.phi=cap(d.phi-dy*1.95/Math.max(100,cube.clientHeight),.16,1.34);
    locate3d();
  });
  const spin=pick('#ax-spin');
  function rotate(yaw,tilt){
    state.theta+=yaw;state.phi=cap(state.phi+tilt,.16,1.34);
    locate3d();save();
  }
  spin.onclick=()=>rotate(Math.PI/6,0);
  spin.onkeydown=e=>{
    const keys={ArrowLeft:[-.17,0],ArrowRight:[.17,0],ArrowDown:[0,-.12],ArrowUp:[0,.12]};
    if(keys[e.key]){e.preventDefault();rotate(...keys[e.key]);}
  };
  new ResizeObserver(schedule).observe(root);
  pick('#show-exchange').onclick=()=>window.selectMainExchange(state.stage ? 57 : 21,{z:state.plane===2?current():null,seq:names[state.seq]});
  document.getElementById('ax-filter').querySelector('[aria-hidden]').textContent='↕';
  update();
  async function init(){
    const raw=atob(window.ATLAS_VOLUME);
    const zipped=Uint8Array.from(raw,c=>c.charCodeAt(0));
    const stream=new Blob([zipped]).stream().pipeThrough(new DecompressionStream('deflate'));
    const result=new Uint8Array(await new Response(stream).arrayBuffer());
    if(result.length!==4*N+180*208)throw Error('Unexpected dimensions');
    bytes=result;paint();root.dataset.loaded='yes';window.dispatchEvent(new Event('atlas-ready'));
  }
  init().catch(()=>{pick('#ax-position').textContent='MRI preview unavailable';root.dataset.loaded='no';});
})();
