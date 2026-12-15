import { test } from "node:test";
import assert from "node:assert/strict";
import { tile, visible } from "../../../src/game.ts";
import { fixture } from "./dom-fixture.mjs";
import { load, SAVE_KEY, BACKUP_KEY } from "../../../src/save.ts";

test("refuge trade, spell casting, field movement, and restart preserve the real save state", async () => {
  const {
    app,
    buttons,
    click,
    data,
    press,
    storage,
    globals,
    denyWrites,
    restore,
  } = fixture();
  try {
    await import("../../../src/main.ts");
    assert.match(app.innerHTML, /A moment of shelter/);
    assert.equal(press("ArrowRight", { repeat: true }), false);
    for (const modifier of ["ctrlKey", "metaKey", "altKey"])
      assert.equal(press("ArrowRight", { [modifier]: true }), false);
    const focusedButton = new globals.HTMLElement();
    focusedButton.closest = (selector) =>
      selector.includes("button") ? focusedButton : null;
    assert.equal(press("ArrowRight", { target: focusedButton }), false);
    assert.equal(press("Unidentified"), false);
    assert.equal(data.size, 0);
    click("tab:guide");
    assert.match(app.innerHTML, /A careful descent/);
    click("tab:spells");
    assert.match(app.innerHTML, /No additional spells learned/);
    click("tab:shop");
    assert.match(app.innerHTML, /The provisioner/);
    click("buy:Draught");
    let g = load(storage).game;
    assert.equal(g.gold, 10);
    assert.match(app.innerHTML, new RegExp(g.potions + " draughts"));
    click("book:ward");
    assert.equal(load(storage).game.gold, 4);
    assert.equal(buttons.get("book:ward").disabled, true);
    click("tab:spells");
    assert.match(app.innerHTML, /ward primer/);
    const beforeLearn = load(storage).game.turn;
    click("learn:ward");
    assert.equal(load(storage).game.turn, beforeLearn + 1);
    assert.deepEqual(load(storage).game.learned, ["ward"]);
    assert.equal(buttons.get("cast:ward").disabled, true);
    click("tab:journal");
    assert.match(app.innerHTML, /Draught/i);
    click("southeast");
    assert.deepEqual(load(storage).game.pos, { x: 2, y: 2 });
    click("3:2");
    assert.deepEqual(load(storage).game.pos, { x: 3, y: 2 });
    assert.equal(press("3"), true);
    for (let i = 0; i < 3; i++) assert.equal(press("ArrowRight"), true);
    assert.deepEqual(load(storage).game.pos, { x: 7, y: 3 });
    assert.equal(press("e"), true);
    g = load(storage).game;
    assert.equal(g.floor, 1);
    assert.match(app.innerHTML, /Below the tide line/);
    assert.match(app.innerHTML, /class="tile unknown"/);
    click("tab:spells");
    click("cast:ward");
    const warded = load(storage).game;
    assert.equal(warded.turn, g.turn + 1);
    assert.equal(warded.mana, g.mana - 4);
    assert.equal(warded.ward, 2);
    assert.match(app.innerHTML, /Ward remaining: 2 beats/);
    click("aim");
    assert.match(app.innerHTML, /BOLT READY/);
    click("aim");
    assert.doesNotMatch(app.innerHTML, /BOLT READY/);
    click("south");
    click("south");
    const beforeInspect = load(storage).game;
    const pursuer = beforeInspect.floors[0].enemies.find((e) => e.id === 12);
    assert.ok(pursuer && visible(beforeInspect, pursuer));
    const target = pursuer.x + ":" + pursuer.y;
    click(target);
    assert.match(
      app.innerHTML,
      new RegExp(pursuer.name + " · " + pursuer.hp + " health"),
    );
    click("inspect:12");
    assert.match(app.innerHTML, /Pursuer: closes in, attacks adjacent/);
    assert.deepEqual(load(storage).game, beforeInspect);
    click("aim");
    click(target);
    const injured = load(storage).game;
    assert.equal(
      injured.floors[0].enemies.find((e) => e.id === 12)?.hp,
      pursuer.hp - 9,
    );
    assert.equal(injured.mana, beforeInspect.mana - 3);
    assert.equal(injured.turn, beforeInspect.turn + 1);
    click("bolt:12");
    assert.equal(
      load(storage).game.floors[0].enemies.some((e) => e.id === 12),
      false,
    );
    assert.ok(data.has(BACKUP_KEY));
    for (let i = 0; i < 5; i++) click("south");
    assert.match(app.innerHTML, /Salvage: gold and draught/);
    click("south");
    assert.equal(load(storage).game.gold, 22);
    for (let i = 0; i < 8; i++) click("north");
    click("travel");
    click("tab:shop");
    click("buy:Tide axe");
    click("tab:pack");
    const beforeEquip = load(storage).game;
    assert.ok(beforeEquip.inventory.includes("Tide axe"));
    assert.ok(buttons.has("sell:Tide axe"));
    click("equip:Tide axe");
    assert.equal(load(storage).game.weapon, "Tide axe");
    assert.equal(load(storage).game.turn, beforeEquip.turn + 1);
    assert.equal(buttons.has("sell:Tide axe"), false);
    click("equip:Harbor knife");
    click("sell:Tide axe");
    assert.equal(load(storage).game.gold, 11);
    assert.equal(load(storage).game.inventory.includes("Tide axe"), false);
    click("travel");
    click("restart");
    assert.match(app.innerHTML, /Confirm new expedition/);
    assert.equal(load(storage).game.floor, 1);
    click("restart");
    assert.equal(load(storage).game.seed, 3715);
    assert.equal(load(storage).game.floor, 0);
    assert.ok(data.has(SAVE_KEY));
    assert.match(app.innerHTML, /A moment of shelter/);
    click("tab:shop");
    click("book:blink");
    click("tab:spells");
    click("learn:blink");
    assert.equal(buttons.get("cast:blink").disabled, true);
    for (let i = 0; i < 6; i++) click(i < 2 ? "southeast" : "east");
    click("travel");
    const beforeBlink = load(storage).game;
    const { x, y } = beforeBlink.pos;
    const landing = [
      { x, y: y + 2 },
      { x: x + 2, y },
      { x, y: y - 2 },
      { x: x - 2, y },
    ].find((point) => {
      const f = beforeBlink.floors[0];
      return (
        tile(f, point) === "." &&
        visible(beforeBlink, point) &&
        !f.loot.some((p) => p.x === point.x && p.y === point.y)
      );
    });
    assert.ok(landing);
    click("cast:blink");
    assert.match(app.innerHTML, /BLINK READY/);
    click(landing.x + ":" + landing.y);
    const blinked = load(storage).game;
    assert.deepEqual(blinked.pos, landing);
    assert.equal(blinked.turn, beforeBlink.turn + 1);
    assert.equal(blinked.mana, beforeBlink.mana - 5);
    assert.doesNotMatch(app.innerHTML, /BLINK READY/);
    denyWrites();
    click("wait");
    assert.match(app.innerHTML, /Storage unavailable: keep this tab open/);
    assert.match(app.innerHTML, new RegExp("Beat " + (blinked.turn + 1)));
    assert.deepEqual(load(storage).game, blinked);
  } finally {
    restore();
  }
});
