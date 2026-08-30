'use strict';
/* 3D 星球：斐波那契球面分布，拖拽改变视角 */
let stopSphereLoop=null,sphereR=300,spherePts=[];
function buildSphere(entrance=true){
  const sph=$('#sphere');sph.innerHTML='';
  const W=innerWidth,H=innerHeight;
  const capN=W<700?18:30;
  const all=Ann.orderedView('sphere',state.photos);
  state.view=all.length>capN
    ? Array.from({length:capN},(_,i)=>all[Math.floor(i*all.length/capN)])
    : all;
  const n=state.view.length;if(!n)return;
  const cw=clamp(W*(W<700?.22:.13),78,170);
  sphereR=Math.min(W,H)*.36;
  /* 斐波那契球面均匀分布 */
  spherePts=[];
  const ga=Math.PI*(3-Math.sqrt(5));
  for(let i=0;i<n;i++){
    const yy=1-(i/(n-1||1))*2, r=Math.sqrt(Math.max(0,1-yy*yy)), th=ga*i;
    spherePts.push({x:Math.cos(th)*r,y:yy,z:Math.sin(th)*r});
  }
  state.cards=state.view.map((p,i)=>{
    const fig=makeCard(p,i);fig.classList.add('sphere');
    const h=cw/dispRatio(p.ratio,.75,1.35);
    fig.style.width=cw+'px';fig.style.height=h+'px';
    sph.appendChild(fig);return fig;
  });
  if(!FINE&&!RM)sph.style.transform='rotateX(-10deg)';
  if(entrance)staggerIn(state.cards);
  if(!stopSphereLoop)stopSphereLoop=makeLoop(t=>sphereFrame(t));
}
function sphereFrame(t){
  const sp=state.sphere,n=state.cards.length;if(!n)return;
  if(state.lb.open)return;
  const k=clamp(1,.2,3); /* 星球自转用固定角速度，无需帧率系数细分 */
  if(!sp.drag){
    if(Math.abs(sp.vel)>.0004){sp.rotY+=sp.vel*k;sp.vel*=Math.pow(.94,k);}
    else sp.rotY+=.0011*speedMul()*k;
    sp.rotX+=(-.18-sp.rotX)*.02*k; /* 缓慢回正俯仰 */
  }
  const cy=Math.cos(sp.rotY),sy=Math.sin(sp.rotY);
  const cx=Math.cos(sp.rotX),sx=Math.sin(sp.rotX);
  for(let i=0;i<n;i++){
    const u=spherePts[i],el=state.cards[i];
    const x1=u.x*cy+u.z*sy, z1=-u.x*sy+u.z*cy;
    const y2=u.y*cx-z1*sx, z2=u.y*sx+z1*cx;
    if(z2<-.25){if(el.style.visibility!=='hidden')el.style.visibility='hidden';continue;}
    if(el.style.visibility==='hidden')el.style.visibility='';
    const depth=(z2+1)/2;
    const s=.35+.65*depth;
    el.style.transform=`translate(-50%,-50%) translate3d(${(x1*sphereR).toFixed(1)}px,${(y2*sphereR).toFixed(1)}px,${(z2*sphereR*.8).toFixed(1)}px) scale(${s.toFixed(3)})`;
    el.style.opacity=(.06+.94*Math.pow(depth,1.6)).toFixed(3);
  }
}
registerLayout({
  id:'sphere',name:'星球',ownTap:true,noHover:true,
  svg:'<circle cx="12" cy="12" r="8.5"/><ellipse cx="12" cy="12" rx="8.5" ry="3.4"/><ellipse cx="12" cy="12" rx="3.4" ry="8.5"/>',
  css:`
body[data-layout=sphere]{overflow:hidden}
body[data-layout=sphere] #stage,body[data-layout=sphere] #hero{display:none}
body[data-layout=sphere] #tempo{display:flex}
#sphereWrap{
  position:fixed;left:0;right:0;top:0;bottom:0;display:none;
  perspective:2600px;perspective-origin:50% 46%;touch-action:none;cursor:grab;
}
body[data-layout=sphere] #sphereWrap{display:block}
#sphere{position:absolute;inset:0;transform-style:preserve-3d}
#sphereGlow{
  position:absolute;left:50%;top:50%;width:min(70vmin,620px);height:min(70vmin,620px);
  transform:translate(-50%,-50%);border-radius:50%;pointer-events:none;
  background:radial-gradient(circle at 50% 50%,color-mix(in srgb,var(--accent) 20%,transparent) 0%,transparent 62%);
}
.card.sphere{left:50%;top:50%;will-change:transform,opacity;transition:none}
`,
  container:`<div id="sphereWrap"><div id="sphereGlow"></div><div id="sphere"></div></div>`,
  init(){
    const wrap=$('#sphereWrap'),sp=state.sphere;let px=0,py=0,acc=0;
    wrap.addEventListener('pointerdown',e=>{
      sp.drag=true;px=e.clientX;py=e.clientY;acc=0;sp.vel=0;
      wrap.setPointerCapture(e.pointerId);wrap.style.cursor='grabbing';
    });
    wrap.addEventListener('pointermove',e=>{
      if(!sp.drag)return;
      const dx=e.clientX-px,dy=e.clientY-py;px=e.clientX;py=e.clientY;acc+=Math.abs(dx)+Math.abs(dy);
      sp.rotY+=dx*.004;sp.rotX=clamp(sp.rotX+dy*.003,-1.1,.5);sp.vel=dx*.004;
    });
    const up=e=>{
      if(!sp.drag)return;
      sp.drag=false;wrap.style.cursor='grab';
      if(acc<6){
        const card=tapHit(e,'.card.sphere');
        if(card)openLightbox(card,+card.dataset.i);
      }
    };
    wrap.addEventListener('pointerup',up);wrap.addEventListener('pointercancel',up);
  },
  build:buildSphere,
  teardown(){if(stopSphereLoop){stopSphereLoop();stopSphereLoop=null;}},
});
