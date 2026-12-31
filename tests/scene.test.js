const test = require("node:test");
const assert = require("node:assert/strict");
const scene = require("../app/scene.js");

test("keyboard faces the cat, with space closer than the number row", () => {
  for (const full of ["tkl","compact","full"]) {
    const keys = scene.targets(full);
    const space = keys.find(k => k.vk === 32);
    const five = keys.find(k => k.vk === 53);
    const q = keys.find(k => k.vk === 81);
    const p = keys.find(k => k.vk === 80);
    assert.ok(space.cy < five.cy);
    assert.ok(q.cx > p.cx);
  }
});
test("all key contact points stay on the visible keyboard", () => {
  for (const k of ["tkl","compact","full"].flatMap(model=>scene.targets(model))) {
    assert.ok(k.cx > 220 && k.cx < 600, k.label);
    assert.ok(k.cy > 200 && k.cy < 349, k.label);
  }
});
test("mouse movement keeps the complete mouse inside the pad", () => {
  for (const x of [-28, 0, 28]) for (const y of [-10, 0, 10]) {
    const mouse = scene.mousePosition(x, y);
    assert.ok(mouse.x - 29 >= 20 && mouse.x + 29 <= 212);
    assert.ok(mouse.y - 40 >= 13 && mouse.y + 43 <= 153);
  }
});
