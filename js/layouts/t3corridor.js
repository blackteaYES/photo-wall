'use strict';
/* 时空长廊：照片挂满双侧廊壁向前穿行（three.js 真三维 + 地网格 + 雾） */
let stopT3c=null,T3c=null,Cz=0;
function buildT3c(){
  const W=innerWidth;
  state.view=state.photos.slice(0,W<700?18:32);
  const n=state.view.length;if(!n)return;
  T3c=T3.make(document.getElementById('t3corridor'),62);
  const fogC=new THREE.Color(state.theme.solid||'#090c1c');
  T3c.scene.fog=new THREE.Fog(fogC,700,2900);
  T3c.scene.background=fogC;
  /* 地网格与顶网格 */
  const grid=new THREE.GridHelper(4200,42,0x3a4a7a,0x232c4a);
  grid.position.y=-330;T3c.scene.add(grid);
  const pw=250,ph=pw/.92;
  const depth=Math.ceil(n/2)*(ph+160)+800;
  for(let k=0;k<n;k++){
    const p=state.view[k],side=k%2?1:-1,row=(k/2)|0;
    const mesh=T3.photoPlane(T3c,p,k,pw,ph);
    mesh.position.set(side*330,-60,-row*(ph+160)-300);
    mesh.rotation.y=side*-.42; /* 微微内倾朝向走道 */
    T3c.scene.add(mesh);
  }
  T3c.camera.position.set(0,-40,520);
  T3.orbitCtl(T3c.el,{rotY:0,rotX:0,velY:0,velX:0,minX:-.2,maxX:.2});
  T3.tapPick(T3c,T3c.camera,(idx,mesh)=>openLightbox(T3.screenRect(T3c,mesh,T3c.camera,260,340),idx));
  if(!stopT3c)stopT3c=makeLoop(t=>t3cFrame(t));
}
function t3cFrame(t){
  if(!T3c)return;
  if(state.lb.open)return;
  T3.fit(T3c);
  const rows=Math.ceil(state.view.length/2),cycle=rows*(250/.92+160)+800;
  /* 席位循环：越过相机后肩即回收到最远端 */
  T3c.scene.children.forEach(o=>{
    if(o.userData.idx===undefined)return;
    if(o.position.z>820)o.position.z-=cycle;
    if(o.position.z<-cycle+300)o.position.z+=cycle;
  });
  T3c.camera.position.z=520+Math.sin(t*.0004)*40;
  T3c.camera.position.y=-40+Math.sin(t*.0006)*18;
  if(T3c.renderer)T3c.renderer.render(T3c.scene,T3c.camera);
}
registerLayout({
  id:'t3corridor',name:'时空长廊',ownTap:true,noHover:true,
  svg:'<path d="M4 20L8 6l4 4 4-4 4 14" opacity=".9"/><path d="M9 20v-5M15 20v-5" opacity=".5"/><path d="M3 20h18" opacity=".6"/>',
  container:'<div id="t3corridorWrap"><div id="t3corridor"></div></div>',
  css:`
body[data-layout=t3corridor]{overflow:hidden}
body[data-layout=t3corridor] #stage,body[data-layout=t3corridor] #hero{display:none}
#t3corridorWrap{position:fixed;left:0;right:0;top:0;bottom:0;display:none}
body[data-layout=t3corridor] #t3corridorWrap{display:block}
#t3corridor,#t3corridor canvas{width:100%;height:100%;touch-action:none}`,
  build:buildT3c,
  teardown(){if(stopT3c){stopT3c();stopT3c=null;}if(T3c){T3.dispose(T3c);T3c=null;}},
});
