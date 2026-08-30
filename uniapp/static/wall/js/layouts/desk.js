'use strict';
/* 拍立得桌面：照片散落可拖拽（矮屏自动切"单排卡架"） */
function buildDesk(entrance=true){
  const desk=$('#desk');desk.innerHTML='';
  const W=innerWidth,H=innerHeight;
  const areaX=30,areaY=90,areaW=W-60,areaH=H-220;
  let capN=W<700?12:24;
  if(H<500)capN=Math.min(capN,14); /* 横屏矮屏：少放几张 */
  const all=Ann.orderedView('desk',state.photos);
  state.view=all.length>capN
    ? Array.from({length:capN},(_,i)=>all[Math.floor(i*all.length/capN)])
    : all;
  const n=state.view.length;if(!n)return;
  let cw=clamp(W/7,140,215);
  if(areaH<300)cw=clamp(Math.min(cw,areaH*.62),96,215); /* 可用高度不足时按高度定卡宽 */
  /* 排布：矮屏放不下两行时切"单排卡架"（横向错落一叠），否则网格散布 */
  let cols,rows;
  if(areaH<cw*1.6){
    rows=1;
    cols=Math.min(n,Math.max(3,Math.floor(areaW/(cw*.55))));
  }else{
    cols=Math.max(2,Math.round(Math.sqrt(n*areaW/areaH)));
    rows=Math.ceil(n/cols);
  }
  const frac=x=>{const v=Math.sin(x*12.9898)*43758.5453;return v-Math.floor(v);};
  state.cards=state.view.map((p,i)=>{
    const fig=makeCard(p,i);fig.classList.add('desk');
    const ch=cw/dispRatio(p.ratio,.7,1.4);
    const gx=cols>1?(areaW-cw)/(cols-1):0;
    const gy=rows>1?(areaH-ch)/(rows-1):0;
    const c=i%cols,r=(i/cols)|0;
    const x=areaX+c*gx+(frac(i+1)-.5)*44;
    const y=areaY+r*gy+(frac(i+7)-.5)*36;
    fig.style.width=cw+'px';fig.style.height=ch+'px';
    fig.dataset.x=Math.round(clamp(x,8,W-cw-8));
    fig.dataset.y=Math.round(clamp(y,70,H-ch-120));
    fig.style.setProperty('--x',fig.dataset.x+'px');
    fig.style.setProperty('--y',fig.dataset.y+'px');
    fig.style.setProperty('--tilt',((frac(i+3)*12-6).toFixed(1)+'deg'));
    desk.appendChild(fig);
    /* 拖拽（capture 吞 click，tap 在 up 里判定） */
    let px=0,py=0,acc=0;
    fig.addEventListener('pointerdown',e=>{
      e.preventDefault();
      fig.setPointerCapture(e.pointerId);
      fig.classList.add('lift');
      fig.style.zIndex=++buildDesk.z;
      px=e.clientX;py=e.clientY;acc=0;
    });
    fig.addEventListener('pointermove',e=>{
      if(!fig.classList.contains('lift'))return;
      const dx=e.clientX-px,dy=e.clientY-py;px=e.clientX;py=e.clientY;acc+=Math.abs(dx)+Math.abs(dy);
      const nx=clamp(+fig.dataset.x+dx,8,W-cw-8);
      const ny=clamp(+fig.dataset.y+dy,70,H-ch-120);
      fig.dataset.x=Math.round(nx);fig.dataset.y=Math.round(ny);
      fig.style.setProperty('--x',nx+'px');fig.style.setProperty('--y',ny+'px');
      fig.style.setProperty('--tilt','0deg');
    });
    const fin=e=>{
      if(!fig.classList.contains('lift'))return;
      fig.classList.remove('lift');
      if(acc<6)openLightbox(fig,+fig.dataset.i);
    };
    fig.addEventListener('pointerup',fin);fig.addEventListener('pointercancel',fin);
    return fig;
  });
  if(entrance)staggerIn(state.cards);
}
buildDesk.z=10;
registerLayout({
  id:'desk',name:'拍立得',ownTap:true,noCap:true,
  svg:'<rect x="5" y="4" width="10" height="12" rx="1" transform="rotate(-8 10 10)"/><rect x="10" y="7" width="10" height="12" rx="1" transform="rotate(7 15 13)"/>',
  css:`
body[data-layout=desk]{overflow:hidden}
body[data-layout=desk] #stage,body[data-layout=desk] #hero{display:none}
#deskWrap{position:fixed;left:0;right:0;top:0;bottom:0;display:none;overflow:hidden}
body[data-layout=desk] #deskWrap{display:block}
#deskHint{
  position:absolute;left:50%;bottom:calc(108px + env(safe-area-inset-bottom));transform:translateX(-50%);
  font-size:11.5px;letter-spacing:.28em;opacity:.45;pointer-events:none;text-transform:uppercase;
}
.card.desk{cursor:grab;will-change:transform;
  transform:translate(var(--x,0px),var(--y,0px)) rotate(var(--tilt,0deg));
  transition:transform .3s cubic-bezier(.2,.9,.3,1)} /* 拖拽跟手：提起时关过渡 */
.card.desk.lift{cursor:grabbing;transition:none;filter:drop-shadow(0 22px 30px rgba(0,0,0,.4))}
.card.desk.lift .inner{transform:scale(1.05) rotate(0.001deg)}
.card.desk.lift .inner::after{transform:none}
`,
  container:`<div id="deskWrap"><div id="desk"></div><div id="deskHint">拖动照片 · 点击放大</div></div>`,
  build:buildDesk,
});
