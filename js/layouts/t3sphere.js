'use strict';
/* 星球漫游：站进照片球内部，环绕四周拖拽漫游（three.js 内视角星球） */
let stopT3s=null,T3s=null,Ss={rotY:0,rotX:0,velY:0,velX:0};
function buildT3s(){
  const W=innerWidth;
  state.view=state.photos.slice(0,W<700?22:36);
  const n=state.view.length;if(!n)return;
  T3s=T3.make(document.getElementById('t3sphere'),72);
  Ss.rotY=0;Ss.rotX=0;Ss.velY=0;Ss.velX=0;
  const starColor=new THREE.Color(state.theme.accent||'#bfd0ff');
  T3s.scene.add(T3.stars(360,1500,starColor.getHex(),7));
  const R=880,ga=Math.PI*(3-Math.sqrt(5));
  for(let k=0;k<n;k++){
    const p=state.view[k];
    const y=1-(k+.5)/n*2,r=Math.sqrt(Math.max(0,1-y*y)),th=ga*k;
    const mesh=T3.photoPlane(T3s,p,k,220,150);
    mesh.position.set(Math.cos(th)*r*R,y*R,Math.sin(th)*r*R);
    mesh.lookAt(0,0,0); /* 正面朝球心：相机在球心向外看 */
    T3s.scene.add(mesh);
  }
  T3s.camera.position.set(0,0,0);
  T3.orbitCtl(T3s.el,Ss);
  T3.tapPick(T3s,T3s.camera,(idx,mesh)=>openLightbox(T3.screenRect(T3s,mesh,T3s.camera,280,360),idx));
  if(!stopT3s)stopT3s=makeLoop(t=>t3sFrame(t));
}
function t3sFrame(t){
  if(!T3s)return;
  if(state.lb.open)return;
  T3.fit(T3s);
  Ss.velY*=.94;Ss.velX*=.94;
  Ss.rotY+=.0013+Ss.velY;
  Ss.rotX=clamp(Ss.rotX+Ss.velX,-1.1,1.1);
  T3s.camera.rotation.order='YXZ';
  T3s.camera.rotation.y=Ss.rotY;
  T3s.camera.rotation.x=Ss.rotX;
  if(T3s.renderer)T3s.renderer.render(T3s.scene,T3s.camera);
}
registerLayout({
  id:'t3sphere',name:'星球漫游',ownTap:true,noHover:true,
  svg:'<circle cx="12" cy="12" r="8.5" opacity=".4"/><circle cx="9" cy="9" r="1.6" fill="currentColor" stroke="none"/><circle cx="15" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="10" cy="15.5" r="1.6" fill="currentColor" stroke="none"/><path d="M4 4l2 2M18 20l-2-2" opacity=".6"/>',
  container:'<div id="t3sphereWrap"><div id="t3sphere"></div></div>',
  css:`
body[data-layout=t3sphere]{overflow:hidden}
body[data-layout=t3sphere] #stage,body[data-layout=t3sphere] #hero{display:none}
#t3sphereWrap{position:fixed;left:0;right:0;top:0;bottom:0;display:none;background:#05070f}
body[data-layout=t3sphere] #t3sphereWrap{display:block}
#t3sphere,#t3sphere canvas{width:100%;height:100%;touch-action:none}`,
  build:buildT3s,
  teardown(){if(stopT3s){stopT3s();stopT3s=null;}if(T3s){T3.dispose(T3s);T3s=null;}},
});
