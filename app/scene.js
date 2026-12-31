// The devices share a single desk plane. Keyboard legends face the cat.
(function(root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./keyboard.js"));
  else root.ProFrameScene = factory(root.ProFrameKeyboard);
})(typeof globalThis !== "undefined" ? globalThis : this, function(Keyboard) {
  const ink = "#25242b", fur = "#fffaf3", pink = "#ef9eae";
  const plane = [0.94, 0.16, -0.55, 0.75, 80, 160];
  const keyboardMatrix = [-plane[0],-plane[1],-plane[2],-plane[3],
    plane[0]*550+plane[2]*126+plane[4],plane[1]*550+plane[3]*126+plane[5]];
  function deskPoint(x,y) {
    return {x:plane[0]*x+plane[2]*y+plane[4],y:plane[1]*x+plane[3]*y+plane[5]};
  }
  function keyboardPoint(x,y) {
    return {x:keyboardMatrix[0]*x+keyboardMatrix[2]*y+keyboardMatrix[4],
      y:keyboardMatrix[1]*x+keyboardMatrix[3]*y+keyboardMatrix[5]};
  }
  const targetCache = new Map();
  function targets(full) {
    const key=Boolean(full);
    if(!targetCache.has(key)) targetCache.set(key, Keyboard.layout(key).map(k=>{
      const p=keyboardPoint(k.x+k.w/2,k.y+k.h/2);
      return {...k,cx:p.x,cy:p.y};
    }));
    return targetCache.get(key);
  }
  const rest = {x:419,y:184};
  function mousePosition(x,y) { return {x:116+x*.55,y:80+y*.7}; }
  function createScene(context) {
    let c=context, cached=null, cacheKey="";
    function path(d,fill,stroke=null,width=1) {
      const p=typeof d==="string"?new Path2D(d):d;
      if(fill){c.fillStyle=fill;c.fill(p);}
      if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p);}
    }
    function rect(x,y,w,h,r,fill,stroke=null,width=1) {
      const p=new Path2D();p.roundRect(x,y,w,h,r);path(p,fill,stroke,width);
    }
    function oval(x,y,rx,ry,fill,stroke=null,width=1) {
      const p=new Path2D();p.ellipse(x,y,rx,ry,0,0,Math.PI*2);path(p,fill,stroke,width);
    }
    function gradient(x,y,x2,y2,stops) {
      const g=c.createLinearGradient(x,y,x2,y2);
      for(const [n,col] of stops)g.addColorStop(n,col);
      return g;
    }
    function text(s,x,y,size,color) {
      c.font="600 "+size+"px Segoe UI, sans-serif";
      c.textAlign="center";c.textBaseline="middle";c.fillStyle=color;c.fillText(s,x,y);
    }
    function onDesk() { c.transform(...plane); }
    function keyboardTransform() {
      c.transform(...keyboardMatrix);
    }
    function keycap(k,cfg,active=false) {
      const x=k.x+1.1,y=k.y+.8,w=k.w-2.2,h=k.h-1.6;
      // Cap and legend have exactly the same centre as the paw target.
      rect(x,y+1.5,w,h,2,"#716f77");
      const color=active?(cfg.accent||pink):(cfg.keyColor||fur);
      rect(x,y+(active?1.2:0),w,h,2,color,"#777580",.7);
      if(!active) {
        path("M"+(x+2)+" "+(y+2)+" L"+(x+w-2)+" "+(y+2),null,"#ffffffb0",.8);
        if(cfg.keyboardLight) {
          c.save();c.globalAlpha=cfg.lightIntensity??.7;
          c.shadowBlur=4;c.shadowColor=cfg.lightColor||"#80bfff";
          rect(x,y,w,h,2,null,cfg.lightColor||"#80bfff",1);c.restore();
        }
      }
      text(k.label,k.x+k.w/2,k.y+k.h/2+(active?1.2:0),
        Math.min(10,(w-2)/(k.label.length*.59)),cfg.textColor||ink);
    }
    function keyboardSurface(cfg) {
      const sig=JSON.stringify([cfg.fullKeyboard,cfg.keyboardColor,cfg.keyColor,cfg.textColor,
        cfg.keyboardLight,cfg.lightColor,cfg.lightIntensity]);
      if(cached && sig===cacheKey)return cached;
      const buf=document.createElement("canvas");buf.width=972;buf.height=378;
      const dest=c;c=buf.getContext("2d");c.scale(3,3);c.translate(7,6);
      c.lineJoin=c.lineCap="round";
      rect(-5,0,320,119,6,"#8b8991",ink,1.5);
      rect(-5,-4,320,119,6,
        gradient(0,-4,0,115,[[0,cfg.keyboardColor||"#dedde2"],[1,"#a6a5ac"]]),ink,1.5);
      rect(-1,-1,312,115,4,"#d0cfd3");
      for(const k of Keyboard.layout(cfg.fullKeyboard))keycap(k,cfg);
      c=dest;cached=buf;cacheKey=sig;return buf;
    }
    function keyboard(cfg,keys) {
      const surface=keyboardSurface(cfg);
      c.save();keyboardTransform();c.drawImage(surface,-7,-6,324,126);
      for(const k of Keyboard.layout(cfg.fullKeyboard))
        if([...keys.keys()].some(v=>Keyboard.match(k,v)))keycap(k,cfg,true);
      c.restore();
    }
    function desk() {
      path("M12 147 L600 247 L600 350 L12 350 Z",
        gradient(20,180,300,370,[[0,"#fafaf9"],[1,"#e4e3e3"]]));
      path("M12 147 L600 247",null,ink,4);
      path("M12 348 L600 348",null,"#bbb9be",2);
    }
    function pad() {
      c.save();onDesk();
      rect(20,17,192,140,10,"#65656b");
      rect(20,13,192,140,10,
        gradient(20,14,210,153,[[0,"#b8b8ba"],[.48,"#a4a4a7"],[1,"#939398"]]),
        "#77777d",1.5);
      rect(24,17,184,132,8,null,"#d7d7d9",.8);
      c.save();c.beginPath();c.roundRect(25,18,182,130,7);c.clip();
      c.globalAlpha=.12;
      for(let y=20;y<149;y+=3)path("M25 "+y+" L207 "+y,null,"#64646b",.4);
      c.restore();c.restore();
    }
    function mouse(cfg,m,buttons,t) {
      c.save();onDesk();c.translate(m.x,m.y);
      const body=cfg.mouseColor||fur;
      oval(0,4,29,41,"#77777d");
      path("M-27 -13 C-25 -37 24 -40 27 -13 L29 17 C28 43 -28 43 -29 17 Z",
        gradient(-28,-20,28,34,[[0,"#ffffff"],[.25,body],[.8,body],[1,"#bdbbc3"]]),ink,2.4);
      // The button end points away from the seated cat, toward the desk front.
      for(const side of [-1,1]) {
        c.save();c.scale(side,1);
        path("M1 2 L28 0 L28 18 Q27 37 1 37 Z",
          buttons.has(side>0?0:2)?cfg.accent||pink:null,"#77747d",1);
        c.restore();
      }
      rect(-4,5,8,17,3,buttons.has(1)?cfg.accent||pink:"#77747f",ink,.8);
      for(let i=0;i<3;i++)path("M-2 "+(8+4*i)+" L2 "+(8+4*i),null,"#c3c1ca",.7);
      if(buttons.has(3)||buttons.has(4))path("M-28 -7 L-29 7",null,cfg.accent||pink,3);
      if(buttons.has(5)||buttons.has(6)) {
        const direction=buttons.has(5)?-1:1;
        path("M-7 "+(15+direction*17)+" L0 "+(15+direction*24)+" L7 "+(15+direction*17),null,cfg.accent||pink,2);
      }
      c.restore();
    }
    function body(cfg,state,t,m) {
      const breath=cfg.breathe===false?0:Math.sin(t/700)*.65;
      const touch=deskPoint(m.x,m.y-9);
      const press=state.buttons.has(0)?2:state.buttons.has(2)?-2:0;
      const hx=touch.x+press,hy=touch.y;
      // One continuous silhouette contains the torso and mouse arm.
      // No separate shoulder capsule or seam is painted over the body.
      path("M218 174 C202 193 "+(hx+23)+" "+(hy+3)+" "+hx+" "+(hy+5)+
        " C"+(hx-22)+" "+(hy+8)+" "+(hx-31)+" "+(hy-5)+" "+(hx-29)+" "+(hy-23)+
        " C128 157 153 116 193 88 Q222 69 253 "+(55+breath)+
        " Q273 15 283 23 Q292 34 296 "+(55+breath)+
        " C340 63 384 83 421 109 L451 92 Q465 82 462 107 L458 145"+
        " Q479 178 488 228 L218 182",fur,ink,3.4);
      // Inner ears and facial details follow the same sloping composition.
      path("M270 51 L281 32 L287 54 Z M437 114 L455 101 L451 128 Z","#f0b3bd");
      c.save();c.translate(309+state.x*.045,144+state.y*.04+breath);c.rotate(.17);
      oval(-51,0,6.1,t%4700<100?1.3:7.1,ink);
      oval(53,0,6.1,t%4700<100?1.3:7.1,ink);
      oval(-42,17,13,5,"#f3b4bd");oval(46,17,13,5,"#f3b4bd");
      path("M-18 8 Q-10 22 0 10 Q10 24 22 10",null,ink,3);
      c.restore();
    }
    function typingPaw(cfg,state) {
      const a=state.reach??0,tx=state.pawX,ty=state.pawY;
      const idle=[392,225, 384,202,379,167,399,149, 421,130,442,159,449,182, 452,192,453,196,453,200];
      const length=Math.max(1,Math.hypot(tx-421,ty-197));
      const dx=(tx-421)/length,dy=(ty-197)/length,nx=-dy,ny=dx;
      const left={x:421+nx*24,y:197+ny*24},right={x:421-nx*24,y:197-ny*24};
      const tipL={x:tx-dx*8+nx*14,y:ty-dy*8+ny*14};
      const tipR={x:tx-dx*8-nx*14,y:ty-dy*8-ny*14};
      const down=[left.x,left.y,
        left.x+dx*30,left.y+dy*30,tipL.x-dx*22,tipL.y-dy*22,tipL.x,tipL.y,
        tipL.x+dx*18,tipL.y+dy*18,tipR.x+dx*18,tipR.y+dy*18,tipR.x,tipR.y,
        tipR.x-dx*22,tipR.y-dy*22,right.x+dx*30,right.y+dy*30,right.x,right.y];
      const p=idle.map((v,i)=>v+(down[i]-v)*a);
      path("M"+p[0]+" "+p[1]+" C"+p.slice(2,8).join(" ")+" C"+p.slice(8,14).join(" ")+" C"+p.slice(14).join(" "),fur,ink,3.4);
      if(a<.99) {
        c.save();c.globalAlpha=1-a;
        oval(414,197,10.5,13,pink);
        oval(402,180,4.5,6,pink);oval(412,169,4.5,6,pink);oval(425,179,4.5,6,pink);
        c.restore();
      }
      if(a>.7) {
        c.save();c.globalAlpha=(a-.7)/.3;
        for(const dx of [-7,0,7])path("M"+(tx+dx)+" "+(ty+3)+" l1 3",null,"#d79aa8",1);
        c.restore();
      }
    }
    function draw(cfg,state,t) {
      c.lineJoin=c.lineCap="round";
      const m=mousePosition(state.x,state.y);
      desk();pad();keyboard(cfg,state.keys);mouse(cfg,m,state.buttons,t);
      body(cfg,state,t,m);typingPaw(cfg,state);
      if(cfg.labels!==false) {
        const labels=[...state.keys.entries()].slice(-4).map(([k,v])=>v.label||String(k));
        const widths=labels.map(s=>Math.min(110,22+s.length*8));
        let pos=306-widths.reduce((a,b)=>a+b+4,0)/2;
        labels.forEach((s,i)=>{
          rect(pos,3,widths[i],23,5,ink,cfg.accent||pink,1);
          text(s,pos+widths[i]/2,14,Math.min(12,(widths[i]-8)/(s.length*.6)),fur);pos+=widths[i]+4;
        });
        if(state.buttons.size) {
          const label=[...state.buttons.keys()].map(b=>["Esq.","Meio","Dir.","Lateral 1","Lateral 2","Roda ↑","Roda ↓"][b]).join(" + ");
          rect(24,110,124,24,5,ink,cfg.accent||pink,1);text(label,86,122,12,fur);
        }
      }
    }
    return {draw};
  }
  return {createScene,targets,keyboardPoint,deskPoint,mousePosition,rest};
});
