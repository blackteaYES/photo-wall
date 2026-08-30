'use strict';
/* ================= 工具 ================= */
const $=(s,r=document)=>r.querySelector(s);
const $$=(s,r=document)=>[...r.querySelectorAll(s)];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const escHtml=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
/* 触屏为主的设备（手机）：判定加固，覆盖 pointer:coarse 判定异常的安卓浏览器 */
let TOUCH_PRIMARY=matchMedia('(pointer:coarse)').matches||(navigator.maxTouchPoints>0&&!matchMedia('(pointer:fine)').matches);
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const FINE=matchMedia('(pointer: fine)').matches;

/* 自愈动画循环：rAF 被 webview 冻结时自动降级 setTimeout，恢复后切回。
   停滞检测用独立 interval，帧路径零额外分配。 */
function makeLoop(fn,ms=33){
  let stop=false,mode='raf',rafId=0,timerId=0,probeId=0,lastFrame=0;
  const tick=t=>{
    if(stop)return;
    lastFrame=performance.now();fn(t);
    if(mode==='raf')rafId=requestAnimationFrame(tick);
  };
  const altTick=()=>{
    if(stop)return;
    lastFrame=performance.now();fn(performance.now());
    timerId=setTimeout(altTick,ms);
    if(!probeId)probeId=requestAnimationFrame(t=>{
      probeId=0;
      if(mode==='alt'&&!stop){mode='raf';clearTimeout(timerId);timerId=0;tick(t);}
    });
  };
  const iv=setInterval(()=>{
    if(stop)return;
    if(mode==='raf'&&performance.now()-lastFrame>420){mode='alt';cancelAnimationFrame(rafId);altTick();}
  },300);
  tick(performance.now());
  return()=>{stop=true;clearInterval(iv);cancelAnimationFrame(rafId);clearTimeout(timerId);cancelAnimationFrame(probeId);};
}
/* 收集运行时错误，便于测试与排查 */
window.__errs=[];
addEventListener('error',e=>{window.__errs.push(String(e.message||e));if(window.__errs.length>30)window.__errs.shift();});
window.__pwlog=[]; /* 交互取证日志 */
