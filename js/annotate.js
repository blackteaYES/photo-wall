'use strict';
/* ================= 布局标注：位置调整 / 备注 / 时间 / 布局文字 =================
   数据按布局分桶存于 localStorage('pwAnn_v1')，布局之间互不影响。
   位置偏移写 CSS translate 属性——与各布局的 transform 自动复合，
   布局帧循环只写 transform，因此对全部布局零侵入。 */
const Ann={
  data:{layouts:{}},lsKey:'pwAnn_v1',saveT:0,edit:false,noteTarget:null,
  load(){
    try{this.data=JSON.parse(localStorage.getItem(this.lsKey))||{};}catch(e){this.data={};}
    if(!this.data.layouts)this.data.layouts={};
  },
  save(){
    clearTimeout(this.saveT);
    this.saveT=setTimeout(()=>{try{localStorage.setItem(this.lsKey,JSON.stringify(this.data));}catch(e){}},200);
  },
  bucket(lid){return this.data.layouts[lid]||(this.data.layouts[lid]={moves:{},notes:{},times:{},order:null,texts:[]});},
  noteOf(p){return this.bucket(state.layout).notes[p.id]||'';},
  timeOf(p){return this.bucket(state.layout).times[p.id]||p.date||'';},
  /* 时间轴顺序视图：order 之外的（新增）照片按原顺序追加；不动 photos 原数组 */
  orderedView(lid,photos){
    const ord=this.bucket(lid).order;
    if(!ord||!ord.length)return photos;
    const rest=new Map(photos.map(p=>[p.id,p]));
    const out=[];
    ord.forEach(id=>{const p=rest.get(id);if(p){out.push(p);rest.delete(id);}});
    return [...out,...rest.values()];
  },

  /* ---------- 应用到卡片（build 后统一调用） ---------- */
  afterBuild(){
    this.applyMoves(state.layout);
    this.syncCaps();
    this.renderTexts();
    if(state.layout==='timeline')this.syncTlChips();
  },
  applyMoves(lid){
    const b=this.bucket(lid);
    state.cards.forEach((el,i)=>{
      const p=state.view[i];
      const m=p&&b.moves[p.id];
      el.style.translate=m?m.dx+'px '+m.dy+'px':'';
    });
  },
  syncCaps(){
    const b=this.bucket(state.layout);
    state.cards.forEach((el,i)=>{
      const p=state.view[i];if(!p)return;
      const note=b.notes[p.id]||'';
      el.classList.toggle('has-note',!!note);
      let n=el.querySelector('.cap-note');
      if(!n){n=document.createElement('span');n.className='cap-note';
        (el.querySelector('.cap')||el.firstElementChild).appendChild(n);}
      n.textContent=note;
    });
  },
  syncTlChips(){
    state.cards.forEach((el,i)=>{
      const p=state.view[i],t=el.querySelector('.tl-time');
      if(!t||!p)return;
      t.innerHTML=this.tlChip(p);
      t.classList.toggle('none',!t.innerHTML);
    });
  },
  tlChip(p){
    const b=this.bucket('timeline');
    const t=b.times[p.id]||p.date||'';
    const n=b.notes[p.id]||'';
    return (t?`<b>${escHtml(t)}</b>`:'')+(n?`<span>${escHtml(n)}</span>`:'');
  },
  /* 灯箱若开着，刷新其备注展示 */
  refresh(){
    this.syncCaps();
    if(state.layout==='timeline')this.syncTlChips();
    if(state.lb.open){const p=state.view[state.lb.idx];if(p&&typeof lbCapRender==='function')lbCapRender(p,state.lb.idx);}
  },

  /* ---------- 编辑模式 ---------- */
  setEdit(on){
    if(on&&!CSS.supports('translate','1px')){toast('⚠ 当前浏览器不支持位置编辑');return;}
    this.edit=on;
    document.body.classList.toggle('edit-on',on);
    $('#editBar').hidden=!on;
    $('#btnEdit').classList.toggle('on',on);
    if(on)toast('✎ 编辑模式：拖动照片调整位置 · 点击照片写备注');
  },
  resetLayout(){
    const name=(LAYOUT_SPECS.find(l=>l.id===state.layout)||{}).name||state.layout;
    if(!confirm(`清空「${name}」布局的全部调整（位置 / 备注 / 时间 / 文字）？`))return;
    this.data.layouts[state.layout]={moves:{},notes:{},times:{},order:null,texts:[]};
    this.save();this.afterBuild();
    if(state.layout==='timeline')rebuild(false); /* 恢复默认顺序 */
    toast('↺ 本布局调整已重置');
  },

  /* ---------- 捕获阶段调度器：编辑模式下接管卡片/文字拖拽 ---------- */
  down(e){
    if(!this.edit)return;
    const txt=e.target.closest('.ann-text');
    if(txt){this.textDown(e,txt);return;}
    const card=e.target.closest('.card');
    if(!card||!card.closest('#wall,#layoutRoot'))return;
    e.stopPropagation(); /* 不 preventDefault：会吞掉后续 click（点卡片=写备注） */
    if(state.layout==='timeline'){this.tlDown(e,card);return;}
    card.setPointerCapture&&(()=>{try{card.setPointerCapture(e.pointerId);}catch(err){}})(); /* 指针可能已失效：捕获失败降级为 window 监听 */
    const p=state.view[+card.dataset.i];if(!p)return;
    const m=this.bucket(state.layout).moves[p.id]||{dx:0,dy:0};
    let lx=e.clientX,ly=e.clientY,tot=0,pendx=0,pendy=0,dx=m.dx,dy=m.dy;
    card.style.zIndex=900;
    const mv=ev=>{
      const ix=ev.clientX-lx,iy=ev.clientY-ly;lx=ev.clientX;ly=ev.clientY;
      tot+=Math.abs(ix)+Math.abs(iy);
      if(tot<6){pendx+=ix;pendy+=iy;return;} /* 阈值内的抖动先缓冲，避免轻按留下脏偏移 */
      dx+=ix+pendx;dy+=iy+pendy;pendx=pendy=0;
      card.style.translate=dx.toFixed(1)+'px '+dy.toFixed(1)+'px'; /* 增量叠加：运动布局中也能跟手 */
    };
    const up=()=>{
      window.removeEventListener('pointermove',mv);
      window.removeEventListener('pointerup',up);
      window.removeEventListener('pointercancel',up);
      card.style.zIndex='';
      if(tot>=6){this.bucket(state.layout).moves[p.id]={dx:Math.round(dx),dy:Math.round(dy)};this.save();}
    };
    window.addEventListener('pointermove',mv);
    window.addEventListener('pointerup',up);
    window.addEventListener('pointercancel',up);
  },
  /* 时间轴：拖拽换序（提交时按 order 重排并重建） */
  tlDown(e,card){
    card.setPointerCapture(e.pointerId);
    state.tl.drag=true; /* 冻结自动巡游 */
    const from=+card.dataset.i;let target=from,lx=e.clientX,tot=0;
    const mv=ev=>{
      const ix=ev.clientX-lx;lx=ev.clientX;tot+=Math.abs(ix);
      if(tot<6)return;
      target=clamp(Math.round(state.tl.idx+(ev.clientX-innerWidth/2)/tlS),0,state.cards.length-1);
      if(tot>=6)card.style.zIndex=900;
    };
    const up=()=>{
      window.removeEventListener('pointermove',mv);
      window.removeEventListener('pointerup',up);
      window.removeEventListener('pointercancel',up);
      card.style.zIndex='';state.tl.drag=false;
      if(tot<6)return; /* 轻按交给 click → 备注编辑 */
      if(target!==from){
        const v=state.view;
        const [it]=v.splice(from,1);v.splice(target,0,it);
        this.bucket('timeline').order=v.map(p=>p.id);
        this.save();rebuild(false);
        toast('↔ 顺序已调整');
      }
    };
    window.addEventListener('pointermove',mv);
    window.addEventListener('pointerup',up);
    window.addEventListener('pointercancel',up);
  },

  /* ---------- 布局文字 ---------- */
  renderTexts(){
    const layer=$('#layoutTexts');layer.innerHTML='';
    this.bucket(state.layout).texts.forEach(rec=>{
      const d=document.createElement('div');
      d.className='ann-text';d.dataset.tid=rec.id;
      d.style.left=(rec.x*100).toFixed(2)+'%';d.style.top=(rec.y*100).toFixed(2)+'%';
      d.style.fontSize=(rec.size||22)+'px';
      d.textContent=rec.text;
      const del=document.createElement('button');
      del.className='ann-del';del.textContent='×';del.title='删除文字';
      del.addEventListener('pointerdown',e=>e.stopPropagation()); /* 删除按钮不参与拖拽，避免拖动后误触删除 */
      d.appendChild(del);
      layer.appendChild(d);
    });
  },
  textRec(el){return this.bucket(state.layout).texts.find(r=>r.id===el.dataset.tid);},
  addText(){
    const b=this.bucket(state.layout);
    const y=clamp(.16+b.texts.length*.1,.08,.85); /* 推荐位置：顶部居中，多个自动错开 */
    const rec={id:'t'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),x:.5,y:+y.toFixed(3),text:'双击编辑文字',size:22};
    b.texts.push(rec);this.save();this.renderTexts();
    const el=$('#layoutTexts').lastElementChild;
    if(el)this.textEdit(el);
  },
  textDown(e,el){
    if(el.isContentEditable)return;
    e.stopPropagation();
    try{el.setPointerCapture(e.pointerId);}catch(err){}
    const rec=this.textRec(el);
    let lx=e.clientX,ly=e.clientY,tot=0;
    const mv=ev=>{
      const ix=ev.clientX-lx,iy=ev.clientY-ly;lx=ev.clientX;ly=ev.clientY;
      tot+=Math.abs(ix)+Math.abs(iy);
      if(tot<6||!rec)return;
      rec.x=clamp(rec.x+ix/innerWidth,.02,.98);
      rec.y=clamp(rec.y+iy/innerHeight,.02,.98);
      el.style.left=(rec.x*100).toFixed(2)+'%';el.style.top=(rec.y*100).toFixed(2)+'%';
    };
    const up=()=>{
      window.removeEventListener('pointermove',mv);
      window.removeEventListener('pointerup',up);
      window.removeEventListener('pointercancel',up);
      if(tot>=6)this.save();
    };
    window.addEventListener('pointermove',mv);
    window.addEventListener('pointerup',up);
    window.addEventListener('pointercancel',up);
  },
  textEdit(el){
    el.contentEditable='true';el.focus();
    const sel=getSelection();if(sel)sel.selectAllChildren(el);
    el.onblur=()=>{
      el.contentEditable='false';
      const rec=this.textRec(el);
      if(rec){
        const clone=el.cloneNode(true); /* 排除删除按钮的字符 */
        clone.querySelectorAll('.ann-del').forEach(d=>d.remove());
        rec.text=clone.textContent.replace(/\n+$/,'').trim();
        if(!rec.text)this.textDel(el);
      }
      this.save();this.renderTexts();
    };
    el.onkeydown=ev=>{
      if(ev.key==='Enter'&&!ev.shiftKey){ev.preventDefault();el.blur();}
      else if(ev.key==='Escape'){ev.stopPropagation();el.blur();}
    };
  },
  textDel(el){
    const b=this.bucket(state.layout);
    b.texts=b.texts.filter(r=>r.id!==el.dataset.tid);
  },

  /* ---------- 备注弹层 ---------- */
  notePopOpen(p){
    this.noteTarget=p;
    const b=this.bucket(state.layout);
    $('#npTitle').textContent=`✎ 备注 · ${p.title||'照片'}`;
    $('#npText').value=b.notes[p.id]||'';
    const showTime=state.layout==='timeline';
    $('#npTimeRow').hidden=!showTime;
    $('#npTime').value=showTime?(b.times[p.id]||''):'';
    $('#npSync').checked=false;
    $('#notePop').classList.add('open');
    setTimeout(()=>$('#npText').focus(),50);
  },
  notePopClose(){$('#notePop').classList.remove('open');this.noteTarget=null;},
  notePopSave(){
    const p=this.noteTarget;if(!p)return;
    const note=$('#npText').value.trim();
    const time=$('#npTime').value.trim();
    const lids=$('#npSync').checked?LAYOUT_SPECS.map(l=>l.id):[state.layout];
    lids.forEach(lid=>{
      const b=this.bucket(lid);
      if(note)b.notes[p.id]=note;else delete b.notes[p.id];
      if(lid==='timeline'){if(time)b.times[p.id]=time;else delete b.times[p.id];}
    });
    this.save();this.refresh();this.notePopClose();
    toast(note?'✎ 备注已保存':'备注已清除');
  },
  notePopReset(){
    const p=this.noteTarget;if(!p)return;
    delete this.bucket(state.layout).moves[p.id];
    this.save();this.applyMoves(state.layout);
    toast('↺ 该照片位置已重置');
  },

  /* ---------- 委托事件 ---------- */
  /* 删除按钮用 pointerup 判定（部分输入路径 pointerdown 后不合成 click） */
  up(e){
    if(!this.edit)return;
    const delBtn=e.target.closest('.ann-del');
    if(!delBtn)return;
    e.stopPropagation();
    const txt=delBtn.closest('.ann-text');
    if(txt){this.textDel(txt);this.save();this.renderTexts();}
  },
  click(e){
    if(!this.edit)return;
    const card=e.target.closest('.card');
    if(!card||!card.closest('#wall,#layoutRoot'))return;
    e.stopPropagation();
    const p=state.view[+card.dataset.i];
    if(p)this.notePopOpen(p); /* 编辑模式下点卡片 = 写备注 */
  },
  dblclick(e){
    if(!this.edit)return;
    const txt=e.target.closest('.ann-text');
    if(txt&&!txt.isContentEditable){e.preventDefault();this.textEdit(txt);}
  },
  key(e){
    if(e.key!=='Escape')return;
    const ae=document.activeElement;
    if(ae&&ae.isContentEditable&&ae.classList.contains('ann-text'))return; /* 文字编辑中：先由其自身处理 */
    if($('#notePop').classList.contains('open')){e.stopPropagation();this.notePopClose();return;}
    if(this.edit){e.stopPropagation();this.setEdit(false);}
  },
};
Ann.load();
(()=>{
  $('#btnEdit').addEventListener('click',()=>Ann.setEdit(!Ann.edit));
  if(!CSS.supports('translate','1px'))$('#btnEdit').hidden=true;
  $('#ebDone').addEventListener('click',()=>Ann.setEdit(false));
  $('#ebAddText').addEventListener('click',()=>Ann.addText());
  $('#ebReset').addEventListener('click',()=>Ann.resetLayout());
  $('#npSave').addEventListener('click',()=>Ann.notePopSave());
  $('#npReset').addEventListener('click',()=>Ann.notePopReset());
  $('#notePop .np-back').addEventListener('click',()=>Ann.notePopClose());
  $('.lb-notebtn').addEventListener('click',()=>{
    const p=state.view[state.lb.idx];if(p)Ann.notePopOpen(p);
  });
  document.addEventListener('pointerdown',e=>Ann.down(e),true);
  document.addEventListener('pointerup',e=>Ann.up(e),true);
  document.addEventListener('click',e=>Ann.click(e),true);
  document.addEventListener('dblclick',e=>Ann.dblclick(e),true);
  document.addEventListener('keydown',e=>Ann.key(e),true);
})();

/* ================= 样式（编辑模式 / 角标 / 弹层 / 文字层） ================= */
(()=>{
  const st=document.createElement('style');
  st.id='ann-css';
  st.textContent=`
body.edit-on{user-select:none}
body.edit-on .card{cursor:move;touch-action:none;
  outline:1.5px dashed color-mix(in srgb,var(--accent) 65%,transparent);outline-offset:2px}
body.edit-on .card:hover{outline-color:var(--accent)}
/* 有备注的卡片：常显小角标（装饰，点击进灯箱看全文） */
.card.has-note::after{
  content:'✎';position:absolute;top:6px;right:6px;z-index:6;width:18px;height:18px;
  display:grid;place-items:center;font-size:10.5px;color:#fff;border-radius:50%;
  background:color-mix(in srgb,var(--accent) 85%,transparent);
  box-shadow:0 2px 8px rgba(0,0,0,.35);pointer-events:none}
/* 悬停标题区里的备注行（空则不占位）；cap 允许换行让备注独占一行 */
.card .cap{flex-wrap:wrap}
.card .cap-note{flex-basis:100%;margin-top:3px;font-size:11px;line-height:1.5;letter-spacing:.02em;
  opacity:.88;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.card .cap-note:empty{display:none}
/* 编辑操作条 */
#editBar{
  position:fixed;left:50%;bottom:calc(88px + env(safe-area-inset-bottom));transform:translateX(-50%);
  z-index:31;display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:18px;
  background:var(--dock-bg);border:1px solid var(--dock-border);
  backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);
  box-shadow:0 14px 40px rgba(0,0,0,.28)}
#editBar[hidden]{display:none}
#editBar button{height:34px;padding:0 14px;border-radius:999px;font-size:12.5px;letter-spacing:.05em;
  transition:background .2s,transform .2s}
#editBar button:hover{background:rgba(255,255,255,.1);transform:translateY(-1px)}
#ebDone{font-weight:600;box-shadow:inset 0 0 0 1.5px var(--accent)}
/* 备注弹层 */
#notePop{position:fixed;inset:0;z-index:57;display:none}
#notePop.open{display:grid;place-items:center}
#notePop .np-back{position:absolute;inset:0;background:rgba(0,0,0,.45);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px)}
#notePop .np-panel{
  position:relative;width:min(440px,92vw);padding:20px;border-radius:20px;
  background:var(--dock-bg);border:1px solid var(--dock-border);
  backdrop-filter:blur(22px);-webkit-backdrop-filter:blur(22px);
  box-shadow:0 30px 80px rgba(0,0,0,.45)}
#notePop h3{font-size:13px;letter-spacing:.12em;opacity:.75;margin-bottom:12px;font-weight:600}
#npText{
  width:100%;min-height:96px;padding:10px 12px;border-radius:12px;resize:vertical;
  background:rgba(255,255,255,.06);border:1px solid var(--dock-border);
  color:var(--text);font:inherit;font-size:13.5px;line-height:1.6;outline:none}
#npText:focus{border-color:var(--accent)}
#npTimeRow{display:flex;align-items:center;gap:10px;margin-top:10px;font-size:12px;opacity:.85}
#npTimeRow[hidden]{display:none}
#npTime{
  flex:1;height:32px;padding:0 10px;border-radius:10px;background:rgba(255,255,255,.06);
  border:1px solid var(--dock-border);color:var(--text);font:inherit;font-size:12.5px;outline:none}
#npTime:focus{border-color:var(--accent)}
.np-sync{display:flex;align-items:center;gap:6px;margin-top:10px;font-size:12px;opacity:.85;cursor:pointer}
.np-sync input{accent-color:var(--accent)}
.np-actions{display:flex;gap:8px;justify-content:flex-end;margin-top:14px}
.np-actions button{height:34px;padding:0 14px;border-radius:999px;font-size:12.5px;transition:background .2s,transform .2s}
.np-actions .ghost{opacity:.75}.np-actions .ghost:hover{opacity:1;background:rgba(255,255,255,.09)}
.np-actions .primary{background:linear-gradient(120deg,var(--accent),var(--accent2));color:#fff;font-weight:600}
.np-actions .primary:hover{transform:translateY(-1px)}
/* 布局文字层：平时纯展示不挡点按；编辑模式才可交互 */
#layoutTexts{position:fixed;inset:0;z-index:46;pointer-events:none}
.ann-text{
  position:absolute;transform:translate(-50%,-50%);max-width:60vw;padding:6px 12px;
  color:var(--text);text-shadow:0 2px 14px rgba(0,0,0,.55),0 0 2px rgba(0,0,0,.3);
  white-space:pre-wrap;line-height:1.4;border-radius:10px}
body.edit-on .ann-text{pointer-events:auto;cursor:move;touch-action:none;
  outline:1.5px dashed color-mix(in srgb,var(--accent) 65%,transparent)}
.ann-text[contenteditable="true"]{cursor:text;outline:2px solid var(--accent);
  background:color-mix(in srgb,var(--dock-bg) 82%,transparent)}
.ann-text[contenteditable="true"] .ann-del{display:none} /* 编辑内容时隐藏删除钮，避免混入文本 */
.ann-del{
  position:absolute;top:-9px;right:-9px;width:20px;height:20px;border-radius:50%;display:none;
  place-items:center;font-size:13px;line-height:1;color:#fff;
  background:color-mix(in srgb,#e05575 88%,transparent);box-shadow:0 2px 8px rgba(0,0,0,.4)}
body.edit-on .ann-del{display:grid}
/* 灯箱备注展示 */
.lb-cap .lb-note{display:block;max-width:min(720px,86vw);margin:8px auto 0;font-size:12.5px;line-height:1.7;
  opacity:.88;white-space:pre-wrap;letter-spacing:.02em}
`;
  document.head.appendChild(st);
})();
