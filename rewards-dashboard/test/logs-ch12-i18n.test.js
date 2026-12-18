"use strict";

// 日志补译回归（2026-12-18 真实日志）：任务 ID、活动/worker 名、ch.12 新增调试句式
// 渲染结果里不应再出现这些英文词/句。

const test = require("node:test");
const assert = require("node:assert/strict");

test("日志翻译：任务 ID / 活动名 / ch.12 句式均中文化", async () => {
  const { translateLogMessage } = await import("../public/i18n/logMessages.js");
  const zh = (s) => translateLogMessage(s, "zh-CN");

  // offerId 与 Parsed offer ids 列表（含 (skip) 尾巴）
  assert.equal(
    zh(
      "Quest progress | offerId=ENWW_pcparent_FY27_BingMonthlyPC_Dec_punchcard | progress=5/5",
    ),
    "打卡进度 | 任务ID=Bing 电脑端月度打卡（FY27·12月） | 进度=5/5",
  );
  const ids = zh(
    "Parsed offer ids | WW_pcparent_RewardsApp_weekly_Exclusive_Decw3_2026_punchcard(skip), ZHstar_Rewards_DailyGlobalOffer_Evergreen_Monday(skip)",
  );
  assert.ok(!/punchcard|Evergreen|\(skip\)/.test(ids), ids);
  assert.ok(ids.includes("奖励应用每周专属打卡（2026年12月第3周）（跳过）"), ids);
  assert.ok(ids.includes("每日全球任务·周一（常驻）（跳过）"), ids);

  // 活动 / worker 机器名
  assert.equal(
    zh(
      "Task delay checked | activity=doActivateSearchPerk | waitMs=0",
    ),
    "任务间隔已检查 | 任务=激活搜索特权 | 等待毫秒=0",
  );
  const skipped = zh(
    "doClaimBonusPoints | status=skipped | reason=no-claimable-bonus | offerId= | pointsGained=0 | operationId=5e00b267-db68-42db-8981-79a173bafeec",
  );
  assert.ok(skipped.startsWith("领取奖励积分 | 状态=已跳过 | 原因=没有可领取的奖励"), skipped);

  // 连续天数三键
  assert.equal(
    zh("Parsed streaks | bing:4/7, dailyset:4/7, bingapp:4/7"),
    "解析连续天数 | Bing 搜索：4/7, 每日任务：4/7, Bing 应用：4/7",
  );

  // ch.12 新句式
  assert.equal(
    zh(
      "Matched rendered card | offerId=eligibility_edgeBarChrome_100points_202507 | matchedBy=offer ID | renderedOfferIds=eligibility_edgeBarChrome_100points_202507",
    ),
    "匹配到已渲染卡片 | 任务ID=Edge 边栏 100 积分（2025-07） | 匹配方式=任务 ID | 已渲染任务ID=Edge 边栏 100 积分（2025-07）",
  );
  assert.equal(zh("GhostCursor click sent | offerId=unknown | scroll=direct"), "GhostCursor 已发送点击 | 任务ID=未知 | 滚动方式=直接");
  assert.equal(zh("Quest snapshot | children=1 | reportable=1"), "打卡任务快照 | 子项数=1 | 可上报=1");
  assert.equal(
    zh("Mobile: skip (quota unavailable) | Desktop: skip (complete, 60/60)"),
    "移动端：跳过（配额不可用） | 桌面端：跳过（已完成，60/60）",
  );
  assert.equal(
    zh("Bonus point claim | not applicable (skipped) | points earned: 0 | no claimable bonus"),
    "奖励积分领取 | 不适用（已跳过） | 获得积分：0 | 没有可领取的奖励",
  );
  assert.ok(zh("Nothing to claim | claimablePoints=0 | pointsGained=0 | currentBalance=9334").startsWith("没有可领取的积分"));
  assert.ok(
    zh(
      "Offer verification | offerId=eligibility_edgeBarChrome_100points_202507 | check=1/3 | complete=false | pointProgress=unknown->unknown | reportedCredits=unknown | balanceDelta=0",
    ).startsWith("任务验证 | 任务ID=Edge 边栏 100 积分（2025-07） | 检查=1/3 | 已完成=否 | 积分进度=未知→未知"),
  );
  assert.ok(
    zh("Card scroll containers ready | offerId=eligibility_edgeBarChrome_100points_202507 | containers=2 | remainingMs=49125")
      .startsWith("卡片滚动容器就绪"),
  );
  assert.ok(
    zh("Jumping to check lazy cards | offerId=eligibility_edgeBarChrome_100points_202507 | step=2 | scrollTop=0 | distance=698")
      .startsWith("跳转检查懒加载卡片"),
  );
  assert.equal(zh("Run completed with incomplete activities."), "运行完成，但存在未完成的任务。");

  // 字段修正 & 其他
  assert.equal(zh("User data received | source=rewards-api | via=node-http | session=desktop | currentBalance=15649 | warnings=none"),
    "已获取用户数据 | 来源=奖励接口 | 经由=Node 内置 HTTP | 会话=桌面端 | 当前余额=15649 | 警告=无");
  assert.ok(zh("Run interrupted | accountsProcessed=1 | status=interrupted").includes("状态=已中断"));
});
