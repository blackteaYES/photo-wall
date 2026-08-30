'use strict';
/* 波浪海：照片之海向你涌来（对角线波浪），拖拽/滚轮控速，按住冻结便于点按 */
let stopWvLoop=null,wvCols=7,wvGapZ=520,wvCW=130,wvLastT=0,wvT=0;
function buildWave(entrance=true){
  const box=$('#wave');box.innerHTML='';
  const W=innerWidth;
  wvCols=W<700?4:7;
  const rows=W<700?4:5;
  const capN=wvCols*rows;
  const all=Ann.orderedView('wave',state.photos);
  state.view=all.length>capN
    ? Array.from({length:capN},(_,i)=>all[Math.floor(i*all.length/capN)])
    : all;
  const n=state.view.length;if(!n)return;
  wvCW=clamp(W*.1,70,150);
  wvGapZ=clamp(W*.42,320,640);
  state.cards=state.view.map((p,i)=>{
    const fig=makeCard(p,i);fig.classList.add('wave');
    fig.style.width=wvCW+'px';
    fig.style.height=(wvCW/dispRatio(p.ratio,.72,1.4))+'px';
    fig.dataset.col=i%wvCols;
    fig.dataset.tr=(i/wvCols)|0;
    box.appendChild(fig);return fig;
  });
  if(entrance)staggerIn(state.cards);
  if(!stopWvLoop)stopWvLoop=makeLoop(t=>waveFrame(t));
}
function waveFrame(t){
  const wv=state.wv,n=state.cards.length;if(!n)return;
  const k=clamp((t-wvLastT)/16.667||1,.2,3);wvLastT=t;
  if(state.lb.open)return;
  wvT+=k*speedMul()/60; /* 波动相位走累计时间：暂停时涟漪与前进同步冻结 */
  if(!wv.hold){
    wv.cam+=(3.4*speedMul()+wv.vel)*k;
    wv.vel*=Math.pow(.95,k);
    if(Math.abs(wv.vel)<.01)wv.vel=0;
  }
  const rows=Math.ceil(n/wvCols),D=rows*wvGapZ;
  const amp=Math.min(innerWidth,900)*.04;
  const tm=wvT;
  for(let i=0;i<n;i++){
    const el=state.cards[i];
    let z=(+el.dataset.tr)*wvGapZ-wv.cam;
    z=((z%D)+D)%D;
    if(z<60||z>1320){if(el.style.visibility!=='hidden')el.style.visibility='hidden';continue;}
    if(el.style.visibility==='hidden')el.style.visibility='';
    const c=+el.dataset.col;
    const x=(c-(wvCols-1)/2)*(innerWidth*.8/wvCols);
    const y=Math.sin(z*.004+c*.8+tm)*(amp*.72);
    el.style.transform=`translate(-50%,-50%) translate3d(${x.toFixed(1)}px,${(-z).toFixed(1)}px,${y.toFixed(1)}px) rotateX(-62deg)`;
    el.style.opacity=clamp(Math.min((z-60)/300,(1320-z)/240),0,1).toFixed(3);
    el.style.zIndex=Math.round(3000-z);
  }
}
registerLayout({
  id:'wave',name:'波浪海',ownTap:true,
  svg:'<path d="M3 15c2.5-3 5-3 7.5 0s5 3 7.5 0 3-2.5 3-2.5" opacity=".8"/><path d="M3 19c2.5-3 5-3 7.5 0s5 3 7.5 0" opacity=".5"/><rect x="9" y="3" width="6" height="7" rx="1"/>',
  css:`
body[data-layout=wave]{overflow:hidden}
body[data-layout=wave] #stage,body[data-layout=wave] #hero{display:none}
body[data-layout=wave] #tempo{display:flex}
#waveWrap{
  position:fixed;left:0;right:0;top:0;bottom:0;display:none;
  perspective:820px;perspective-origin:50% 24%;touch-action:none;cursor:grab;overflow:hidden;
}
body[data-layout=wave] #waveWrap{display:block}
#wave{position:absolute;left:50%;top:61%;transform-style:preserve-3d;transform:rotateX(62deg)}
.card.wave{position:absolute;left:0;top:0;will-change:transform;transition:none;cursor:pointer}
`,
  container:`<div id="waveWrap"><div id="wave"></div></div>`,
  init(){
    const wvEl=$('#waveWrap'),wv=state.wv;let wpy=null,wacc=0;
    wvEl.addEventListener('pointerdown',e=>{
      wvEl.setPointerCapture(e.pointerId);wpy=e.clientY;wacc=0;wv.hold=true;
    });
    wvEl.addEventListener('pointermove',e=>{
      if(wpy===null)return;
      const dy=e.clientY-wpy;wpy=e.clientY;wacc+=Math.abs(dy);
      wv.vel=clamp(wv.vel-dy*.09,-10,20);
    });
    const wvUp=e=>{
      if(wpy===null)return;
      const wasTap=wacc<6;
      wpy=null;wv.hold=false;
      if(wasTap){const card=tapNear(e,'.card.wave');if(card)openLightbox(card,+card.dataset.i);}
    };
    wvEl.addEventListener('pointerup',wvUp);wvEl.addEventListener('pointercancel',wvUp);
    wvEl.addEventListener('wheel',e=>{e.preventDefault();wv.vel=clamp(wv.vel-e.deltaY*.03,-10,20);},{passive:false});
  },
  build:buildWave,
  teardown(){if(stopWvLoop){stopWvLoop();stopWvLoop=null;}},
});
