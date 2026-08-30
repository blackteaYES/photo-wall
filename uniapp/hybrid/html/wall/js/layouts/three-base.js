'use strict';
/* ================= three.js 3D 布局共享基座 =================
   为 t3* 布局提供：渲染器/相机装配、照片纹理、惯性轨道视角、
   点按拾取（开灯箱）、窗口自适应与销毁。
   约定：照片以 PlaneMesh 呈现并携带 userData.idx（state.view 下标），
   点按经由射线拾取打开灯箱预览。 */
const T3={
  /* 装配：容器元素 → {el,renderer,scene,camera,group,ray,stop} */
  make(el,fov=55){
    const w=Math.max(2,el.clientWidth),h=Math.max(2,el.clientHeight);
    const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.75));
    renderer.setSize(w,h);
    renderer.outputEncoding=THREE.sRGBEncoding;
    renderer.domElement.style.display='block';
    renderer.domElement.style.touchAction='none';
    el.appendChild(renderer.domElement);
    const camera=new THREE.PerspectiveCamera(fov,w/h,.1,6000);
    return {el,renderer,scene:new THREE.Scene(),camera,
      group:new THREE.Group(),ray:new THREE.Raycaster(),_stop:false,_w:w,_h:h};
  },
  /* 尺寸自适应（帧内检查，变化才重设） */
  fit(G){
    const w=G.el.clientWidth,h=G.el.clientHeight;
    if(w>2&&h>2&&(Math.abs(w-G._w)>1||Math.abs(h-G._h)>1)){
      G._w=w;G._h=h;
      G.renderer.setSize(w,h);
      G.camera.aspect=w/h;G.camera.updateProjectionMatrix();
    }
  },
  /* 照片纹理：disp 优先，长边压到 512（移动端 GPU 友好），加载完成回调解码。
     crossOrigin=anonymous：跨源照片（App 壳指向局域网服务器）必须带 CORS 授权，
     否则 WebGL 拒绝上传像素 → 只剩材质底色（深色场景里等于隐形）。
     渐变占位卡（演示模式）绘出彩色渐变+emoji 纹理。
     白边相框烘焙进纹理：深色场景里照片轮廓清晰 */
  loadTex(p,onReady){
    /* 渐变占位卡（演示模式）：直接绘彩色渐变+emoji 纹理 */
    if(p.kind==='grad'){
      const c=document.createElement('canvas');
      c.width=256;c.height=192;
      const g=c.getContext('2d');
      const gr=g.createLinearGradient(0,0,c.width,c.height);
      gr.addColorStop(0,p.g1||'#334155');gr.addColorStop(1,p.g2||'#64748b');
      g.fillStyle=gr;g.fillRect(0,0,c.width,c.height);
      if(p.emoji){g.font='96px serif';g.textAlign='center';g.textBaseline='middle';g.fillText(p.emoji,128,100);}
      const tex0=new THREE.CanvasTexture(c);
      tex0.encoding=THREE.sRGBEncoding;
      onReady(tex0,4/3);
      return;
    }
    const im=new Image();
    im.crossOrigin='anonymous';
    im.onload=()=>{
      const s=Math.min(1,512/Math.max(im.naturalWidth,im.naturalHeight));
      const c=document.createElement('canvas');
      c.width=Math.max(2,Math.round(im.naturalWidth*s)+10);
      c.height=Math.max(2,Math.round(im.naturalHeight*s)+10);
      const g=c.getContext('2d');
      g.fillStyle='#f7f3ea';g.fillRect(0,0,c.width,c.height);
      g.drawImage(im,5,5,c.width-10,c.height-10);
      const tex=new THREE.CanvasTexture(c);
      tex.encoding=THREE.sRGBEncoding;
      tex.anisotropy=4;
      onReady(tex,im.naturalWidth/im.naturalHeight);
    };
    im.src=p.mid||p.disp||p.src;
  },
  /* 照片平面：携带 userData.idx，等待纹理（先给可辨的占位色）；双面材质保证任意视角可见可点 */
  photoPlane(G,p,idx,w,h){
    const mat=new THREE.MeshBasicMaterial({color:0x39466b,side:THREE.DoubleSide});
    const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat);
    mesh.userData.idx=idx;
    T3.loadTex(p,tex=>{
      if(mat.map)return;
      mat.map=tex;mat.needsUpdate=true;
    });
    return mesh;
  },
  /* 星尘粒子（圆形贴图点云） */
  stars(n,spread,color=0xbfd0ff,size=2.2){
    const g=new THREE.BufferGeometry();
    const pos=new Float32Array(n*3);
    for(let i=0;i<n;i++){
      pos[i*3]=(Math.random()-.5)*spread*2.6;
      pos[i*3+1]=(Math.random()-.5)*spread*1.6;
      pos[i*3+2]=(Math.random()-.5)*spread*2.6;
    }
    g.setAttribute('position',new THREE.BufferAttribute(pos,3));
    const cv=document.createElement('canvas');cv.width=cv.height=32;
    const c=cv.getContext('2d');
    const gr=c.createRadialGradient(16,16,0,16,16,16);
    gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(1,'rgba(255,255,255,0)');
    c.fillStyle=gr;c.fillRect(0,0,32,32);
    const m=new THREE.PointsMaterial({size,map:new THREE.CanvasTexture(cv),transparent:true,
      opacity:.8,depthWrite:false,blending:THREE.AdditiveBlending,color});
    return new THREE.Points(g,m);
  },
  /* 惯性轨道视角：拖拽旋转 + 自动巡游 + 阻尼（移动端/桌面通用） */
  orbitCtl(el,st){
    let px=0,py=0,drag=false;
    el.style.cursor='grab';
    el.addEventListener('pointerdown',e=>{
      drag=true;px=e.clientX;py=e.clientY;st.velX=st.velY=0;
      el.style.cursor='grabbing';
      el.setPointerCapture&&el.setPointerCapture&&(()=>{try{el.setPointerCapture(e.pointerId);}catch(err){}})();
    });
    el.addEventListener('pointermove',e=>{
      if(!drag)return;
      st.velY=(e.clientX-px)*.005;st.velX=(e.clientY-py)*.004;
      st.rotY+=st.velY;st.rotX=clamp(st.rotX+st.velX,st.minX??.5,st.maxX??.9);
      px=e.clientX;py=e.clientY;
    });
    const end=()=>{drag=false;el.style.cursor='grab';};
    el.addEventListener('pointerup',end);
    el.addEventListener('pointercancel',end);
  },
  /* 点按拾取：位移 ≤6px 的按下/抬起视为点按（不限时长：慢速点按/节流环境均兼容），
     射线取最近照片 → 回调下标 */
  tapPick(G,camera,onPick){
    let sx=0,sy=0;
    G.el.addEventListener('pointerdown',e=>{sx=e.clientX;sy=e.clientY;});
    G.el.addEventListener('pointerup',e=>{
      if(Math.abs(e.clientX-sx)>6||Math.abs(e.clientY-sy)>6)return;
      const r=G.renderer.domElement.getBoundingClientRect();
      const v=new THREE.Vector2(((e.clientX-r.x)/r.width)*2-1,-((e.clientY-r.y)/r.height)*2+1);
      G.ray.setFromCamera(v,camera);
      const hits=G.ray.intersectObjects(G.group.children,false);
      if(hits.length&&hits[0].object.userData.idx!==undefined)onPick(hits[0].object.userData.idx,hits[0].object);
    });
  },
  /* 销毁：释放 GPU 资源与 DOM */
  dispose(G){
    G._stop=true;
    G.scene.traverse(o=>{
      o.geometry&&o.geometry.dispose&&o.geometry.dispose();
      const m=o.material;
      if(m){m.map&&m.map.dispose&&m.map.dispose();m.dispose&&m.dispose();}
    });
    G.renderer.dispose();
    G.renderer.domElement.parentNode&&G.renderer.domElement.parentNode.removeChild(G.renderer.domElement);
  },
  /* 把 3D 对象投影为屏幕矩形（灯箱起飞起点用） */
  screenRect(G,obj,camera,w=300,h=400){
    const v=new THREE.Vector3();
    obj.getWorldPosition(v);v.project(camera);
    return {querySelector:()=>({getBoundingClientRect:()=>({
      left:(v.x*.5+.5)*G.el.clientWidth-w/2,
      top:(-v.y*.5+.5)*G.el.clientHeight-h/2,
      width:w,height:h})})};
  },
};
