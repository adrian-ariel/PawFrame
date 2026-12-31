(function(root) {
  const ink="#29262f", fur="#fffaf4", pink="#f5a5b4";
  function targets(full) {
    return ProFrameKeyboard.layout(full).map(k=>({...k, cx:26+310-(k.x+k.w/2)+.24*(114-(k.y+k.h/2)), cy:219+114-(k.y+k.h/2)}));
  }
  function createScene(c) {
    let cached=null, cacheKey="";
    function path(d,fill,stroke=null,lw=1) {
      const p=typeof d==="string"?new Path2D(d):d;
      if(fill){c.fillStyle=fill;c.fill(p);}
      if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke(p);}
    }
    function rect(x,y,w,h,r,fill,stroke=null,lw=1) {
      const p=new Path2D();p.roundRect(x,y,w,h,r);path(p,fill,stroke,lw);
    }
    function oval(x,y,rx,ry,fill,stroke=null,lw=1) {
      const p=new Path2D();p.ellipse(x,y,rx,ry,0,0,Math.PI*2);path(p,fill,stroke,lw);
    }
    function gradient(x,y,x2,y2,stops) {
      const g=c.createLinearGradient(x,y,x2,y2);
      for(const [n,col] of stops)g.addColorStop(n,col);
      return g;
    }
    function text(s,x,y,size,color) {
      c.font="600 "+size+"px Segoe UI, sans-serif";c.textAlign="center";c.textBaseline="middle";c.fillStyle=color;c.fillText(s,x,y);
    }
    function keyboardTransform() {
      c.translate(26,219);c.transform(1,0,.24,1,0,0);
      c.translate(155,57);c.rotate(Math.PI);c.translate(-155,-57);
    }
    function drawKeyboardSurface(cfg) {
      // Cached at 2x for crisp legends and bevels.
      const sig=JSON.stringify([cfg.fullKeyboard,cfg.keyboardColor,cfg.keyColor,cfg.textColor,cfg.keyboardLight,cfg.lightColor,cfg.lightIntensity]);
      if(cached && sig===cacheKey)return cached;
      const buf=document.createElement("canvas");buf.width=660;buf.height=244;
      const dest=c; c=buf.getContext("2d");c.scale(2,2);c.translate(8,3);
      c.lineJoin=c.lineCap="round";
      rect(-6,6,322,113,9,"#34313b",ink,2);
      rect(-6,0,322,113,9,gradient(0,0,0,113,[[0,"#f1eff5"],[.12,cfg.keyboardColor||"#bcbac7"],[.85,cfg.keyboardColor||"#bcbac7"],[1,"#85818e"]]),ink,2);
      rect(-2,3,314,105,6,"#55525e");
      for(const k of ProFrameKeyboard.layout(cfg.fullKeyboard)) {
        const x=k.x+1.4,y=k.y+3,w=k.w-2.8,h=k.h-1;
        if(cfg.keyboardLight) {
          c.save();c.globalAlpha=cfg.lightIntensity??.7;c.shadowColor=cfg.lightColor||"#80bfff";c.shadowBlur=5;
          rect(x,y,w,h,2,cfg.lightColor||"#80bfff");c.restore();
        }
        rect(x,y+1.8,w,h,2,"#37343f");
        rect(x,y,w,h-1,2,gradient(x,y,x,y+h,[[0,"#ffffff"],[.12,cfg.keyColor||"#fffefa"],[.82,cfg.keyColor||"#fffefa"],[1,"#aaa6b1"]]),"#777380",.75);
        c.save();c.translate(x+w/2,y+(h-1)/2);c.rotate(Math.PI);
        text(k.label,0,0,Math.min(8, w/(k.label.length*.62)),cfg.textColor||ink);c.restore();
      }
      c=dest;cached=buf;cacheKey=sig;return cached;
    }
    function keyboard(cfg,keys) {
      const surface=drawKeyboardSurface(cfg);
      c.save();keyboardTransform();c.drawImage(surface,-8,-3,330,122);
      for(const k of ProFrameKeyboard.layout(cfg.fullKeyboard)) {
        if(![...keys.keys()].some(v=>ProFrameKeyboard.match(k,v)))continue;
        c.save();c.globalAlpha=.72;
        rect(k.x+1.4,k.y+4.5,k.w-2.8,k.h-2,2,cfg.accent||pink);
        c.restore();c.save();c.translate(k.x+k.w/2,k.y+k.h/2+1);c.rotate(Math.PI);
        text(k.label,0,0,Math.min(8,(k.w-3)/(k.label.length*.62)),cfg.textColor||ink);c.restore();
      }
      c.restore();
    }
    function cat(cfg,t,x,y) {
      c.save();c.translate(0,cfg.breathe===false?0:Math.sin(t/530)*1.5);
      path("M113 232 Q108 172 143 124 L135 37 Q135 21 150 29 L230 73 Q301 51 373 73 L453 29 Q468 21 467 40 L458 123 Q494 167 491 232 Z",fur,ink,5);
      path("M158 56 L164 104 L204 82 Z M444 56 L438 104 L398 82 Z",pink);
      c.translate(x*.24,y*.25);
      for(const a of [245,358]) {
        oval(a+(a<300?-21:21),170,17,7,"#ffc5c9");
        oval(a,147,8,t%4100<130?1.5:10,ink);
      }
      path("M284 159 Q293 174 302 158 Q311 174 320 159",null,ink,5);
      c.restore();
    }
    function pad() {
      rect(373,220,227,117,20,"#37343e",ink,3);
      rect(373,216,227,117,20,gradient(380,216,520,333,[[0,"#777583"],[.5,"#55535f"],[1,"#41404b"]]),ink,3);
      c.save();c.setLineDash([3,3]);rect(380,223,213,103,15,null,"#96929f",1);c.restore();
    }
    function desk() {
      const top="M42 204 Q45 201 54 201 L554 201 Q563 201 568 210 L605 322 Q609 334 597 337 L17 337 Q5 334 10 322 Z";
      path("M10 322 L605 322 L605 334 Q604 343 593 345 L23 345 Q10 344 10 334 Z","#625047",ink,3);
      path(top,gradient(0,202,0,339,[[0,"#b59a83"],[.45,"#cfb39b"],[1,"#a88770"]]),ink,3);
      c.save();c.clip(new Path2D(top));c.globalAlpha=.23;
      for(let i=0;i<12;i++) {
        const y=208+i*11;
        path("M0 "+y+" Q140 "+(y-5)+" 292 "+(y+1)+" T620 "+y,null,"#735745",.8);
      }
      c.restore();
    }
    function mouse(cfg,mx,my,buttons) {
      c.save();c.translate(mx,my);
      oval(0,5,35,42,"#36333c");
      const body=cfg.mouseColor||fur;
      oval(0,0,34,42,gradient(-32,-35,32,42,[[0,"#ffffff"],[.25,body],[.8,body],[1,"#888591"]]),ink,2.5);
      // Buttons point toward the cat. The left button is on the viewer's right.
      for(const side of [-1,1]) {
        c.save();c.scale(side,1);
        const active=buttons.has(side>0?0:2);
        path("M0 -1 L0 -39 Q27 -36 32 -4 Q18 2 0 -1 Z",active?(cfg.accent||pink):body,"#777380",1.4);
        c.restore();
      }
      rect(-5,-29,10,19,5,buttons.has(1)?cfg.accent||pink:"#666370",ink,1.4);
      for(let i=0;i<4;i++)path("M-3 "+(-25+i*4)+" L3 "+(-25+i*4),null,"#9995a2",.8);
      c.restore();
    }
    function paw(ax,ay,tx,ty,side,cfg,pressed) {
      const dx=tx-ax,dy=ty-ay,len=Math.max(18,Math.hypot(dx,dy));
      c.save();c.translate(ax,ay);c.rotate(Math.atan2(dy,dx)-Math.PI/2);
      const end=len+(pressed?2:0);
      path("M-19 0 C-25 "+(end*.35)+" -17 "+(end*.72)+" -14 "+end+
        " Q-13 "+(end+13)+" 0 "+(end+13)+" Q14 "+(end+13)+" 14 "+end+
        " C18 "+(end*.68)+" 24 "+(end*.3)+" 19 0",fur,ink,3.5);
      for(const x of [-7,0,7])path("M"+x+" "+(end+5)+" q1 3 0 5",null,"#d69ba7",1.4);
      c.restore();
    }
    function draw(cfg,state,t) {
      const {keys,buttons,x,y,pawX,pawY}=state;
      c.lineJoin=c.lineCap="round";
      cat(cfg,t,x,y);desk();pad();keyboard(cfg,keys);
      const mx=477+x,my=272+y;
      mouse(cfg,mx,my,buttons);
      const mouseX=buttons.has(0)?mx+13:buttons.has(2)?mx-13:buttons.has(1)?mx:mx+29;
      paw(432,210,mouseX,buttons.size?my-30:my-8,1,cfg,buttons.size>0);
      paw(176,210,pawX,pawY,-1,cfg,keys.size>0);
      if(cfg.labels!==false) {
        const labels=[...keys.entries()].slice(-4).map(([k,v])=>v.label||String(k));
        let widths=labels.map(s=>Math.min(110,22+s.length*8)),pos=306-widths.reduce((a,b)=>a+b+4,0)/2;
        labels.forEach((s,i)=>{rect(pos,6,widths[i],25,6,ink,cfg.accent||pink,1.5);text(s,pos+widths[i]/2,18,Math.min(13,(widths[i]-8)/(s.length*.6)),fur);pos+=widths[i]+4;});
        if(buttons.size) {
          const label=[...buttons.keys()].map(b=>["Esq.","Meio","Dir.","Lateral 1","Lateral 2","Roda ↑","Roda ↓"][b]||"Botão").join(" + ");
          rect(450,137,142,26,6,ink,cfg.accent||pink,1.5);text(label,521,150,13,fur);
        }
      }
    }
    return {draw};
  }
  root.ProFrameScene={createScene,targets};
})(globalThis);
