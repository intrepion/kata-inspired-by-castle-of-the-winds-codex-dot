import assert from "node:assert/strict";

export function fixture(initial = []) {
  const data = new Map(initial),
    handle = {};
  let writeDenied = false;
  const storage = {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => {
      if (writeDenied) throw new Error("Storage denied");
      data.set(k, v);
    },
  };
  const app = {
    innerHTML: "",
    querySelectorAll() {
      buttons.clear();
      return [...this.innerHTML.matchAll(/<button\b([^>]*)>/g)].map(([, a]) => {
        const attrs = Object.fromEntries(
          [...a.matchAll(/data-([a-z]+)="([^"]*)"/g)].map(([, k, v]) => [k, v]),
        );
        const button = {
          dataset: attrs,
          disabled: /\bdisabled\b/.test(a),
          title: /\btitle="([^"]*)"/.exec(a)?.[1] ?? "",
          addEventListener(_type, fn) {
            this.click = fn;
          },
        };
        buttons.set(attrs.action ?? attrs.x + ":" + attrs.y, button);
        return button;
      });
    },
  };
  const buttons = new Map();
  const globals = {
    document: { querySelector: () => app },
    localStorage: storage,
    HTMLElement: class {},
    window: { addEventListener: (k, f) => (handle[k] = f) },
  };
  const old = Object.fromEntries(
    Object.keys(globals).map((k) => [
      k,
      Object.getOwnPropertyDescriptor(globalThis, k),
    ]),
  );
  for (const [k, v] of Object.entries(globals))
    Object.defineProperty(globalThis, k, { value: v, configurable: true });
  const click = (k) => {
    const b = buttons.get(k);
    assert.ok(b && !b.disabled, k);
    b.click();
  };
  const press = (key, props = {}) => {
    let prevented = false;
    handle.keydown({
      key,
      preventDefault() {
        prevented = true;
      },
      ...props,
    });
    return prevented;
  };
  return {
    app,
    buttons,
    click,
    data,
    press,
    storage,
    globals,
    denyWrites() {
      writeDenied = true;
    },
    restore() {
      for (const [k, d] of Object.entries(old))
        if (d) Object.defineProperty(globalThis, k, d);
        else delete globalThis[k];
    },
  };
}
