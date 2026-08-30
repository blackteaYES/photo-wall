'use strict';
/* 摩天轮：座舱保持水平的旋转巨轮，转速随节奏档 */
let stopFeLoop=null,feR=260,feSpokes=[],feLastT=0;
function ferrisSpeed(){
  if(state.tempo==='pause'||RM)return 0;
  if(state.tempo==='slow')return .05;
  if(state.tempo==='fast')return .15;
  if(state.tempo==='custom')return .085*tempoMove(state.holdMs)/.02*.85;
  return .085;
}
function buildFerris(entrance=true){
  const box=$('#ferris');box.innerHTML='';feSpokes=[];
  const W=innerWidth,H=innerHeight;
  const capN=W<700?10:16;
  const all=Ann.orderedView('ferris',state.photos);
  state.view=all.length>capN
    ? Array.from({length:capN},(_,i)=>all[Math.floor(i*all.length/capN)])
    : all;
  const n=state.view.length;if(!n)return;
  feR=Math.min(W*.37,H*.33);
  const cw=clamp(feR*.42,72,150);
  /* 轮骨架：外圈 + 辐条 + 轴心 */
  const rim=document.createElement('div');rim.className='fr-rim';
  rim.style.width=rim.style.height=(feR*2)+'px';
  box.appendChild(rim);
  for(let s=0;s<6;s++){
    const sp=document.createElement('div');sp.className='fr-spoke';
    sp.style.height=(feR*2)+'px';
    box.appendChild(sp);feSpokes.push(sp);
  }
  const hub=document.createElement('div');hub.className='fr-hub';box.appendChild(hub);
  state.cards=state.view.map((p,i)=>{
    const fig=makeCard(p,i);fig.classList.add('ferris');
    fig.style.width=cw+'px';
    fig.style.height=(cw/dispRatio(p.ratio,.72,1.4))+'px';
    box.appendChild(fig);return fig;
  });
  if(entrance)staggerIn(state.cards);
  if(!stopFeLoop)stopFeLoop=makeLoop(t=>ferrisFrame(t));
}
function ferrisFrame(t){
  const fe=state.fe,n=state.cards.length;if(!n)return;
  if(state.lb.open){feLastT=t;return;}
  const k=clamp((t-feLastT)/16.667||1,.2,3);feLastT=t;
  if(!fe.drag){
    fe.rot+=(ferrisSpeed()+fe.vel)*k;
    fe.vel*=Math.pow(.93,k);
    if(Math.abs(fe.vel)<.005)fe.vel=0;
  }
  const step=360/n;
  feSpokes.forEach((sp,s)=>{
    sp.style.transform=`translate(-50%,-50%) rotate(${(fe.rot+s*60)%360}deg)`;
  });
  for(let i=0;i<n;i++){
    const el=state.cards[i];
    const a=i*step+fe.rot;
    el.style.transform=`translate(-50%,-50%) rotate(${a.toFixed(2)}deg) translateY(${(-feR).toFixed(1)}px) rotate(${(-a).toFixed(2)}deg)`;
  }
}
registerLayout({
  id:'ferris',name:'摩天轮',ownTap:true,
  svg:'<circle cx="12" cy="11" r="7.5"/><circle cx="12" cy="11" r="1.4" fill="currentColor" stroke="none"/><path d="M12 3.5v15M4.5 11h15" opacity=".45"/><path d="M8 21h8" opacity=".7"/>',
  css:`
body[data-layout=ferris]{overflow:hidden}
body[data-layout=ferris] #stage,body[data-layout=ferris] #hero{display:none}
body[data-layout=ferris] #tempo{display:flex}
#ferrisWrap{
  position:fixed;left:0;right:0;top:0;bottom:0;display:none;
  perspective:1500px;perspective-origin:50% 40%;touch-action:none;cursor:grab;
}
body[data-layout=ferris] #ferrisWrap{display:block}
#ferris{position:absolute;left:50%;top:56%;transform-style:preserve-3d;transform:rotateX(13deg)}
.fr-rim{
  position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);border-radius:50%;
  border:1.5px solid color-mix(in srgb,var(--accent) 40%,transparent);
  box-shadow:0 0 22px color-mix(in srgb,var(--accent) 14%,transparent),inset 0 0 22px color-mix(in srgb,var(--accent) 10%,transparent);
  pointer-events:none;
}
.fr-spoke{
  position:absolute;left:50%;top:50%;width:1.5px;pointer-events:none;
  background:linear-gradient(180deg,transparent,color-mix(in srgb,var(--accent) 34%,transparent) 50%,transparent);
}
.fr-hub{
  position:absolute;left:50%;top:50%;width:13px;height:13px;border-radius:50%;background:var(--accent);
  transform:translate(-50%,-50%);box-shadow:0 0 16px var(--accent);pointer-events:none;
}
.card.ferris{position:absolute;left:0;top:0;will-change:transform;transition:none;cursor:pointer}
`,
  container:`<div id="ferrisWrap"><div id="ferris"></div></div>`,
  init(){
    const feEl=$('#ferrisWrap'),fe=state.fe;let fepx=null,feacc=0;
    feEl.addEventListener('pointerdown',e=>{
      fe.drag=true;fepx=e.clientX;feacc=0;fe.vel=0;
      feEl.setPointerCapture(e.pointerId);feEl.style.cursor='grabbing';
    });
    feEl.addEventListener('pointermove',e=>{
      if(!fe.drag||fepx===null)return;
      const dx=e.clientX-fepx;fepx=e.clientX;feacc+=Math.abs(dx);
      fe.rot+=dx*.14;fe.vel=dx*.012;
    });
    const feUp=e=>{
      if(!fe.drag)return;
      fe.drag=false;feEl.style.cursor='grab';
      if(feacc<6){const card=tapHit(e,'.card.ferris');if(card)openLightbox(card,+card.dataset.i);}
    };
    feEl.addEventListener('pointerup',feUp);feEl.addEventListener('pointercancel',feUp);
  },
  build:buildFerris,
  teardown(){if(stopFeLoop){stopFeLoop();stopFeLoop=null;}},
});
