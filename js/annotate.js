'use strict';
/* ================= 布局标注：图片换位/换序 · 备注/时间 · 布局文字 · 撤销/重置 =================
   无编辑模式，全部直接操作：
   - 按住任意卡片拖动=排版：拖到另一张上松手=两者交换位置（所有带卡片的布局统一语义，
     附交换动效）；时间轴=拖到目标槽换序。交换即持久化，刷新后保留
   - 按在空白处拖动=布局自身手势（旋转/摇晃/控速）；点按卡片=打开灯箱预览
   - 备注/时间在灯箱里编辑；文字层可直接拖/双击改字/×删除
   - 所有数据操作进历史栈（↩↪ / Ctrl+Z / Ctrl+Y）；重置菜单均二次确认（应用内弹层） */
const SWAP_LAYOUTS=['gallery','masonry','hex','fan','desk','ring','cover','ferris','sphere','helix','tunnel','wave','chime','float'];
/* 紧凑排布布局：槽位大小由照片比例决定，交换后必须重建排布（FLIP 动画过渡） */
const PACK_LAYOUTS=['gallery','masonry','hex'];
/* 触屏为主的设备（手机）：可滚动布局用长按拾起，直接滑动=滚动页面。
   判定加固：部分安卓浏览器 pointer:coarse 判定异常，补充「可触摸但无精确指针」 */
const TOUCH_PRIMARY=matchMedia('(pointer:coarse)').matches
  ||(navigator.maxTouchPoints>0&&!matchMedia('(pointer:fine)').matches);
const TILT_LAYOUTS=['gallery','masonry','hex','fan'];           /* 悬停 3D 倾斜 */
/* 拖拽开始时清掉布局自身的拖拽状态（布局文件零改动的前提） */
const GESTURE_CLEAN={
  ring(){state.ring.drag=false;document.body.classList.remove('ring-dragging');const w=$('#ringWrap');if(w)w.style.cursor='grab';},
  cover(){state.cf.drag=false;const w=$('#coverWrap');if(w)w.style.cursor='grab';},
  ferris(){state.fe.drag=false;const w=$('#ferrisWrap');if(w)w.style.cursor='grab';},
  sphere(){state.sphere.drag=false;const w=$('#sphereWrap');if(w)w.style.cursor='grab';},
  helix(){state.hx.drag=false;const w=$('#helixWrap');if(w)w.style.cursor='grab';},
  tunnel(){state.tn.hold=false;const w=$('#tunnelWrap');if(w)w.style.cursor='grab';},
  wave(){state.wv.hold=false;const w=$('#waveWrap');if(w)w.style.cursor='grab';},
  timeline(){state.tl.drag=false;const w=$('#tlWrap');if(w)w.style.cursor='grab';},
  chime(){state.cards.forEach(c=>c.classList.remove('lift'));},
  desk(){state.cards.forEach(c=>c.classList.remove('lift'));},
  float(){},
};
/* 交换后需要布局立即重排的脏标记（其余布局每帧无条件重写位置） */
const SWAP_POKE={
  ring(){ringDirty=true;},
  cover(){cfDirty=true;},
};
const Ann={
  data:{layouts:{}},lsKey:'pwAnn_v1',saveT:0,hist:[],hi:-1,
  pk:null,noteTarget:null,_grace:0,_tiltCard:null,_forceHold:false, /* _forceHold：测试钩子，模拟触摸端长按 */
  fmtDate(d){return d.getFullYear()+'.'+String(d.getMonth()+1).padStart(2,'0')+'.'+String(d.getDate()).padStart(2,'0');},

  /* ---------- 存储（同步写：备注等小数据，避免防抖窗口内刷新丢失） ---------- */
  load(){
    try{this.data=JSON.parse(localStorage.getItem(this.lsKey))||{};}catch(e){this.data={};}
    if(!this.data.layouts)this.data.layouts={};
    /* 规范化桶结构并迁移掉已废弃的自由偏移（现交互为交换槽位） */
    Object.keys(this.data.layouts).forEach(k=>{
      const b=this.data.layouts[k]||{};
      this.data.layouts[k]={moves:{},notes:b.notes||{},times:b.times||{},order:b.order||null,texts:b.texts||[]};
    });
    this.hist=[this.snap()];this.hi=0;
  },
  save(){
    clearTimeout(this.saveT);
    try{localStorage.setItem(this.lsKey,JSON.stringify(this.data));}catch(e){}
  },
  bucket(lid){return this.data.layouts[lid]||(this.data.layouts[lid]={moves:{},notes:{},times:{},order:null,texts:[]});},
  noteOf(p){return this.bucket(state.layout).notes[p.id]||'';},
  timeOf(p){return this.bucket(state.layout).times[p.id]||p.date||'';},
  /* 标注顺序视图：order 之外的（新增）照片按原顺序追加；不动 photos 原数组 */
  orderedView(lid,photos){
    const ord=this.bucket(lid).order;
    if(!ord||!ord.length)return photos;
    const rest=new Map(photos.map(p=>[p.id,p]));
    const out=[];
    ord.forEach(id=>{const p=rest.get(id);if(p){out.push(p);rest.delete(id);}});
    return [...out,...rest.values()];
  },

  /* ---------- 历史栈（变更后提交快照：undo 回上一快照，redo 前进下一快照） ---------- */
  snap(){return JSON.stringify(this.data.layouts);},
  commit(){
    const s=this.snap();
    if(this.hist[this.hi]===s){this.syncTools();return;}
    this.hist=this.hist.slice(0,this.hi+1);this.hist.push(s);
    if(this.hist.length>50)this.hist.shift();
    this.hi=this.hist.length-1;this.syncTools();
  },
  restore(s){
    this.data.layouts=JSON.parse(s);this.save();
    this.afterBuild();
    this.refresh(); /* 灯箱若开着，标题区同步刷新 */
    if(state.layout==='timeline'||SWAP_LAYOUTS.includes(state.layout))rebuild(false);
  },
  undo(){if(this.hi>0){this.hi--;this.restore(this.hist[this.hi]);this.syncTools();toast('↩ 已撤销');}},
  redo(){if(this.hi<this.hist.length-1){this.hi++;this.restore(this.hist[this.hi]);this.syncTools();toast('↪ 已恢复');}},
  syncTools(){
    const u=$('#atUndo'),r=$('#atRedo');
    if(u)u.disabled=this.hi<=0;
    if(r)r.disabled=this.hi>=this.hist.length-1;
  },

  /* ---------- 应用到卡片（build 后统一调用） ---------- */
  afterBuild(){
    this.applyMoves(state.layout);
    this.syncCaps();
    this.renderTexts();
    this.syncTlChips();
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
    if(state.layout!=='timeline')return;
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
    this.syncTlChips();
    if(state.lb.open){const p=state.view[state.lb.idx];if(p&&typeof lbCapRender==='function')lbCapRender(p,state.lb.idx);}
  },

  /* ---------- 卡片拖拽=换位（参考浏览器标签拖动） ----------
     桌面：按在卡片上拖动即换位；移动端可滚动布局（画廊/瀑布流/蜂巢）改为
     长按 350ms 拾起——直接滑动立即交还滚动（无长按时手势与页面滚动冲突，
     这就是手机上拖不动/滑不动的原因）；全屏布局无滚动冲突，按住即拖。
     按在空白处：交给布局自身手势（旋转/摇晃/控速）；点按：打开灯箱预览。 */
  pickGrace(){return performance.now()-this._grace<350;},
  glide(el,tx,ty,ms=380){ /* 带过渡地设置 translate；tx=null 表示归位。过渡走 translate 属性：
    与 transform 自动复合，且不被帧循环每帧重写的 transform 打断（避免重新瞄准的卡顿） */
    el.style.transition=`translate ${ms}ms cubic-bezier(.22,.9,.3,1)`;
    el.style.translate=tx===null?'':tx.toFixed(1)+'px '+ty.toFixed(1)+'px';
    clearTimeout(el.__glideT);
    el.__glideT=setTimeout(()=>{el.style.transition='';},ms+60);
  },
  down(e){
    const txt=e.target.closest&&e.target.closest('.ann-text');
    if(txt){this.textDown(e,txt);return;}
    if(e.target.closest&&e.target.closest('.ann-del'))return; /* 删除交给 up */
    const card=e.target.closest&&e.target.closest('.card');
    if(!card||!card.closest('#wall,#layoutRoot'))return; /* 空白处：布局手势 */
    if(state.layout==='cinema')return;
    const p=state.view[+card.dataset.i];if(!p)return;
    const mode=state.layout==='timeline'?'timeline':'swap';
    /* 移动端可滚动布局：长按 350ms 拾起（直接滑动=滚动页面，不拦）；
       其余情况立即接管（桌面鼠标无滚动冲突，全屏布局无滚动空间） */
    const hold=(TOUCH_PRIMARY||this._forceHold)&&PACK_LAYOUTS.includes(state.layout);
    if(!hold)e.stopPropagation(); /* 卡片优先于布局手势 */
    const r0=card.getBoundingClientRect();
    this.pk={card,mode,lid:state.layout,p,pid:e.pointerId,hold,
      sx:e.clientX,sy:e.clientY,lx:e.clientX,ly:e.clientY,
      tot:0,picked:false,target:null,from:+card.dataset.i,tSlot:+card.dataset.i,
      a0x:r0.x+r0.width/2,a0y:r0.y+r0.height/2,
      timer:hold?setTimeout(()=>this.pickup(),350):0};
  },
  move(e){
    const pk=this.pk;if(!pk||e.pointerId!==pk.pid)return;
    const ix=e.clientX-pk.lx,iy=e.clientY-pk.ly;
    pk.lx=e.clientX;pk.ly=e.clientY;pk.tot+=Math.abs(ix)+Math.abs(iy);
    if(!pk.picked){
      if(pk.hold){
        /* 长按模式（移动端可滚动布局）：拖动意图先让位给滚动，超阈值即放弃拾起 */
        if(pk.tot>8){clearTimeout(pk.timer);this.pk=null;return;}
        if(!pk.picked)return;
      }else{
        /* 立即模式（桌面/全屏布局）：移动即拾起 */
        if(pk.tot>8)this.pickup();
        if(!pk.picked)return;
      }
    }
    e.stopPropagation();e.preventDefault();
    if(pk.mode==='timeline'){
      pk.card.style.translate=(e.clientX-pk.sx).toFixed(1)+'px 0px';
      pk.tSlot=clamp(Math.round(state.tl.idx+(e.clientX-innerWidth/2)/tlS),0,state.cards.length-1);
      return;
    }
    /* 被拖卡跟随指针 */
    pk.card.style.translate=(e.clientX-pk.sx).toFixed(1)+'px '+(e.clientY-pk.sy).toFixed(1)+'px';
    /* 悬停到另一张卡：仅高亮目标；交换在完全释放后带动效执行 */
    const el=document.elementFromPoint(e.clientX,e.clientY);
    const t=el&&el.closest?el.closest('.card'):null;
    const t2=t&&t!==pk.card?t:null;
    if(t2!==pk.target){
      if(pk.target)pk.target.classList.remove('ann-target');
      pk.target=t2||null;
      if(pk.target)pk.target.classList.add('ann-target');
    }
  },
  pickup(){
    const pk=this.pk;if(!pk||pk.picked)return;
    GESTURE_CLEAN[pk.lid]&&GESTURE_CLEAN[pk.lid]();
    pk.card.classList.add('ann-pick');
    pk.card.style.pointerEvents='none'; /* 让 elementFromPoint 穿透，找交换目标 */
    pk.picked=true;
    if(TOUCH_PRIMARY&&navigator.vibrate)navigator.vibrate(8); /* 拾起触觉反馈（不支持的设备静默忽略） */
  },
  up(e){
    const pk=this.pk;if(!pk||e.pointerId!==pk.pid)return;
    if(!pk.picked){clearTimeout(pk.timer);this.pk=null;return;} /* 未拖动：click 正常走（开灯箱预览） */
    e.stopPropagation();
    this.drop();
  },
  cancelPk(){
    const pk=this.pk;if(!pk)return;
    clearTimeout(pk.timer);
    if(pk.picked){
      pk.card.classList.remove('ann-pick');
      pk.card.style.pointerEvents='';
      if(pk.target)this.glide(pk.target,null);
      this.glide(pk.card,null);
    }
    this.pk=null;
  },
  drop(){
    const pk=this.pk;
    const {card,lid,mode}=pk;
    card.classList.remove('ann-pick');
    card.style.pointerEvents='';
    if(pk.target)pk.target.classList.remove('ann-target');
    this.pk=null;this._grace=performance.now();
    if(mode==='swap'){
      if(pk.target&&pk.tot>=6){
        const j=+pk.target.dataset.i,i=pk.from;
        if(j!==i){
          if(PACK_LAYOUTS.includes(lid)){
            /* 紧凑排布布局：槽位随照片比例变化，交换后重建排布并按 FLIP 滑入新位 */
            const old=new Map();
            state.cards.forEach((c,idx)=>old.set(state.view[idx].id,c.getBoundingClientRect()));
            [state.view[i],state.view[j]]=[state.view[j],state.view[i]];
            this.bucket(lid).order=state.view.map(x=>x.id);
            this.save();this.commit();rebuild(false);
            state.cards.forEach(c=>{
              const p=state.view[+c.dataset.i];
              const f=old.get(p.id);if(!f)return;
              const n=c.getBoundingClientRect();
              const dx=f.x-n.x,dy=f.y-n.y;
              if(Math.abs(dx)<2&&Math.abs(dy)<2)return;
              c.style.transition='none';
              c.style.transform=`translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px) translate(var(--x,0px),var(--y,0px))`;
              void c.offsetWidth; /* 强制回流固化反向位置：不依赖 rAF，任何环境都能入位 */
              c.style.transition='transform .55s cubic-bezier(.22,.9,.3,1)';
              c.style.transform='';
              setTimeout(()=>{c.style.transition='';},600);
            });
            toast('⇄ 已交换位置');
            return;
          }
          const A=card,B=pk.target;
          const rb=B.getBoundingClientRect();
          const b0x=rb.x+rb.width/2,b0y=rb.y+rb.height/2;
          /* 滑动动效走 translate 属性过渡（基座 transform 由帧循环持有，互不重瞄准）：
             A 滑向 B 的槽位，B 滑向 A 的原位；动画结束再交换数据，交换瞬间画面一致零跳变 */
          [A,B].forEach(el=>el.style.transition='translate .5s cubic-bezier(.22,.9,.3,1)');
          A.style.translate=(b0x-pk.a0x).toFixed(1)+'px '+(b0y-pk.a0y).toFixed(1)+'px';
          B.style.translate=(pk.a0x-b0x).toFixed(1)+'px '+(pk.a0y-b0y).toFixed(1)+'px';
          setTimeout(()=>{
            [state.view[i],state.view[j]]=[state.view[j],state.view[i]];
            [state.cards[i],state.cards[j]]=[state.cards[j],state.cards[i]];
            A.dataset.i=j;B.dataset.i=i;
            this.bucket(lid).order=state.view.map(x=>x.id);
            A.style.translate='';B.style.translate='';
            [A,B].forEach(el=>el.style.transition='');
            SWAP_POKE[lid]&&SWAP_POKE[lid]();
            this.save();this.commit();
          },540);
          toast('⇄ 已交换位置');
          return;
        }
      }
      this.glide(card,null); /* 未命中目标：滑回原位 */
    }else if(mode==='timeline'){
      if(pk.tSlot!==pk.from&&pk.tot>=6){
        const v=state.view;
        const [it]=v.splice(pk.from,1);v.splice(pk.tSlot,0,it);
        this.bucket('timeline').order=v.map(x=>x.id);
        this.save();this.commit();rebuild(false);
        toast('↔ 顺序已调整');
      }else{
        card.style.translate='';
      }
    }
  },

  /* ---------- 重置（确认走应用内弹层：原生 confirm 可能被浏览器永久禁止而静默失效） ---------- */
  reset(kind){
    const lid=state.layout;
    const global=kind==='all'||kind.startsWith('all-');
    const field=kind==='all'?'all':kind.replace(/^(all|lay)-/,'');
    const name=(LAYOUT_SPECS.find(l=>l.id===lid)||{}).name||lid;
    const scopeName=global?'所有布局':`「${name}」布局`;
    const fieldName={pos:'图片位置顺序',notes:'备注与时间',texts:'布局文字',all:'全部调整'}[field];
    this._pending=kind;
    $('#cpText').innerHTML=`确定重置<b style="color:var(--accent)">${scopeName}</b>的${fieldName}？<br><span style="opacity:.6;font-size:11.5px">可随时用 ↩ 撤销。</span>`;
    $('#confirmPop').classList.add('open');
  },
  confirmYes(){
    const kind=this._pending;
    $('#confirmPop').classList.remove('open');this._pending=null;
    if(!kind)return;
    const lid=state.layout;
    const global=kind==='all'||kind.startsWith('all-');
    const field=kind==='all'?'all':kind.replace(/^(all|lay)-/,'');
    const clear=b=>{
      if(field==='pos'||field==='all'){b.moves={};b.order=null;}
      if(field==='notes'||field==='all'){b.notes={};b.times={};}
      if(field==='texts'||field==='all')b.texts=[];
    };
    if(global)Object.keys(this.data.layouts).forEach(k=>clear(this.bucket(k)));
    else clear(this.bucket(lid));
    this.save();this.commit();this.renderTexts();
    /* 位置/顺序/全部重置后当前布局需重建：内存中的展示顺序不会自己变 */
    if((field==='pos'||field==='all')&&(SWAP_LAYOUTS.includes(lid)||lid==='timeline'))rebuild(false);
    else this.afterBuild();
    this.refresh();
    toast('↺ 已重置');
  },
  confirmNo(){$('#confirmPop').classList.remove('open');this._pending=null;},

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
      del.addEventListener('pointerdown',e=>e.stopPropagation());
      d.appendChild(del);
      layer.appendChild(d);
    });
  },
  textRec(el){return this.bucket(state.layout).texts.find(r=>r.id===el.dataset.tid);},
  addText(){
    const b=this.bucket(state.layout);
    const y=clamp(.16+b.texts.length*.1,.08,.85);
    b.texts.push({id:'t'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),x:.5,y:+y.toFixed(3),text:'双击编辑文字',size:22});
    this.save();this.commit();this.renderTexts();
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
      if(tot>=6){this.save();this.commit();}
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
        const txt=clone.textContent.replace(/\n+$/,'').trim();
        if(txt!==rec.text){
          rec.text=txt;
          if(!rec.text)this.textDel(el);
          this.save();this.commit();
        }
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

  /* ---------- 备注弹层（入口：灯箱 ✎） ---------- */
  notePopOpen(p){
    this.noteTarget=p;
    const b=this.bucket(state.layout);
    $('#npTitle').textContent=`✎ 备注 · ${p.title||'照片'}`;
    $('#npText').value=b.notes[p.id]||'';
    const showTime=state.layout==='timeline';
    $('#npTimeRow').hidden=!showTime;
    $('#npQuick').hidden=!showTime;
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
    this.save();this.commit();this.refresh();this.notePopClose();
    toast(note?'✎ 备注已保存':'备注已清除');
  },

  /* ---------- 委托事件 ---------- */
  up2(e){
    const delBtn=e.target.closest&&e.target.closest('.ann-del');
    if(!delBtn)return;
    e.stopPropagation();
    const txt=delBtn.closest('.ann-text');
    if(txt){this.textDel(txt);this.save();this.commit();this.renderTexts();}
  },
  click(e){
    if(this.pickGrace()){e.stopPropagation();return;} /* 拖拽松手后吞掉误触点击 */
    /* 卡片上的 pointerdown 被我们拦截（卡片优先于布局手势），点按开灯箱统一在这里做 */
    const card=e.target.closest&&e.target.closest('.card');
    if(!card||!card.closest('#wall,#layoutRoot'))return;
    if(state.layout==='cinema')return;
    e.stopPropagation();
    const p=state.view[+card.dataset.i];
    if(p)openLightbox(card,+card.dataset.i);
  },
  dblclick(e){
    const txt=e.target.closest&&e.target.closest('.ann-text');
    if(txt&&!txt.isContentEditable){e.preventDefault();this.textEdit(txt);}
  },
  key(e){
    const ae=document.activeElement;
    const typing=ae&&(ae.tagName==='INPUT'||ae.tagName==='TEXTAREA'||ae.isContentEditable);
    if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&e.key.toLowerCase()==='z'&&!typing){e.preventDefault();this.undo();return;}
    if(((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='y'&&!typing)||((e.ctrlKey||e.metaKey)&&e.shiftKey&&e.key.toLowerCase()==='z'&&!typing)){e.preventDefault();this.redo();return;}
    if(e.key!=='Escape')return;
    if(typing&&ae.classList.contains('ann-text'))return; /* 文字编辑中：先由其自身处理 */
    if($('#confirmPop').classList.contains('open')){e.stopPropagation();this.confirmNo();return;}
    if($('#resetPop').classList.contains('open')){e.stopPropagation();$('#resetPop').classList.remove('open');return;}
    if($('#notePop').classList.contains('open')){e.stopPropagation();this.notePopClose();return;}
  },

  /* ---------- 悬停 3D 倾斜（静态布局，桌面） ---------- */
  tilt(e){
    if(!FINE||RM)return;
    if(!TILT_LAYOUTS.includes(state.layout))return;
    const t=e.target;
    const card=t&&t.closest?t.closest('.card'):null;
    if(this._tiltCard&&this._tiltCard!==card){
      const inner=this._tiltCard.querySelector('.inner');
      if(inner)inner.style.transform='';
      this._tiltCard=null;
    }
    if(!card||card.classList.contains('pre'))return;
    if(card.classList.contains('ann-pick'))return;
    this._tiltCard=card;
    const inner=card.querySelector('.inner');
    if(!inner)return;
    const r=card.getBoundingClientRect();
    if(r.width<4)return;
    const rx=(((e.clientY-r.top)/r.height)-.5)*-7;
    const ry=(((e.clientX-r.left)/r.width)-.5)*9;
    inner.style.transform=`perspective(700px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
  },
};
Ann.load();
(()=>{
  $('#atUndo').addEventListener('click',()=>Ann.undo());
  $('#atRedo').addEventListener('click',()=>Ann.redo());
  $('#atText').addEventListener('click',()=>Ann.addText());
  $('#atReset').addEventListener('click',()=>{
    const pop=$('#resetPop');
    if(pop.classList.contains('open')){pop.classList.remove('open');return;}
    const name=(LAYOUT_SPECS.find(l=>l.id===state.layout)||{}).name||state.layout;
    pop.querySelector('.rp-cur').textContent=name;
    pop.classList.add('open');
  });
  $('#resetPop').addEventListener('click',e=>{
    const b=e.target.closest('button[data-r]');
    if(!b)return;
    $('#resetPop').classList.remove('open');
    Ann.reset(b.dataset.r);
  });
  $('#cpYes').addEventListener('click',()=>Ann.confirmYes());
  $('#cpNo').addEventListener('click',()=>Ann.confirmNo());
  $('#confirmPop .cp-back').addEventListener('click',()=>Ann.confirmNo());
  $('#npSave').addEventListener('click',()=>Ann.notePopSave());
  document.addEventListener('click',e=>{
    if($('#resetPop').classList.contains('open')&&!e.target.closest('#resetPop')&&!e.target.closest('#atReset'))
      $('#resetPop').classList.remove('open');
  });
  $('.lb-notebtn').addEventListener('click',()=>{
    const p=state.view[state.lb.idx];if(p)Ann.notePopOpen(p);
  });
  $('#npText').addEventListener('keydown',e=>{
    if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();Ann.notePopSave();} /* Enter 直接保存，Shift+Enter 换行 */
  });
  /* 时间：日历选择 + 今天/昨天快选 + 手填三合一 */
  $('#npCal').addEventListener('click',()=>{
    const d=$('#npDate');
    try{d.showPicker&&d.showPicker();}catch(err){}
  });
  $('#npDate').addEventListener('change',e=>{
    if(!e.target.value)return;
    const [y,m,dd]=e.target.value.split('-');
    $('#npTime').value=`${y}.${m}.${dd}`;
  });
  $('#npQuick').addEventListener('click',e=>{
    const b=e.target.closest('button[data-t]');if(!b)return;
    const d=new Date();
    if(b.dataset.t==='yesterday')d.setDate(d.getDate()-1);
    $('#npTime').value=Ann.fmtDate(d);
  });
  if(TOUCH_PRIMARY)document.documentElement.dataset.touch='1';
  document.addEventListener('pointerdown',e=>Ann.down(e),true);
  document.addEventListener('pointermove',e=>Ann.move(e),true);
  document.addEventListener('pointermove',e=>Ann.tilt(e));
  document.addEventListener('pointerup',e=>Ann.up(e),true);
  document.addEventListener('pointerup',e=>Ann.up2(e),true);
  document.addEventListener('pointercancel',()=>Ann.cancelPk(),true);
  /* 长按呼出菜单抑制：手机浏览器长按图片会弹系统菜单（保存/新标签打开），
     直接打断长按拖拽——触屏设备照片一律不弹；桌面仅拖拽进行中抑制（保留右键菜单） */
  document.addEventListener('contextmenu',e=>{
    if(e.target.closest&&e.target.closest('.card')&&(TOUCH_PRIMARY||(Ann.pk&&Ann.pk.picked)))e.preventDefault();
  });
  /* 长按拾起后锁住页面滚动：触摸移动被 preventDefault，滚动只在未拾起时可用 */
  document.addEventListener('touchmove',e=>{if(Ann.pk&&Ann.pk.picked)e.preventDefault();},{passive:false});
  document.addEventListener('click',e=>Ann.click(e),true);
  document.addEventListener('dblclick',e=>Ann.dblclick(e),true);
  document.addEventListener('keydown',e=>Ann.key(e),true);
  Ann.syncTools();
})();

/* ================= 样式（拾起/目标高亮/角标/弹层/文字层/工具簇） ================= */
(()=>{
  const st=document.createElement('style');
  st.id='ann-css';
  st.textContent=`
/* 手机上卡片拖拽=排版：卡片不声明 touch-action 限制（直接滑动=滚动页面），
   长按拾起后由 touchmove preventDefault 接管；同时抑制 iOS 长按呼出图片面板 */
.card{-webkit-touch-callout:none}
/* 触屏设备：图片元素对系统长按命中「隐身」——安卓系浏览器长按 http 地址的
   图片会弹原生菜单（保存/新标签，部分浏览器无法用 contextmenu 阻止），
   data URL 与普通地址行为又不同（这就是同布局有的弹有的不弹）。
   手指下不再是 img 元素后，任何浏览器的长按菜单都无从触发；
   拖拽/点按/悬停缩放都绑定在卡片层，不受影响 */
[data-touch] .card .ph img.pic{pointer-events:none}
/* 3D 容器平面拦截点击：preserve-3d 容器（inset:0 的透明平面）会挡住 z<0 卡片的
   命中射线——容器全部放行事件，卡片自身保持可点（外层 wrap 的手势不受影响） */
#ring,#sphere,#helix,#tunnel,#wave,#chimes,#floatScene,#cover{pointer-events:none}
.card{pointer-events:auto;-webkit-touch-callout:none}
.card img{-webkit-user-drag:none}
/* 布局文字：非编辑态不参与长按选择（部分浏览器长按会弹选择菜单） */
.ann-text{user-select:none;-webkit-user-select:none}
.ann-text[contenteditable="true"]{user-select:text;-webkit-user-select:text}
/* 全屏布局容器无滚动空间：触摸手势不交给浏览器（可滚动布局的手指滑动留给页面滚动） */
.ly-layer{touch-action:none}
/* 长按拾起与交换目标高亮 */
.card.ann-pick{z-index:2000 !important;cursor:grabbing;
  filter:drop-shadow(0 22px 34px rgba(0,0,0,.45));transition:none}
.card.ann-pick .inner{transform:scale(1.05) !important}
.card.ann-target{outline:2px solid var(--accent) !important;outline-offset:2px}
/* 有备注的卡片：常显小角标 + 标题与备注摘要直接常显（保存后立刻可见，不必悬停） */
.card.has-note::after{
  content:'✎';position:absolute;top:6px;right:6px;z-index:6;width:18px;height:18px;
  display:grid;place-items:center;font-size:10.5px;color:#fff;border-radius:50%;
  background:color-mix(in srgb,var(--accent) 85%,transparent);
  box-shadow:0 2px 8px rgba(0,0,0,.35);pointer-events:none}
.card.has-note .cap{opacity:1;transform:none}
/* 悬停标题区里的备注行（空则不占位）；cap 允许换行让备注独占一行 */
.card .cap{flex-wrap:wrap}
.card .cap-note{flex-basis:100%;margin-top:3px;font-size:11px;line-height:1.5;letter-spacing:.02em;
  opacity:.88;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.card .cap-note:empty{display:none}
/* 左下角工具簇：撤销/恢复/重置/加文字 */
#annTools{
  position:fixed;left:14px;bottom:calc(88px + env(safe-area-inset-bottom));z-index:31;
  display:flex;gap:6px;padding:6px;border-radius:16px;
  background:var(--dock-bg);border:1px solid var(--dock-border);
  backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px)}
#annTools button{
  width:32px;height:32px;border-radius:10px;display:grid;place-items:center;
  font-size:15px;transition:background .2s,opacity .2s}
#annTools button:hover{background:rgba(255,255,255,.1)}
#annTools button:disabled{opacity:.3;cursor:default}
/* 重置菜单 */
#resetPop{
  position:fixed;left:14px;bottom:calc(134px + env(safe-area-inset-bottom));z-index:39;
  padding:12px 14px;border-radius:16px;width:max-content;max-width:min(92vw,460px);
  background:var(--dock-bg);border:1px solid var(--dock-border);
  backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);
  box-shadow:0 18px 50px rgba(0,0,0,.35)}
#resetPop[hidden],#resetPop:not(.open){display:none}
#resetPop h4{font-size:12px;letter-spacing:.14em;opacity:.65;margin-bottom:10px;font-weight:600}
#resetPop .rp-cur{color:var(--accent)}
#resetPop .rp-row{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:8px 0;font-size:12px}
#resetPop .rp-row>span{opacity:.6;margin-right:2px;letter-spacing:.06em}
#resetPop .rp-row button{height:27px;padding:0 11px;border-radius:999px;font-size:12px;
  box-shadow:inset 0 0 0 1px var(--dock-border);transition:background .2s}
#resetPop .rp-row button:hover{background:rgba(255,255,255,.1)}
#resetPop .rp-big{
  display:block;width:100%;text-align:left;height:36px;padding:0 12px;margin-top:6px;
  border-radius:10px;font-size:12.5px;letter-spacing:.04em;
  box-shadow:inset 0 0 0 1px var(--dock-border);transition:background .2s}
#resetPop .rp-big:hover{background:rgba(255,255,255,.1)}
/* 应用内确认弹层（替代原生 confirm：原生可能被浏览器永久禁止而静默失效） */
#confirmPop{position:fixed;inset:0;z-index:58;display:none}
#confirmPop.open{display:grid;place-items:center}
#confirmPop .cp-back{position:absolute;inset:0;background:rgba(0,0,0,.4);backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px)}
#confirmPop .cp-panel{
  position:relative;width:min(400px,92vw);padding:20px;border-radius:18px;
  background:var(--dock-bg);border:1px solid var(--dock-border);
  backdrop-filter:blur(22px);-webkit-backdrop-filter:blur(22px);
  box-shadow:0 30px 80px rgba(0,0,0,.45);font-size:13.5px;line-height:1.7}
#confirmPop .cp-actions{display:flex;gap:8px;justify-content:flex-end;margin-top:16px}
#confirmPop .cp-actions button{height:34px;padding:0 16px;border-radius:999px;font-size:13px;transition:background .2s,transform .2s}
#confirmPop .cp-actions .ghost{opacity:.75}
#confirmPop .cp-actions .ghost:hover{opacity:1;background:rgba(255,255,255,.09)}
#confirmPop .cp-actions .primary{background:linear-gradient(120deg,var(--accent),var(--accent2));color:#fff;font-weight:600}
#confirmPop .cp-actions .primary:hover{transform:translateY(-1px)}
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
#npTimeRow{position:relative}
#npCal{flex:none;width:32px;height:32px;border-radius:10px;font-size:14px;transition:background .2s}
#npCal:hover{background:rgba(255,255,255,.1)}
#npDate{position:absolute;left:0;bottom:0;width:1px;height:1px;opacity:0;border:0;padding:0;pointer-events:none}
.np-quick{display:flex;gap:6px;margin-top:8px}
.np-quick[hidden]{display:none}
.np-quick button{height:24px;padding:0 11px;border-radius:999px;font-size:11.5px;opacity:.8;
  box-shadow:inset 0 0 0 1px var(--dock-border);transition:opacity .2s,background .2s}
.np-quick button:hover{opacity:1;background:rgba(255,255,255,.08)}
.np-sync{display:flex;align-items:center;gap:6px;margin-top:10px;font-size:12px;opacity:.85;cursor:pointer}
.np-sync input{accent-color:var(--accent)}
.np-actions{display:flex;gap:8px;justify-content:flex-end;margin-top:14px}
.np-actions button{height:34px;padding:0 14px;border-radius:999px;font-size:12.5px;transition:background .2s,transform .2s}
.np-actions .ghost{opacity:.75}.np-actions .ghost:hover{opacity:1;background:rgba(255,255,255,.09)}
.np-actions .primary{background:linear-gradient(120deg,var(--accent),var(--accent2));color:#fff;font-weight:600}
.np-actions .primary:hover{transform:translateY(-1px)}
/* 布局文字：可直接拖动/双击改字；删除钮悬停显示 */
#layoutTexts{position:fixed;inset:0;z-index:46;pointer-events:none}
.ann-text{
  position:absolute;transform:translate(-50%,-50%);max-width:60vw;padding:6px 12px;
  pointer-events:auto;cursor:move;touch-action:none;
  color:var(--text);text-shadow:0 2px 14px rgba(0,0,0,.55),0 0 2px rgba(0,0,0,.3);
  white-space:pre-wrap;line-height:1.4;border-radius:10px}
.ann-text[contenteditable="true"]{cursor:text;outline:2px solid var(--accent);
  background:color-mix(in srgb,var(--dock-bg) 82%,transparent)}
.ann-del{
  position:absolute;top:-9px;right:-9px;width:20px;height:20px;border-radius:50%;display:none;
  place-items:center;font-size:13px;line-height:1;color:#fff;
  background:color-mix(in srgb,#e05575 88%,transparent);box-shadow:0 2px 8px rgba(0,0,0,.4)}
.ann-text:hover .ann-del{display:grid}
.ann-text[contenteditable="true"] .ann-del{display:none}
.ann-text[contenteditable="true"]{pointer-events:auto}
/* 灯箱大图悬停微缩放 */
`;
  document.head.appendChild(st);
})();
