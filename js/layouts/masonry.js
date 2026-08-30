'use strict';
/* 瀑布流：多列砖石（滚动型，复用 #wall 舞台） */
function buildMasonry(entrance=true){
  const wall=$('#wall');wall.innerHTML='';
  const W=wall.clientWidth;if(W<10)return;
  const gap=14,pad=4;
  const target=W<560?150:238;
  const cols=clamp(Math.round(W/target),2,7);
  const cw=(W-gap*(cols-1))/cols;
  const hs=new Array(cols).fill(pad);
  state.view=Ann.orderedView('masonry',state.photos);state.cards=[];
  state.view.forEach((p,i)=>{
    const fig=makeCard(p,i);
    const h=cw/dispRatio(p.ratio,.6,2.0);
    wall.appendChild(fig);
    const c=hs.indexOf(Math.min(...hs));
    fig.style.width=cw+'px';fig.style.height=h+'px';
    fig.style.setProperty('--x',(c*(cw+gap))+'px');
    fig.style.setProperty('--y',hs[c]+'px');
    hs[c]+=h+gap;
    state.cards.push(fig);
  });
  wall.style.height=Math.max(...hs)+pad+'px';
  if(entrance)staggerIn(state.cards);
}
registerLayout({
  id:'masonry',name:'瀑布流',
  svg:'<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
  build:buildMasonry,
});
