'use strict';
/* 画廊：等高行 justified 排版（滚动型，复用 #wall 舞台） */
function buildGallery(entrance=true){
  const wall=$('#wall');wall.innerHTML='';
  const W=wall.clientWidth;if(W<10)return;
  const gap=W<700?8:12;
  const baseH=W<700?280:W<1100?360:420;
  const feature=state.photos.length>2&&W>=700;
  state.view=Ann.orderedView('gallery',state.photos);state.cards=[];
  const R=p=>dispRatio(p.ratio,.62,2.0);
  let i=0,y=0,row=0;
  while(i<state.view.length){
    const targetH=(feature&&row===0)?baseH*1.22:baseH;
    const idxs=[];let sumR=0,j=i;
    while(j<state.view.length){
      idxs.push(j);sumR+=R(state.view[j]);j++;
      const h=(W-gap*(idxs.length-1))/sumR;
      if(h<=targetH)break;
    }
    const isLast=j>=state.view.length;
    let rowH=(W-gap*(idxs.length-1))/sumR;
    if(isLast&&rowH>targetH)rowH=targetH;
    let x=0;
    for(const k of idxs){
      const p=state.view[k];
      const w=rowH*R(p);
      const fig=makeCard(p,k);
      fig.style.width=w+'px';fig.style.height=rowH+'px';
      fig.style.setProperty('--x',x+'px');fig.style.setProperty('--y',y+'px');
      wall.appendChild(fig);state.cards.push(fig);
      x+=w+gap;
    }
    y+=rowH+gap;i=j;row++;
  }
  wall.style.height=Math.max(0,y-gap+4)+'px';
  if(entrance)staggerIn(state.cards);
}
registerLayout({
  id:'gallery',name:'画廊',
  svg:'<rect x="3" y="4" width="11" height="8" rx="1"/><rect x="16" y="4" width="5" height="16" rx="1"/><rect x="3" y="14" width="11" height="6" rx="1"/>',
  build:buildGallery,
});
