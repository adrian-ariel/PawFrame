const canvas=document.querySelector("canvas"),c=canvas.getContext("2d");
if(new URLSearchParams(location.search).has("window"))document.body.className="window";
const keys=new Map(),buttons=new Map(),scene=ProFrameScene.createScene(c);
let cfg={},x=0,y=0,tx=0,ty=0,pawX=ProFrameScene.rest.x,pawY=ProFrameScene.rest.y,reach=0,lastFrame=0,connected=false,raf=0;
function reset(){keys.clear();buttons.clear();tx=ty=0;}
function input(e) {
  if(e.type==="config") {
    const next=e.payload||{};
    if(next.paused||next.keyboardHook!==cfg.keyboardHook||next.mouseHook!==cfg.mouseHook)reset();
    cfg=next;canvas.style.opacity=cfg.opacity??1;return;
  }
  if(cfg.paused)return;
  if(e.type==="mousemove"){tx=(e.x-.5)*56;ty=(e.y-.5)*20;return;}
  if(e.type==="mousewheel") {
    const id=e.delta>0?5:6;
    buttons.set(id,{held:false,start:performance.now()});
    return;
  }
  const mouse=e.type.startsWith("mouse"),map=mouse?buttons:keys,id=mouse?e.button:e.vk;
  if(e.type.endsWith("down")&&!map.get(id)?.held) {
    map.delete(id);map.set(id,{held:true,start:performance.now(),label:e.key});
  } else if(e.type.endsWith("up")&&map.has(id))map.get(id).held=false;
}
function connect() {
  const ws=new WebSocket("ws://"+location.host+"/ws");
  ws.onopen=()=>{connected=true;};
  ws.onmessage=e=>{try{input(JSON.parse(e.data));}catch(err){console.warn("Evento inválido",err);}};
  ws.onclose=()=>{connected=false;reset();setTimeout(connect,1500);};
}
connect();
function frame(now) {
  raf=requestAnimationFrame(frame);
  if(document.hidden || now-lastFrame<1000/(cfg.fps||60)-.5)return;
  const dt=Math.min(100,now-lastFrame)/1000;
  lastFrame=now;
  const d=devicePixelRatio||1,w=Math.round(innerWidth*d),h=Math.round(innerHeight*d);
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
  c.resetTransform();c.clearRect(0,0,w,h);
  const scale=Math.min(w/612,h/354);
  c.translate(w/2,h/2);c.scale(cfg.mirror?-scale:scale,scale);c.translate(-306,-177);
  for(const map of [keys,buttons])for(const [k,v] of map)if(!v.held&&now-v.start>=(cfg.duration||220))map.delete(k);
  const smoothing=1-Math.exp(-24*dt);
  x+=(tx-x)*smoothing;y+=(ty-y)*smoothing;
  const newest=[...keys.entries()].reverse();
  const ordered=[...newest.filter(([,v])=>v.held),...newest.filter(([,v])=>!v.held)];
  const active=ordered.map(([k])=>ProFrameScene.targets(cfg.keyboardModel).find(t=>ProFrameKeyboard.match(t,k))).find(Boolean);
  const target=active?{x:active.cx,y:active.cy}:ProFrameScene.rest;
  pawX+=(target.x-pawX)*smoothing;pawY+=(target.y-pawY)*smoothing;
  reach+=((active?1:0)-reach)*smoothing;
  scene.draw(cfg,{keys,buttons,x,y,pawX,pawY,reach},now);
}
raf=requestAnimationFrame(frame);
