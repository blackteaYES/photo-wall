'use strict';
/* ================= 布局注册中心 =================
   每个布局一个文件（js/layouts/<id>.js），文件末尾调用：
     registerLayout({
       id:'xxx', name:'菜单名', svg:'<svg 内部元素>',   // 菜单元数据
       ownTap:true,      // 自行处理点按（容器/卡片 setPointerCapture 时必须声明）
       noHover:true,     // 关闭通用悬停效果（呼吸放大/细线/标题）
       noCap:true,       // 仅关闭悬停标题
       css:`...`,        // 本布局专属 CSS（自动注入 <style>）
       container:`<div id="xxxWrap">...</div>`, // 容器 HTML（自动注入 #layoutRoot）
       init(){...},      // 容器级交互绑定（注入后调用一次）
       build(entrance){...},   // 构建卡片（必填）
       teardown(){...},  // 清理动画循环等（切走时调用）
     });
   菜单顺序 = 各文件在 index.html 中的加载顺序。
   新增布局：复制 _template.js 改造，无需改动任何其他文件。 */
const LAYOUT_SPECS=[];
const Layouts=Object.create(null);
function registerLayout(spec){
  if(!spec||!spec.id||!spec.build){console.warn('[布局] 注册缺少 id/build',spec);return;}
  if(Layouts[spec.id]){console.warn('[布局] 重复注册',spec.id);return;}
  if(spec.css){
    const st=document.createElement('style');
    st.id='layout-css-'+spec.id;
    st.textContent=spec.css;
    document.head.appendChild(st);
  }
  if(spec.container){
    const root=document.getElementById('layoutRoot');
    if(root){
      root.insertAdjacentHTML('beforeend',spec.container);
      const el=root.lastElementChild;
      if(el)el.classList.add('ly-layer'); /* 受控层级：内部 preserve-3d 合成不越界 */
    }
    else console.warn('[布局] #layoutRoot 不存在，无法注入容器',spec.id);
  }
  if(spec.init)spec.init();
  LAYOUT_SPECS.push(spec);
  Layouts[spec.id]=spec;
}
