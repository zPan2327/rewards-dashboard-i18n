# 合并上游 v2.2.0 报告

> 目标：把上游 `mgrimace/rewards-dashboard` 的 v2.2.0 合并进 `zPan2327/rewards-dashboard-i18n`，保留本仓库的中文化改动。
> 完成时间：2026-12-04　执行环境：Windows + Docker Desktop，Node 24

## 1. 合并概况

| 项目 | 值 |
|---|---|
| 分叉点（merge base） | `bec7528 improve sleep detection, activity detection` |
| 上游合并目标 | `4a5a8db`（tag `v2.2.0`），共 **25 个提交** |
| 本仓库合并前 | `f571920`（v2.0.1-i18n.7） |
| 合并提交 | `01ea301`（merge）+ `c5a973b`（页签补译） |
| 代码规模变化 | 43 个文件、+5959 / −1048 行 |

上游 v2.2.0 的主要变化：多服务器支持（Connections）、SQLite 服务器隔离与数据迁移、账号活动表格（activity table）、邮箱掩码开关、主题预览器、移动端布局重做。

## 2. 冲突与处理

共 **12 个文件出现冲突，58 个冲突块**。处理原则：

1. **逻辑、结构、API 一律取上游**（否则会与新数据模型不兼容）；
2. **本仓库的 i18n 注入逐处补回**（`t()`、`data-i18n`、`logTitle()`、`logMessage()`）；
3. **纯文档/图片取本仓库版本**（中文 README、截图）。

| 文件 | 冲突块 | 处理方式 |
|---|---|---|
| `public/views/accounts.js` | 12 | 采用上游重写实现（活动表格/批量运行），逐条补回 20+ 处 `t()` 与页签 `labelKey` |
| `public/app.js` | 11 | 取上游结构（服务器选择器/主题选择器/连接事件），补回 `initI18n()`、`initLanguage()`、页脚与提示文案翻译 |
| `README.md` | 8 | 保留本仓库中文 README（上游英文文档已过期） |
| `public/views/overview.js` | 6 | 取上游聚合逻辑（`serverViews`），统计卡/空态/运行按钮补 `t()` |
| `public/views/logs.js` | 5 | 取上游多服务器过滤，保留中文日志渲染与"中文摘要行在英文界面隐藏"逻辑 |
| `public/views/config.js` | 4 | 取上游 `toggle-banner` 样式与新禁用态，补 `data-i18n` |
| `public/index.html` | 4 | 取上游图标/主题菜单/连接选择器，保留 GitHub 链接与语言选择器 |
| `public/views/runs.js` | 3 | 取上游"服务器列 + 显示全部/加载更多"，补表头与按钮译文 |
| `compose.yaml` | 2 | 合并两侧注释：中文注释 + 上游新增的"连接令牌未加密"说明 |
| `public/views/schedule.js` | 1 | 取上游 `describeCron` + 请求序号防抖，保留 `localizeCronResult()` 中文重排 |
| `public/style.css` | 1 | 两块规则都保留（`.icon-github` 与 `.theme-select-wrapper`） |
| `public/api.js` | 1 | 合并导入与函数签名：`t()` + `emailMask` + 多服务器 `call(..., serverId)` |
| `docs/Screenshot-*.png` | 2 | 保留本仓库截图 |

机制性决策：**语言切换改为整页重载**。上游 v2.2.0 的界面由主题菜单、服务器选择器、各视图 `mount()` 多处生成，原先"逐块重绘"的 `onLocaleChange` 链已不可靠，用 `location.reload()` 保证所有文案（含新视图）都跟随语言。

## 3. i18n 字典变化

| 指标 | 合并前 | 合并后 |
|---|---|---|
| en.js 键数 | 612 | **633** |
| zh-CN 译文 | 612/612 | **633/633** |
| `t()` 调用点 | 229 | 229 |

新增 21 个键（中英各一份）：`logs.server/allServers/historyHint/removed/disabled`、`runs.th.server/showAll/loadMore`、`server.label/targetServer/selectPlaceholder/selectForTab`、`foot.emailToggleLabel/emailHide`、`accounts.batch.selected/runSelectedTitle`、`accounts.includeHistory/includeHistoryHelp/configuredInEnv`、`loginCodes.announceServer`、`ctl.selectServerFirst`、`tab.connections`。

`tools/i18n-check.mjs` 结果：**无 unknown key、无缺译、无占位符不匹配**。

## 4. 日志译文补全

`public/i18n/logMessages.js` 新增 **41 条**短语/片段（此前这些日志在面板里原样显示英文）。

### 4.1 你此前遇到、但一直没有译文的报错

| 英文原文 | 中文译文 |
|---|---|
| `Fatal error: ...` | 致命错误：… |
| `Login timeout: exceeded maximum iterations` | 登录超时：超过最大重试次数 |
| `Account flow failed for {email}: ...` | 账号流程失败（{email}）：… |
| `Run interrupted (code n/a / signal SIGBUS).` | 运行被中断（退出码 n/a / 信号 SIGBUS） |
| `chromewebdata error detected, attempting recovery` | 检测到 chromewebdata 页面错误，正在尝试恢复 |
| `EINVAL: invalid argument, lstat '{path}'` | EINVAL：参数无效，lstat '{path}' |
| `EINVAL: invalid argument, open '{path}'` | EINVAL：参数无效，打开 '{path}' |
| `Streak protection \| could not be enabled or verified \| No streak protection days remain` | 连续保护 \| 无法启用或确认 \| 没有剩余的连续保护天数 |
| `No rendered visual-search activation control matched` | 未找到可用的图片搜索激活控件 |
| `Visual Search \| completion not confirmed \| points earned: unverified` | 图片搜索 \| 完成状态未确认 \| 获得积分：未确认 |
| `Offer activation could not be started because its rendered control was not found` | 未找到渲染控件，无法开始任务激活 |

### 4.2 上游 v2.2.0 新增的消息（连接/迁移/多服务器）

| 英文原文 | 中文译文 |
|---|---|
| `Control API restarted - resetting the log cursor.` | 控制接口已重启，正在重置日志游标 |
| `Closed a run stuck 'running' - the backend restarted mid-run.` | 已关闭卡在「运行中」的任务：后端在运行中途重启 |
| `Control API requires a token. Update the connection token.` | 控制接口需要令牌，请更新连接令牌 |
| `Control API authentication was rejected. Check the connection token.` | 控制接口鉴权被拒绝，请检查连接令牌 |
| `Control API authentication was rejected.` | 控制接口鉴权被拒绝 |
| `Control API is unreachable or timed out.` | 控制接口不可达或已超时 |
| `Control API event stream timed out` | 控制接口事件流超时 |
| `Control API unreachable` | 无法连接控制接口 |
| `Connected and authenticated.` | 已连接并通过鉴权 |
| `Could not start connection.` | 无法建立连接 |
| `Connection not found.` | 未找到该连接 |
| `A valid server ID is required.` | 需要有效的服务器 ID |
| `Cannot migrate historical data without a server identity.` | 缺少服务器标识，无法迁移历史数据 |
| `Could not create the pre-migration database backup; migration was not started.` | 无法创建迁移前的数据库备份，迁移未开始 |
| `Database integrity check failed.` | 数据库完整性检查失败 |
| `Could not export the single-server database. Check the data directory and database.` | 无法导出单服务器数据库，请检查数据目录与数据库 |
| `Could not sanitize an upstream event.` | 无法清理上游事件数据 |
| `Diagnostic screenshot contains a credential and cannot be displayed.` | 诊断截图包含凭据，无法显示 |

## 5. 验证

| 检查项 | 结果 |
|---|---|
| `npm test`（日志译文回归） | **22/22 通过** |
| `tools/i18n-check.mjs` | 633/633 已翻译，0 unknown key |
| 全部前端脚本语法（`node --check`） | 通过 |
| 镜像重建 | 成功（`rewards-dashboard-i18n:local`） |
| 容器启动 | healthy，数据库自动迁移并生成 `dashboard-before-multiserver-*.sqlite` 备份 |
| 无头浏览器（patchright）实测 | 标题/页签全部中文：总览 \| 账号 \| 日志 \| 运行 \| 定时任务 \| 配置 \| 诊断 \| 连接；**0 个 JS 报错**；统计数据正常（4 账号 / 45,502 积分） |

## 6. 第二轮：新增界面全面中文化

合并当期只补了页签名，正文仍是英文。第二轮把三块新增界面全部接入 `t()`：

| 文件 | 处理内容 | 约计 |
|---|---|---|
| `public/views/connections.js` | 标题、表单（名称/地址/令牌/占位符/提示）、列表行（编辑/测试/停用/导出/移除/两步删除）、排序提示、状态药丸、导出结果、空态 | 40 处 |
| `public/views/activityTable.js` | 8 个状态标签、18 个原因码、表头（活动/状态/积分/详情）、日期选择（含"最新"）、对账行（余额/差异告警）、连续看板（重置倒计时/每日连续/连续保护/等级）、活动与连续记录名称本地化 | 60 处 |
| `public/views/accounts.js` | 配置与运行历史字段（地区/语言/TOTP/恢复邮箱/代理/连续成功/接口次数与积分/上次用时）、删除与确认、展开/收起、连续保护朗读文本、同步中提示 | 25 处 |

字典规模：**804 → 822 键**，zh-CN 全部覆盖，`tools/i18n-check.mjs` 无 unknown key / 无缺译 / 无占位符错配。

顺带修掉一个上游遗留缺陷：`activityTable.js` 中有 3 处返回单引号字符串却写了 `${...}`，插值不会求值（界面上会直接显示 `${U.escapeHtml(...)}`），已改为模板字符串。

### 仍保留英文的部分（有意为之）

1. **机器人回传的动态数据**：如失败详情 `page.goto: net::ERR_CONNECTION_CLOSED at https://www.bing.com/`、原因码原文 `high bot score`——这是日志原文，翻译会破坏可检索性；
2. **产品名**：`Bing App`、`Microsoft Rewards Script`、主题名 `Default`；
3. **上游 HTTP 错误串**：仍走 `toast(error.message)` 直出（如 `Content-Type must be application/json.`），属服务端错误，未纳入 UI 字典。

## 7. 验证记录（第二轮）

| 检查项 | 结果 |
|---|---|
| `npm test` | 22/22 通过 |
| `tools/i18n-check.mjs` | 822/822 已翻译，0 缺口 |
| 前端脚本语法（`node --check`，全量） | 通过 |
| 镜像重建 + 容器重启 | 成功，healthy |
| 无头浏览器实测：账号页 | 字段全中文（配置/地区/语言/TOTP 密钥/恢复邮箱/代理/运行历史…），4 个账号正常渲染 |
| 无头浏览器实测：活动表格 | 表头「活动 状态 积分 详情」、状态「需关注/待处理/完成/未归属」、对账「余额 · 实收与「已归属 + 未归属」相差 -33」、看板「Bing 搜索 / 每日任务 / 每日连续 / 等级 3 级」 |
| 无头浏览器实测：连接页 | 全中文（添加服务器/编辑/测试/停用/导出/移除/检查于…） |
| JS 报错 | 0 |
