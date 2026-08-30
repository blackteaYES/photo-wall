'use strict';
/* 封面流：经典 cover flow，居中大图 + 两侧 3D 折叠后退 */
let stopCfLoop=null,cfCW=220,cfSp=100,cfDp=200,cfLastT=0,cfDirty=true;
function buildCover(entrance=true){
  const box=$('#cover');box.innerHTML='';
  const W=innerWidth,H=innerHeight;
  const capN=W<700?12:28;
  const all=Ann.orderedView('cover',state.photos);
  state.view=all.length>capN
    ? Array.from({length:capN},(_,i)=>all[Math.floor(i*all.length/capN)])
    : all;
  const n=state.view.length;if(!n)return;
  cfCW=clamp(W*(W<700?.5:.3),150,330);
  cfCW=Math.min(cfCW,H*.52);
  cfSp=cfCW*.46;cfDp=cfCW*.95;
  state.cards=state.view.map((p,i)=>{
    const fig=makeCard(p,i);fig.classList.add('cover');
    fig.style.width=cfCW+'px';
    fig.style.height=(cfCW/dispRatio(p.ratio,.72,1.45))+'px';
    box.appendChild(fig);return fig;
  });
  const cf=state.cf;
  cf.moveFrom=cf.pos;cf.moveTo=Math.round(cf.pos);cf.moveT=0;cf.phase='settle';
  cfDirty=true;
  if(entrance)staggerIn(state.cards);
  if(!stopCfLoop)stopCfLoop=makeLoop(t=>coverFrame(t));
}
function coverFrame(t){
  const cf=state.cf,n=state.cards.length;if(!n)return;
  if(state.lb.open){cfLastT=t;return;}
  const k=clamp((t-cfLastT)/16.667||1,.2,3);cfLastT=t;
  const tp=tempoCfg();
  if(!cf.drag){
    if(Math.abs(cf.vel)>.005){
      cf.pos+=cf.vel*k;cf.vel*=Math.pow(.92,k);cfDirty=true;
    }else if(cf.phase==='spin'){
      cf.phase='settle';cf.moveFrom=cf.pos;
      cf.moveTo=Math.round(cf.pos);cf.moveT=0;
    }
    if(cf.phase==='settle'){
      cf.moveT=Math.min(1,cf.moveT+.06*k);
      const e=1-Math.pow(1-cf.moveT,3);
      cf.pos=cf.moveFrom+(cf.moveTo-cf.moveFrom)*e;cfDirty=true;
      if(cf.moveT>=1){cf.phase='hold';cf.holdT=0;}
    }else if(cf.phase==='hold'){
      cf.holdT+=16.7*k;
      if(!RM&&cf.holdT>tp.hold){cf.phase='show';cf.moveFrom=cf.pos;cf.moveTo=cf.pos-1;cf.moveT=0;}
    }else if(cf.phase==='show'){
      cf.moveT=Math.min(1,cf.moveT+tp.move*k);
      const e=cf.moveT<.5?4*cf.moveT*cf.moveT*cf.moveT:1-Math.pow(-2*cf.moveT+2,3)/2;
      cf.pos=cf.moveFrom+(cf.moveTo-cf.moveFrom)*e;cfDirty=true;
      if(cf.moveT>=1){cf.phase='hold';cf.holdT=0;}
    }
  }
  if(!cfDirty)return;
  cfDirty=false;
  for(let i=0;i<n;i++){
    const el=state.cards[i];
    let off=((i-cf.pos)%n+n)%n;if(off>n/2)off-=n;
    if(Math.abs(off)>3.2){if(el.style.visibility!=='hidden')el.style.visibility='hidden';continue;}
    if(el.style.visibility==='hidden')el.style.visibility='';
    const x=off*cfSp, z=-Math.abs(off)*cfDp;
    const ry=clamp(-off*38,-55,55);
    const s=1-Math.min(1,Math.abs(off))*.16;
    el.style.transform=`translate(-50%,-50%) translate3d(${x.toFixed(1)}px,0px,${z.toFixed(1)}px) rotateY(${ry.toFixed(1)}deg) scale(${s.toFixed(3)})`;
    el.style.opacity=clamp(1.25-Math.abs(off)*.32,.1,1).toFixed(3);
    el.style.zIndex=Math.round(1000+z);
  }
}
registerLayout({
  id:'cover',name:'封面流',ownTap:true,
  svg:'<path d="M8 6l-4 6 4 6" opacity=".55"/><rect x="9" y="4.5" width="7" height="15" rx="1.2"/><path d="M17 6l4 6-4 6" opacity=".55"/>',
  css:`
body[data-layout=cover]{overflow:hidden}
body[data-layout=cover] #stage,body[data-layout=cover] #hero{display:none}
body[data-layout=cover] #tempo{display:flex}
#coverWrap{
  position:fixed;left:0;right:0;top:0;bottom:0;display:none;
  perspective:1500px;perspective-origin:50% 46%;touch-action:none;cursor:grab;
}
body[data-layout=cover] #coverWrap{display:block}
#cover{position:absolute;inset:0;transform-style:preserve-3d}
.card.cover{left:50%;top:46%;will-change:transform,opacity;transition:none}
`,
  container:`<div id="coverWrap"><div id="cover"></div></div>`,
  init(){
    const cwEl=$('#coverWrap'),cf=state.cf;let px=0,acc=0;
    cwEl.addEventListener('pointerdown',e=>{
      cf.drag=true;px=e.clientX;acc=0;cf.vel=0;cf.phase='spin';cfDirty=true;
      cwEl.setPointerCapture(e.pointerId);cwEl.style.cursor='grabbing';
    });
    cwEl.addEventListener('pointermove',e=>{
      if(!cf.drag)return;
      const dx=e.clientX-px;px=e.clientX;acc+=Math.abs(dx);
      cf.pos-=dx/cfSp;cf.vel=-dx/cfSp*.14;cfDirty=true;
    });
    const cUp=e=>{
      if(!cf.drag)return;
      cf.drag=false;cwEl.style.cursor='grab';
      if(acc<6){const card=tapHit(e,'.card.cover');if(card)openLightbox(card,+card.dataset.i);}
    };
    cwEl.addEventListener('pointerup',cUp);cwEl.addEventListener('pointercancel',cUp);
  },
  build:buildCover,
  teardown(){if(stopCfLoop){stopCfLoop();stopCfLoop=null;}},
});
