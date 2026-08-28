'use strict';
/* ================= 灯箱 ================= */
const lbEl=()=>$('#lightbox'),lbWrap=()=>$('.lb-wrap'),lbPh=()=>$('.lb-ph'),lbCap=()=>$('.lb-cap'),lbStrip=()=>$('#lbStrip');
function lbContent(p){
  const ph=lbPh();ph.innerHTML='';
  if(p.kind==='img'){
    const fill=document.createElement('div');fill.className='fill';
    fill.style.backgroundImage=`url("${p.thumb||p.src}")`;
    const im=new Image();im.className='pic';im.src=p.disp||p.src;im.draggable=false;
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
function buildStrip(){
  const strip=lbStrip();strip.innerHTML='';
  strip.classList.toggle('hide',state.view.length>40);
  state.view.forEach((p,i)=>{
    const b=document.createElement('button');b.className='lb-thumb';
    b.title=p.title||`第 ${i+1} 张`;
    if(p.kind==='img')b.style.backgroundImage=`url("${p.thumb||p.src}")`;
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
  state.lb.idx=i;state.lb.open=true;
  document.body.classList.add('lb-open');
  buildStrip();markStrip();
  const r=fig.querySelector('.ph').getBoundingClientRect();
  lbContent(p);
  const w=lbWrap();
  w.style.transition='none';
  w.style.left=r.left+'px';w.style.top=r.top+'px';
  w.style.width=r.width+'px';w.style.height=r.height+'px';
  w.style.borderRadius='12px';
  lbEl().classList.add('open');lbEl().getBoundingClientRect();
  lbEl().classList.add('on');
  const t=lbRect(p);
  w.style.transition='left .7s cubic-bezier(.16,1,.3,1),top .7s cubic-bezier(.16,1,.3,1),width .7s cubic-bezier(.16,1,.3,1),height .7s cubic-bezier(.16,1,.3,1)';
  w.style.left=t.left+'px';w.style.top=t.top+'px';
  w.style.width=t.width+'px';w.style.height=t.height+'px';
  w.style.borderRadius='14px';
  lbCap().innerHTML=`<b>${p.title||''}</b>${p.date?`<i>${p.date}</i>`:''}<span class="idx">${String(i+1).padStart(2,'0')} — ${String(state.view.length).padStart(2,'0')}</span>`;
}
function closeLightbox(){
  if(!state.lb.open)return;
  const fig=state.cards[state.lb.idx];
  const vis=fig&&fig.style.opacity!==''?parseFloat(fig.style.opacity):1;
  const r=fig&&vis>.35?fig.querySelector('.ph').getBoundingClientRect():null;
  state.lb.open=false;
  document.body.classList.remove('lb-open');
  const w=lbWrap();
  if(r&&r.width>4){
    w.style.transition='left .55s cubic-bezier(.4,0,.2,1),top .55s cubic-bezier(.4,0,.2,1),width .55s cubic-bezier(.4,0,.2,1),height .55s cubic-bezier(.4,0,.2,1)';
    w.style.left=r.left+'px';w.style.top=r.top+'px';
    w.style.width=r.width+'px';w.style.height=r.height+'px';
    w.style.borderRadius='12px';
    setTimeout(()=>lbEl().classList.remove('open','on'),560);
  }else{
    lbEl().classList.remove('on');
    setTimeout(()=>lbEl().classList.remove('open'),380);
  }
}
function navTo(newIdx,dir){
  if(!state.lb.open)return;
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
    lbCap().innerHTML=`<b>${p.title||''}</b>${p.date?`<i>${p.date}</i>`:''}<span class="idx">${String(state.lb.idx+1).padStart(2,'0')} — ${String(n).padStart(2,'0')}</span>`;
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
