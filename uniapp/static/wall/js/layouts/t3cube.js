'use strict';
/* 悬浮立方：照片立方体群失重翻滚，拖拽旋转星团（three.js） */
let stopT3k=null,T3k=null,Ks={rotY:.4,rotX:-.24,velY:0,velX:0,minX:-.9,maxX:.9};
function buildT3k(){
  const W=innerWidth;
  state.view=state.photos.slice(0,W<700?12:16);
  const n=state.view.length;if(!n)return;
  T3k=T3.make(document.getElementById('t3cube'),55);
  Ks.rotY=.4;Ks.rotX=-.24;Ks.velY=0;Ks.velX=0;
  T3k.scene.add(T3.stars(300,700,new THREE.Color(state.theme.accent||'#bfd0ff').getHex(),2.4));
  for(let k=0;k<n;k++){
    const p=state.view[k];
    const size=130+Math.random()*70;
    const cube=new THREE.Mesh(new THREE.BoxGeometry(size,size,size),
      new THREE.MeshBasicMaterial({color:0x101424}));
    cube.userData.idx=k;
    cube.position.set((Math.random()-.5)*900,(Math.random()-.5)*560,(Math.random()-.5)*760);
    cube.rotation.set(Math.random()*3,Math.random()*3,Math.random()*3);
    cube.userData.spin={x:(Math.random()-.5)*.006,y:(Math.random()-.5)*.008};
    T3.loadTex(p,tex=>{cube.material.map=tex;cube.material.needsUpdate=true;});
    T3k.group.add(cube);
  }
  T3k.scene.add(T3k.group);
  T3k.camera.position.set(0,0,1150);
  T3.orbitCtl(T3k.el,Ks);
  T3.tapPick(T3k,T3k.camera,(idx,mesh)=>openLightbox(T3.screenRect(T3k,mesh,T3k.camera,260,340),idx));
  if(!stopT3k)stopT3k=makeLoop(t=>t3kFrame(t));
}
function t3kFrame(t){
  if(!T3k)return;
  if(state.lb.open)return;
  T3.fit(T3k);
  Ks.velY*=.94;Ks.velX*=.94;
  Ks.rotY+=.0012+Ks.velY;Ks.rotX+=Ks.velX;
  T3k.group.rotation.y=Ks.rotY;T3k.group.rotation.x=Ks.rotX;
  T3k.group.children.forEach(c=>{
    if(!c.userData.spin)return;
    c.rotation.x+=c.userData.spin.x;c.rotation.y+=c.userData.spin.y;
  });
  if(T3k.renderer)T3k.renderer.render(T3k.scene,T3k.camera);
}
registerLayout({
  id:'t3cube',name:'悬浮立方',ownTap:true,noHover:true,
  svg:'<path d="M12 3l7 4v9l-7 4-7-4V7z" opacity=".9"/><path d="M5 7l7 4 7-4M12 11v9" opacity=".5"/>',
  container:'<div id="t3cubeWrap"><div id="t3cube"></div></div>',
  css:`
body[data-layout=t3cube]{overflow:hidden}
body[data-layout=t3cube] #stage,body[data-layout=t3cube] #hero{display:none}
#t3cubeWrap{position:fixed;left:0;right:0;top:0;bottom:0;display:none;background:#060913}
body[data-layout=t3cube] #t3cubeWrap{display:block}
#t3cube,#t3cube canvas{width:100%;height:100%;touch-action:none}`,
  build:buildT3k,
  teardown(){if(stopT3k){stopT3k();stopT3k=null;}if(T3k){T3.dispose(T3k);T3k=null;}},
});
