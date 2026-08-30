'use strict';
/* ══════════════════════════════════════════════════════════
   新布局模板（复制本文件 → 改造 → 在 index.html 的
   <script src="js/layouts/registry.js"></script> 之后加一行
   <script src="js/layouts/你的布局.js"></script> 即完成接入）
   ══════════════════════════════════════════════════════════ */

/* 本布局的运行时私有变量（文件级闭包，不会与其他布局冲突） */
let stopLoop=null,mySize=100;

function buildMyLayout(entrance=true){
  const box=$('#myBox');box.innerHTML='';
  const W=innerWidth,H=innerHeight;
  const capN=W<700?12:24; /* 移动端减量惯例 */
  state.view=state.photos.length>capN
    ? Array.from({length:capN},(_,i)=>state.photos[Math.floor(i*state.photos.length/capN)])
    : state.photos;
  const n=state.view.length;if(!n)return;
  state.cards=state.view.map((p,i)=>{
    const fig=makeCard(p,i);fig.classList.add('mylayout');
    fig.style.width='150px';fig.style.height=(150/dispRatio(p.ratio,.72,1.4))+'px';
    box.appendChild(fig);return fig;
  });
  if(entrance)staggerIn(state.cards);
  if(!stopLoop)stopLoop=makeLoop(t=>myFrame(t));
}
function myFrame(t){
  const n=state.cards.length;if(!n)return;
  if(state.lb.open)return; /* 灯箱打开时冻结（惯例） */
  /* 每帧写 transform/opacity（不要写会触发重排的属性） */
}

registerLayout({
  id:'mylayout',            // 唯一 id（body[data-layout=id]）
  name:'我的布局',           // 菜单名
  svg:'<rect x="4" y="4" width="16" height="16" rx="2"/>', // 菜单图标（24x24 viewBox 内部元素）
  ownTap:true,              // 容器/卡片用了 setPointerCapture 时必须 true（点按自行处理）
  noHover:false,            // true = 关闭通用悬停（呼吸放大/细线/标题），3D 连续运动布局建议 true
  noCap:false,              // true = 仅关闭悬停标题
  css:`
body[data-layout=mylayout]{overflow:hidden}
body[data-layout=mylayout] #stage,body[data-layout=mylayout] #hero{display:none}
/* 若跟随节奏档，加上：body[data-layout=mylayout] #tempo{display:flex} */
#myWrap{position:fixed;left:0;right:0;top:0;bottom:0;display:none}
body[data-layout=mylayout] #myWrap{display:block}
#myBox{position:absolute;inset:0}
.card.mylayout{position:absolute;left:0;top:0;will-change:transform;transition:none}
`,
  container:`<div id="myWrap"><div id="myBox"></div></div>`,
  init(){
    /* 容器级交互绑定（注入后调用一次）。点按判定惯例：
       pointerdown 记 acc=0 → pointermove 累加 |dx| → pointerup 时 acc<6 视为点按：
         const card=tapHit(e,'.card.mylayout');      // 精确命中
         const card2=tapNear(e,'.card.mylayout');    // 卡片在运动时用宽容命中
         if(card)openLightbox(card,+card.dataset.i);
    */
  },
  build:buildMyLayout,
  teardown(){if(stopLoop){stopLoop();stopLoop=null;}}, /* 停掉动画循环，防泄漏 */
});
