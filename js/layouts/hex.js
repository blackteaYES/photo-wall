'use strict';
/* 蜂巢：六边形镶嵌 + 内描边（滚动型，复用 #wall 舞台） */
function buildHex(entrance=true){
  const wall=$('#wall');wall.innerHTML='';
  const W=wall.clientWidth;if(W<10)return;
  const gap=W<700?6:10;
  const targetW=W<700?110:158;
  const cols=Math.max(2,Math.floor((W+gap)/(targetW+gap)));
  const w=(W-gap*(cols-1))/cols, h=w;
  state.view=Ann.orderedView('hex',state.photos);state.cards=[];
  let i=0,row=0;
  while(i<state.view.length){
    const cap=row%2?Math.max(1,cols-1):cols; /* 奇数行错位半格，少放一张保持不出界 */
    let x=row%2?(w+gap)/2:0;
    for(let c=0;c<cap&&i<state.view.length;c++,i++){
      const p=state.view[i];
      const fig=makeCard(p,i);fig.classList.add('hex');
      fig.style.width=w+'px';fig.style.height=h+'px';
      fig.style.setProperty('--x',x+'px');
      fig.style.setProperty('--y',(row*(h*.76+gap))+'px');
      wall.appendChild(fig);state.cards.push(fig);
      x+=w+gap;
    }
    row++;
  }
  wall.style.height=Math.max(0,(row-1)*(h*.76+gap)+h+6)+'px';
  if(entrance)staggerIn(state.cards);
}
registerLayout({
  id:'hex',name:'蜂巢',
  svg:'<path d="M12 3l7 4.5v9L12 21l-7-4.5v-9z"/><path d="M12 3v18" opacity=".45"/>',
  css:`
.card.hex{clip-path:polygon(25% 0,75% 0,100% 50%,75% 100%,25% 100%,0 50%)}
.card.hex .inner{border:none !important;box-shadow:none !important} /* 皮肤边框会破坏六边形裁形 */
.card.hex .ph::before{ /* 蜂巢内描边 */
  content:'';position:absolute;inset:0;z-index:1;pointer-events:none;
  clip-path:polygon(25% 0,75% 0,100% 50%,75% 100%,25% 100%,0 50%);
  background:color-mix(in srgb,var(--accent) 30%,transparent);
  -webkit-mask:linear-gradient(#000,#000) content-box,linear-gradient(#000,#000);
  -webkit-mask-composite:xor;mask-composite:exclude;padding:1.5px;
}
body:not(.lh-none) .card.hex:hover .ph img.pic{transform:scale(1.12)}
.card.hex:hover{z-index:5}
`,
  build:buildHex,
});
