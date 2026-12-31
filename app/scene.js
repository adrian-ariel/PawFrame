// The devices share a single desk plane. Keyboard legends face the cat.
(function(root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./keyboard.js"),require("./catalog.js"));
  else root.ProFrameScene = factory(root.ProFrameKeyboard,root.ProFrameCatalog);
})(typeof globalThis !== "undefined" ? globalThis : this, function(Keyboard,Catalog) {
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
  function targets(model) {
    const key=typeof model==="string"?model:"tkl";
    if(!targetCache.has(key)) targetCache.set(key, Keyboard.layout(key).filter(k=>k.vk!==null).map(k=>{
      const p=keyboardPoint(k.contactX??k.x+k.w/2,k.contactY??k.y+k.h/2);
      return {...k,cx:p.x,cy:p.y};
    }));
    return targetCache.get(key);
  }
  const rest = {x:405,y:184};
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
      const light=cfg.keyboardRgb!==false?"hsl("+(k.x/310*340)+" 85% 57%)":cfg.lightColor||"#80bfff";
      function shape(offset=0) {
        const p=new Path2D();
        if(k.iso){
          p.moveTo(x,y+offset);p.lineTo(x+w,y+offset);p.lineTo(x+w,y+h+offset);
          p.lineTo(x+k.notch,y+h+offset);p.lineTo(x+k.notch,y+h/2+offset);
          p.lineTo(x,y+h/2+offset);p.closePath();
        } else p.roundRect(x,y+offset,w,h,2);
        return p;
      }
      if(cfg.keyboardLight){
        c.save();c.globalAlpha=cfg.lightIntensity??.7;c.shadowColor=light;c.shadowBlur=5;
        path(shape(1.7),light,light,.6);c.restore();
      }
      path(shape(2),"#09090c","#17171c",1);
      const cap=active?(cfg.accent||pink):(cfg.keyColor||"#242428");
      path(shape(active?1.4:0),gradient(0,y,0,y+h,[[0,"#45454b"],[.22,cap],[.85,cap],[1,"#141418"]]),"#44434a",.6);
      const legend=active?"#151519":cfg.keyboardLight?light:cfg.textColor||"#d4d4dd";
      const cx=k.contactX??k.x+k.w/2,cy=k.contactY??k.y+k.h/2;
      if(k.vk===32)rect(x+w*.43,y+4,w*.14,1.3,.5,legend);
      else text(k.label,cx,cy+(active?1.4:0),Math.min(9,(w-2)/(k.label.length*.57)),legend);
    }
    function keyboardSurface(cfg) {
      const finishes={graphite:["#161619","#242428","#dadbe2"],ivory:["#c6c3b9","#eee9db","#45404b"],retro:["#928c82","#c9c0ac","#3c414a"],pink:["#b88c9f","#f1cbd9","#673b55"]};
      if(finishes[cfg.keyboardFinish]){
        const [keyboardColor,keyColor,textColor]=finishes[cfg.keyboardFinish];
        cfg={...cfg,keyboardColor,keyColor,textColor};
      }
      const sig=JSON.stringify([cfg.keyboardModel,cfg.keyboardFinish,cfg.keyboardColor,cfg.keyColor,cfg.textColor,
        cfg.keyboardLight,cfg.keyboardRgb,cfg.lightColor,cfg.lightIntensity]);
      if(cached && sig===cacheKey)return cached;
      const buf=document.createElement("canvas");buf.width=972;buf.height=378;
      const dest=c;c=buf.getContext("2d");c.scale(3,3);c.translate(7,6);
      c.lineJoin=c.lineCap="round";
      const b=Keyboard.bounds(cfg.keyboardModel);
      rect(b.x-5,b.y,b.w+10,b.h+5,2,"#09090b","#080809",1.5);
      rect(b.x-5,b.y-4,b.w+10,b.h+5,2,
        gradient(0,-4,0,115,[[0,"#454348"],[.08,cfg.keyboardColor||"#161619"],[.92,cfg.keyboardColor||"#161619"],[1,"#454348"]]),"#55515a",1);
      rect(b.x-1,b.y-1,b.w+2,b.h+1,1,"#111113");
      for(const k of Keyboard.layout(cfg.keyboardModel))keycap(k,cfg);
      if(!["compact","full"].includes(cfg.keyboardModel)){
      rect(260,60,49,15,1,"#242429","#48464e",.7);
      text("PROFRAME",281,67.5,6,"#b85562");
      for(let i=0;i<3;i++)oval(306,64+i*3.5,.7,.7,i===0?"#baad76":"#55545d");
      }
      c=dest;cached=buf;cacheKey=sig;return buf;
    }
    function keyboard(cfg,keys) {
      const surface=keyboardSurface(cfg);
      c.save();keyboardTransform();c.drawImage(surface,-7,-6,324,126);
      for(const k of Keyboard.layout(cfg.keyboardModel))
        if([...keys.keys()].some(v=>Keyboard.match(k,v)))keycap(k,cfg,true);
      c.restore();
    }
    let roomCache=null,roomKey="";
    function background(cfg) {
      if(!cfg.background||cfg.background==="transparent")return;
      if(roomKey!==cfg.background){
        const canvas=document.createElement("canvas");canvas.width=1224;canvas.height=708;
        const previous=c;c=canvas.getContext("2d");c.scale(2,2);
        const themes={
          neon:["#11101f","#29203d","#a974ff","#4ee5df"],
          arctic:["#0d1c2a","#22465b","#66d7ff","#a4b8ff"],
          sunset:["#372037","#8e5869","#ffb687","#e6a2e1"],
          cozy:["#30241f","#6d5346","#e4b77f","#99b49b"],
          forest:["#132722","#355449","#89cf9e","#b6cbb0"]
        };
        const [dark,wall,light,second]=themes[cfg.background]||themes.neon;
        rect(0,0,612,354,0,gradient(0,0,0,354,[[0,dark],[1,wall]]));
        path("M0 0 L165 24 L165 275 L0 354 Z",dark);
        path("M165 24 L612 0",null,"#ffffff14",1);
        // Ceiling light and wall panels.
        c.save();c.shadowColor=light;c.shadowBlur=14;
        path("M15 12 L164 36 L594 12",null,light,2);
        c.restore();
        for(let x=174;x<580;x+=28)path("M"+x+" 30 L"+x+" 235",null,"#ffffff08",1);
        // Window on the left wall.
        path("M23 42 L141 59 L141 171 L23 152 Z","#10141e","#777785",3);
        const windowPath=new Path2D("M28 48 L136 64 L136 165 L28 147 Z");
        c.save();c.clip(windowPath);
        rect(28,48,108,122,0,gradient(0,50,0,172,[[0,cfg.background==="cozy"?"#1d304d":second],[1,light]]));
        if(["sunset","forest"].includes(cfg.background))oval(91,104,24,24,"#ffe0ad");
        for(let i=0;i<11;i++){
          const h=17+(i*29%53);
          rect(25+i*11,165-h,10,h,0,dark);
          for(let j=0;j<4;j++)rect(28+i*11,170-h+j*9,2,3,light);
        }
        c.restore();
        path("M81 56 L81 156 M25 102 L139 120",null,"#383a46",3);
        // Shelves with books, speakers and a small plant.
        path("M458 47 L592 47 L592 53 L458 53 Z","#817d85");
        const colors=["#bc887a","#9faabc","#806f9b","#c7bca8"];
        for(let i=0;i<5;i++)rect(470+i*8,22+(i%2)*3,6,25-(i%2)*3,1,colors[i%4]);
        rect(542,26,27,19,4,"#171a25","#6b687c",1);
        oval(548,34,3,3,second);oval(562,34,3,3,light);
        path("M576 45 L574 33 L590 33 L588 45 Z","#bca58c");
        path("M582 35 Q567 23 578 17 Q587 23 582 35 M582 34 Q600 22 591 18 Q582 22 582 34","#789d7c");
        // Glass PC tower and fans remain visible alongside the cat.
        rect(507,79,80,130,5,"#10121c","#5c5d70",1.5);
        rect(514,86,65,113,3,"#222837","#757489",.8);
        for(const y of [106,141,176]){
          c.save();c.shadowColor=light;c.shadowBlur=7;
          oval(547,y,13,13,"#111823",light,2.5);c.restore();
          oval(547,y,5,5,second);
          for(let a=0;a<5;a++){c.save();c.translate(547,y);c.rotate(a*Math.PI*2/5);path("M0 0 Q12 -13 11 1 Z","#74849866");c.restore();}
        }
        // Poster and a warm lamp in the upper background.
        rect(177,48,41,56,2,"#17191f","#a19eaa",1);
        path("M181 94 L192 70 L200 83 L211 61",null,second,2);
        if(["cozy","forest","sunset"].includes(cfg.background)){
          path("M471 113 L471 178 L485 185",null,"#bba98c",3);
          path("M457 113 L462 87 L480 87 L486 113 Z","#f0d5ac");
          c.save();c.globalAlpha=.12;path("M457 113 L429 207 L515 207 L486 113 Z","#ffe0ad");c.restore();
        }
        c=previous;roomCache=canvas;roomKey=cfg.background;
      }
      c.drawImage(roomCache,0,0,612,354);
    }

    function desk(cfg) {
      const colors={white:["#fafaf9","#e4e3e3"],black:["#303137","#17191d"],oak:["#d5b18b","#b78b62"],walnut:["#6f4b3a","#412e27"],carbon:["#353941","#1e2229"]};
      const palette=colors[cfg.deskStyle]||colors.white;
      path("M12 147 L600 247 L600 350 L12 350 Z",
        gradient(20,180,300,370,[[0,palette[0]],[1,palette[1]]]));
      c.save();c.clip(new Path2D("M12 147 L600 247 L600 350 L12 350 Z"));
      c.globalAlpha=.18;
      if(["oak","walnut"].includes(cfg.deskStyle))for(let y=150;y<350;y+=9)
        path("M12 "+y+" Q190 "+(y-9)+" 350 "+(y+9)+" T600 "+(y+3),null,"#513b2c",.7);
      if(cfg.deskStyle==="carbon")for(let x=-350;x<650;x+=7)path("M"+x+" 140 l230 230",null,"#969aa4",1);
      c.restore();
      path("M12 147 L600 247",null,ink,4);
      path("M12 348 L600 348",null,"#bbb9be",2);
    }
    function pad(cfg) {
      c.save();onDesk();
      const colors={gray:["#b8b8ba","#939398"],black:["#353640","#1b1d26"],rgb:["#30313b","#181a23"],sakura:["#ecc5d5","#c392ae"],grid:["#263341","#17212e"]};
      const palette=colors[cfg.padStyle]||colors.gray;
      rect(20,17,192,140,10,"#65656b");
      rect(20,13,192,140,10,
        gradient(20,14,210,153,[[0,palette[0]],[1,palette[1]]]),
        "#77777d",1.5);
      rect(24,17,184,132,8,null,"#d7d7d9",.8);
      c.save();c.beginPath();c.roundRect(25,18,182,130,7);c.clip();
      c.globalAlpha=.12;
      for(let y=20;y<149;y+=3)path("M25 "+y+" L207 "+y,null,"#64646b",.4);
      c.restore();c.restore();
      c.save();onDesk();c.beginPath();c.roundRect(24,17,184,132,8);c.clip();
      if(cfg.padStyle==="grid"){
        for(let x=28;x<210;x+=16)path("M"+x+" 17 L"+x+" 149",null,"#5c8ca466",.7);
        for(let y=20;y<149;y+=16)path("M24 "+y+" L208 "+y,null,"#5c8ca466",.7);
      }
      if(cfg.padStyle==="sakura"){
        path("M205 143 Q166 88 161 18 M177 98 Q140 64 108 60",null,"#8d6276",1.5);
        for(const [x,y] of [[161,35],[168,72],[190,120],[144,76],[114,60]])for(let i=0;i<5;i++)
          oval(x+Math.cos(i*1.256)*4,y+Math.sin(i*1.256)*4,3,3,"#f7dfe9");
      }
      if(cfg.padStyle==="rgb"){
        const light=c.createLinearGradient(20,17,208,149);light.addColorStop(0,"#5ed5ea");light.addColorStop(.5,"#b877fa");light.addColorStop(1,"#f891c4");
        rect(25,18,182,130,8,null,light,2.5);
      }
      c.restore();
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
      const coat=Catalog.cat(cfg.catStyle),fur=coat.fur;
      const breath=cfg.breathe===false?0:Math.sin(t/700)*.65;
      const touch=deskPoint(m.x,m.y-9);
      const press=state.buttons.has(0)?2:state.buttons.has(2)?-2:0;
      const hx=touch.x+press,hy=touch.y;
      // One continuous silhouette contains the torso and mouse arm.
      // No separate shoulder capsule or seam is painted over the body.
      const silhouette="M245 175 C216 192 "+(hx+23)+" "+(hy+3)+" "+hx+" "+(hy+5)+
        " C"+(hx-22)+" "+(hy+8)+" "+(hx-31)+" "+(hy-5)+" "+(hx-29)+" "+(hy-23)+
        " C166 173 201 162 220 141 C203 113 213 84 236 68"+
        " L234 28 Q234 18 246 23 L275 48 Q309 "+(35+breath)+" 344 48"+
        " L378 24 Q389 18 387 34 L383 74 C413 96 417 128 405 150"+
        " Q436 179 449 221 L245 187 Z";
      path(silhouette,fur,ink,3.4);
      c.save();c.clip(new Path2D(silhouette));
      if(coat.pattern==="tabby"){
        for(const x of [280,306,332])path("M"+x+" 48 q-4 16 7 25",null,coat.mark,5);
        for(const y of [95,112]){path("M216 "+y+" l21 9 M407 "+(y+5)+" l-19 4",null,coat.mark,4);}
      }
      if(coat.pattern==="calico"){oval(260,80,31,40,coat.mark);oval(361,112,27,44,"#4c4545");oval(385,197,33,24,coat.mark);}
      if(["mask","point"].includes(coat.pattern)){
        oval(310,123,60,43,coat.mark);oval(hx,hy,25,24,coat.mark);
        path("M230 20 L270 54 L235 78 Z M348 49 L392 18 L388 85 Z",coat.mark);
      }
      if(coat.pattern==="tuxedo"){
        oval(320,190,43,48,coat.mark);
        path("M310 83 Q296 123 274 139 Q311 164 347 139 Q326 119 310 83",coat.mark);
        oval(hx,hy,25,22,coat.mark);
      }
      c.restore();
      // Inner ears and facial details follow the same sloping composition.
      path("M243 37 L263 56 L241 67 Z M358 53 L379 36 L375 69 Z","#da9cae");
      c.save();c.translate(310+state.x*.045,124+state.y*.04+breath);c.rotate(.08);
      oval(-38,0,6.1,t%4700<100?1.3:8,coat.eye);
      oval(38,0,6.1,t%4700<100?1.3:8,coat.pattern==="calico"?"#e4cc97":coat.eye);
      oval(-39,-2,1.6,1.7,"#fffaf0");oval(37,-2,1.6,1.7,"#fffaf0");
      oval(-42,17,13,5,"#f3b4bd");oval(46,17,13,5,"#f3b4bd");
      path("M-13 13 Q-6 24 0 15 Q7 25 15 14",null,coat.eye,2.5);
      c.restore();
    }
    function typingPaw(cfg,state) {
      const coat=Catalog.cat(cfg.catStyle);
      const fur=["mask","point"].includes(coat.pattern)?coat.mark:coat.pattern==="tuxedo"?"#fffaf3":coat.fur;
      const a=state.reach??0,tx=state.pawX,ty=state.pawY;
      const idle=[378,225, 370,202,365,167,385,149, 407,130,428,159,435,182, 438,192,439,196,439,200];
      const length=Math.max(1,Math.hypot(tx-407,ty-197));
      const dx=(tx-407)/length,dy=(ty-197)/length,nx=-dy,ny=dx;
      const left={x:407+nx*21,y:197+ny*21},right={x:407-nx*21,y:197-ny*21};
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
        oval(400,197,10.5,13,pink);
        oval(388,180,4.5,6,pink);oval(398,169,4.5,6,pink);oval(411,179,4.5,6,pink);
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
      background(cfg);desk(cfg);pad(cfg);keyboard(cfg,state.keys);mouse(cfg,m,state.buttons,t);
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
