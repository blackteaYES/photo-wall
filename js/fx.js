'use strict';
/* ================= 粒子引擎（粒子颜色跟随主题 accent） ================= */
const FX={
  c:null,ctx:null,ps:[],bursts:[],type:null,loop:null,shoot:null,shootT:200,lastT:0,colA:'0,229,255',colB:'255,45,149',
  init(){
    this.c=$('#fx');this.ctx=this.c.getContext('2d');this.resize();
    addEventListener('resize',()=>this.resize());
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden)this.stop();
      else if(this.type&&!this.loop)this.start();
    });
  },
  resize(){const d=Math.min(devicePixelRatio||1,1.25);this.c.width=innerWidth*d;this.c.height=innerHeight*d;
    this.ctx.setTransform(d,0,0,d,0,0); /* 粒子柔边，1.25x 够用，高分屏大幅省填充带宽 */},
  stop(){if(this.loop){this.loop();this.loop=null;}this.ctx&&this.ctx.clearRect(0,0,innerWidth,innerHeight);},
  set(type){
    this.stop();this.type=type;this.ps=[];this.shootT=200;
    /* 主题色 → 雨/霓虹类粒子颜色 */
    const hex=h=>{const m=/^#(..)(..)(..)/.exec(h||'');return m?`${parseInt(m[1],16)},${parseInt(m[2],16)},${parseInt(m[3],16)}`:'160,180,255';};
    this.colA=hex(state.theme.accent);this.colB=hex(state.theme.accent2);
    if(!type||RM)return;
    const area=innerWidth*innerHeight;
    const n=clamp(Math.round(area/32000),10,48);
    const mult={petals:.55,stars:1.25,rain:1.0,dust:.9,bubbles:.9,motes:.8,snow:1.3}[type]||1;
    const count=type==='ribbons'?4:Math.max(10,Math.round(n*mult));
    for(let i=0;i<count;i++)this.ps.push(this.spawn(type,true));
    this.start();
  },
  burst(cx,cy){
    if(RM)return;
    const cols=[state.theme.accent,state.theme.accent2,'#ffffff'];
    for(let i=0;i<30;i++){
      const a=Math.random()*6.28,sp=1.8+Math.random()*4.6;
      this.bursts.push({x:cx,y:cy,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp*.8,
        r:1.4+Math.random()*2.6,life:44+Math.random()*26,max:70,col:cols[Math.random()*3|0]});
    }
    if(!this.loop)this.start();
  },
  spawn(type,anywhere){
    const W=innerWidth,H=innerHeight,R=Math.random;
    if(type==='ribbons')return{x:R()*W*.8,y:H*(.08+R()*.34),w:W*(.34+R()*.3),
      ph:R()*6.28,sp:.10+R()*.13,fq:.0026+R()*.0022,amp:H*(.05+R()*.05),th:26+R()*46,
      col:R()>.5?'95,232,200':'143,155,255',a:.05+R()*.05};
    if(type==='petals')return{x:R()*W,y:anywhere?R()*H:-20,size:7+R()*9,vy:.3+R()*.45,
      rot:R()*6.28,vr:(R()-.5)*.02,sway:R()*6.28,wind:.06+R()*.12,
      col:['#f2b8cd','#f8d6e3','#eaa3bf','#fbe9f0'][R()*4|0],a:.4+R()*.3};
    if(type==='stars')return{x:R()*W,y:R()*H*.9,r:.4+R()*1.3,tw:R()*6.28,ts:.012+R()*.026,big:R()>.92};
    if(type==='rain')return{x:R()*W,y:anywhere?R()*H:-40,len:11+R()*15,vy:5+R()*4.5,
      warm:R()>.5,col:'',a:.12+R()*.26};
    if(type==='bubbles')return{x:R()*W,y:anywhere?R()*H:H+24,r:1.5+R()*5,vy:.5+R()*1.1,
      sway:R()*6.28,sw:.3+R()*.6,a:.14+R()*.3,hl:R()>.45};
    if(type==='motes')return{x:R()*W,y:R()*H*.9,r:1+R()*2,vy:.12+R()*.3,
      sway:R()*6.28,tw:R()*6.28,ts:.015+R()*.03,warm:R()>.35};
    if(type==='snow')return{x:R()*W,y:anywhere?R()*H:-12,r:.8+R()*2.2,vy:.5+R()*1.1,
      sway:R()*6.28,a:.3+R()*.45};
    return{x:R()*W,y:anywhere?R()*H:H+10,r:.7+R()*1.4,vy:.05+R()*.2,sway:R()*6.28,
      warm:R()>.45,a:.04+R()*.11};
  },
  start(){if(!this.loop)this.loop=makeLoop(t=>this.frame(t));},
  frame(t){
    if(state.lb.open)return; /* 灯箱打开时背后被全屏模糊盖住，跳过绘制省一大笔合成开销 */
    const ctx=this.ctx,W=innerWidth,H=innerHeight;
    ctx.clearRect(0,0,W,H);
    const k=clamp((t-this.lastT)/16.667||1,.2,3);this.lastT=t; /* 帧率无关的运动系数 */
    const tp=this.type,tm=t*.001;
    if(tp&&!RM)for(const p of this.ps){
      if(tp==='ribbons'){
        /* 极光绸带：沿正弦路径填充的半透明光带 */
        p.ph+=p.sp*.016*k;
        ctx.beginPath();
        const step=Math.max(36,W/28);
        for(let x=0;x<=p.w;x+=step){
          const y=p.y+Math.sin(x*p.fq+p.ph)*p.amp+Math.sin(x*p.fq*.5+p.ph*1.7)*p.amp*.4;
          x===0?ctx.moveTo(p.x+x,y):ctx.lineTo(p.x+x,y);
        }
        for(let x=p.w;x>=0;x-=step){
          const y=p.y+Math.sin(x*p.fq+p.ph)*p.amp+Math.sin(x*p.fq*.5+p.ph*1.7)*p.amp*.4+p.th;
          ctx.lineTo(p.x+x,y);
        }
        ctx.closePath();
        const gr=ctx.createLinearGradient(0,p.y,0,p.y+p.th*1.6);
        gr.addColorStop(0,`rgba(${p.col},0)`);
        gr.addColorStop(.4,`rgba(${p.col},${p.a})`);
        gr.addColorStop(1,`rgba(${p.col},0)`);
        ctx.fillStyle=gr;ctx.globalAlpha=1;
        ctx.fill();
      }else if(tp==='petals'){
        p.y+=p.vy*k;p.x+=(Math.sin(tm*.9+p.sway)*.5+p.wind)*k;p.rot+=p.vr*k;
        if(p.y>H+24){p.y=-24;p.x=Math.random()*W;}
        ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.rot);
        ctx.scale(1,.55+.45*Math.abs(Math.sin(tm*1.3+p.sway)));
        ctx.fillStyle=p.col;ctx.globalAlpha=p.a;
        ctx.beginPath();ctx.moveTo(0,-p.size);
        ctx.bezierCurveTo(p.size*.95,-p.size*.55,p.size*.95,p.size*.55,0,p.size);
        ctx.bezierCurveTo(-p.size*.95,p.size*.55,-p.size*.95,-p.size*.55,0,-p.size);
        ctx.fill();ctx.restore();
      }else if(tp==='stars'){
        p.tw+=p.ts*k;
        const a=.25+.65*(.5+.5*Math.sin(p.tw));
        ctx.globalAlpha=a;ctx.fillStyle='#fff';
        ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,6.29);ctx.fill();
        if(p.big){ctx.globalAlpha=a*.5;ctx.strokeStyle='#fff';ctx.lineWidth=1;
          ctx.beginPath();ctx.moveTo(p.x-p.r*3.4,p.y);ctx.lineTo(p.x+p.r*3.4,p.y);
          ctx.moveTo(p.x,p.y-p.r*3.4);ctx.lineTo(p.x,p.y+p.r*3.4);ctx.stroke();}
      }else if(tp==='rain'){
        p.y+=p.vy*k;p.x-=p.vy*.12*k;
        if(p.y>H+30){p.y=-30;p.x=Math.random()*(W+80);}
        const rgb=p.warm?this.colA:this.colB;
        const gr=ctx.createLinearGradient(p.x,p.y,p.x+p.len*.12,p.y-p.len);
        gr.addColorStop(0,`rgba(${rgb},${p.a})`);gr.addColorStop(1,`rgba(${rgb},0)`);
        ctx.strokeStyle=gr;ctx.lineWidth=1.4;ctx.globalAlpha=1;
        ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x+p.len*.12,p.y-p.len);ctx.stroke();
      }else if(tp==='bubbles'){
        p.y-=p.vy*k;p.x+=Math.sin(tm*.7+p.sway)*p.sw*k;
        if(p.y<-16){p.y=H+16;p.x=Math.random()*W;}
        ctx.globalAlpha=p.a;
        ctx.strokeStyle='rgba(200,240,244,.85)';ctx.lineWidth=1;
        ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,6.29);ctx.stroke();
        if(p.hl){ctx.fillStyle='rgba(255,255,255,.5)';
          ctx.beginPath();ctx.arc(p.x-p.r*.35,p.y-p.r*.35,Math.max(.6,p.r*.22),0,6.29);ctx.fill();}
      }else if(tp==='motes'){
        p.y-=p.vy*k;p.x+=Math.sin(tm*.4+p.sway)*.2*k;p.tw+=p.ts*k;
        if(p.y<-10){p.y=H+10;p.x=Math.random()*W;}
        const a=.12+.4*(.5+.5*Math.sin(p.tw));
        ctx.globalAlpha=a*.5;ctx.fillStyle=p.warm?'#ffcf8f':'#ffe9b8';
        ctx.beginPath();ctx.arc(p.x,p.y,p.r*3,0,6.29);ctx.fill();
        ctx.globalAlpha=Math.min(1,a*1.8);ctx.fillStyle=p.warm?'#fff3d6':'#fffbe9';
        ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,6.29);ctx.fill();
      }else if(tp==='snow'){
        p.y+=p.vy*k;p.x+=Math.sin(tm*.6+p.sway)*.38*k;
        if(p.y>H+12){p.y=-12;p.x=Math.random()*W;}
        ctx.globalAlpha=p.a;ctx.fillStyle='#ffffff';
        ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,6.29);ctx.fill();
      }else{
        p.y-=p.vy*k;p.x+=Math.sin(tm*.5+p.sway)*.22*k;
        if(p.y<-10){p.y=H+10;p.x=Math.random()*W;}
        ctx.globalAlpha=p.a*(.6+.4*Math.sin(tm+p.sway));
        ctx.fillStyle=p.warm?'#e8c890':'#c9d2e8';
        ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,6.29);ctx.fill();
      }
    }
    /* 流星（星系主题） */
    if(tp==='stars'&&!RM){
      if(this.shoot){const s=this.shoot;
        s.x+=s.vx*k;s.y+=s.vy*k;s.life-=k;
        const tail=ctx.createLinearGradient(s.x,s.y,s.x-s.vx*s.k,s.y-s.vy*s.k);
        tail.addColorStop(0,'rgba(255,255,255,.95)');tail.addColorStop(1,'rgba(255,255,255,0)');
        ctx.strokeStyle=tail;ctx.lineWidth=1.8;ctx.globalAlpha=clamp(s.life/30,0,1);
        ctx.beginPath();ctx.moveTo(s.x,s.y);ctx.lineTo(s.x-s.vx*s.k,s.y-s.vy*s.k);ctx.stroke();
        if(s.life<=0||s.x>W+60||s.y>H+60)this.shoot=null;
      }else if((this.shootT-=k)<=0){
        const ang=(22+Math.random()*16)*Math.PI/180,sp=9+Math.random()*5;
        this.shoot={x:Math.random()*W*.6,y:Math.random()*H*.3,vx:Math.cos(ang)*sp,vy:Math.sin(ang)*sp,k:16,life:46};
        this.shootT=300+Math.random()*420;
      }
    }
    /* 炸开粒子 */
    if(this.bursts.length){
      for(let i=this.bursts.length-1;i>=0;i--){const b=this.bursts[i];
        b.x+=b.vx*k;b.y+=b.vy*k;b.vx*=Math.pow(.94,k);b.vy*=Math.pow(.94,k);b.life-=k;
        ctx.globalAlpha=clamp(b.life/b.max,0,1)*.9;ctx.fillStyle=b.col;
        ctx.beginPath();ctx.arc(b.x,b.y,b.r,0,6.29);ctx.fill();
        if(b.life<=0)this.bursts.splice(i,1);
      }
    }
    ctx.globalAlpha=1;
  },
};
