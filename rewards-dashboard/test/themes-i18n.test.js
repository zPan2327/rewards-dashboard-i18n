"use strict";

// 主题名称本地化回归：每个内置主题都要有 themes.<id> 的中英文文案；
// 选择器选中项要用本地化后的名字，而不是主题模块里的英文 name。

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const themesDir = path.join(__dirname, "..", "public", "themes");

function themeIds() {
  return fs
    .readdirSync(themesDir)
    .filter((file) => /Theme\.ts$/.test(file))
    .map((file) => fs.readFileSync(path.join(themesDir, file), "utf8"))
    .map((source) => /id:\s*['"]([^'"]+)['"]/.exec(source)?.[1])
    .filter(Boolean);
}

test("每个内置主题在中英文词典里都有 themes.<id> 文案（含 ashen）", async () => {
  const [enMod, zhMod] = await Promise.all([
    import("../public/i18n/locales/en.js"),
    import("../public/i18n/locales/zh-CN.js"),
  ]);
  const en = enMod.default;
  const zh = zhMod.default;
  const ids = themeIds();
  assert.ok(ids.includes("ashen"), "应包含 ashen 主题");
  for (const id of ids) {
    const key = `themes.${id}`;
    assert.equal(typeof en[key], "string", `en 缺少 ${key}`);
    assert.equal(typeof zh[key], "string", `zh-CN 缺少 ${key}`);
    assert.ok(en[key].length > 0 && zh[key].length > 0, `${key} 不能为空`);
  }
  assert.equal(en["themes.ashen"], "Ashen");
  assert.equal(zh["themes.ashen"], "苍灰");
});

test("主题选择器 update 使用本地化名称显示选中项与 aria-label", async () => {
  function makeNode() {
    return {
      hidden: false,
      textContent: "",
      className: "",
      tabIndex: 0,
      style: { setProperty() {} },
      attributes: {},
      children: [],
      setAttribute(name, value) {
        this.attributes[name] = value;
      },
      append(...nodes) {
        this.children.push(...nodes);
      },
      addEventListener() {},
      focus() {},
    };
  }
  const triggerPreview = makeNode();
  const trigger = makeNode();
  trigger.parentElement = makeNode();
  trigger.parentElement.contains = () => true;
  trigger.querySelector = (selector) => (selector === ".theme-preview" ? triggerPreview : null);
  const label = makeNode();
  const menu = makeNode();
  const prevDocument = global.document;
  global.document = { createElement: makeNode, addEventListener() {} };
  try {
    const { createThemeSelector } = await import("../public/themeSelector.js");
    const themes = [
      { id: "default", name: "默认", palettes: { light: {}, dark: {} } },
      { id: "ashen", name: "苍灰", palettes: { light: {}, dark: {} } },
    ];
    const selector = createThemeSelector(trigger, label, menu, themes, () => {}, {
      ariaLabel: (name) => `主题: ${name}`,
    });
    // 调用方传入原始（英文）theme 对象模拟真实 app.js 的 setTheme/setMode 路径
    selector.update({ id: "ashen", name: "Ashen", palettes: { light: {}, dark: {} } }, "light");
    assert.equal(label.textContent, "苍灰");
    assert.equal(trigger.attributes["aria-label"], "主题: 苍灰");
  } finally {
    global.document = prevDocument;
  }
});
