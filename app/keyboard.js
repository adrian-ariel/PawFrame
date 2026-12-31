// Physical positions for a compact ABNT2 keyboard. Windows virtual-key codes
// identify keys; scan codes disambiguate OEM keys when provided by the hook.
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.ProFrameKeyboard = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const key = (vk, label, width = 1, scan = null) => ({ vk, label, width, scan });
  const chars = s => [...s].map(c => key(c.charCodeAt(0), c));
  const rows = [
    [key(27,"Esc"), ...Array.from({length:12}, (_,i)=>key(112+i,"F"+(i+1))), key(44,"Prt"), key(145,"Scr"), key(19,"Pau")],
    [key(192,"`"), ...chars("1234567890"), key(189,"-"), key(187,"="), key(8,"Back",2)],
    [key(9,"Tab",1.5), ...chars("QWERTYUIOP"), key(219,"["), key(221,"]"), key(220,"\\",1.5)],
    [key(20,"Caps",1.75), ...chars("ASDFGHJKL"), key(186,"Ç"), key(222,"'"), key(13,"Enter",2.25)],
    [key(160,"Shift",1.25), key(226,"<>"), ...chars("ZXCVBNM"), key(188,","), key(190,"."), key(191,"/"), key(161,"Shift",2.75)],
    [key(162,"Ctrl",1.5), key(91,"Win",1.25), key(164,"Alt",1.25), key(32,"Espaço",6), key(165,"AltGr",1.25), key(92,"Win",1.25), key(93,"Menu",1.25), key(163,"Ctrl",1.25)]
  ];
  function fullLayout() {
    const main = rows.flatMap((row, r) => {
      const total = row.reduce((n,k)=>n+k.width,0);
      let x=0;
      return row.map(k => {
        const width=k.width/total*(r===5?184:238);
        const result={...k, x, y:r*19, w:width, h:17};
        x+=width;
        return result;
      });
    });
    const arrows = [37,38,40,39].map((v,i)=>({...key(v,["←","↑","↓","→"][i]),x:184+i*13.5,y:95,w:13.5,h:17}));
    const padRows = [
      [key(45,"Ins"),key(36,"Home"),key(33,"Pg↑"),key(144,"Num")],
      [key(111,"/"),key(106,"*"),key(109,"-"),key(107,"+")],
      [key(103,"7"),key(104,"8"),key(105,"9")],
      [key(100,"4"),key(101,"5"),key(102,"6")],
      [key(97,"1"),key(98,"2"),key(99,"3"),key(269,"Ent")],
      [key(96,"0",2),key(110,".")]
    ];
    const pad=padRows.flatMap((row,r)=>{
      let x=240;
      return row.map(k=>{
        const w=17.5*k.width, h=(k.vk===107||k.vk===269)?36:17;
        const result={...k,x,y:r*19,w,h};x+=w;return result;
      });
    });
    // Extended keys use distinct virtual keys in the hook for Num Enter.
    return [...main,...arrows,...pad];
  }
  function layout(full = false) {
    if (full) return fullLayout();
    return rows.slice(1).flatMap((row,r)=>{
      const total=row.reduce((n,k)=>n+k.width,0);
      let x=0;
      return row.map(k=>{
        const w=k.width/total*310;
        const result={...k,x,y:r*23,w,h:21};
        x+=w;return result;
      });
    });
  }
  function match(k, vk) { return k.vk === vk || (vk === 16 && [160,161].includes(k.vk)) || (vk === 17 && [162,163].includes(k.vk)) || (vk === 18 && [164,165].includes(k.vk)); }
  return { layout, match };
});
