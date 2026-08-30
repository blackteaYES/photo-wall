'use strict';
/* ================= 灯箱 ================= */
const lbEl=()=>$('#lightbox'),lbWrap=()=>$('.lb-wrap'),lbPh=()=>$('.lb-ph'),lbCap=()=>$('.lb-cap'),lbStrip=()=>$('#lbStrip');
function lbContent(p){
  const ph=lbPh();ph.innerHTML='';
  if(p.kind==='img'){
    const fill=document.createElement('div');fill.className='fill';
    fill.style.backgroundImage=`url("${p.thumb||p.src}")`;
    const im=new Image();im.className='pic';im.src=p.disp||p.src;im.draggable=false;im.decoding='async';
    im.decode&&im.decode().catch(()=>{}); /* 提前排异步解码：首绘不再触发同步解码头 */
    ph.append(fill,im);
  }else{
    ph.style.background=`linear-gradient(135deg,${p.g1},${p.g2})`;
    ph.innerHTML=`<span class="emoji">${p.emoji||''}</span>`;
  }
}
function lbRect(p){
  const maxW=innerWidth*.9,maxH=innerHeight*.8;
  const ratio=clamp(p.ratio||1,.5,2.6);
  const tw=Math.min(maxW,maxH*ratio),th=tw/ratio;
  return{left:(innerWidth-tw)/2,top:(innerHeight-th)/2-30,width:tw,height:th};
}
/* 灯箱标题区（含备注行）；开图/切图/保存备注后共用 */
function lbCapRender(p,i){
  const note=Ann.noteOf(p);
  lbCap().innerHTML=`<b>${p.title||''}</b>${p.date?`<i>${p.date}</i>`:''}<span class="idx">${String(i+1).padStart(2,'0')} — ${String(state.view.length).padStart(2,'0')}</span>${note?`<span class="lb-note">${escHtml(note)}</span>`:''}`;
}
/* 起点矩形：卡片区域内取与灯箱同比例的最大内接矩形 →
   飞行全程等比缩放零变形；配合 transform 过渡走合成器，不触发布局重排 */
function lbFitRect(box,t){
  const rr=t.width/t.height;
  let w=box.width,h=box.height;
  if(w>0&&h>0){if(w/h>rr)w=h*rr;else h=w/rr;}
  return{left:box.left+(box.width-w)/2,top:box.top+(box.height-h)/2,width:w,height:h};
}
function buildStrip(){
  const strip=lbStrip();strip.innerHTML='';
  strip.classList.toggle('hide',state.view.length>40);
  state.view.forEach((p,i)=>{
    const b=document.createElement('button');b.className='lb-thumb';
    b.title=p.title||`第 ${i+1} 张`;
      if(p.kind==='img')b.style.backgroundImage=`url("${p.mid||p.disp||p.src}")`;
    else b.style.background=`linear-gradient(135deg,${p.g1},${p.g2})`;
    b.style.width=(50*clamp(p.ratio||1,.72,1.45)).toFixed(0)+'px';
    b.addEventListener('click',()=>{if(i!==state.lb.idx)navTo(i,i>state.lb.idx?1:-1);});
    strip.appendChild(b);
  });
}
function markStrip(){
  const i=state.lb.idx;
  $$('#lbStrip .lb-thumb').forEach((el,j)=>el.classList.toggle('on',j===i));
  const act=lbStrip().children[i];
  if(act)act.scrollIntoView({inline:'center',block:'nearest',behavior:RM?'auto':'smooth'});
}
function openLightbox(fig,i){
  const p=state.view[i];if(!p)return;
  if(state.lb.closing){ /* 收起动画未结束又打开：取消收起定时器，避免类名被误移除 */
    clearTimeout(state.lb.closeTimer);state.lb.closing=false;
  }
  state.lb.idx=i;state.lb.open=true;
  document.body.classList.add('lb-open');
  /* 缩略图条 .35s 后才淡入：延后构建，把 40 个节点的布局成本挪出动画起步帧 */
  clearTimeout(state.lb.stripTimer);
  state.lb.stripTimer=setTimeout(()=>{if(state.lb.open&&!state.lb.closing){buildStrip();markStrip();}},260);
  const box=fig.querySelector('.ph').getBoundingClientRect();
  lbContent(p);
  const w=lbWrap(),t=lbRect(p),s=lbFitRect(box,t);
  /* 定格在最终矩形，起点用 transform 表达（等比 scale + 平移） */
  w.style.transition='none';
  w.style.left=t.left+'px';w.style.top=t.top+'px';
  w.style.width=t.width+'px';w.style.height=t.height+'px';
  w.style.borderRadius='14px';
  w.style.transformOrigin='0 0';
  w.style.transform=`translate(${(s.left-t.left).toFixed(1)}px,${(s.top-t.top).toFixed(1)}px) scale(${(s.width/t.width).toFixed(4)})`;
  lbEl().classList.add('open');lbEl().getBoundingClientRect();
  lbEl().classList.add('on');
  w.getBoundingClientRect();
  w.style.transition='transform .7s cubic-bezier(.16,1,.3,1)';
  w.style.transform='translate(0,0) scale(1)';
  lbCapRender(p,i);
}
function closeLightbox(){
  if(!state.lb.open||state.lb.closing)return;
  const fig=state.cards[state.lb.idx];
  const vis=fig&&fig.style.opacity!==''?parseFloat(fig.style.opacity):1;
  const box=fig&&vis>.35?fig.querySelector('.ph').getBoundingClientRect():null;
  const w=lbWrap(),cur=w.getBoundingClientRect();
  /* 收起期间保持 lb.open：布局动画循环继续挂起，不与收起过渡抢主线程；
     lb-open（背景动画冻结）也要等到收起结束再移除——backdrop-filter 的底图
     若在收起途中恢复运动，会每帧全屏重算模糊，直接掉帧 */
  state.lb.closing=true;
  if(box&&box.width>4&&cur.width>4){
    const p=state.view[state.lb.idx];
    const s=lbFitRect(box,cur);
    w.style.transition='transform .55s cubic-bezier(.4,0,.2,1)';
    w.style.transform=`translate(${(s.left-cur.left).toFixed(1)}px,${(s.top-cur.top).toFixed(1)}px) scale(${(s.width/cur.width).toFixed(4)})`;
    state.lb.closeTimer=setTimeout(()=>{
      lbEl().classList.remove('open','on');
      document.body.classList.remove('lb-open');
      w.style.transition='none';w.style.transform='';
      state.lb.open=false;state.lb.closing=false;
    },560);
  }else{
    lbEl().classList.remove('on');
    state.lb.closeTimer=setTimeout(()=>{
      lbEl().classList.remove('open');
      document.body.classList.remove('lb-open');
      w.style.transform='';
      state.lb.open=false;state.lb.closing=false;
    },380);
  }
}
function navTo(newIdx,dir){
  if(!state.lb.open||state.lb.closing)return;
  const n=state.view.length;if(!n)return;
  const w=lbWrap();
  w.style.transition='transform .18s ease, opacity .18s ease';
  w.style.transform=`translateX(${-dir*54}px)`;w.style.opacity='0';
  setTimeout(()=>{
    state.lb.idx=((newIdx%n)+n)%n;
    const p=state.view[state.lb.idx];
    lbContent(p);
    lbPh().style.background=p.kind==='grad'?lbPh().style.background:'';
    const t=lbRect(p);
    w.style.transition='none';
    w.style.left=t.left+'px';w.style.top=t.top+'px';
    w.style.width=t.width+'px';w.style.height=t.height+'px';
    w.style.transform=`translateX(${dir*54}px)`;w.style.opacity='0';
    lbCapRender(p,state.lb.idx);
    markStrip();
    w.getBoundingClientRect();
    w.style.transition='transform .28s ease, opacity .28s ease';
    w.style.transform='translateX(0)';w.style.opacity='1';
  },190);
}
const navLightbox=dir=>navTo(state.lb.idx+dir,dir);
addEventListener('keydown',e=>{
  if($('#bgPicker').classList.contains('open')){
    if(e.key==='Escape')closeBgPicker();
    return;
  }
  if((state.layout==='cinema'||state.layout==='timeline')&&!state.lb.open){
    if(e.key==='Escape'){setLayout(prevLayout||'gallery');return;}
    if(e.key==='ArrowLeft'){
      if(state.layout==='cinema')Cinema.nav(-1);
      else{state.tl.idx=(state.tl.idx-1+state.cards.length)%state.cards.length;state.tl.holdT=0;tlApply(true);}
      return;
    }
    if(e.key==='ArrowRight'){
      if(state.layout==='cinema')Cinema.nav(1);
      else{state.tl.idx=(state.tl.idx+1)%state.cards.length;state.tl.holdT=0;tlApply(true);}
      return;
    }
  }
  if(!state.lb.open)return;
  if(e.key==='Escape')closeLightbox();
  else if(e.key==='ArrowLeft')navLightbox(-1);
  else if(e.key==='ArrowRight')navLightbox(1);
});
