'use strict';
/* 螺旋星系：双旋臂照片星系 + 星尘粒子，拖拽惯性旋转（three.js） */
let stopT3g=null,T3g=null,Gx=null,Gs={rotY:.6,rotX:-.42,velY:0,minX:-.9,maxX:.9};
function buildT3g(){
  const W=innerWidth;
  state.view=state.photos.slice(0,W<700?22:36);
  const n=state.view.length;if(!n)return;
  Gx=T3.make(document.getElementById('t3galaxy'),55);
  Gs.rotY=.6;Gs.rotX=-.42;Gs.velY=0;
  Gx.scene.fog=new THREE.Fog(0x070a18,1400,3600);
  const starColor=new THREE.Color(state.theme.accent||'#bfd0ff');
  Gx.group.add(T3.stars(420,780,starColor.getHex(),2.6));
  const arms=2,turns=.55;
  for(let k=0;k<n;k++){
    const p=state.view[k],arm=k%arms;
    const t=k/n,r=130+t*760,a=r*.02*turns*6.283/Math.max(1,turns)+arm*Math.PI+(t*turns*6.283);
    const mesh=T3.photoPlane(Gx,p,k,170,118);
    mesh.position.set(Math.cos(a)*r,(Math.random()-.5)*70,Math.sin(a)*r);
    mesh.lookAt(0,0,0);
    Gx.group.add(mesh);
  }
  Gx.scene.add(Gx.group);
  Gx.camera.position.set(0,560,980);Gx.camera.lookAt(0,0,0);
  T3.orbitCtl(Gx.el,Gs);
  T3.tapPick(Gx,Gx.camera,(idx,mesh)=>openLightbox(T3.screenRect(Gx,mesh,Gx.camera,260,340),idx));
  if(!stopT3g)stopT3g=makeLoop(t=>t3gFrame(t));
}
function t3gFrame(t){
  if(!Gx)return;
  if(state.lb.open)return;
  T3.fit(Gx);
  Gs.velY*=.94;
  Gs.rotY+=.0011+Gs.velY;
  Gx.group.rotation.y=Gs.rotY;
  Gx.group.rotation.x=Gs.rotX;
  if(Gx.renderer)Gx.renderer.render(Gx.scene,Gx.camera);
}
registerLayout({
  id:'t3galaxy',name:'螺旋星系',ownTap:true,noHover:true,
  svg:'<circle cx="12" cy="12" r="2" fill="currentColor" stroke="none"/><path d="M12 12c3-4 8-3 9 1M12 12c-3 4-8 3-9-1M12 12c4 3 3 8-1 9M12 12c-4-3-3-8 1-9" opacity=".8"/><circle cx="12" cy="12" r="8.5" opacity=".35"/>',
  container:'<div id="t3galaxyWrap"><div id="t3galaxy"></div></div>',
  css:`
body[data-layout=t3galaxy]{overflow:hidden}
body[data-layout=t3galaxy] #stage,body[data-layout=t3galaxy] #hero{display:none}
#t3galaxyWrap{position:fixed;left:0;right:0;top:0;bottom:0;display:none;background:#070a18}
body[data-layout=t3galaxy] #t3galaxyWrap{display:block}
#t3galaxy,#t3galaxy canvas{width:100%;height:100%;touch-action:none}`,
  build:buildT3g,
  teardown(){if(stopT3g){stopT3g();stopT3g=null;}if(Gx){T3.dispose(Gx);Gx=null;}},
});
