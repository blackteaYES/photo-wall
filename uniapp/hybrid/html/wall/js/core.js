'use strict';
/* ================= 全局状态 ================= */
/* 相册服务器地址（同源网页版为空串；App 壳/异地 H5 经 ?server= 注入，见 pw-env.js） */
const PW_SERVER=window.PW_SERVER||'';
const state={
  photos:[],view:[],cards:[],layout:'gallery',theme:THEMES[1],bgPhoto:null,
  tempo:'std',prevTempo:'std',holdMs:2600,bgBlur:16,
  ring:{rot:-14,vel:0,drag:false,lastDx:0,
        phase:'settle',holdT:0,moveFrom:-14,moveTo:0,moveT:0,window:78},
  cf:{pos:0,vel:0,drag:false,phase:'settle',holdT:0,moveFrom:0,moveTo:0,moveT:0},
  sphere:{rotY:0,rotX:-.18,vel:0,drag:false,lastDx:0},
  hx:{rot:0,vel:0,drag:false},
  tl:{idx:0,drag:false,holdT:0},
  tn:{cam:0,vel:0,hold:false},
  fe:{rot:0,vel:0,drag:false},
  wv:{cam:0,vel:0,hold:false},
  cinema:{idx:-1,holdT:0},
  lb:{idx:-1,open:false,closing:false,closeTimer:0,stripTimer:0},
  objUrls:[],
};
const tempoMove=hold=>clamp(Math.sqrt(2600/hold)*.02,.012,.036);
const tempoCfg=()=>state.tempo==='custom'?{hold:state.holdMs,move:tempoMove(state.holdMs)}:(TEMPOS[state.tempo]||TEMPOS.std);
/* 连续运动型布局（星球/螺旋塔/时光隧道/波浪海/风铃/漂浮星群）：
   与轮播布局共用节奏档与自定义停留时长，时长越长动得越慢（2600ms 为基准 1×） */
const CONTINUOUS=['sphere','helix','tunnel','wave','chime','float'];
const speedMul=()=>state.tempo==='pause'?0
  :state.tempo==='slow'?.55
  :state.tempo==='fast'?1.8
  :state.tempo==='custom'?clamp(2600/state.holdMs,.3,3.3)
  :1;
const RING_P=2600,ringScale=e=>.6+.44*e; /* 透视距离与景深缩放曲线（半径求解与渲染共用） */

/* ================= 顶栏提示 ================= */
let toastT=0;
function toast(msg){
  const el=$('#toast');el.hidden=false;el.textContent=msg;el.classList.add('show');
  clearTimeout(toastT);toastT=setTimeout(()=>{el.classList.remove('show');},1600);
}

/* ================= 背景交叉淡入 ================= */
let bgFront=true;
function crossfadeBG(t){
  const showing=bgFront?$('#bgA'):$('#bgB'), hidden=bgFront?$('#bgB'):$('#bgA');
  hidden.style.backgroundImage=[t.texture,t.gradient].filter(Boolean).join(',')||'none';
  hidden.style.backgroundColor=t.solid;
  hidden.classList.add('show');showing.classList.remove('show');
  bgFront=!bgFront;
  document.documentElement.style.setProperty('--bg-solid',t.solid);
}

/* ================= 指针视差（极光 + 画廊倾角） ================= */
const PXM={tx:0,ty:0,cx:0,cy:0,loop:null,lx:1e9,ly:1e9};
PXM.init=function(){
  if(!FINE||RM)return;
  addEventListener('pointermove',e=>{
    this.tx=e.clientX/innerWidth*2-1;this.ty=e.clientY/innerHeight*2-1;
  });
  this.loop=makeLoop(()=>{
    this.cx+=(this.tx-this.cx)*.04;this.cy+=(this.ty-this.cy)*.04;
    if(Math.abs(this.cx-this.lx)<.001&&Math.abs(this.cy-this.ly)<.001)return; /* 静止时不写样式 */
    if(document.body.classList.contains('lb-open'))return; /* 预览中不写背景变换：backdrop 底图保持静止，避免全屏重模糊 */
    this.lx=this.cx;this.ly=this.cy;
    $('#blobs').style.transform=`translate(${(this.cx*14).toFixed(1)}px,${(this.cy*10).toFixed(1)}px)`;
    if(state.layout==='ring')
      $('#ring').style.transform=`rotateX(${(-8+this.cy*2.4).toFixed(2)}deg) rotateZ(${(-this.cx*1.1).toFixed(2)}deg)`;
  });
};

/* ================= 时光画幕：照片模糊背景 ================= */
const PB={front:true,
  set(p){
    const src=(p&&(p.disp||p.src));if(!src)return;
    const a=$('#photoBg .pb.a'),b=$('#photoBg .pb.b');
    const showing=this.front?a:b, hidden=this.front?b:a;
    hidden.style.backgroundImage=`url("${src}")`;
    hidden.classList.add('show');showing.classList.remove('show');
    this.front=!this.front;state.bgPhoto=p;
  },
};

/* ================= 主题应用 ================= */
function applyTheme(id,announce=true){
  const t=THEMES.find(t=>t.id===id)||THEMES[1];
  const first=state.theme.id!==t.id;
  state.theme=t;
  document.body.dataset.theme=id;
  document.body.dataset.skin=t.skin||'hairline';
  const r=document.documentElement.style;
  r.setProperty('--accent',t.accent);r.setProperty('--accent2',t.accent2);
  r.setProperty('--text',t.text);r.setProperty('--dock-bg',t.dock);
  r.setProperty('--dock-border',t.dockBorder);r.setProperty('--lb-back',t.lb);
  r.setProperty('--vig',t.vig);r.setProperty('--blob-op',t.blobOp);
  r.setProperty('--grain-op',t.grain);
  crossfadeBG(t);FX.set(t.particle);updateSheet();
  $('#themeName').textContent=t.name;
  $('#metaTheme').textContent=t.name;
  if(t.id==='photo'&&!state.bgPhoto){ /* 首次进入画幕主题：自动取第一张，提示可换 */
    const p=state.photos[0]||state.view[0];
    if(p)PB.set(p);
  }
  if(announce&&first){
    toast(t.id==='photo'?'🖼 时光画幕 · 右上角「更换背景」可选照片和模糊':`${t.emoji} ${t.name}`);
    FX.burst(innerWidth/2,innerHeight*.56);
    if(!RM)$('#flash').animate([{opacity:0},{opacity:.16},{opacity:0}],{duration:420,easing:'ease-out'});
  }
}

/* ================= 照片数据装载 ================= */
/* 预生成两张派生图：
   thumb: 24px 微缩图，放大后天然模糊 → 铺底零成本
   disp:  长边 ≤1000px 的显示图 → 避免整页解码 4000px 原图 */
function deriveVariants(img){
  const w=img.naturalWidth,h=img.naturalHeight;
  try{
    const c1=document.createElement('canvas');
    const s1=24/Math.max(w,h);
    c1.width=Math.max(1,Math.round(w*s1));c1.height=Math.max(1,Math.round(h*s1));
    const g1=c1.getContext('2d');
    g1.drawImage(img,0,0,c1.width,c1.height);
    g1.fillStyle='rgba(0,0,0,.12)';g1.fillRect(0,0,c1.width,c1.height);
    const thumb=c1.toDataURL('image/jpeg',.6);
    /* 灯箱缩略条用的中图：24px 放大会糊 */
    const s3=160/Math.max(w,h);
    const c3=document.createElement('canvas');
    c3.width=Math.max(1,Math.round(w*s3));c3.height=Math.max(1,Math.round(h*s3));
    c3.getContext('2d').drawImage(img,0,0,c3.width,c3.height);
    const mid=c3.toDataURL('image/jpeg',.72);
    let disp=img.src;
    if(Math.max(w,h)>1400){
      const s2=1000/Math.max(w,h);
      const c2=document.createElement('canvas');
      c2.width=Math.round(w*s2);c2.height=Math.round(h*s2);
      c2.getContext('2d').drawImage(img,0,0,c2.width,c2.height);
      disp=c2.toDataURL('image/jpeg',.85);
    }
    return{thumb,disp,mid};
  }catch(e){return{thumb:img.src,disp:img.src,mid:img.src};}
}
function probeImage(src){
  return new Promise(res=>{
    const im=new Image();
    im.onload=()=>{
      const v=deriveVariants(im);
      res({ok:true,src,ratio:(im.naturalWidth/im.naturalHeight)||1,thumb:v.thumb,mid:v.mid,disp:v.disp});
    };
    im.onerror=()=>res({ok:false});
    im.src=src;
  });
}
function nameFromFile(f){return nameFromFileName(f.name);}
function nameFromFileName(n){return decodeURIComponent(n).replace(/\.[^.]+$/,'').replace(/[_-]+/g,' ').trim();}
function nameFromURL(u){
  try{const n=decodeURIComponent(new URL(u).pathname.split('/').pop()||'');
    return n.replace(/\.[^.]+$/,'').replace(/[_-]+/g,' ').trim();
  }catch(e){return '';}
}
async function loadFromDir(){
  if(!PW_SERVER&&!/^https?:$/.test(location.protocol))return[];
  try{
    const res=await fetch(PW_SERVER+'photos/');
    if(!res.ok)return[];
    const doc=new DOMParser().parseFromString(await res.text(),'text/html');
    const seen=new Set();const urls=[];
    for(const a of doc.querySelectorAll('a')){
      const href=a.getAttribute('href');
      if(!href||/\/(\?\S*)?$/.test(href))continue;
      if(!/\.(jpe?g|png|webp|gif|avif|bmp|svg)(\?\S*)?$/i.test(href))continue;
      const u=new URL(href,res.url||location.href+'photos/').href;
      if(!seen.has(u)){seen.add(u);urls.push(u);}
    }
    urls.sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}));
    const out=[];
    for(const u of urls.slice(0,120)){
      const p=await probeImage(u);
      if(p.ok)out.push({id:u,kind:'img',src:u,ratio:p.ratio,thumb:p.thumb,mid:p.mid,disp:p.disp,title:nameFromURL(u),date:''});
    }
    return out;
  }catch(e){return[];}
}
/* 上传到 photo-wall 服务器写入 photos/（返回稳定 URL；失败返回 null → 走 blob/IDB 兜底） */
async function uploadToServer(f){
  if(!PW_SERVER&&!/^https?:$/.test(location.protocol))return null;
  try{
    const res=await fetch(PW_SERVER+'upload?name='+encodeURIComponent(f.name),{method:'POST',body:f,headers:{'x-pw-size':String(f.size)}});
    if(!res.ok)return null;
    const j=await res.json();
    return j&&j.ok?new URL('photos/'+encodeURIComponent(j.name),(PW_SERVER||location.href)).href:null;
  }catch(e){return null;}
}
async function filesToPhotos(files){
  const imgs=[...files].filter(f=>f.type.startsWith('image/'));
  const out=[];let lost=false;
  for(const f of imgs.slice(0,120)){
    /* 优先上传到 photos/（永久保存）；失败则 blob + IndexedDB 兜底 */
    const stable=await uploadToServer(f);
    const probeSrc=stable||URL.createObjectURL(f);
    const p=await probeImage(probeSrc);
    if(!p.ok){if(!stable)URL.revokeObjectURL(probeSrc);continue;}
    if(stable){
      out.push({id:stable,kind:'img',src:stable,ratio:p.ratio,thumb:p.thumb,mid:p.mid,disp:p.disp,title:nameFromFile(f),date:''});
    }else{
      lost=true;state.objUrls.push(probeSrc);
      const key='idb·'+f.name+'·'+f.size+'·'+f.lastModified; /* 同文件稳定键，重导不重复 */
      IDB.save({id:key,name:f.name,type:f.type,blob:f,addedAt:Date.now()});
      out.push({id:key,kind:'img',src:probeSrc,ratio:p.ratio,thumb:p.thumb,mid:p.mid,disp:p.disp,title:nameFromFile(f),date:''});
    }
  }
  if(lost)toast(imgs.length?'⚠ 部分照片未能持久保存（仅本次会话有效）':'⚠ 未能读取图片');
  return out;
}
/* IndexedDB 里的兜底照片 → 重建 objectURL 走同一探测流程 */
async function loadFromIdb(){
  const rows=await IDB.all();
  const out=[];
  for(const r of rows){
    const url=URL.createObjectURL(r.blob);
    const p=await probeImage(url);
    if(p.ok){
      state.objUrls.push(url);
      out.push({id:r.id,kind:'img',src:url,ratio:p.ratio,thumb:p.thumb,mid:p.mid,disp:p.disp,title:nameFromFileName(r.name),date:''});
    }else IDB.remove(r.id);
  }
  return out;
}
/* 导入合并：已有真实照片保留（按 id 去重），占位演示图直接替换 */
function addPhotos(list){
  if(!list.length)return;
  const cur=state.photos.some(p=>p.kind==='grad')?[]:state.photos;
  const seen=new Set(cur.map(p=>p.id));
  setPhotos([...cur,...list.filter(p=>!seen.has(p.id))]);
}
function setPhotos(list,announce=true,entrance=true){
  const ih=document.getElementById('importHint');if(ih)ih.hidden=true;
  /* 只回收新列表不再引用的 objectURL（合并导入时保留照片的 blob 仍被引用） */
  const keep=new Set(list.map(p=>p.src));
  state.objUrls.forEach(u=>{if(!keep.has(u))URL.revokeObjectURL(u);});
  state.objUrls=state.objUrls.filter(u=>keep.has(u));
  state.photos=list;
  const n=list.length;
  $('#count-chip').textContent=n?`${n} 个瞬间`:'';
  $('#metaCount').innerHTML=n?`共 <b>${n}</b> 幅`:'—';
  if(state.bgPhoto&&!list.some(p=>p.id===state.bgPhoto.id)){
    state.bgPhoto=null; /* 原背景照片已不在列表，重新取 */
    if(state.theme.id==='photo'&&list[0])PB.set(list[0]);
  }
  rebuild(entrance);
  if(announce)toast(`📷 已载入 ${n} 张照片`);
}
