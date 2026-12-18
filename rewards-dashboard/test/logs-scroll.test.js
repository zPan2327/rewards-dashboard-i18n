"use strict";

// 日志页滚动位置回归：翻看旧日志时，重建 DOM（10s 轮询/筛选）= 不能把视口往下拽。
// resolveLogScrollTop 是重建后 scrollTop 的纯计算逻辑。

const test = require("node:test");
const assert = require("node:assert/strict");

test("日志重建滚动位置：跟随时贴底、阅读中保持锚点", async () => {
  const { resolveLogScrollTop } = await import("../public/views/logs.js");

  // 跟随时一律贴底
  assert.equal(
    resolveLogScrollTop({
      following: true,
      scrollTopAfter: 0,
      prevTop: 600,
      maxScroll: 2000,
      anchorBefore: -50,
      anchorAfter: 550,
    }),
    2000,
  );

  // 底部追加新日志：旧 scrollTop=600，首条可见行在视口上方 50px（anchorBefore=-50），
  // 内容坐标 = 600 + (-50) = 550；重建后浏览器把 scrollTop 归零，该行 view 偏移 = 550
  //（anchorAfter=550）→ 用差值还原回 600。
  assert.equal(
    resolveLogScrollTop({
      following: false,
      scrollTopAfter: 0,
      prevTop: 600,
      maxScroll: 2300,
      anchorBefore: -50,
      anchorAfter: 550,
    }),
    600,
  );

  // 浏览器保留了 scrollTop 时：锚点前后偏移相同，位置不变
  assert.equal(
    resolveLogScrollTop({
      following: false,
      scrollTopAfter: 600,
      prevTop: 600,
      maxScroll: 2300,
      anchorBefore: -50,
      anchorAfter: -50,
    }),
    600,
  );

  // 顶部裁掉 80px 旧行：锚点跟着上移 80px，scrollTop 相应减 80
  assert.equal(
    resolveLogScrollTop({
      following: false,
      scrollTopAfter: 0,
      prevTop: 600,
      maxScroll: 2220,
      anchorBefore: -50,
      anchorAfter: 470,
    }),
    520,
  );

  // 锚点行被过滤/裁掉：退回重建前的 scrollTop（并夹在 [0, maxScroll]）
  assert.equal(
    resolveLogScrollTop({
      following: false,
      scrollTopAfter: 0,
      prevTop: 9999,
      maxScroll: 1000,
      anchorBefore: NaN,
      anchorAfter: NaN,
    }),
    1000,
  );

  // 负值夹到 0
  assert.equal(
    resolveLogScrollTop({
      following: false,
      scrollTopAfter: 0,
      prevTop: 200,
      maxScroll: 1000,
      anchorBefore: 700,
      anchorAfter: 0,
    }),
    0,
  );
});
