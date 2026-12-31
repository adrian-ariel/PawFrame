const test=require("node:test"),assert=require("node:assert/strict");
const catalog=require("../app/catalog.js"),keyboard=require("../app/keyboard.js"),scene=require("../app/scene.js");
test("all catalog choices survive settings validation",()=>{
  const defaults={catStyle:"classic",background:"transparent",deskStyle:"white",padStyle:"gray",keyboardModel:"tkl",keyboardFinish:"custom"};
  for(const [key,options] of Object.entries(catalog.options))
    for(const [id] of options)assert.equal(catalog.cleanSettings({...defaults,[key]:id},defaults)[key],id);
  assert.throws(()=>catalog.cleanSettings({...defaults,background:"unknown"},defaults));
});
test("layouts expose only their physical key groups",()=>{
  assert.equal(keyboard.layout("compact").length,61);
  assert.ok(!keyboard.layout("compact").some(k=>k.vk===112));
  assert.ok(!keyboard.layout("tkl").some(k=>k.vk===96));
  for(const vk of [96,105,107,269])assert.ok(keyboard.layout("full").some(k=>k.vk===vk));
  assert.ok(scene.targets("full").some(k=>k.vk===269));
  assert.ok(!scene.targets("compact").some(k=>k.vk===null));
});
test("legacy settings receive defaults for new appearance choices",()=>{
  assert.deepEqual(catalog.cleanSettings({opacity:.5},{opacity:1,catStyle:"classic"}),{opacity:.5,catStyle:"classic"});
  assert.throws(()=>catalog.cleanSettings({opacity:5},{opacity:1}));
});
