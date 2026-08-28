'use strict';
/* ================= 启动 ================= */
FX.init();
PXM.init();
buildDock();
document.body.dataset.layout='gallery';
$$('#layoutPop .lp-btn').forEach(b=>b.classList.toggle('on',b.dataset.l==='gallery'));
/* 恢复上次的节奏与模糊设置 */
(()=>{
  let t='std',h=2600,b=16;
  try{
    t=localStorage.getItem('pwTempo')||'std';
    h=clamp(+localStorage.getItem('pwHold')||2600,800,8000);
    b=clamp(+localStorage.getItem('pwBlur')||16,0,50);
  }catch(e){}
  if(!['slow','std','fast','custom'].includes(t))t='std';
  state.holdMs=h;state.bgBlur=b;
  const r=document.documentElement.style;
  r.setProperty('--pb-blur',b+'px');
  r.setProperty('--pb-bri',(0.78-b*.006).toFixed(3));
  pendingBlur=b;
  setTempo(t,false);
})();
applyTheme('star',false);
const splashDelay=playSplash();
setTimeout(async()=>{
  const fromDir=await loadFromDir();
  if(fromDir.length)setPhotos(fromDir,false);
  else{
    setPhotos(PLACEHOLDERS,false);
    if(location.protocol==='file:')console.info('[照片墙] file:// 下无法自动读取 photos 目录，可点右上角导入或拖放照片');
  }
},splashDelay);
setTimeout(()=>document.body.classList.add('booted'),2500);
