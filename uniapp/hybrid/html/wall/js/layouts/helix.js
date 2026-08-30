'use strict';
/* 螺旋塔：DNA 式双螺旋盘旋上升 */
let stopHxLoop=null,hxR=200,hxStepY=70;
function buildHelix(entrance=true){
  const box=$('#helix');box.innerHTML='';
  const W=innerWidth,H=innerHeight;
  const capN=W<700?12:26;
  const all=Ann.orderedView('helix',state.photos);
  state.view=all.length>capN
    ? Array.from({length:capN},(_,i)=>all[Math.floor(i*all.length/capN)])
    : all;
  const n=state.view.length;if(!n)return;
  const cw=clamp(W*.16,70,150);
  hxR=clamp(W*.26,110,300);
  hxStepY=Math.min(cw*.6,(H*.64)/n); /* 塔高约束：含卡片半高与浮动余量 */
  state.cards=state.view.map((p,i)=>{
    const fig=makeCard(p,i);fig.classList.add('helix');
    fig.style.width=cw+'px';
    fig.style.height=(cw/dispRatio(p.ratio,.75,1.35))+'px';
    box.appendChild(fig);return fig;
  });
  if(entrance)staggerIn(state.cards);
  if(!stopHxLoop)stopHxLoop=makeLoop(t=>helixFrame(t));
}
function helixFrame(t){
  const hx=state.hx,n=state.cards.length;if(!n)return;
  if(state.lb.open)return;
  const k=clamp(1,.2,3),tm=t*.001;
  if(!hx.drag){
    if(Math.abs(hx.vel)>.0004){hx.rot+=hx.vel*k;hx.vel*=Math.pow(.93,k);}
    else hx.rot+=.0032*speedMul()*k;
  }
  for(let i=0;i<n;i++){
    const el=state.cards[i];
    const a=i*2.39996+hx.rot;
    const x=Math.sin(a)*hxR, z=Math.cos(a)*hxR;
    if(z<-hxR*.2){if(el.style.visibility!=='hidden')el.style.visibility='hidden';continue;}
    if(el.style.visibility==='hidden')el.style.visibility='';
    const depth=(z/hxR+1)/2;
    const s=.5+.5*depth;
    const y=(i-(n-1)/2)*hxStepY+Math.sin(tm*.7+i)*5;
    el.style.transform=`translate(-50%,-50%) translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,${z.toFixed(1)}px) scale(${s.toFixed(3)})`;
    el.style.opacity=(.08+.92*Math.pow(depth,1.4)).toFixed(3);
  }
}
registerLayout({
  id:'helix',name:'螺旋塔',ownTap:true,
  svg:'<path d="M12 3c4.5 0 7 2.7 4.5 4.5S7 10.2 7 12s4 2.7 6.5 4.5S16.5 21 12 21"/>',
  css:`
body[data-layout=helix]{overflow:hidden}
body[data-layout=helix] #stage,body[data-layout=helix] #hero{display:none}
body[data-layout=helix] #tempo{display:flex}
#helixWrap{
  position:fixed;left:0;right:0;top:0;bottom:0;display:none;
  perspective:2400px;perspective-origin:50% 46%;touch-action:none;cursor:grab;
}
body[data-layout=helix] #helixWrap{display:block}
#helix{position:absolute;inset:0;transform-style:preserve-3d}
.card.helix{left:50%;top:50%;will-change:transform,opacity;transition:none}
`,
  container:`<div id="helixWrap"><div id="helix"></div></div>`,
  init(){
    const hxEl=$('#helixWrap'),hx=state.hx;let hpx=0,hacc=0;
    hxEl.addEventListener('pointerdown',e=>{
      hx.drag=true;hpx=e.clientX;hacc=0;hx.vel=0;
      hxEl.setPointerCapture(e.pointerId);hxEl.style.cursor='grabbing';
    });
    hxEl.addEventListener('pointermove',e=>{
      if(!hx.drag)return;
      const dx=e.clientX-hpx;hpx=e.clientX;hacc+=Math.abs(dx);
      hx.rot+=dx*.005;hx.vel=dx*.005;
    });
    const hUp=e=>{
      if(!hx.drag)return;
      hx.drag=false;hxEl.style.cursor='grab';
      if(hacc<6){const card=tapHit(e,'.card.helix');if(card)openLightbox(card,+card.dataset.i);}
    };
    hxEl.addEventListener('pointerup',hUp);hxEl.addEventListener('pointercancel',hUp);
  },
  build:buildHelix,
  teardown(){if(stopHxLoop){stopHxLoop();stopHxLoop=null;}},
});
