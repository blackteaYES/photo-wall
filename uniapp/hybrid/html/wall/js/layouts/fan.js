'use strict';
/* 折扇：绕底部锚点展开 + 整体拖拽摆动回弹 */
function buildFan(entrance=true){
  const box=$('#fan');box.innerHTML='';
  const W=innerWidth,H=innerHeight;
  const capN=W<700?12:22;
  const all=Ann.orderedView('fan',state.photos);
  state.view=all.length>capN
    ? Array.from({length:capN},(_,i)=>all[Math.floor(i*all.length/capN)])
    : all;
  const n=state.view.length;if(!n)return;
  const cw=clamp(W*(W<700?.3:.18),100,225);
  const total=Math.min(132,n*8.5);
  state.cards=state.view.map((p,i)=>{
    const fig=makeCard(p,i);fig.classList.add('fan');
    const h=cw/dispRatio(p.ratio,.72,1.4);
    fig.style.width=cw+'px';fig.style.height=h+'px';
    fig.style.setProperty('--w',cw+'px');
    fig.style.setProperty('--i',i); /* 轻摇动画的错峰相位 */
    const a=-total/2+(n>1?i*(total/(n-1)):0);
    fig.style.setProperty('--a',(entrance?0:a).toFixed(2)+'deg');
    fig.dataset.a=a.toFixed(2);
    fig.style.zIndex=200-Math.round(Math.abs(a)*2);
    if(entrance)fig.style.transitionDelay=(i*42)+'ms';
    box.appendChild(fig);return fig;
  });
  box.style.transform='rotate(0deg)';
  if(entrance){
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      state.cards.forEach(fig=>fig.style.setProperty('--a',fig.dataset.a+'deg'));
      setTimeout(()=>state.cards.forEach(fig=>fig.style.transitionDelay=''),120+n*42);
    }));
  }
}
registerLayout({
  id:'fan',name:'折扇',ownTap:true,
  svg:'<path d="M4 18c1-8 5-13 8-13s7 5 8 13"/><path d="M12 5v13" opacity=".4"/><path d="M12 5L5 18M12 5l7 13" opacity=".55"/>',
  css:`
body[data-layout=fan]{overflow:hidden}
body[data-layout=fan] #stage,body[data-layout=fan] #hero{display:none}
#fanWrap{position:fixed;left:0;right:0;top:0;bottom:0;display:none;touch-action:none;overflow:hidden}
body[data-layout=fan] #fanWrap{display:block}
#fan{position:absolute;inset:0;transform-origin:50% 74%}
.card.fan{
  left:50%;bottom:32%;margin-left:calc(var(--w) / -2);
  transform-origin:50% 128%;
  transform:translateY(0) rotate(var(--a,0deg));
  transition:transform .8s cubic-bezier(.2,1.15,.3,1),translate .35s ease;
  /* 手持扇轻摇：rotate 独立属性与 transform 复合，错峰相位 */
  rotate:var(--sway,0deg);
  animation:fanSway 4.6s ease-in-out infinite alternate;
  animation-delay:calc(var(--i,0)*-.42s);
}
@keyframes fanSway{from{rotate:-1.3deg}to{rotate:1.3deg}}
.card.fan:hover{translate:0 -10px;z-index:999 !important}
.card.fan:hover .inner{transform:scale(1.04);box-shadow:0 18px 34px rgba(0,0,0,.35)}
.card.fan:hover{z-index:999 !important}
`,
  container:`<div id="fanWrap"><div id="fan"></div></div>`,
  init(){
    const fanEl=$('#fanWrap');let fpx=null,facc=0,fx0=0;
    fanEl.addEventListener('pointerdown',e=>{
      fanEl.setPointerCapture(e.pointerId);fpx=e.clientX;facc=0;fx0=0;
      $('#fan').style.transition='none';
    });
    fanEl.addEventListener('pointermove',e=>{
      if(fpx===null)return;
      const dx=e.clientX-fpx;fpx=e.clientX;facc+=Math.abs(dx);
      fx0=clamp(fx0+dx*.08,-14,14);
      $('#fan').style.transform=`rotate(${fx0.toFixed(1)}deg)`;
    });
    const fUp=e=>{
      if(fpx===null)return;
      const wasTap=facc<6;
      fpx=null;
      const fan=$('#fan');
      fan.style.transition='transform .6s cubic-bezier(.2,1.4,.3,1)';
      fan.style.transform='rotate(0deg)';
      if(wasTap){const card=tapHit(e,'.card.fan');if(card)openLightbox(card,+card.dataset.i);}
    };
    fanEl.addEventListener('pointerup',fUp);fanEl.addEventListener('pointercancel',fUp);
  },
  build:buildFan,
});
