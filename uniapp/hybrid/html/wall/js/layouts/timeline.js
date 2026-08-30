'use strict';
/* 时光轴：中轴交替 + 焦点放大 + 节奏自动巡游 */
let stopTlLoop=null,tlS=300,tlCW=180,tlLastT=0;
function buildTimeline(entrance=true){
  const strip=$('#tlStrip');strip.innerHTML='';
  const W=innerWidth,H=innerHeight;
  state.view=Ann.orderedView('timeline',state.photos); /* 按标注顺序展示（不动 photos 原数组） */
  const n=state.view.length;if(!n)return;
  tlCW=clamp(W*.2,110,220);
  tlS=clamp(W*.34,230,430);
  const half=H*.5;
  state.cards=state.view.map((p,i)=>{
    const fig=makeCard(p,i);fig.classList.add('tl');
    const h=Math.min(tlCW/dispRatio(p.ratio,.7,1.5),H*.32); /* 限高：上下净空避开顶栏与工具栏 */
    fig.style.width=tlCW+'px';fig.style.height=h+'px';
    fig.style.setProperty('--x',(i*tlS)+'px');
    /* 上/下交替：绝对像素定位（translate 的百分比是相对卡片自身，不能用） */
    fig.style.setProperty('--y',(i%2? Math.round(half+42) : Math.round(half-h-42))+'px');
    fig.style.transform='';
    fig.classList.add(i%2?'down':'up');
    fig.style.left='0px';fig.style.top='0px';
    /* 节点与连接线 */
    const node=document.createElement('i');node.className='node';
    node.style.top=(i%2? '-52px':'calc(100% + 42px)');
    fig.appendChild(node);
    const stem=document.createElement('i');stem.className='stem';
    stem.style.height='42px';
    stem.style.top=(i%2? '-42px':'calc(100% + 0px)');
    fig.appendChild(stem);
    /* 时间节点标签：自定义时间 > 文件名日期，常显备注摘要 */
    const time=document.createElement('i');time.className='tl-time';
    time.innerHTML=Ann.tlChip(p);
    time.classList.toggle('none',!time.innerHTML);
    fig.appendChild(time);
    strip.appendChild(fig);return fig;
  });
  const tl=state.tl;
  tl.idx=clamp(tl.idx,0,n-1);
  tlApply(false);
  if(entrance)staggerIn(state.cards);
  if(!stopTlLoop)stopTlLoop=makeLoop(t=>tlFrame(t));
}
function tlApply(smooth=true){
  const tl=state.tl,strip=$('#tlStrip');
  strip.classList.toggle('drag',!smooth);
  const x=innerWidth/2-tlCW/2-tl.idx*tlS;
  strip.style.transform=`translateX(${x}px)`;
  state.cards.forEach((c,i)=>c.classList.toggle('on',i===tl.idx));
}
function tlFrame(t){
  const tl=state.tl;if(!state.cards.length)return;
  const k=clamp((t-tlLastT)/16.667||1,.2,3);tlLastT=t; /* 帧率无关 */
  if(state.lb.open)return;
  const tp=tempoCfg();
  if(tl.drag)return;
  tl.holdT+=16.7*k;
  if(!RM&&isFinite(tp.hold)&&tl.holdT>tp.hold+800){
    tl.holdT=0;
    tl.idx=(tl.idx+1)%state.cards.length;
    tlApply(true);
  }
}
registerLayout({
  id:'timeline',name:'时光轴',ownTap:true,
  svg:'<path d="M3 12h18"/><circle cx="7" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="17" cy="12" r="1.6" fill="currentColor" stroke="none"/><path d="M7 12V7M12 12v5M17 12V8" opacity=".6"/>',
  css:`
body[data-layout=timeline]{overflow:hidden}
body[data-layout=timeline] #stage,body[data-layout=timeline] #hero{display:none}
body[data-layout=timeline] #tempo{display:flex}
#tlWrap{position:fixed;left:0;right:0;top:0;bottom:0;display:none;overflow:hidden;touch-action:pan-y;cursor:grab}
body[data-layout=timeline] #tlWrap{display:block}
#tlLine{
  position:absolute;left:0;right:0;top:50%;height:1px;pointer-events:none;
  background:linear-gradient(90deg,transparent,color-mix(in srgb,var(--text) 28%,transparent) 12%,color-mix(in srgb,var(--text) 28%,transparent) 88%,transparent);
}
#tlLine::after{ /* 中轴标记 */
  content:'';position:absolute;left:50%;top:-5px;width:2px;height:11px;background:var(--accent);
  transform:translateX(-50%);box-shadow:0 0 10px var(--accent);
}
#tlStrip{position:absolute;left:0;right:0;top:0;bottom:0;will-change:transform;
  transition:transform .6s cubic-bezier(.22,.9,.3,1)}
#tlStrip.drag{transition:none}
.card.tl{cursor:pointer;transition:transform .5s cubic-bezier(.16,1,.3,1),opacity .4s;transform-origin:50% 100%}
.card.tl .node{
  position:absolute;left:50%;width:10px;height:10px;border-radius:50%;background:var(--accent);
  transform:translateX(-50%);box-shadow:0 0 0 3px color-mix(in srgb,var(--accent) 22%,transparent);
}
.card.tl .stem{position:absolute;left:50%;width:1px;background:color-mix(in srgb,var(--text) 30%,transparent);transform:translateX(-50%)}
.card.tl .tl-time{
  position:absolute;left:50%;transform:translateX(-50%);z-index:4;pointer-events:none;
  display:flex;flex-direction:column;align-items:center;gap:2px;max-width:150px;
  padding:4px 9px;border-radius:9px;font-style:normal;text-align:center;
  background:color-mix(in srgb,var(--dock-bg) 78%,transparent);
  border:1px solid var(--dock-border);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
.card.tl .tl-time.none{display:none}
.card.tl.up .tl-time{top:calc(100% + 8px)}
.card.tl.down .tl-time{bottom:calc(100% + 8px)}
.card.tl .tl-time b{font-size:10.5px;font-weight:600;letter-spacing:.08em;color:var(--accent);font-variant-numeric:tabular-nums;white-space:nowrap}
.card.tl .tl-time span{font-size:10px;line-height:1.4;opacity:.75;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;word-break:break-all}
.card.tl.up{transform:translate(var(--x),var(--y)) scale(.86);opacity:.5}
.card.tl.down{transform:translate(var(--x),var(--y)) scale(.86);opacity:.5}
.card.tl.on{transform:translate(var(--x),var(--y)) scale(1.06);opacity:1;z-index:5;
  filter:drop-shadow(0 14px 30px rgba(0,0,0,.4))}
`,
  container:`<div id="tlWrap"><div id="tlLine"></div><div id="tlStrip"></div></div>`,
  init(){
    const tlEl=$('#tlWrap'),tl=state.tl;let tpx=null,tacc=0,startX=0,startIdx=0,dragged=false;
    tlEl.addEventListener('pointerdown',e=>{
      tlEl.setPointerCapture(e.pointerId);tpx=e.clientX;startX=e.clientX;tacc=0;dragged=false;
      startIdx=tl.idx;tl.drag=true;
    });
    tlEl.addEventListener('pointermove',e=>{
      if(!tl.drag||tpx===null)return;
      const dx=e.clientX-tpx;tpx=e.clientX;tacc+=Math.abs(dx);
      if(Math.abs(e.clientX-startX)>6)dragged=true;
      tl.idx=clamp(startIdx-Math.round((e.clientX-startX)/tlS),0,state.cards.length-1);
      tlApply(false);
    });
    const tUp=e=>{
      if(!tl.drag)return;
      tl.drag=false;tl.holdT=0;
      tlApply(true);
      if(!dragged){const card=tapHit(e,'.card.tl');if(card)openLightbox(card,+card.dataset.i);}
    };
    tlEl.addEventListener('pointerup',tUp);tlEl.addEventListener('pointercancel',tUp);
  },
  build:buildTimeline,
  teardown(){if(stopTlLoop){stopTlLoop();stopTlLoop=null;}},
});
