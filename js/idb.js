'use strict';
/* ================= IndexedDB 兜底存储 =================
   file:// 双击打开或上传失败时，把导入的照片原始文件存进浏览器，
   下次启动重建 objectURL，照片跨刷新保留。失败一律静默降级为"仅本次会话"。 */
const IDB={
  db:null,
  open(){
    return new Promise(res=>{
      if(!('indexedDB' in window))return res(null);
      let rq;
      try{rq=indexedDB.open('photo-wall',1);}catch(e){return res(null);}
      rq.onupgradeneeded=()=>{rq.result.createObjectStore('photos',{keyPath:'id'});};
      rq.onsuccess=()=>{this.db=rq.result;res(this.db);};
      rq.onerror=()=>res(null);
      rq.onblocked=()=>res(null);
    });
  },
  save(rec){
    return new Promise(res=>{
      if(!this.db)return res(false);
      try{
        const tx=this.db.transaction('photos','readwrite');
        tx.objectStore('photos').put(rec);
        tx.oncomplete=()=>res(true);
        tx.onerror=()=>res(false);
      }catch(e){res(false);}
    });
  },
  all(){
    return new Promise(res=>{
      if(!this.db)return res([]);
      try{
        const rq=this.db.transaction('photos').objectStore('photos').getAll();
        rq.onsuccess=()=>res(rq.result||[]);
        rq.onerror=()=>res([]);
      }catch(e){res([]);}
    });
  },
  remove(id){
    return new Promise(res=>{
      if(!this.db)return res(false);
      try{
        const tx=this.db.transaction('photos','readwrite');
        tx.objectStore('photos').delete(id);
        tx.oncomplete=()=>res(true);
        tx.onerror=()=>res(false);
      }catch(e){res(false);}
    });
  },
};
