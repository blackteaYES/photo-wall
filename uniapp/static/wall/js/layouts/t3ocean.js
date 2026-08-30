'use strict';
/* 波光之海：照片漂浮在起伏的波光海面上，拖拽环视（three.js） */
let stopT3o=null,T3o=null,Os={rotY:0,velY:0,rotX:.16,minX:-.05,maxX:.4},Ow={sea:null,wire:null,slots:[]};
const t3oWave=(x,z,t)=>Math.sin(x*.006+t*1.15)*34+Math.sin(z*.0085+t*.85)*26;
function buildT3o(){
  const W=innerWidth;
  state.view=state.photos.slice(0,W<700?15:20);
  const n=state.view.length;if(!n)return;
  T3o=T3.make(document.getElementById('t3ocean'),50);
  Os.rotY=0;Os.velY=0;Os.rotX=.16;
  const fogC=new THREE.Color(state.theme.solid||'#090c1c');
  T3o.scene.fog=new THREE.Fog(fogC,900,2600);
  const starColor=new THREE.Color(state.theme.accent||'#bfd0ff');
  T3o.scene.add(T3.stars(260,900,starColor.getHex(),2.4));
  /* 海面：波动网格 + 发丝线框 */
  Ow.sea=new THREE.Mesh(new THREE.PlaneGeometry(3000,2200,52,36),
    new THREE.MeshBasicMaterial({color:0x0b1630}));
  Ow.sea.rotation.x=-Math.PI/2.1;
  T3o.scene.add(Ow.sea);
  Ow.wire=new THREE.Mesh(Ow.sea.geometry.clone(),
    new THREE.MeshBasicMaterial({color:starColor,wireframe:true,transparent:true,opacity:.16,
      blending:THREE.AdditiveBlending,depthWrite:false}));
  Ow.wire.rotation.x=Ow.sea.rotation.x;
  T3o.scene.add(Ow.wire);
  /* 照片网格漂浮在海面上 */
  const cols=W<700?3:5,pw=W<700?150:190,ph=pw/.95;
  Ow.slots=[];
  const rows=Math.ceil(n/cols);
  for(let k=0;k<n;k++){
    const p=state.view[k],c=k%cols,r=(k/cols)|0;
    const x=(c-(cols-1)/2)*(pw+70),z=-(r-(rows-1)/2)*(ph+80)-100;
    const mesh=T3.photoPlane(T3o,p,k,pw,ph);
    mesh.userData.base={x,y:0,z};
    mesh.userData.idx=k;
    T3o.scene.add(mesh);Ow.slots.push(mesh);
  }
  T3.orbitCtl(T3o.el,Os);
  T3.tapPick(T3o,T3o.camera,(idx,mesh)=>openLightbox(T3.screenRect(T3o,mesh,T3o.camera,260,340),idx));
  if(!stopT3o)stopT3o=makeLoop(t=>t3oFrame(t));
}
function t3oFrame(t){
  if(!T3o)return;
  if(state.lb.open)return;
  T3.fit(T3o);
  const tt=t*.001;
  Os.velY*=.94;Os.rotY+=.0011+Os.velY;
  /* 环视：相机绕海面中心缓动（rotX 抬升视角） */
  const rad=980;
  T3o.camera.position.set(Math.sin(Os.rotY)*rad,150+Os.rotX*700,Math.cos(Os.rotY)*rad);
  T3o.camera.lookAt(0,-40,-160);
  /* 海面顶点波动 */
  const lift=(o,y0,x,z)=>{
    o.position.y=y0+t3oWave(x+400,z-160,tt);
  };
  const waveAt=(x,z)=>t3oWave(x+400,z-160,tt);
  Ow.slots.forEach(m=>{
    const b=m.userData.base;
    lift(m,64,b.x,b.z);
    m.rotation.x=clamp((waveAt(b.x,b.z-40)-waveAt(b.x,b.z+40))*.0016,-.12,.12);
    m.rotation.z=clamp((waveAt(b.x+40,b.z)-waveAt(b.x-40,b.z))*.0016,-.12,.12);
  });
  /* 网格顶点同步波动（线框与海面共享几何） */
  const geo=Ow.sea.geometry,pos=geo.attributes.position;
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i);
    pos.setZ(i,t3oWave(x+400,-y-160,tt));
  }
  pos.needsUpdate=true;geo.computeVertexNormals();
  if(T3o.renderer){T3o.renderer.render(T3o.scene,T3o.camera);}
}
/* 简易 0..1 限幅 */
function Clamp01(v){return v<0?0:v>1?1:v;}
registerLayout({
  id:'t3ocean',name:'波光之海',ownTap:true,noHover:true,
  svg:'<path d="M3 15c2.5-3 5-3 7.5 0s5 3 7.5 0 3-2.5 3-2.5" opacity=".9"/><path d="M3 19c2.5-3 5-3 7.5 0s5 3 7.5 0" opacity=".5"/><rect x="9" y="3" width="6" height="6" rx="1" opacity=".8"/>',
  container:'<div id="t3oceanWrap"><div id="t3ocean"></div></div>',
  css:`
body[data-layout=t3ocean]{overflow:hidden}
body[data-layout=t3ocean] #stage,body[data-layout=t3ocean] #hero{display:none}
#t3oceanWrap{position:fixed;left:0;right:0;top:0;bottom:0;display:none;background:#05091a}
body[data-layout=t3ocean] #t3oceanWrap{display:block}
#t3ocean,#t3ocean canvas{width:100%;height:100%;touch-action:none}`,
  build:buildT3o,
  teardown(){if(stopT3o){stopT3o();stopT3o=null;}if(T3o){T3.dispose(T3o);T3o=null;}},
});
