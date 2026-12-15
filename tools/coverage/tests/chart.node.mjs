import { test } from "node:test";
import assert from "node:assert/strict";
import { fixture } from "./dom-fixture.mjs";
import { newGame, visible } from "../../../src/game.ts";
import { decode, encode, load, SAVE_KEY } from "../../../src/save.ts";

test("restored chart labels distinguish visible objectives, ranged guardian, and escaped journal text", async () => {
  const game = newGame(2718);
  game.floor = 3;
  game.pos = { x: 15, y: 5 };
  game.log.push('Chart note: <north> & "low tide"');
  assert.ok(visible(game, game.floors[2].seal));
  assert.deepEqual(decode(encode(game)), game);
  const { app, click, storage, restore } = fixture([[SAVE_KEY, encode(game)]]);
  try {
    await import("../../../src/main.ts");
    assert.match(app.innerHTML, /Expedition restored/);
    assert.match(app.innerHTML, /Beacon seal, column 15, row 6/);
    assert.match(app.innerHTML, /class="tile enemy boss"[^>]*data-target="33"/);
    assert.match(app.innerHTML, /Bellkeeper · \d+ HP · rings within 4 tiles/);
    click("inspect:33");
    assert.match(app.innerHTML, /Sentry: attacks within 4 clear tiles/);
    assert.deepEqual(load(storage).game, game);
    click("tab:journal");
    assert.match(
      app.innerHTML,
      /Chart note: &lt;north&gt; &amp; &quot;low tide&quot;/,
    );
    assert.doesNotMatch(app.innerHTML, /<north>/);
    click("15:6");
    const landed = load(storage).game;
    assert.equal(landed.seals, 1);
    assert.equal(landed.turn, game.turn + 1);
    assert.doesNotMatch(
      app.innerHTML,
      /aria-label="Beacon seal, column 15, row 6"/,
    );
  } finally {
    restore();
  }
});
