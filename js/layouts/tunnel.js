'use strict';
/* 时光隧道：照片排在纵深网格上向前穿行；按住冻结便于点按，滚轮/拖拽控速 */
let stopTnLoop=null,tnGap=600,tnG=8;
function buildTunnel(entrance=true){
  const box=$('#tunnel');box.innerHTML='';
  const W=innerWidth,H=innerHeight;
  const capN=W<700?16:36;
  const all=Ann.orderedView('tunnel',state.photos);
  state.view=all.length>capN
    ? Array.from({length:capN},(_,i)=>all[Math.floor(i*all.length/capN)])
    : all;
  const n=state.view.length;if(!n)return;
  const cw=clamp(W*.16,90,170);
  const cols=clamp(Math.round(W/300),3,6);
  tnG=cols*2;
  tnGap=clamp(W*.6,450,900);
  const sx=W*.86/cols, sy=H*.34;
  state.cards=state.view.map((p,i)=>{
    const fig=makeCard(p,i);fig.classList.add('tunnel');
    fig.style.width=cw+'px';
    fig.style.height=(cw/dispRatio(p.ratio,.72,1.4))+'px';
    const gi=i%tnG,col=gi%cols,row=(gi/cols)|0;
    fig.dataset.gx=((col-(cols-1)/2)*sx).toFixed(0);
    fig.dataset.gy=((row-.5)*sy).toFixed(0);
    fig.dataset.p=((i/tnG)|0);
    box.appendChild(fig);return fig;
  });
  if(entrance)staggerIn(state.cards);
  if(!stopTnLoop)stopTnLoop=makeLoop(t=>tunnelFrame(t));
}
function tunnelFrame(t){
  const tn=state.tn,n=state.cards.length;if(!n)return;
  if(state.lb.open)return;
  const k=clamp(1,.2,3);
  if(!tn.hold){ /* 按住时冻结穿行：保证点按命中 */
    tn.cam+=(1.7*speedMul()+tn.vel)*k;
    tn.vel*=Math.pow(.94,k);
    if(Math.abs(tn.vel)<.01)tn.vel=0;
  }
  const T=Math.ceil(n/tnG)*tnGap;
  for(let i=0;i<n;i++){
    const el=state.cards[i];
    let z=(+el.dataset.p)*tnGap-tn.cam;
    z=((z%T)+T)%T; /* 循环回收 */
    if(z<70||z>1650){if(el.style.visibility!=='hidden')el.style.visibility='hidden';continue;}
    if(el.style.visibility==='hidden')el.style.visibility='';
    /* CSS 正 z 朝向观察者：远处平面用负 z，飞近时趋近 0（放大）后回收 */
    el.style.transform=`translate(-50%,-50%) translate3d(${el.dataset.gx}px,${el.dataset.gy}px,${(-z).toFixed(1)}px)`;
    el.style.opacity=clamp(Math.min((z-70)/140,(1650-z)/260),0,1).toFixed(3);
    el.style.zIndex=Math.round(2000-z);
  }
}
registerLayout({
  id:'tunnel',name:'时光隧道',ownTap:true,
  svg:'<rect x="9.5" y="7" width="5" height="10" rx="1"/><rect x="6" y="4.5" width="12" height="15" rx="1.5" opacity=".55"/><rect x="2.5" y="2" width="19" height="20" rx="2" opacity=".3"/>',
  css:`
body[data-layout=tunnel]{overflow:hidden}
body[data-layout=tunnel] #stage,body[data-layout=tunnel] #hero{display:none}
body[data-layout=tunnel] #tempo{display:flex}
#tunnelWrap{
  position:fixed;left:0;right:0;top:0;bottom:0;display:none;
  perspective:1300px;perspective-origin:50% 50%;touch-action:none;cursor:grab;
}
body[data-layout=tunnel] #tunnelWrap{display:block}
#tunnel{position:absolute;inset:0;transform-style:preserve-3d}
.card.tunnel{left:50%;top:50%;will-change:transform,opacity;transition:none}
`,
  container:`<div id="tunnelWrap"><div id="tunnel"></div></div>`,
  init(){
    const tnEl=$('#tunnelWrap'),tn=state.tn;let tpy=null,tnacc=0;
    tnEl.addEventListener('pointerdown',e=>{
      tnEl.setPointerCapture(e.pointerId);tpy=e.clientY;tnacc=0;tn.hold=true;
    });
    tnEl.addEventListener('pointermove',e=>{
      if(tpy===null)return;
      const dy=e.clientY-tpy;tpy=e.clientY;tnacc+=Math.abs(dy);
      tn.vel=clamp(tn.vel+dy*.16,-6,26);
    });
    const tnUp=e=>{
      if(tpy===null)return;
      const wasTap=tnacc<6;
      tpy=null;tn.hold=false;
      if(wasTap){
        const card=tapNear(e,'.card.tunnel'); /* 卡片持续飞行，宽容命中 */
        if(card)openLightbox(card,+card.dataset.i);
      }
    };
    tnEl.addEventListener('pointerup',tnUp);tnEl.addEventListener('pointercancel',tnUp);
    tnEl.addEventListener('wheel',e=>{e.preventDefault();tn.vel=clamp(tn.vel+e.deltaY*.02,-6,26);},{passive:false});
  },
  build:buildTunnel,
  teardown(){if(stopTnLoop){stopTnLoop();stopTnLoop=null;}},
});
