'use strict';
/* 风铃：吊绳摆动物理（阻尼单摆+微风），可拖拽摇晃 */
let stopChLoop=null,chPts=[],chLastT=0,chZ=600;
function buildChime(entrance=true){
  const box=$('#chimes');box.innerHTML='';chPts=[];
  const W=innerWidth,H=innerHeight;
  const capN=W<700?12:20;
  const all=Ann.orderedView('chime',state.photos);
  state.view=all.length>capN
    ? Array.from({length:capN},(_,i)=>all[Math.floor(i*all.length/capN)])
    : all;
  const n=state.view.length;if(!n)return;
  const cw=clamp(W/(W<700?4.4:8.5),84,150);
  const frac=x=>{const v=Math.sin(x*12.9898)*43758.5453;return v-Math.floor(v);};
  state.cards=state.view.map((p,i)=>{
    const fig=makeCard(p,i);fig.classList.add('chimec');
    fig.style.width=cw+'px';
    fig.style.height=(cw/dispRatio(p.ratio,.72,1.4))+'px';
    /* 首尾完整落屏：起点/终点各留出卡宽与边距 */
    const span=Math.max(0,W-cw-W*.08);
    const cx=Math.round(span&&n>1?W*.04+i*(span/(n-1)):W*.04+(span)/2);
    /* 卡面整体下移：挂点落在视口 15%~30%，吊绳等比加长且上端始终探出屏顶 */
    const cy=Math.round(H*.15+frac(i+9)*H*.15);
    const rope=Math.round(cy+20+frac(i+5)*40);
    const cz=Math.round(-160+frac(i+17)*320);
    fig.style.setProperty('--sl',rope+'px');
    fig.style.setProperty('--cx',cx+'px');
    fig.style.setProperty('--cy',cy+'px');
    fig.style.setProperty('--cz',cz+'px');
    fig.style.zIndex=Math.round(500+cz);
    box.appendChild(fig);
    const pt={a:(frac(i+3)-.5)*.14,av:0,ph:frac(i+23)*6.28,sp:.4+frac(i+29)*.5};
    chPts.push(pt);
    /* 拖拽摇晃（capture 吞 click，tap 在 up 里判定） */
    let px=0,acc=0;
    fig.addEventListener('pointerdown',e=>{
      e.preventDefault();
      fig.setPointerCapture(e.pointerId);
      fig.classList.add('lift');fig.style.zIndex=++chZ;
      px=e.clientX;acc=0;
    });
    fig.addEventListener('pointermove',e=>{
      if(!fig.classList.contains('lift'))return;
      const dx=e.clientX-px;px=e.clientX;acc+=Math.abs(dx);
      pt.av+=dx*.0016;
      pt.a=clamp(pt.a+dx*.0035,-.9,.9);
    });
    const fin=e=>{
      if(!fig.classList.contains('lift'))return;
      fig.classList.remove('lift');
      /* 摆动会让松手点略偏离卡片，用宽容命中 */
      if(acc<6){const hit=tapNear(e,'.card.chimec');if(hit)openLightbox(hit,+hit.dataset.i);}
    };
    fig.addEventListener('pointerup',fin);fig.addEventListener('pointercancel',fin);
    return fig;
  });
  if(entrance)staggerIn(state.cards);
  if(!stopChLoop)stopChLoop=makeLoop(t=>chimeFrame(t));
}
function chimeFrame(t){
  const n=state.cards.length;if(!n)return;
  if(state.lb.open){chLastT=t;return;}
  const k=clamp((t-chLastT)/16.667||1,.2,3);chLastT=t;
  const tm=t*.001;
  for(let i=0;i<n;i++){
    const q=chPts[i],el=state.cards[i];
    /* 阻尼单摆 + 微风驱动（微风强度跟随节奏档/自定义速度） */
    q.av+=(-q.a*.0026+.00018*speedMul()*Math.sin(tm*q.sp+q.ph))*k;
    q.av*=Math.pow(.986,k);
    q.a+=q.av*k;
    el.style.setProperty('--ca',q.a.toFixed(4)+'rad');
  }
}
registerLayout({
  id:'chime',name:'风铃',ownTap:true,
  svg:'<path d="M4 4h16" opacity=".6"/><path d="M7 4v5M12 4v9M17 4v6" opacity=".55"/><rect x="4.5" y="9" width="5" height="6" rx="1"/><rect x="9.5" y="13" width="5" height="6" rx="1"/><rect x="14.5" y="10" width="5" height="6" rx="1"/>',
  css:`
body[data-layout=chime]{overflow:hidden}
body[data-layout=chime] #stage,body[data-layout=chime] #hero{display:none}
body[data-layout=chime] #tempo{display:flex}
#chimeWrap{position:fixed;left:0;right:0;top:0;bottom:0;display:none;perspective:1300px;overflow:hidden}
body[data-layout=chime] #chimeWrap{display:block}
#chimes{position:absolute;inset:0;transform-style:preserve-3d}
.card.chimec{
  position:absolute;left:0;top:0;cursor:grab;will-change:transform;
  transform-origin:50% calc(-1 * var(--sl)); /* 吊绳顶端为摆动轴 */
  transform:translate3d(var(--cx),var(--cy),var(--cz)) rotate(var(--ca));
}
.card.chimec::before{ /* 吊绳 */
  content:'';position:absolute;left:50%;bottom:100%;width:1px;height:var(--sl);
  background:linear-gradient(180deg,transparent,color-mix(in srgb,var(--text) 34%,transparent));
}
.card.chimec.lift{cursor:grabbing;filter:drop-shadow(0 18px 26px rgba(0,0,0,.38))}
`,
  container:`<div id="chimeWrap"><div id="chimes"></div></div>`,
  build:buildChime,
  teardown(){if(stopChLoop){stopChLoop();stopChLoop=null;}},
});
