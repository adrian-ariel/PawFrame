const test=require("node:test");
const assert=require("node:assert/strict");
const keyboard=require("../app/keyboard.js");

test("physical keys remain inside the keyboard surface",()=>{
  for(const k of ["tkl","compact","full"].flatMap(model=>keyboard.layout(model))) {
    assert.ok(k.x>=0 && k.y>=0 && k.x+k.w<=310.001 && k.y+k.h<=114.001,k.label);
    assert.ok(k.w>0 && k.h>0);
  }
});
test("ABNT2 TKL includes modifiers, function keys, navigation and arrows",()=>{
  const layout=keyboard.layout("tkl");
  for(const vk of [32,65,90,186,226,112,123,160,161,162,163,164,165,37,38,39,40,45,46,33,34,35,36,193])
    assert.ok(layout.some(k=>keyboard.match(k,vk)),"missing "+vk);
});
test("left and right modifiers are distinguished",()=>{
  const layout=keyboard.layout("tkl");
  assert.notEqual(layout.find(k=>k.vk===160).x,layout.find(k=>k.vk===161).x);
  assert.equal(keyboard.match({vk:160},161),false);
});
test("keys do not overlap",()=>{
  for(const keys of ["tkl","compact","full"].map(model=>keyboard.layout(model))) {
  for(let i=0;i<keys.length;i++)for(let j=i+1;j<keys.length;j++){
    const a=keys[i],b=keys[j];
    if ((a.iso && b.y >= a.y+a.h/2-.01 && b.x+b.w <= a.x+a.notch+.01) || (b.iso && a.y >= b.y+b.h/2-.01 && a.x+a.w <= b.x+b.notch+.01)) continue;
    const overlap=Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)>0.01 &&
      Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)>0.01;
    assert.equal(overlap,false,a.label+" / "+b.label);
  }
  }
});
