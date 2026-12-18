# 更新日志

本仓库是 [mgrimace/rewards-dashboard](https://github.com/mgrimace/rewards-dashboard) 的简体中文分支，跟随上游版本合并，并维护中文界面与中文日志。

---

## v2.4.0-i18n.2 — 2026-12-18

### 修复

- **查看旧日志时不再被自动滚动**：日志页在非跟随状态（已往上翻看历史日志）重建列表时，改为以「当前第一条可见日志」为锚点还原滚动位置（新增 `resolveLogScrollTop()`）；此前按「距底部距离不变」恢复，只要 10 秒轮询补进新行就会把视口往下推一段。
- **切到其他标签页再回来不再跳到底部**：日志面板隐藏时 `clientHeight` 为 0，`atBottom()` 曾误判为「在底部」，新日志一到就把跟随状态 `follow` 重置为 true；现在隐藏期间保持原有跟随状态，隐藏时的滚动事件也不会改写跟随状态。
- **顶部裁剪旧行时保持阅读位置**：实时插入超过 3000 行裁掉最旧行时，按被裁行高补偿 `scrollTop`。
- Service Worker 缓存版本 `v21` → `v22`，确保客户端拿到新版日志页脚本。

### 日志翻译补全（按 2026-12-16～18 真实脚本日志逐行核对）

- **任务 ID 中文化**：`offerId=…`、`Parsed offer ids` 列表里的任务 ID 渲染成中文任务名（如 `ENWW_pcparent_FY27_BingMonthlyPC_Dec_punchcard` → 「Bing 电脑端月度打卡（FY27·12月）」）；列表里的 `(skip)` → 「（跳过）」。未收录的新任务 ID 保持原样。
- **活动 / worker 名中文化**：`doClaimBonusPoints`（领取奖励积分）、`doEnsureStreakProtection`（确保连续保护）、`doActivateSearchPerk`（激活搜索特权）、`more-promotions`、`daily-check-in`、`read-to-earn` 等 18 个机器名在日志任意位置（行首、`activity=`、句子中）都显示中文；配置覆盖行的键名（`.workers.doPunchCards`）保持原样。
- **ch.12 新调试句式补齐**：`Matched rendered card`、`GhostCursor click sent`、`Quest snapshot`、`Locating rendered card`、`Checking rendered surface`、`Offer verification`、`Browser card verified`、`Card scroll containers ready`、`Jumping to check lazy cards` 等卡片渲染/验证日志整句中文化；`skip (quota unavailable)` / `skip (complete, 60/60)`、`no claimable bonus`、`Nothing to claim` 等尾部短语补译。
- **字段与取值**：修正 `source` 被后写词条覆盖成「词源」的问题（恢复「来源」）；补齐 `matchedBy`、`pointProgress`、`reportedCredits`、`balanceDelta`、`roots`、`timeoutMs`、`selector`、`containers`、`step`、`scrollTop`、`distance` 等字段及 `interrupted`、`offer-not-confirmed`、`n/a` 等取值。
- **其他句式**：`Run completed with incomplete activities.`、`Ntfy delivery failed (HTTP 502).`、`Run started. Waiting for completion…`、`Live state: …`、`Auth: shared token required (API_TOKEN) | CORS origin: *`、`Launch command: …`、`Control API requested stop; …`、`[RUN-PLAN]` JSON 内 5 句说明文字。
- 新增 `test/logs-ch12-i18n.test.js` 回归；`npm test` 35/35 通过，`npm run i18n:check` 通过。

## v2.4.0-i18n.1 — 2026-12-18

同步上游 [mgrimace/rewards-dashboard v2.4.0](https://github.com/mgrimace/rewards-dashboard/releases/tag/v2.4.0)（含 v2.3.0 全部改动），中文界面与日志翻译全量保留并适配新增文案。配套脚本 [Microsoft-Rewards-Script-Ch `5.0.0-ch.12`](https://github.com/zPan2327/Microsoft-Rewards-Script-Ch/releases)。

### 上游新增（已同步）

- **积分估值 / 货币换算**：连接页可为每个服务器填写货币、奖励所需积分与价值（自动计算每单位积分比例）；总览页新增 `pts | 货币符号` 切换，按设置的换算比例显示估算价值；同币种服务器合并统计，不同币种分列显示。
- **剩余时间估算**：总览与顶部进度条在至少 3 次可比运行后显示本次运行预计剩余时间；无可用历史或已超时也会给出提示。
- **多服务器总览过滤**：顶部选择具体服务器后，总览统计、账号列表与运行进度只展示该服务器；选择「所有服务器」时合并展示。
- **积分目标提醒**：配置页 Webhook 分组新增积分目标输入，写入 Webhook 日志过滤规则，账号运行结束余额达到或超过目标时推送提醒。
- **调度器修复**：补跑未执行任务在 Control API 暂时不可用时按重试策略保留待执行，不再一次失败就丢弃。
- 连接页已保存令牌改为二次确认删除按钮；总览修复平板宽度、统计卡片随所选服务器过滤。

### 本地化适配

- 上游新增的界面文案全部补齐中英文词条：积分估值、币种与奖励输入、预计剩余时间、服务器状态、积分目标提醒及前后端校验错误。
- 上游新模块 `pointsValue.js`、`pointsGoal.js` 与 `util.js` 的剩余时间估算均经由 `t()` 输出，随右上角界面语言切换；货币名称按当前界面语言格式化。
- 保留：默认简体中文、右上角语言切换（整页重载）、日志/错误三层词典、`lib/parser.js` 中文解析补丁、首屏防闪与主题中英文名。
- 顺带修复运行进度头部重复显示一次脚本版本号的问题。

### 验证

`npm test`、`npm run i18n:check`、`npm run i18n:shadow` 全部通过；本地 Docker 构建并用无头浏览器验证积分估值切换、目标提醒与多服务器总览。

## v2.2.0-i18n.14 — 2026-12-17

配套脚本 [Microsoft-Rewards-Script-Ch `5.0.0-ch.12`](https://github.com/zPan2327/Microsoft-Rewards-Script-Ch/releases)（推送通知中英双语依赖脚本侧升级，建议两侧同步升级）。

### 新增

- 主题「苍灰」（Ashen）中英文名称补齐：中文界面显示「苍灰」，英文界面显示「Ashen」。
- 主题选中项与 aria 标签按当前语言本地化：中文界面选中项显示「默认」「苍灰」，不再显示英文主题名。
- 首屏语言防闪：打开面板时先按已保存语言隐藏页面，词典应用完成后再显示，中文界面不再先闪英文；英文界面不受影响。

### 验证

`npm test` 30/30、`npm run i18n:check`、`npm run i18n:shadow` 通过。

## v2.2.0-i18n.13 — 2026-12-17

正式版：把 `v2.2.0-i18n.12-beta.1 ~ beta.11` 整条预发布线转正为稳定版，配套脚本
[Microsoft-Rewards-Script-Ch `5.0.0-ch.11`](https://github.com/zPan2327/Microsoft-Rewards-Script-Ch/releases)。
两侧需同时升级：脚本的面板人工输入验证码与新通知依赖本版本的弹窗与事件流支持。

### 新增（beta 线转正）

- **验证码弹窗**（TOTP / 邮箱）：右下角浮层，6 格输入（自动前进 / 退格、整段粘贴）、倒计时、提交与取消，
  多账号排队折叠；≤640px 变底部抽屉。填满 6 位不自动提交，避免误触微软计数。
- 配置页「实验性功能」增加等待模式下拉与允许弹窗账号标签，中英文案齐备。
- WEBHOOK 分组新增「需要人工处理时推送」开关（`webhook.notifyHumanPrompt`，默认开），
  关掉后登录卡住只弹面板，不发外部通知。
- 事件流透传界面语言：脚本据此在英文界面推英文人工干预通知，切换语言即时生效。

### 修复

- 页面晚打开或刷新漏掉挂起请求：连接建立后补拉 `/api/prompts`。
- 弹窗隐藏后卡片被移除，再次弹出只剩空壳层。
- 浏览器关页只发 `res close` 时连接未清理，在线数降不回 0；在线数改为从 fanout 统计，多服务器也能正确上报。
- 两个实验性字段误放进布尔开关数组导致配置页看不到，已挪到 `FIELD_GROUPS`。
- 「需要人工处理时推送」开关文案按 `config.toggle.<path>` 补中英词表，不再显示英文兜底。

### 验证

`npm test` 28/28、`npm run i18n:check`、`npm run i18n:shadow`（遮蔽 0 / 同词异译 0）全部通过。

## v2.2.0-i18n.12-beta.11 — 2026-12-14

配套脚本 `5.0.0-ch.10-beta.12`（需同时升级，通知双语依赖本版本透传语言）。

### 新增

- 浏览器连接事件流时把右上角选中的语言带给面板，面板透传到控制 API，
  人工干预通知据此选用中文或英文文案；切换语言后自动生效。

## v2.2.0-i18n.12-beta.10 — 2026-12-14

配套脚本 `5.0.0-ch.10-beta.8`，脚本不用跟着升。

### 修复

- 「需要人工处理时推送」在简体中文下显示英文：开关文案走 `config.toggle.<path>` 词表，
  之前把翻译写进了 `config.field.<path>`，键名对不上，一直回退到源码里的英文兜底。
  现在按正确 scope 补了中英文案，描述也改成不依赖卡片位置的说法。
- 这个开关从 WEBHOOK 卡片挪到「其他设置」卡片。

## v2.2.0-i18n.12-beta.9 — 2026-12-14

配套脚本 `5.0.0-ch.10-beta.8`。

### 新增

- WEBHOOK 分组增加「需要人工处理时推送」开关（`webhook.notifyHumanPrompt`，默认开）。
  关掉后登录卡住只弹面板，不往 Server酱 / ntfy / Telegram / PushPlus / Discord 发消息。

## v2.2.0-i18n.12-beta.8 — 2026-12-14

配套脚本 `5.0.0-ch.10-beta.7` 及以上。

### 修复

- **「验证码等待模式」「允许弹窗的账号」在配置页看不到**：这两个字段被误放进 `TOGGLE_GROUPS`，
  该数组只渲染布尔开关，`select` 与 `tags` 会被直接跳过。已挪到 `FIELD_GROUPS` 的「实验性功能」分组，
  现在与其它下拉/标签字段一起显示，改动也能正常写入 `config/config.json`。

## v2.2.0-i18n.12-beta.7 — 2026-12-13

配套脚本 [`5.0.0-ch.10-beta.7`](https://github.com/zPan2327/Microsoft-Rewards-Script-Ch)，两边同时升级才有弹窗。

### 新增

- **验证码弹窗**（`public/views/promptDialog.js`）
  右下角浮层，6 格输入（自动前进 / 退格、整段粘贴）、倒计时、提交与取消（取消需二次确认），
  多账号排队折叠成「还有 N 个」。桌面浮层，≤640px 变底部抽屉。填满 6 位不自动提交，避免误触微软计数。
- **主题跟随**：只用 `--surface` / `--surface-alt` / `--border` / `--text` / `--accent` / `--text-inverse`
  这些主题变量，深浅色与多主题自动适配；默认深色、Catppuccin 深色、Gruvbox 浅色三套实测通过。
- **配置页实验性功能**：等待模式下拉、允许弹窗账号的标签输入，中英文案齐备。
- **在线数上报**：面板连接上游时带 `?viewers=N`，浏览器页数 0↔N 变化时重连，
  让脚本知道有没有人真的在看面板，而不只是容器连着。

### 修复

- 弹窗隐藏后卡片被移除，再次弹出只剩空壳层。
- 页面晚打开或刷新会漏掉已挂起的请求：连接建立后补拉 `/api/prompts`。
- 浏览器关页只发 `res close` 时连接没清理，在线数降不回 0。

### 验证

`npm test` 28/28、`npm run i18n:check` 通过；三套主题截图核对。移动端抽屉与其余主题未逐个实测。

## v2.2.0-i18n.12 — 2026-12-10

配套脚本 [Microsoft-Rewards-Script-Ch](https://github.com/zPan2327/Microsoft-Rewards-Script-Ch) `5.0.0-ch.9` / `5.0.0-ch.10`。

### 修复（按用户实测日志补齐残留英文）

- **登录状态枚举补全**：此前只收录了 12 个状态，实机日志里 `RECOVERY_EMAIL_INPUT`、
  `EMAIL_VERIFICATION_INPUT`、`OTP_CODE_ENTRY`、`2FA_TOTP`、`PASSWORDLESS_SEND_CODE`、
  `PAGE_TRANSITION`、`CHROMEWEBDATA_ERROR` 等仍原样冒英文。现在按 `LoginState` 全集补齐，
  `当前状态：`、`处理状态：`、`状态流转：A → B` 三处都命中；`{state}` 占位符也支持
  `2FA_TOTP` 这类以数字开头的枚举。
- **日志正文补 120 余条模板**：登录失败分支（备用邮箱不匹配、验证码页反复出现、空 alert 容器、
  TOTP 页判定）、浏览器与会话（标签页崩溃、Chromium 关闭超时、检查点/ Cookie 同步失败）、
  打卡任务、搜索与取词、图片搜索、Edge 浏览、RSC / flight 解析失败、`Skipping <offerId>: …` 系列。
- **错误串补 30 余条**：备用邮箱/验证码/验证器输入框缺失、`Too many redirects`、
  `Rewards dashboard did not render …`、环境变量覆盖、`{env} expects a boolean`、
  `Ghostclick timed out` 等；并新增 Playwright 常见报错的汉化
  （`Element is not an <input> …`、`locator.* / page.* Timeout 30000ms exceeded.`、
  `net::ERR_TUNNEL_CONNECTION_FAILED` 等网络错误）。
- **日志标题补 42 个**：`ACCOUNT-DELAY`、`ACTIVITY-SUMMARY`、`EARN-SNAPSHOT`、`QUERY-CLUSTER`、
  `SEARCH-ON-BING-*`、`VISUAL-SEARCH-BCID` 等此前没有中文标签，日志页左侧一列会显示原始大写标签。
- **同词异译清零**：`glossary` 审计从 11 处冲突降到 0；「账户 / 账号」统一为**账号**。
- **总览页账号错误原因中文化**：卡片上的 `lastError` 直接取自运行摘要（英文原文），此前未过翻译层，
  `Worker exited before reporting account results` 这类字符串会原样显示。现在渲染前经过
  `localizeRuntimeError`（含 120 字截断），标题栏悬停提示同样处理。
- **其余绕过翻译层的展示位**：连接页的 `lastError`、运行页的「脚本返回：…」提示、
  账号页的启动提示/批量确认/批量结果、活动表的 v4 迁移提示，此前要么直出英文、要么硬编码英文，
  现在全部走字典（新增 `accounts.*` 与 `activity.migration.*` 六条键）。
- **字典命中顺序修正**：`Skip {s}: {rest}` / `Skipping {s}: {rest}` / `Skipping activation: {rest}`
  这类兜底模板原先排在具体原因之前，会把「跳过 XX：具体原因」整条吞掉，
  导致 20 多条专用译文永远命中不到。现移到列表末尾，并清掉 11 条重复或已被前序规则覆盖的条目。
- **分段字段补齐**：`confirmed / unconfirmed / reported / round / waitMs / hops / offers` 等
  计数字段名不再原样显示。

### 验证

- `npm test` 25/25（新增 2 条：状态枚举全集、实机残留英文回归）、`npm run i18n:check` 通过、`tools/i18n-audit.mjs` 同词异译 0
- `tools/bot-i18n-check.mjs --src <bot>`：**日志 95% / 错误 98%**（基线 ch.9 源码，剩余未命中项
  多为源码模板被截断的抽取伪影，如 `${…}` 片段与已中文化的字符串）

---

## v2.2.0-i18n.11 — 2026-12-05

配套脚本 [Microsoft-Rewards-Script-Ch](https://github.com/zPan2327/Microsoft-Rewards-Script-Ch) `5.0.0-ch.6`。

### 修复

- **日志页多行摘要正常换行**：机器人把真实换行转义成字面 `\n` 以保持一条日志一行，通知推送端会还原，
  但日志页此前直接渲染原文，导致 `RUN-END-摘要` 显示成一整行 `\n`。现在展示与下载时还原为真实换行
  （搜索与解析仍用原始正文），`.log-line` 的 `white-space: pre-wrap` 生效。
- **App 活动文案与分组**：原「App 促销 / 未收取」改为「App 可赚积分 / 可赚取」；
  新增 `app-data` 独立分组，不再落到「其他」；补齐 `app-data-unavailable` / `app-token-unavailable` 原因文案。
- **新增日志译文**：接口回退解析可领取积分、OAuth 重试、App 数据读取重试、无领取横幅按 0 处理、
  `No eligible pending "More Promotions" items…`、`Worker N disconnected/exit` 及 `Code/Signal/Active workers` 字段。
  机器人日志覆盖率保持 97%。

### 验证

- `npm test` 23/23、`npm run i18n:check` 通过，`tools/bot-i18n-check.mjs` 日志 97% / 错误 92%

---

## v2.2.0-i18n.10 — 2026-12-05

> **v2.2.0 系列总览**：本版汇总 v2.2.0 起全部小版本的变更，便于一次看清整条中文化链路。

| 版本 | 主要变更 |
|---|---|
| v2.2.0 | 合并上游：多服务器、SQLite 隔离、账号活动表格、邮箱掩码、主题预览、移动端布局 |
| i18n.1 | 全盘中文化（612→822 键），新增 55 条日志译文，语言切换改整页重载 |
| i18n.2 | 账号页活动表格残留英文 + 修正英文模式写死中文问题（822→867 键） |
| i18n.3 | 日志页 SSE + 10s 轮询兜底；连接 / 诊断页中文化（867→885 键） |
| i18n.4 | 日志页翻旧日志不被拽底 + 「回到最新」下箭头按钮 |
| i18n.5 | 相对时间 / 14·30·90d 按钮 / 进程退出原因中文化（886→895 键） |
| i18n.6 | 从机器人源码建翻译库（401 日志 / 129 错误）+ 覆盖检查工具（895→897 键） |
| i18n.7 | 合并统一词表 glossary + 三层审计工具，修复语言未透传 |
| i18n.8 | 账号页新增「展开状态」工具条（收起 / 展开活动 / 全部展开，可记忆） |
| i18n.9 | 修正「展开活动状态」：只开活动卡（含子卡片），不展开配置块 |
| i18n.10 | 补齐运行页退出原因；抽取扩展到对象字段与三元表达式（日志 97% / 错误 92%） |

---

补齐运行页残留的英文退出原因，并把机器人文案抽取从「日志 / throw」扩展到对象字段与三元表达式。

### 修复

运行页仍有 `Run exited before final account verification` 未翻译。根因是这条消息来自 `processManager.js` 里的 `account.error ??= … (cancelled ? … : …)`，既不是 `logger.*` 也不是 `throw new Error`，所以之前的抽取脚本（以及人工补词）都漏掉了。

### 新增译文

- `Run exited before all accounts had final results` → 运行在所有账号返回最终结果前退出
- `Run exited before final account verification` → 运行在最终账号验证前退出
- `Run exited without a completed RUN-END record` → 运行结束时缺少完整的 RUN-END 记录

同时补齐了控制接口 / 配置校验 / 激活 / 活动状态等约 90 条错误串，以及 34 条流程日志短语。

### 工具

`tools/bot-i18n-check.mjs` 现在会抽取：

1. `logger.info/warn/error/debug(…, TAG, '…')`
2. `throw new Error('…')`
3. 对象字段 `error/message/reason/detail/title/label/summary`
4. 三元表达式两个分支里的句子常量

并过滤路由、SQL、全大写常量和平台标识等明显误报。

覆盖率：**日志 387/401（97%）**、**错误 490/531（92%）**（上一版 96% / 59%）。剩余未命中项均为枚举值、UI 标签、模板样例或超长复合句，不影响运行页与日志页显示。

`npm test` 22/22，`npm run i18n:check` 通过，`tools/i18n-audit.mjs` 同词异译 0。

---

## v2.2.0-i18n.9 — 2026-12-05

修正「展开活动状态」的含义：只展开活动卡片，不露出配置块。

### 上一版的问题

`v2.2.0-i18n.8` 里「展开活动状态」把账号详情整块打开了，于是配置信息（地区 / 语言 / TOTP 密钥 / 恢复邮箱 / 代理 / 运行历史）也跟着显示出来，与需求不符。

结构上的关键点：活动卡片 `<details class="account-feature-details">` 挂在 `.account-secondary-row` 里，**和配置块 `.account-detail-body` 是兄弟节点**，所以完全可以只开活动卡不动配置块。

### 现在的语义

| 选项 | 展开范围 |
|---|---|
| **收起** | 全部折叠 |
| **展开活动状态** | 只打开每个账号的「活动状态」卡片，**并连同卡片里的分组行（子卡片）一起展开**；配置 / 运行历史保持折叠 |
| **全部展开** | 账号详情（配置 / 运行历史）+ 活动卡片 + 子卡片全部展开 |

### 验证

```
收起             配置块 0   活动卡片 0   子行 0
展开活动状态      配置块 0   活动卡片 4   子行 16     ← 配置不可见
全部展开          配置块 4   活动卡片 4   子行 16
刷新页面          保持「全部展开」
```

`npm test` 22/22，JS 报错 0。

---

## v2.2.0-i18n.8 — 2026-12-05

账号页新增「展开状态」工具条：一键收起 / 展开活动状态 / 全部展开，选择会被记住。

### 位置与样式

放在「批量运行」条下方，同款小长条：左侧标题 `展开状态`，右侧下拉框，与其他输入框同一套 `.input` 样式。

### 三个选项

| 选项 | 效果 |
|---|---|
| **收起** | 恢复默认样式：账号详情与活动状态全部折叠 |
| **展开活动状态** | 每个账号展开详情，并打开「活动状态」区块（不含活动内的明细行） |
| **全部展开** | 在上一项基础上，把每个活动分组行也展开（积分明细逐行可见） |

### 记忆

选择存在 `localStorage["rewards-dashboard:accounts-expand"]`，刷新、关掉浏览器再打开都会保留；进入页面时按记住的模式一次性套用。

### 细节

- 「全部展开」用 `"*"` 通配标记活动行；用户手动收起某一行时自动降级为逐项状态（其余行保持展开），不会"点了没反应"
- 手动展开/收起单个账号或单个分组仍然可用，不会被打回
- 中英双语：`展开状态 / Expand state`、`收起 / Collapsed`、`展开活动状态 / Expand activity`、`全部展开 / Expand everything`

### 验证

- 收起：0 个展开的账号 / 0 个活动区块 / 0 行明细
- 展开活动状态：4 个账号 + 4 个活动区块展开，明细行 0
- 全部展开：4 + 4 + 16 行明细
- 刷新页面后仍为「全部展开」且状态一致（记忆生效）
- 手动收起 1 行后其余 15 行保持展开
- `npm test` 22/22，`i18n-audit` 901 键 0 缺译 / 0 冲突，JS 报错 0

---

## v2.2.0-i18n.7 — 2026-12-05

把面板与机器人的翻译表**合并成一张总表**，并修掉了由此暴露的一个真实 bug。

### 结构变化：`public/i18n/glossary.js`

以前三层各管一段，同一个英文可能译得不一样：

| 层 | 内容 |
|---|---|
| `locales/{en,zh-CN}.js` | 面板界面键（897 条） |
| `logMessages.js` 的 `SEGMENTS/VALUES` | 日志正文的词与片段 |
| `runtimeErrors.js` + `botPhrases.js` | 退出原因、错误串、机器人日志模板 |

现在：

- `glossary.js` 成为**词与句子的唯一来源**：`SHARED_VOCAB`（状态词/原因短语）、`SEGMENT_PATTERNS`（带参数模板）、`LOG_PHRASES`（237 条日志模板）、`BOT_ERRORS`（89 条错误串）
- `logMessages` 只做「补缺合并」：`SEGMENTS` 已有译法优先，避免同句两译
- `runtimeErrors` 不再自带词汇表，纯词汇交给 `logMessages`，自己只保留参数化规则
- 面板界面文案仍留在 `locales`（需要键、复数、占位符校验）

### 新增：`tools/i18n-audit.mjs`

```bash
node tools/i18n-audit.mjs           # 三层摘要 + 问题清单
node tools/i18n-audit.mjs --strict  # 有问题即退出码 1，可接 CI
```

一次检查：缺译、占位符不一致、**同词异译**、机器人源码覆盖率。

### 修复：语言未透传导致回退失效

`localizeRuntimeError()` 解析出 `zh-CN` 后，没有把语言继续传给 `translateSegment → translateLogMessage`。而 `translateLogMessage(text, undefined)` 会**直接返回原文**——于是"某些短语在页面里不翻译、在单元测试里却正常"。

现在语言只解析一次并一路透传。实测影响到的正是这两句：

- `skipping further reads` → **跳过后续阅读**
- `app data unavailable` → **应用数据不可用**

### 验证

- 审计：面板 897 键 **缺译 0**、**占位符不一致 0**、**同词异译 0**；机器人日志模板 237 条 / 错误串 89 条
- 机器人源码覆盖：日志 386/401（96%）、错误 122/129（95%）
- 运行页 5 条历史退出记录扫描：`skipping further reads / claimable bonus unknown / app data unavailable / step incomplete` 残留 **0**
- `npm test` 22/22

---

## v2.2.0-i18n.6 — 2026-12-05

改掉"靠人工报障补翻译"的做法：**从机器人源码一次性建库**，并加了可复跑的检查工具。

### 为什么要改

之前是看到面板上冒出英文才补一条，于是永远补不完——机器人会输出的文案有 400+ 条，面板 UI 也有几百个字段。现在改为从源码抽取全集，按字典覆盖，未命中才回退原文。

### 新增：机器人端文案库 `public/i18n/botPhrases.js`

从 [Microsoft-Rewards-Script-Ch](https://github.com/zPan2327/Microsoft-Rewards-Script-Ch) 的 `src/`（218 个文件）抽取：

- `logger.info/warn/error/debug(…, TAG, '…')` 的日志模板 **401 条**
- `throw new Error('…')` 的错误串 **129 条**

翻译后覆盖率：**日志 386/401（96%）、错误 122/129（95%）**。未命中的 22 条全部是抽取残片（模板跨行被 `${…}` 截断），实际运行文本都能命中。

### 新增：`tools/bot-i18n-check.mjs`

```bash
node tools/bot-i18n-check.mjs                # 默认 ../script
node tools/bot-i18n-check.mjs --json         # 机器可读，便于 CI 卡门
```

机器人升级后跑一次就知道新增/变更了哪些文案，不用再从面板上逐条找。

### 顺带修掉的漏翻

- 活动名：`Other` → **其他**、`More Promos` → **更多促销**（此前只有部分活动名有键）
- 裸状态词（日志里 `Name | not offered | …` 的第二段）：`not offered` → 未提供、`already complete` → 已完成等
- 账号页失败原因兜底分支：`item.message` 之前直接输出原文，现在走 `localizeRuntimeError`
  - `No points were earned for the last read after 3 verification checks; skipping further reads`
    → **最近一次阅读在 3 次校验后仍未获得积分；跳过后续阅读**
  - `app data unavailable` → **应用数据不可用**

### 验证

- 账号页扫描：`More Promos / Other / Skipping / unavailable / claimable` 残留 **0**
- 运行页进程退出：残留英文 **0**，示例 `阅读赚取：最近一次阅读在 3 次校验后仍未获得积分；跳过后续阅读；奖励积分领取：可领取奖励未知`
- 面板字典 895 → **897** 键，`npm test` 22/22，`i18n-check` 零缺口

---

## v2.2.0-i18n.5 — 2026-12-04

运行页与控件条的剩余英文：相对时间、区间按钮、进程退出原因。

### 相对时间

控件条「开始于 4h 30m ago」里的 `h` / `m` / `d` 是写死的英文缩写，`fmtRelativeDetailed` 已改为走字典：

| 中文 | English |
|---|---|
| 刚刚 | just now |
| {minutes} 分钟前 | {minutes}m ago |
| {hours} 小时前 | {hours}h ago |
| {hours} 小时 {minutes} 分钟前 | {hours}h {minutes}m ago |
| {days} 天前 | {days}d ago |
| {days} 天 {hours} 小时前 | {days}d {hours}h ago |

### 区间按钮

运行页每日积分模块右上角 `14d / 30d / 90d` → **14 天内 / 30 天内 / 90 天内**（英文模式仍是 `14d`）。

### 进程退出原因

新增 `public/i18n/runtimeErrors.js`：按机器人源码里实际会抛出的字符串整理，**含当前还没出现过的**，未命中原样保留。可翻译：

- 单条：`Login timeout: exceeded maximum iterations` → 登录超时：超过最大重试次数；`Worker exited before reporting account results` → 子进程在返回账号结果前退出；`Microsoft bot-score warning detected` → 检测到微软机器人评分警告；`Login failed or aborted at state: X` → 在状态 X 登录失败或中止
- 复合：`A: x; B: y` 按 `;` 拆段逐段翻译再拼回
  - `Bonus point claim: claimable bonus unknown; Read to Earn: …; skipping further reads`
    → **奖励积分领取：可领取奖励未知；阅读赚取：最近一次阅读在 3 次校验后仍未获得积分；跳过后续阅读**
- 覆盖范围：登录类 12 条、运行/进程 4 条、浏览器与页面 13 条、控制接口与配置 14 条，以及 `app data unavailable` / `step incomplete` / `quota unavailable` 等 9 条片段
- 三处生效：运行页进程退出详情、账号页活动失败原因、诊断错误首行

### 验证

- 中文模式：11 条历史退出记录全部中文，`unavailable / skipping / claimable …` 残留为 0
- 英文模式：区间按钮 `14d|30d|90d`，退出详情仍为原文
- 字典 886 → **895** 键，`npm test` 22/22，`i18n-check` 零缺口

---

## v2.2.0-i18n.4 — 2026-12-04

日志页滚动体验：翻看旧日志时不再被拽回底部，新增「回到最新」按钮。

### 问题

- `renderAll()` 每次都会重建整个日志 DOM，并且只要开着「自动滚动」就无条件 `scrollTop = scrollHeight`；
- 10 秒轮询兜底正好会触发 `renderAll()`，于是正在往上翻旧日志时，每 10 秒被强制甩到底部。

### 改动

- 新增「跟随到底」状态 `follow`：只有滚动位置本来就在底部时才自动滚动
- `renderAll()` 先比对渲染结果，**内容没变就完全不碰 DOM**；需要重建时按"距底距离"还原滚动位置
- 滚动监听：往上翻 → 停止跟随；手动翻回底部 → 自动恢复跟随
- 日志窗口底部中央新增圆形**下箭头按钮**（对齐当前主题色，暗色下加深阴影）：
  - 仅在"已离开底部"时出现，回到底部或点击后自动隐藏
  - 点击后滚到最新一行并恢复实时跟随
- 中英双语：按钮 `Jump to latest` / `跳到最新`（title 与 aria-label 都接了）

### 验证

- 滚到顶部后跨过一次 10s 轮询：`scrollTop` 保持 0（此前会被重置为底部）
- 按钮出现 → 点击 → 回到底部且按钮隐藏
- 手动滚回底部 → 按钮自动隐藏
- 按钮水平居中于日志窗口（中心 ±0px），距底部 14px，40×40 圆形

---

## v2.2.0-i18n.3 — 2026-12-04

修复日志页「有时不实时」的问题，并补齐连接页、诊断页的剩余英文。

### 日志页：推送为主，轮询兜底

现象与原因：日志走 SSE 推送（机器人有新日志才推），但有两个断点会造成"看起来不刷新"：

1. 浏览器端 `log` 事件只发给**当前激活的视图**，切到别的页签后日志页收不到；
2. 日志页 `interval: 0` 没有轮询，一旦 SSE 抖动或切页签，缺的行只能手动点「加载 5000」补。

修复：

- `log` 事件改为广播给所有视图，日志页在后台也继续入缓冲
- 日志页未挂载时也缓存条目（此前直接丢弃）
- 新增 **10 秒轮询兜底**：强制拉取最近 500 行，按 `id` 去重合并，SSE 漏掉的会自动补回

> 设计仍是"机器人写日志 → 推送 → 面板显示"，空闲时没有新行属正常；现在即使推送断一会儿，10 秒内也会补齐。

### 连接页

- 测试结果按 `kind` 翻译：`Connected and authenticated.` → **已连接并通过鉴权。**
  （另有 鉴权被拒 / 响应异常 / HTTP 状态码 / 不可达 四种）
- 常见接口错误串也本地化：重新输入令牌、未找到连接、需要服务器 ID、需要令牌

### 诊断页

- **error.txt 按行翻译**（不改文件）：首行 `Error: …` 查字典，`at … (file:line)` 堆栈保持原样
  - `Error: Unknown login page` → **错误：未知的登录页面**
  - `Error: Fatal error: Login timeout: exceeded maximum iterations` → **错误：严重错误：登录超时，超过最大重试次数**
  - `Error: Fatal error: Login failed or aborted at state: SIGN_IN_METHOD_PICKER` → **错误：严重错误：在状态 SIGN_IN_METHOD_PICKER 登录失败或中止**
  - `Error: Search session error | page.goto: net::ERR_CONNECTION_CLOSED at …` → **错误：搜索会话出错 | 网络错误（ERR_CONNECTION_CLOSED）：…**
- 会话列表平台标签：`desktop · mobile` → **电脑端 · 移动端**
- 日志字典新增片段 `desktop · mobile` → `电脑端 · 移动端`

### 其它

- 字典 867 → **885** 键，`zh-CN` 全覆盖；`npm test` 22/22；`i18n-check` 零缺口
- 英文模式回归验证：上述文案在 `en` 下仍为 `Error: Unknown login page` / `Connected and authenticated.` / `Desktop · Mobile`

---

## v2.2.0-i18n.2 — 2026-12-04

补齐账号页（活动表格）剩余英文，并修正「写死中文导致英文模式串字」的问题。

### 修复

- **未运行提示**（展开账号 → 活动状态）此前整段英文：
  - `Account not run: high bot score` → **账号未运行：机器人评分过高**
  - `Microsoft showed a bot-score warning on this account, so the script skipped it and attempted no activities.` → **微软对该账号提示了机器人评分警告，脚本因此跳过，未执行任何活动。**
  - `Last attempt 1 小时前.` → **最近一次尝试：1 小时前。**
- **账号列表摘要**：`未运行 · high bot score` → `未运行 · 机器人评分过高`
- **跳过原因**按 kind 本地化（bot-score / rate-limit / access-rejected / skipped）
- **平台前缀**：`Desktop · …` → `电脑端 · …`（子项明细）
- **搜索计数**：`PC 0 · Mobile 0 · Bonus 0` → `电脑 0 · 移动 0 · 额外 0`
- **打卡**：`2 locked` → `2 项未解锁`；`complete` / `pts` / `as of` 全部按语言渲染
- **分组告警**：`3 need attention` / `2 unverified` / `points not reported` 已本地化
- **网络错误**：`Failed: page.goto: net::ERR_CONNECTION_CLOSED at … Call log: …` →
  `失败：连接被意外关闭（ERR_CONNECTION_CLOSED）`（只取首行，保留错误码便于排查，覆盖 12 个常见 `net::ERR_*`）
- **活动/连续记录名称**：补齐 `Search`、`Punchcard child`、`Edge browsing` 等映射

### 双语修正（重要）

此前有 4 处在模板里写死中文标点（`：`、`（）`），切到英文会串成 `Account not run：…`。已全部改为带占位符的键：

| 键 | 中文 | English |
|---|---|---|
| `activity.notRunWithReason` | 账号未运行：{reason} | Account not run: {reason} |
| `activity.scriptSaidWithReason` | 脚本报告：{reason} | The script reported: {reason} |
| `activity.netErrorDetail` | {message}（{code}） | {message} ({code}) |

### 验证

- 字典 822 → **867** 键，`zh-CN` 全覆盖；`npm test` 22/22；`i18n-check` 零缺口
- **中文模式**：账号页扫描无残留英文（`Desktop/Mobile/Search/Failed/…` 为 0）
- **英文模式**：页签 `Overview|Accounts|Logs|…`、表头 `POINTS BREAKDOWN / ACTIVITY / STATUS / POINTS / DETAIL`、按钮与提示全部英文，0 个 JS 报错
- 说明：活动明细里的活动名（如「桌面奖励应用每周专属任务」）来自微软页面，随账号语言抓取，属数据而非界面文案

---

## v2.2.0-i18n.1 — 2026-12-04

合并上游 **v2.2.0**，并把新增界面与日志全部中文化。这是本分支跨度最大的一次更新。

### 合并上游 v2.2.0

- 分叉点 `bec7528` → 上游 `4a5a8db`（tag `v2.2.0`，**25 个提交**）
- 上游新增能力：
  - **多服务器**：新增「连接」页，可管理多台 Control API，独立账号、历史、定时任务与控制
  - **SQLite 服务器隔离**：单服务器数据库自动迁移，迁移前自动备份（`dashboard-before-multiserver-*.sqlite`）
  - **账号活动表格**：逐日活动明细、状态与原因码、对账行（实收 / 已归属 / 未归属 / 余额）
  - **邮箱掩码开关**、**主题预览选择器**、移动端布局重做
- 冲突处理：**12 个文件、58 个冲突块**。原则是「逻辑与结构取上游，中文注入逐处补回」；`README.md` 与截图保留本仓库中文版本
- 语言切换改为整页重载：上游界面由主题菜单、服务器选择器、各视图 `mount()` 多处生成，逐块重绘不可靠

### 界面中文化

| 范围 | 说明 |
|---|---|
| i18n 键 | **612 → 822**，`zh-CN` 全覆盖，占位符全部匹配 |
| 页签 | 「账号」「连接」补 `labelKey`，全部页签中文 |
| 连接视图（新增） | 表单、令牌提示、列表操作（编辑/测试/停用/导出/移除/两步确认）、排序、状态药丸、空态（约 40 处） |
| 活动表格（新增） | 8 个状态标签、18 个原因码、表头、日期选择、对账行、连续看板、活动名称本地化（约 60 处） |
| 账号页深层字段 | 地区 / 语言 / TOTP 密钥 / 恢复邮箱 / 代理 / 运行历史等（约 25 处） |

顺带修复上游缺陷：`activityTable.js` 有 3 处单引号字符串写了 `${...}`，插值不会求值（界面会直接显示表达式），已改为模板字符串。

### 日志译文

新增 **55 条**，此前这些日志在面板中原样显示英文：

- **登录与流程**：`Login timeout: exceeded maximum iterations` → 登录超时：超过最大重试次数；`Account flow failed for …` → 账号流程失败（…）
- **运行中断**：`Run interrupted (code n/a / signal SIGBUS)` → 运行被中断（退出码 n/a / 信号 SIGBUS）
- **配置写入失败**：`EINVAL: invalid argument, lstat/open '…'` → EINVAL：参数无效，lstat/打开 '…'
- **图片搜索**：未找到可用的图片搜索激活控件 / 完成状态未确认 / 未找到渲染控件，无法开始任务激活
- **上游新增（连接与迁移）**：`Control API restarted - resetting the log cursor.`、`Closed a run stuck 'running'…`、`Could not create the pre-migration database backup…`、`Database integrity check failed.` 等 18 条

### 验证

- `npm test`：22/22 通过（日志译文回归）
- `tools/i18n-check.mjs`：822/822 已翻译，0 unknown key、0 占位符错配
- 无头浏览器实测：页签 / 账号页 / 活动表格 / 连接页均中文，**0 个 JS 报错**；数据完好（4 账号 / 45,502 积分）

### 升级方式

```bash
docker pull ghcr.io/zpan2327/rewards-dashboard-i18n:v2.2.0-i18n.1
# compose.yaml 中把 image 标签换成该版本后
docker compose up -d rewards-dashboard
```

> 数据库会在首次启动时自动迁移，并生成 `dashboard-before-multiserver-<时间戳>.sqlite` 备份。

---

## v2.0.1-i18n.7 — 2026-12-03

- 新增界面预览与实机截图
- 补充 i18n.7 文案说明
- 日志中文化与 `logTitle` / `logMessage` 渲染层

## v2.0.1-i18n.6 — 2026-12-03

- 基础中文化：总览 / 账号 / 日志 / 运行 / 定时任务 / 配置 / 诊断
- 定时任务描述按中文语序重排（`i18n/cronText.js`）
