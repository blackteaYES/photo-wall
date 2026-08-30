'use strict';
/* ================= 卡片工厂与布局调度 ================= */
function tapHit(e,sel){
  const el=document.elementFromPoint(e.clientX,e.clientY);
  return el&&el.closest?el.closest(sel):null;
}
/* 宽容点按：运动布局中卡片会漂移，命中失败时取半径 r 内最近的可见卡片 */
function tapNear(e,sel,r=130){
  const hit=tapHit(e,sel);
  if(hit)return hit;
  let best=null,bd=r*r;
  for(const c of document.querySelectorAll(sel)){
    if(c.style.visibility==='hidden')continue;
    const g=c.getBoundingClientRect();
    if(g.width<40)continue;
    const dx=e.clientX-(g.x+g.width/2),dy=e.clientY-(g.y+g.height/2);
    const d=dx*dx+dy*dy;
    if(d<bd){bd=d;best=c;}
  }
  return best;
}
/* ================= 卡片工厂 ================= */
function makeCard(p,i){
  const fig=document.createElement('figure');
  fig.className='card';fig.dataset.i=i;
  const inner=document.createElement('div');inner.className='inner';
  const ph=document.createElement('div');ph.className='ph';
  if(p.kind==='img'){
    const fill=document.createElement('div');fill.className='fill';
    fill.style.backgroundImage=`url("${p.thumb||p.src}")`;
    if(TOUCH_PRIMARY){
      /* 触屏设备：照片绘进 <canvas>——UC/QQ/夸克系内核对 <img>/背景图的自有
         长按菜单（标记广告/另存为）不响应事件阻止，canvas 无地址无语义，
         任何浏览器的长按菜单都无从识别；object-fit:contain 由 CSS 等效呈现 */
      const cv=document.createElement('canvas');cv.className='pic';
      ph.append(fill,cv);
      const im=new Image();
      im.onload=()=>{
        const s=Math.min(1,800/Math.max(im.naturalWidth,im.naturalHeight));
        cv.width=Math.max(1,Math.round(im.naturalWidth*s));
        cv.height=Math.max(1,Math.round(im.naturalHeight*s));
        cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);
      };
      im.src=p.disp||p.src;
    }else{
      const im=new Image();im.className='pic';im.src=p.disp||p.src;im.alt=p.title||'';im.draggable=false;
      im.loading='lazy';im.decoding='async';
      ph.append(fill,im);
    }
  }else{
    ph.style.background=`linear-gradient(135deg,${p.g1},${p.g2})`;
    ph.innerHTML=`<span class="emoji">${p.emoji||''}</span>`;
  }
  const cap=document.createElement('figcaption');cap.className='cap';
  cap.innerHTML=`<b>${p.title||''}</b>${p.date?`<i>${p.date}</i>`:''}`;
  inner.append(ph,cap);fig.appendChild(inner);
  /* ownTap 布局自行处理点按（见 js/layouts/registry.js）；长按拾起松手后的误触点击被吞掉 */
  fig.addEventListener('click',()=>{
    if(Ann.pickGrace())return;
    const spec=Layouts[state.layout];
    if(!spec||!spec.ownTap)openLightbox(fig,i);
  });
  return fig;
}
/* 展示比例：照片始终完整(contain)，超范围仅影响卡片形状，其余由微型缩略图铺底补齐 */
const dispRatio=(r,lo,hi)=>clamp(r||1,lo,hi);

/* ================= 入场 / 布局切换 ================= */
function staggerIn(cards){
  cards.forEach((el,i)=>{
    el.classList.add('pre');
    setTimeout(()=>el.classList.remove('pre'),80+i*(RM?0:70));
  });
}
function fadeOutCards(cb){
  const cards=state.cards;
  cards.forEach((el,i)=>setTimeout(()=>el.classList.add('pre'),i*13));
  setTimeout(cb,RM?60:cards.length*13+300);
}
function rebuild(entrance=true){
  Layouts[state.layout].build(entrance);
  Ann.afterBuild();
}
let prevLayout='gallery';
function setLayout(next){
  if(next===state.layout)return;
  const cur=state.cards.length?state.cards:[...document.querySelectorAll('.card')];
  const doSwitch=()=>{
    Layouts[state.layout].teardown&&Layouts[state.layout].teardown();
    prevLayout=state.layout;
    state.layout=next;
    const sp=Layouts[next];
    document.body.dataset.layout=next;
    /* 布局声明式悬停开关（noHover/noCap → body 类，见 css/layouts.css） */
    document.body.classList.toggle('lh-none',!!sp.noHover);
    document.body.classList.toggle('lh-nocap',!!sp.noCap);
    scrollTo(0,0);
    sp.build(true);
    Ann.afterBuild();
    $$('#layoutPop .lp-btn').forEach(b=>b.classList.toggle('on',b.dataset.l===next));
    renderTempo(); /* 布局切换后刷新节奏面板：连续型布局的滑杆语义与取值不同 */
  };
  if(cur.length)fadeOutCards(doSwitch);else doSwitch();
}
