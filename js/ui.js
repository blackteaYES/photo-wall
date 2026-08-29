'use strict';
/* ================= 工具栏 / 布局菜单 / 主题面板 ================= */
function showImportHint(){const el=document.getElementById('importHint');if(el)el.hidden=false;}
function hideImportHint(){const el=document.getElementById('importHint');if(el)el.hidden=true;}
function updateSheet(){
  let active=null;
  $$('#themeGrid .th-card').forEach(c=>{
    const on=c.dataset.t===state.theme.id;
    c.classList.toggle('on',on);
    if(on)active=c;
  });
  if(active&&$('#sheet').classList.contains('show'))
    active.scrollIntoView({block:'nearest',behavior:RM?'auto':'smooth'}); /* 20 主题需滚动，激活卡自动滚入视野 */
}
const closeSheet=()=>{$('#sheet').classList.remove('show');$('#sheetBack').classList.remove('show');};
function buildDock(){
  /* 布局菜单（数据源：各布局文件自注册的 LAYOUT_SPECS，顺序=加载顺序） */
  const lg=$('#layoutGrid');
  LAYOUT_SPECS.forEach(l=>{
    const b=document.createElement('button');
    b.className='lp-btn';b.dataset.l=l.id;b.title=l.name;
    b.innerHTML=`<svg viewBox="0 0 24 24">${l.svg}</svg><span>${l.name}</span>`;
    b.addEventListener('click',()=>{
      closeLayoutPop();closeSheet();setLayout(l.id);
      toast(`✦ ${l.name}`);
    });
    lg.appendChild(b);
  });
  const openPop=()=>{$('#layoutPop').classList.toggle('show');syncLayoutPop();};
  const closeLayoutPop=()=>$('#layoutPop').classList.remove('show');
  const syncLayoutPop=()=>$$('#layoutPop .lp-btn').forEach(b=>b.classList.toggle('on',b.dataset.l===state.layout));
  $('#btnLayout').addEventListener('click',openPop);
  document.addEventListener('pointerdown',e=>{
    const pop=$('#layoutPop');
    if(pop.classList.contains('show')&&!e.target.closest('#layoutPop')&&!e.target.closest('#btnLayout'))
      closeLayoutPop();
  });
  /* 主题面板 */
  const grid=$('#themeGrid');
  THEMES.forEach(t=>{
    const c=document.createElement('button');
    c.className='th-card';c.dataset.t=t.id;c.dataset.skin=t.skin;
    c.innerHTML=`<div class="thumb" style="background:${t.gradient}"></div>
      <div class="meta"><b>${t.emoji} ${t.name}</b><span>${t.pName}</span></div>`;
    c.addEventListener('click',()=>{applyTheme(t.id);closeSheet();});
    grid.appendChild(c);
  });
  const openSheet=()=>{closeLayoutPop();$('#sheet').classList.add('show');$('#sheetBack').classList.add('show');updateSheet();};
  $('#btnTheme').addEventListener('click',()=>$('#sheet').classList.contains('show')?closeSheet():openSheet());
  $('#sheetBack').addEventListener('click',closeSheet);
  /* 导入 */
  $('#btnImport').addEventListener('click',()=>{
    ('webkitdirectory' in document.createElement('input')?$('#folderPicker'):$('#filePicker')).click();
  });
  $('#filePicker').addEventListener('change',async e=>{
    if(e.target.files.length)setPhotos(await filesToPhotos(e.target.files));
    e.target.value='';
  });
  $('#folderPicker').addEventListener('change',async e=>{
    if(e.target.files.length)setPhotos(await filesToPhotos(e.target.files));
    e.target.value='';
  });
  /* 演示模式导入引导横幅 */
  $('#ihImport').addEventListener('click',()=>{
    ('webkitdirectory' in document.createElement('input')?$('#folderPicker'):$('#filePicker')).click();
  });
  $('#ihClose').addEventListener('click',hideImportHint);
  /* 灯箱按钮 */
  $('.lb-close').addEventListener('click',closeLightbox);
  $('.lb-prev').addEventListener('click',()=>navLightbox(-1));
  $('.lb-next').addEventListener('click',()=>navLightbox(1));
  $('.lb-bg').addEventListener('click',()=>{
    const p=state.view[state.lb.idx];if(!p)return;
    PB.set(p);
    if(state.theme.id!=='photo')applyTheme('photo');
    else toast('🖼 背景已更新');
  });
}

/* ================= 轮播节奏（暂停开关 + 档位 + 自定义可收起） ================= */
function setTempo(v,save=true){
  if(v!=='pause'&&v!=='custom')state.prevTempo=v; /* 自定义档不记为"上一档"，便于收起回退 */
  state.tempo=v;
  if(save){try{localStorage.setItem('pwTempo',v);}catch(e){}}
  renderTempo();
  if(state.layout==='cinema')Cinema.show(state.cinema.idx); /* 刷新进度条节奏 */
}
function renderTempo(){
  const t=$('#tempo'),cont=CONTINUOUS.includes(state.layout);
  $$('#tempo button[data-v]').forEach(b=>b.classList.toggle('on',b.dataset.v===state.tempo));
  t.classList.toggle('custom',state.tempo==='custom');
  $('#tempoToggle').textContent=state.tempo==='pause'?'▶ 继续':'⏸ 暂停';
  /* 连续型布局没有"停留"概念：滑杆反向映射（右=更快），数值显示速度倍率 */
  $('#tempoCustomLabel').textContent=cont?'速度':'停留时长';
  $('#tempoRange').value=cont?8800-state.holdMs:state.holdMs;
  $('#tempoVal').textContent=cont?'×'+(2600/state.holdMs).toFixed(2):(state.holdMs/1000).toFixed(1)+'s';
}
(()=>{
  $('#tempo').addEventListener('click',e=>{
    const b=e.target.closest('button[data-v]');
    if(!b)return;
    if(b.dataset.v==='custom'&&state.tempo==='custom'){
      setTempo(state.prevTempo||'std'); /* 再点一次自定义 = 收起，回到之前档位 */
      return;
    }
    setTempo(b.dataset.v);
  });
  $('#tempoToggle').addEventListener('click',()=>setTempo(state.tempo==='pause'?(state.prevTempo||'std'):'pause'));
  $('#tempoRange').addEventListener('input',e=>{
    state.holdMs=CONTINUOUS.includes(state.layout)?8800-(+e.target.value):+e.target.value;
    try{localStorage.setItem('pwHold',state.holdMs);}catch(err){}
    renderTempo();
  });
})();

/* ================= 背景选择器（两步式：选照片 → 调模糊 → 应用） ================= */
/* 模糊仅在本面板预览，点「应用效果」才提交到真实背景 */
let pendingBlur=16;
function previewBlur(px){
  pendingBlur=clamp(Math.round(+px||0),0,50);
  const bri=(0.78-pendingBlur*.006).toFixed(3);
  const pv=$('#bgPicker .bgp-preview');
  pv.style.filter=`blur(${pendingBlur}px) saturate(1.15) brightness(${bri})`;
  $$('#bgPicker .bgp-blur button').forEach(b=>b.classList.toggle('on',+b.dataset.b===pendingBlur));
  $('#bgpRange').value=pendingBlur;
  $('#bgpBlurVal').textContent=pendingBlur+'px';
}
function commitBlur(){
  state.bgBlur=pendingBlur;
  const r=document.documentElement.style;
  r.setProperty('--pb-blur',pendingBlur+'px');
  r.setProperty('--pb-bri',(0.78-pendingBlur*.006).toFixed(3));
  try{localStorage.setItem('pwBlur',pendingBlur);}catch(e){}
}
function buildBgPicker(){
  const g=$('#bgpGrid');g.innerHTML='';
  state.photos.forEach((p,i)=>{
    const b=document.createElement('button');b.className='bgp-thumb';
    b.title=p.title||`第 ${i+1} 张`;
    if(p.kind==='img')b.style.backgroundImage=`url("${p.thumb||p.src}")`;
    else b.style.background=`linear-gradient(135deg,${p.g1},${p.g2})`;
    if(state.bgPhoto&&state.bgPhoto.id===p.id)b.classList.add('on');
    b.addEventListener('click',()=>{
      PB.set(p); /* 照片立即生效（背景即时换） */
      buildBgPicker();
      enterBlurStep(p);
    });
    g.appendChild(b);
  });
}
function enterBlurStep(p){
  const picker=$('#bgPicker');
  const pv=picker.querySelector('.bgp-preview');
  pv.style.backgroundImage=`url("${p.disp||p.src}")`;
  pendingBlur=state.bgBlur;
  previewBlur(pendingBlur);
  picker.querySelector('.bgp-title').textContent=`调整模糊 · ${p.title||'已选照片'}`;
  picker.classList.add('step2');
}
function backToPickStep(){$('#bgPicker').classList.remove('step2');}
const openBgPicker=()=>{buildBgPicker();backToPickStep();$('#bgPicker').classList.add('open');};
const closeBgPicker=()=>{$('#bgPicker').classList.remove('open');};
(()=>{
  $('#bgBtn').addEventListener('click',openBgPicker);
  $('#bgPicker .bgp-back').addEventListener('click',closeBgPicker);
  $('#bgPicker .bgp-blur').addEventListener('click',e=>{
    const b=e.target.closest('button');if(b)previewBlur(+b.dataset.b);
  });
  $('#bgpRange').addEventListener('input',e=>previewBlur(+e.target.value));
  $('#bgpBack').addEventListener('click',backToPickStep);
  $('#bgpApply').addEventListener('click',()=>{
    commitBlur();
    closeBgPicker();
    toast('🖼 背景效果已应用');
  });
})();

/* ================= 灯箱滑动切换 ================= */
(()=>{
  let sx=0,dragging=false;
  $('#lightbox').addEventListener('pointerdown',e=>{
    if(e.target.closest('.lb-btn')||e.target.closest('.lb-thumb'))return;
    dragging=true;sx=e.clientX;
  });
  addEventListener('pointerup',e=>{
    if(!dragging)return;dragging=false;
    const dx=e.clientX-sx;
    if(dx<-46)navLightbox(1);else if(dx>46)navLightbox(-1);
  });
})();

/* ================= 拖放导入 ================= */
(()=>{
  let depth=0;
  addEventListener('dragenter',e=>{e.preventDefault();if(++depth===1)document.body.classList.add('dragover');});
  addEventListener('dragleave',e=>{e.preventDefault();if(--depth<=0){depth=0;document.body.classList.remove('dragover');}});
  addEventListener('dragover',e=>e.preventDefault());
  addEventListener('drop',async e=>{
    e.preventDefault();depth=0;document.body.classList.remove('dragover');
    if(e.dataTransfer.files.length)setPhotos(await filesToPhotos(e.dataTransfer.files));
  });
})();

/* ================= 窗口自适应 ================= */
let rzT=0;
addEventListener('resize',()=>{
  clearTimeout(rzT);
  rzT=setTimeout(()=>{if(state.cards.length||state.layout==='cinema')rebuild(false);},180);
});

/* ================= 开场揭幕 ================= */
function playSplash(){
  const sp=$('#splash');
  if(RM){sp.remove();return 0;}
  const title='光影照片墙';
  $('#spTitle').innerHTML=[...title].map(ch=>`<span>${ch}</span>`).join('');
  requestAnimationFrame(()=>sp.classList.add('go'));
  const hold=1450,fade=650;
  setTimeout(()=>sp.classList.add('out'),hold);
  setTimeout(()=>sp.remove(),hold+fade);
  return 620;
}
