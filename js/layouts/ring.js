'use strict';
/* 3D 旋转画廊：圆环封面流，定驻轮播 + 拖拽甩动吸附 + 可见窗口衰减 */
let stopRingLoop=null,ringR=600,ringCW=225,ringLastT=0,ringDirty=true;
function buildRing(entrance=true){
  const ring=$('#ring');ring.innerHTML='';
  const W=innerWidth,H=innerHeight;
  const capN=W<700?14:40;
  const all=Ann.orderedView('ring',state.photos);
  state.view=all.length>capN
    ? Array.from({length:capN},(_,i)=>all[Math.floor(i*all.length/capN)])
    : all;
  const n=state.view.length;if(!n)return;
  ringCW=W<700?clamp(W*.42,110,190):clamp(W*.22,104,250);
  ringCW=Math.min(ringCW,H*.42);
  let maxH=0;
  state.cards=state.view.map((p,i)=>{
    const fig=makeCard(p,i);fig.classList.add('ring');
    const h=ringCW/dispRatio(p.ratio,.72,1.45);
    maxH=Math.max(maxH,h);
    fig.style.width=ringCW+'px';fig.style.height=h+'px';
    ring.appendChild(fig);return fig;
  });
  const chordR=n<2?0:Math.max(ringCW*1.38,(ringCW*1.18/2)/Math.sin(Math.PI/n));
  /* 半径数值求解：二分找"不出屏"的最大半径（考虑透视对 x 的放大与窗口边缘缩放） */
  const winDeg=W<700?82:78,limit=W/2-6;
  const ss=t=>t*t*(3-2*t);
  let lo=ringCW*.55,hi=1400,fitR=lo;
  for(let it=0;it<26;it++){
    const mid=(lo+hi)/2;let ok=true;
    for(let k8=1;k8<=8;k8++){
      const a=winDeg*k8/8,r=a*Math.PI/180,den=1-Math.cos(r)*mid/RING_P;
      if(den<=.25){ok=false;break;}
      if(Math.sin(r)*mid/den+ringCW*ringScale(ss(1-a/winDeg))/2>limit){ok=false;break;}
    }
    if(ok){fitR=mid;lo=mid;}else hi=mid;
  }
  ringR=n<2?0:Math.min(chordR,fitR);
  const rg=state.ring,st=360/n;
  rg.window=winDeg;
  rg.moveFrom=rg.rot;rg.moveTo=Math.round(rg.rot/st)*st;rg.moveT=0;rg.phase='settle';
  ringDirty=true;
  if(!FINE||RM)ring.style.transform='rotateX(-8deg)';
  if(entrance)staggerIn(state.cards);
  if(!stopRingLoop)stopRingLoop=makeLoop(t=>ringFrame(t));
}
function ringFrame(t){
  const rg=state.ring,n=state.cards.length;if(!n)return;
  if(state.lb.open){ringLastT=t;return;}
  const k=clamp((t-ringLastT)/16.667||1,.2,3);ringLastT=t;
  const step=360/n,tm=t*.001,tp=tempoCfg();
  if(!rg.drag){
    if(Math.abs(rg.vel)>.06){
      rg.rot+=rg.vel*k;rg.vel*=Math.pow(.93,k);ringDirty=true;
    }else if(rg.phase==='spin'){
      rg.phase='settle';rg.moveFrom=rg.rot;
      rg.moveTo=Math.round(rg.rot/step)*step;rg.moveT=0;
    }
    if(rg.phase==='settle'){
      rg.moveT=Math.min(1,rg.moveT+.055*k);
      const e=1-Math.pow(1-rg.moveT,3);
      rg.rot=rg.moveFrom+(rg.moveTo-rg.moveFrom)*e;
      ringDirty=true;
      if(rg.moveT>=1){rg.phase='hold';rg.holdT=0;}
    }else if(rg.phase==='hold'){
      rg.holdT+=16.7*k;
      if(!RM&&rg.holdT>tp.hold){rg.phase='show';rg.moveFrom=rg.rot;rg.moveTo=rg.rot-step;rg.moveT=0;}
    }else if(rg.phase==='show'){
      rg.moveT=Math.min(1,rg.moveT+tp.move*k);
      const e=rg.moveT<.5?4*rg.moveT*rg.moveT*rg.moveT:1-Math.pow(-2*rg.moveT+2,3)/2;
      rg.rot=rg.moveFrom+(rg.moveTo-rg.moveFrom)*e;
      ringDirty=true;
      if(rg.moveT>=1){rg.phase='hold';rg.holdT=0;}
    }
  }
  if(!ringDirty)return;
  ringDirty=false;
  const win=rg.window||78;
  for(let i=0;i<n;i++){
    const el=state.cards[i];
    const th=((i*step+rg.rot)%360+360)%360;
    const a=th>180?th-360:th;
    const tt=1-Math.abs(a)/win;
    if(tt<=0){if(el.style.visibility!=='hidden')el.style.visibility='hidden';continue;}
    if(el.style.visibility==='hidden')el.style.visibility='';
    const e=tt*tt*(3-2*tt);
    const rad=a*Math.PI/180;
    const x=Math.sin(rad)*ringR, z=Math.cos(rad)*ringR;
    const s=ringScale(e);
    const y=Math.sin(tm*.8+i*1.7)*4+(1-e)*16;
    el.style.transform=`translate(-50%,-50%) translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,${z.toFixed(1)}px) scale(${s.toFixed(3)})`;
    el.style.opacity=Math.pow(e,1.5).toFixed(3);
  }
}
registerLayout({
  id:'ring',name:'旋转画廊',ownTap:true,noHover:true,
  svg:'<ellipse cx="12" cy="12" rx="9" ry="4.5"/><circle cx="12" cy="7.5" r="1.6" fill="currentColor" stroke="none"/>',
  css:`
body[data-layout=ring]{overflow:hidden}
body[data-layout=ring] #stage,body[data-layout=ring] #hero{display:none}
body[data-layout=ring] #tempo{display:flex}
#ringWrap{
  position:fixed;left:0;right:0;top:0;bottom:0;display:none;
  perspective:2600px;perspective-origin:50% 47%;touch-action:none;cursor:grab;
}
body[data-layout=ring] #ringWrap{display:block}
#ring{position:absolute;inset:0;transform-style:preserve-3d}
#ringGlow{
  position:absolute;left:50%;bottom:6vh;width:min(760px,90vw);height:110px;transform:translateX(-50%);
  background:radial-gradient(50% 100% at 50% 100%,color-mix(in srgb,var(--accent) 34%,transparent),transparent 75%);
  filter:blur(6px);pointer-events:none;
}
.card.ring{left:50%;top:50%;will-change:transform,opacity;transition:none}
@supports (-webkit-box-reflect:below 0px transparent){
  .card.ring{-webkit-box-reflect:below 8px linear-gradient(transparent 70%,rgba(255,255,255,.10))}
  body.ring-dragging .card.ring{-webkit-box-reflect:none} /* 拖拽中关倒影：每帧重绘 N 张倒影太费 */
}
@media (max-width:700px){.card.ring{-webkit-box-reflect:none}} /* 移动端 GPU 省着用 */
`,
  container:`<div id="ringWrap"><div id="ring"></div><div id="ringGlow"></div></div>`,
  init(){
    const wrap=$('#ringWrap'),rg=state.ring;let px=0,acc=0;
    wrap.addEventListener('pointerdown',e=>{
      rg.drag=true;px=e.clientX;acc=0;rg.vel=0;rg.phase='spin';
      ringDirty=true;
      document.body.classList.add('ring-dragging');
      wrap.setPointerCapture(e.pointerId);wrap.style.cursor='grabbing';
    });
    wrap.addEventListener('pointermove',e=>{
      if(!rg.drag)return;
      const dx=e.clientX-px;px=e.clientX;acc+=Math.abs(dx);
      rg.rot+=dx*.22;rg.lastDx=dx*.22;ringDirty=true;
    });
    const up=e=>{
      if(!rg.drag)return;
      rg.drag=false;rg.vel=rg.lastDx*1.05;rg.lastDx=0;
      document.body.classList.remove('ring-dragging');
      wrap.style.cursor='grab';
      if(acc<6){
        rg.phase='hold';rg.holdT=0;
        const card=tapHit(e,'.card.ring');
        if(card)openLightbox(card,+card.dataset.i);
      }
    };
    wrap.addEventListener('pointerup',up);wrap.addEventListener('pointercancel',up);
  },
  build:buildRing,
  teardown(){if(stopRingLoop){stopRingLoop();stopRingLoop=null;}},
});
