// ABNT2 tenkeyless layout matching the supplied physical reference.
(function(root,factory){
  if(typeof module==="object"&&module.exports)module.exports=factory();
  else root.ProFrameKeyboard=factory();
})(globalThis,function(){
  const keys=[],ux=310/18.5,uy=108/6.25;
  function add(vk,label,x,y,w=1,h=1,extra={}){
    keys.push({vk,label,x:x*ux,y:y*uy,w:w*ux,h:h*uy,...extra});
  }
  function row(y,items){
    let x=0;
    for(const [vk,label,w=1] of items){add(vk,label,x,y,w);x+=w;}
  }
  const chars=s=>[...s].map(c=>[c.charCodeAt(0),c]);
  add(27,"Esc",0,0);
  for(let i=0;i<12;i++)add(112+i,"F"+(i+1),2+i+Math.floor(i/4)*.5,0);
  [[44,"PrtSc"],[145,"ScrLk"],[19,"Pause"]].forEach(([vk,label],i)=>add(vk,label,15.5+i,0));
  row(1.25,[[192,"' \""],...[..."1234567890"].map((c,i)=>[c.charCodeAt(0),c+" "+["!","@","#","$","%","¨","&","*","(",")"][i]]),[189,"- _"],[187,"= +"],[8,"←",2]]);
  row(2.25,[[9,"Tab",1.5],...chars("QWERTYUIOP"),[219,"´ \u0060"],[221,"[ {"]]);
  // ISO Enter occupies a wide top and a narrower lower section.
  add(13,"↵",13.5,2.25,1.5,2,{iso:true,notch:.25*ux,contactX:14.375*ux,contactY:3.1*uy});
  row(3.25,[[20,"Caps",1.75],...chars("ASDFGHJKL"),[186,"Ç"],[222,"~ ^"],[220,"] }"]]);
  row(4.25,[[160,"Shift",1.25],[226,"\\ |"],...chars("ZXCVBNM"),[188,", <"],[190,". >"],[191,"; :"],[193,"/ ?"],[161,"Shift",1.75]]);
  row(5.25,[[162,"Ctrl",1.25],[91,"Win",1.25],[164,"Alt",1.25],[32,"",6.25],[165,"Alt",1.25],[null,"Fn",1.25],[93,"▤",1.25],[163,"Ctrl",1.25]]);
  [[45,"Ins"],[36,"Home"],[33,"PgUp"]].forEach(([vk,label],i)=>add(vk,label,15.5+i,1.25));
  [[46,"Del"],[35,"End"],[34,"PgDn"]].forEach(([vk,label],i)=>add(vk,label,15.5+i,2.25));
  add(38,"↑",16.5,4.25);
  [[37,"←"],[40,"↓"],[39,"→"]].forEach(([vk,label],i)=>add(vk,label,15.5+i,5.25));
  const full=keys.map(k=>({...k,x:k.x*18.5/23.25,w:k.w*18.5/23.25,
    ...(k.iso?{notch:k.notch*18.5/23.25,contactX:k.contactX*18.5/23.25}:{})}));
  function num(vk,label,x,y,w=1,h=1){full.push({vk,label,x:x*310/23.25,y:y*uy,w:w*310/23.25,h:h*uy});}
  [[144,"Num"],[111,"/"],[106,"*"],[109,"-"]].forEach(([vk,label],i)=>num(vk,label,19.25+i,1.25));
  [[103,104,105],[100,101,102],[97,98,99]].forEach((row,r)=>row.forEach((vk,i)=>num(vk,String(vk-96),19.25+i,2.25+r)));
  num(107,"+",22.25,2.25,1,2);num(269,"↵",22.25,4.25,1,2);
  num(96,"0",19.25,5.25,2);num(110,".",21.25,5.25);
  const compact=[];
  const compactRows=[
    [[27,"Esc"],...chars("1234567890"),[189,"-"],[187,"="],[8,"←",2]],
    [[9,"Tab",1.5],...chars("QWERTYUIOP"),[219,"["],[221,"]"],[220,"\\",1.5]],
    [[20,"Caps",1.75],...chars("ASDFGHJKL"),[186,";"],[222,"'"],[13,"↵",2.25]],
    [[160,"Shift",2.25],...chars("ZXCVBNM"),[188,","],[190,"."],[191,"/"],[161,"Shift",2.75]],
    [[162,"Ctrl",1.25],[91,"Win",1.25],[164,"Alt",1.25],[32,"",6.25],[165,"Alt",1.25],[null,"Fn",1.25],[93,"▤",1.25],[163,"Ctrl",1.25]]
  ];
  compactRows.forEach((row,r)=>{let x=0;for(const [vk,label,w=1] of row){compact.push({vk,label,x:40+x*18,y:20+r*17.6,w:w*18,h:17.6});x+=w;}});
  function layout(model){return model==="full"?full:model==="compact"?compact:keys;}
  function bounds(model){return model==="compact"?{x:40,y:20,w:270,h:88}:{x:0,y:0,w:310,h:108};}
  function match(k,vk){
    return k.vk!==null && (k.vk===vk || (vk===16&&[160,161].includes(k.vk)) ||
      (vk===17&&[162,163].includes(k.vk)) || (vk===18&&[164,165].includes(k.vk)));
  }
  return {layout,match,bounds};
});
