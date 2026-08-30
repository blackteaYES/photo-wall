'use strict';
/* 漂浮星群：失重漂浮 + 指针视差 */
let stopFlLoop=null,flPts=[],flT=0,flLastT=0;
function buildFloat(entrance=true){
  const box=$('#floatScene');box.innerHTML='';
  const W=innerWidth,H=innerHeight;
  const capN=W<700?14:30;
  const all=Ann.orderedView('float',state.photos);
  state.view=all.length>capN
    ? Array.from({length:capN},(_,i)=>all[Math.floor(i*all.length/capN)])
    : all;
  const n=state.view.length;if(!n)return;
  const cw=clamp(W*.13,80,150);
  const frac=x=>{const v=Math.sin(x*12.9898)*43758.5453;return v-Math.floor(v);};
  flPts=[];state.cards=[];
  state.view.forEach((p,i)=>{
    const fig=makeCard(p,i);fig.classList.add('float');
    fig.style.width=cw+'px';
    fig.style.height=(cw/dispRatio(p.ratio,.7,1.4))+'px';
    box.appendChild(fig);state.cards.push(fig);
    flPts.push({
      x:W*.05+frac(i+1)*W*.64, /* 收紧生成范围：透视放大(z>0 时最高 1.14x)会把近处卡片推出屏幕 */
      y:H*.1+frac(i+11)*H*.46,
      z:-520+frac(i+21)*760,
      p1:frac(i+31)*6.28,p2:frac(i+41)*6.28,
    });
  });
  if(entrance)staggerIn(state.cards);
  if(!stopFlLoop)stopFlLoop=makeLoop(t=>floatFrame(t));
}
function floatFrame(t){
  const k=clamp((t-flLastT)/16.667||1,.2,3);flLastT=t;
  const n=state.cards.length;if(!n)return;
  if(state.lb.open)return;
  flT+=k*speedMul()/60; /* 漂浮相位走累计时间：暂停时漂移冻结，视差仍可用 */
  const tm=flT,px=PXM.cx||0,py=PXM.cy||0;
  for(let i=0;i<n;i++){
    const q=flPts[i],el=state.cards[i];
    const pf=clamp(1.5-q.z/400,.4,1.9);
    const x=q.x+Math.sin(tm*.22+q.p1)*24+px*22*pf;
    const y=q.y+Math.cos(tm*.18+q.p2)*20+py*16*pf;
    const depth=(q.z+520)/760;
    const s=.55+.55*depth;
    el.style.transform=`translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,${q.z.toFixed(1)}px) scale(${s.toFixed(3)})`;
    el.style.opacity=(.3+.7*depth).toFixed(3);
    el.style.zIndex=Math.round(500+q.z);
  }
}
registerLayout({
  id:'float',name:'漂浮星群',
  svg:'<rect x="4" y="5" width="6" height="6" rx="1"/><rect x="14" y="3.5" width="5" height="5" rx="1" opacity=".6"/><rect x="9" y="14" width="7" height="7" rx="1" opacity=".75"/><rect x="18" y="14" width="4" height="4" rx="1" opacity=".45"/>',
  css:`
body[data-layout=float]{overflow:hidden}
body[data-layout=float] #stage,body[data-layout=float] #hero{display:none}
body[data-layout=float] #tempo{display:flex}
#floatWrap{position:fixed;left:0;right:0;top:0;bottom:0;display:none;perspective:2000px}
body[data-layout=float] #floatWrap{display:block}
#floatScene{position:absolute;inset:0;transform-style:preserve-3d}
.card.float{left:0;top:0;will-change:transform,opacity;transition:none;cursor:pointer}
`,
  container:`<div id="floatWrap"><div id="floatScene"></div></div>`,
  build:buildFloat,
  teardown(){if(stopFlLoop){stopFlLoop();stopFlLoop=null;}},
});
