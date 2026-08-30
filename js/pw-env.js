'use strict';
/* ================= 服务器地址环境 =================
   网页版同源时无感（PW_SERVER 为空串，行为与原先完全一致）。
   App 壳 / 异地 H5 通过 URL 参数注入相册服务器地址：
     index.html?server=http://192.168.1.5:8137
   （由 uniapp 壳的 ⚙ 配置按钮拼接，见 uniapp/pages/index/index.vue）
   设置后：照片目录列表与上传都指向该服务器（需服务器开启 CORS，见 server.js）。 */
(()=>{
  let srv='';
  try{
    srv=new URLSearchParams(location.search).get('server')||'';
  }catch(e){}
  if(!srv){
    try{srv=localStorage.getItem('pwServer')||'';}catch(e){}
  }
  /* 容错：允许不带协议的局域网地址，自动补 http:// */
  if(srv&&!/^https?:\/\//i.test(srv))srv='http://'+srv;
  if(srv&&!/\/$/.test(srv))srv+='/';
  window.PW_SERVER=srv;
})();
