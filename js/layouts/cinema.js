'use strict';
/* 放映厅：Ken Burns 全屏轮播 + 进度条；点中央照片开灯箱，Esc 回到之前的布局 */
const Cinema={front:true,timer:null,
  show(idx,dir=1){
    const n=state.view.length;if(!n)return;
    const cn=$('#cinema');
    state.cinema.idx=((idx%n)+n)%n;
    const p=state.view[state.cinema.idx];
    const showing=this.front?cn.querySelector('.cn-media.a'):cn.querySelector('.cn-media.b');
    const hidden=this.front?cn.querySelector('.cn-media.b'):cn.querySelector('.cn-media.a');
    hidden.querySelector('.fill').style.backgroundImage=`url("${p.thumb||p.src}")`;
    const img=hidden.querySelector('img');
    img.src=p.disp||p.src;
    hidden.classList.remove('ka','kb');
    hidden.getBoundingClientRect();
    hidden.classList.add(Math.random()>.5?'ka':'kb');
    hidden.classList.add('show');showing.classList.remove('show');
    this.front=!this.front;
    cn.querySelector('.cn-cap b').textContent=p.title||'';
    cn.querySelector('.cn-cap .idx').textContent=`${String(state.cinema.idx+1).padStart(2,'0')} — ${String(n).padStart(2,'0')}`;
    /* 进度条 */
    const bar=cn.querySelector('.cn-bar i');
    const tp=tempoCfg();
    bar.style.transition='none';bar.style.width='0%';bar.getBoundingClientRect();
    if(state.tempo!=='pause'&&isFinite(tp.hold)){
      bar.style.transition=`width ${tp.hold+900}ms linear`;bar.style.width='100%';
    }
    state.cinema.holdT=0;
  },
  start(){
    this.stop();
    this.timer=makeLoop(()=>{
      if(state.lb.open)return;
      const tp=tempoCfg();
      if(!isFinite(tp.hold)||RM)return;
      state.cinema.holdT+=16.7;
      if(state.cinema.holdT>tp.hold+900){
        this.show(state.cinema.idx+1);
      }
    });
  },
  stop(){if(this.timer){this.timer();this.timer=null;}},
  nav(dir){this.show(state.cinema.idx+dir,dir);},
};
function buildCinema(entrance=true){
  state.view=state.photos;
  Cinema.show(0);
  Cinema.start();
}
registerLayout({
  id:'cinema',name:'放映厅',ownTap:true,
  svg:'<rect x="3" y="5" width="18" height="13" rx="2"/><path d="M10 9.5l5 2.5-5 2.5z" fill="currentColor" stroke="none"/>',
  css:`
body[data-layout=cinema]{overflow:hidden}
body[data-layout=cinema] #stage,body[data-layout=cinema] #hero{display:none}
body[data-layout=cinema] #tempo{display:flex}
#cinema{position:fixed;inset:0;z-index:45;display:none;background:#000}
body[data-layout=cinema] #cinema{display:block}
#cinema .cn-stage{position:absolute;inset:0;overflow:hidden}
#cinema .cn-media{position:absolute;inset:0;opacity:0;transition:opacity .8s ease}
#cinema .cn-media.show{opacity:1}
#cinema .cn-media .fill{position:absolute;inset:-6%;background-size:cover;background-position:center;
  filter:blur(40px) saturate(1.2) brightness(.5)}
#cinema .cn-media img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}
#cinema .cn-media.ka img{animation:cnZoomA 9s ease-out forwards}
#cinema .cn-media.kb img{animation:cnZoomB 9s ease-out forwards}
@keyframes cnZoomA{from{transform:scale(1) translate(0,0)}to{transform:scale(1.1) translate(1.4%,-1%)}}
@keyframes cnZoomB{from{transform:scale(1.1) translate(-1.4%,1%)}to{transform:scale(1) translate(0,0)}}
#cinema .cn-cap{
  position:absolute;left:0;right:0;bottom:11vh;text-align:center;color:#fff;pointer-events:none;
  text-shadow:0 2px 16px rgba(0,0,0,.7);
}
#cinema .cn-cap b{font-size:17px;font-weight:500;letter-spacing:.1em;
  font-family:"Noto Serif SC","Songti SC","SimSun",serif}
#cinema .cn-cap .idx{display:block;margin-top:8px;font-size:11px;letter-spacing:.4em;opacity:.55;font-variant-numeric:tabular-nums}
#cinema .cn-bar{position:absolute;left:0;right:0;top:0;height:2px;background:rgba(255,255,255,.12)}
#cinema .cn-bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,var(--accent),var(--accent2))}
#cinema .cn-zone{position:absolute;top:0;bottom:0;width:34%;cursor:pointer}
#cinema .cn-zone.l{left:0}
#cinema .cn-zone.r{right:0}
#cinema .cn-exit{
  position:absolute;top:20px;right:20px;width:44px;height:44px;border-radius:50%;
  display:grid;place-items:center;color:#fff;background:rgba(255,255,255,.08);
  border:1px solid rgba(255,255,255,.2);transition:background .2s,transform .2s;
}
#cinema .cn-exit:hover{background:rgba(255,255,255,.2);transform:scale(1.08)}
#cinema .cn-exit svg{width:18px;height:18px;stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round}
`,
  container:`<div id="cinema">
  <div class="cn-stage">
    <div class="cn-media a"><div class="fill"></div><img alt=""></div>
    <div class="cn-media b"><div class="fill"></div><img alt=""></div>
  </div>
  <div class="cn-cap"><b></b><span class="idx"></span></div>
  <div class="cn-bar"><i></i></div>
  <div class="cn-zone l" title="上一张"></div>
  <div class="cn-zone r" title="下一张"></div>
  <button class="cn-exit" title="退出放映 (Esc)"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
</div>`,
  init(){
    const cn=$('#cinema');
    cn.querySelector('.cn-zone.l').onclick=()=>Cinema.nav(-1);
    cn.querySelector('.cn-zone.r').onclick=()=>Cinema.nav(1);
    cn.querySelector('.cn-exit').onclick=()=>setLayout(prevLayout||'gallery');
    /* 点击中央照片 → 灯箱（从画面中央飞入） */
    cn.querySelector('.cn-stage').onclick=e=>{
      const p=state.view[state.cinema.idx];if(!p)return;
      const t=lbRect(p);
      const stub={querySelector:()=>({getBoundingClientRect:()=>({
        left:t.left+t.width*.05,top:t.top+t.height*.05,width:t.width*.9,height:t.height*.9,
      })})};
      openLightbox(stub,state.cinema.idx);
    };
  },
  build:buildCinema,
  teardown(){Cinema.stop();},
});
