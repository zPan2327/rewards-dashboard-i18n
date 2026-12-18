"use strict";

// v2.4.0 同步回归：上游新增的积分估值、剩余时间估算、积分目标按钮
// 都随中英文切换，且默认（简体中文）不出现英文整句。

const test = require("node:test");
const assert = require("node:assert/strict");

test("积分估值与货币换算本地化（zh-CN / en）", async () => {
  const { setLocale } = await import("../public/i18n/index.js");
  const { createUnitView, currencySymbol } = await import("../public/pointsValue.js");

  try {
    setLocale("zh-CN", { persist: false });
    const zh = createUnitView(
      [{ id: "a", currency: "USD", pointsPerUnit: 1000 }],
      "value",
    );
    assert.equal(currencySymbol("USD"), "$");
    assert.equal(zh.active, true);
    assert.equal(zh.toggleLabel(), "$");
    assert.equal(zh.combinedText([{ serverId: "a", lastPoints: 12500 }]), "$12.50");

    const zhNoCfg = createUnitView([{ id: "a" }], "value");
    assert.equal(zhNoCfg.combinedText([{ serverId: "a", lastPoints: 1000 }]), "1,000 积分");

    const multiZh = createUnitView(
      [
        { id: "a", currency: "USD", pointsPerUnit: 1000 },
        { id: "b", currency: "CAD", pointsPerUnit: 1000 },
      ],
      "value",
    );
    assert.equal(multiZh.toggleLabel(), "价值");

    setLocale("en", { persist: false });
    const en = createUnitView(
      [{ id: "a", currency: "USD", pointsPerUnit: 1000 }],
      "value",
    );
    assert.equal(en.combinedText([{ serverId: "a", lastPoints: 12500 }]), "$12.50");
    const enNoCfg = createUnitView([{ id: "a" }], "value");
    assert.equal(enNoCfg.combinedText([{ serverId: "a", lastPoints: 1000 }]), "1,000 pts");
    const multiEn = createUnitView(
      [
        { id: "a", currency: "USD", pointsPerUnit: 1000 },
        { id: "b", currency: "CAD", pointsPerUnit: 1000 },
      ],
      "value",
    );
    assert.equal(multiEn.toggleLabel(), "value");
  } finally {
    setLocale("zh-CN", { persist: false });
  }
});

test("剩余时间估算文案随语言切换", async () => {
  const { setLocale } = await import("../public/i18n/index.js");
  const { runEstimateLabel } = await import("../public/util.js");
  const now = Date.now();
  const status = {
    reachable: true,
    authOk: true,
    botRunning: true,
    runEstimate: {
      startedAt: new Date(now - 600000).toISOString(),
      durations: [3600, 3600, 3600],
    },
  };
  try {
    setLocale("zh-CN", { persist: false });
    assert.match(runEstimateLabel(status, now), /^预计剩余约 50 分$/);
    assert.equal(
      runEstimateLabel({ ...status, runEstimate: null }, now),
      "预计剩余时间不可用",
    );
  } finally {
    setLocale("zh-CN", { persist: false });
  }
  try {
    setLocale("en", { persist: false });
    assert.match(runEstimateLabel(status, now), /^Est\. ~50m left$/);
    assert.equal(
      runEstimateLabel({ ...status, runEstimate: null }, now),
      "ETA unavailable",
    );
  } finally {
    setLocale("zh-CN", { persist: false });
  }
});

test("积分目标按钮与规则生成", async () => {
  const { t } = await import("../public/i18n/index.js");
  const { goalButtonLabel, parseGoalInput, withGoal, findGoal } = await import(
    "../public/pointsGoal.js"
  );

  assert.equal(t("config.goal.set"), "设置目标");
  assert.equal(t("config.goal.update"), "更新目标");
  assert.equal(t("config.goal.clear"), "清除目标");
  assert.equal(goalButtonLabel("", null), "设置目标");
  assert.equal(goalButtonLabel("", 6500), "清除目标");
  assert.equal(goalButtonLabel("abc", 6500), "更新目标");

  assert.equal(parseGoalInput("6,500"), 6500);
  const patterns = withGoal(["(?<pointsGoal_100>x)", "user-pattern"], 6500);
  assert.deepEqual(findGoal(patterns), {
    index: 1,
    goal: 6500,
    pattern: patterns[1],
  });
  assert.equal(patterns[0], "user-pattern");
  assert.equal(withGoal(patterns, null)[0], "user-pattern");
});
