**简体中文** | [English](./README.en.md)

# Rewards Dashboard（简体中文版）

[![Release](https://img.shields.io/github/v/release/zPan2327/rewards-dashboard-i18n)](https://github.com/zPan2327/rewards-dashboard-i18n/releases)
[![License](https://img.shields.io/github/license/zPan2327/rewards-dashboard-i18n)](./LICENSE)
[![Stars](https://img.shields.io/github/stars/zPan2327/rewards-dashboard-i18n?style=flat)](https://github.com/zPan2327/rewards-dashboard-i18n/stargazers)
[![Forks](https://img.shields.io/github/forks/zPan2327/rewards-dashboard-i18n?style=flat)](https://github.com/zPan2327/rewards-dashboard-i18n/forks)

如果这个项目对你有用，欢迎点个 **Star** ⭐，这是继续维护的最大动力。

[`mgrimace/rewards-dashboard`](https://github.com/mgrimace/rewards-dashboard) 的**简体中文 / 多语言（i18n）分支**，当前基线为上游 **v2.4.0**。

在原版基础上加入了一套完整、可长期跟随上游更新的国际化方案：

- 完整保留英文原版，**默认语言为简体中文**（右上角可一键切回 English，英文模式与上游完全一致）；
- **简体中文**覆盖全部界面文案，包括 13 个主题名称与所有状态标签；选择会**记住**（刷新、重开浏览器都不丢）；
- **日志正文、标题、进程退出原因、连接测试结果、诊断错误**都中文化：展示层字典按短语模板 + 字段名 + 枚举值渲染，数据层保留英文原文，可直接复制到 issue 排查；双语契约严格——English 不出中文、简体中文不出英文整句；详见 [docs/i18n.md](./docs/i18n.md)；
- **从机器人源码建翻译库**：`botPhrases.js` 收录 455 条日志模板与 560+ 条错误串，`glossary.js` 统一词表消除同词异译；源码覆盖率 **日志 95% / 错误 98%**，未命中一律原样回退；
- 界面文案全部抽成**独立的语言资源 + 稳定的 translation key**，业务代码里不再硬编码任何一种语言；缺译自动回退英文，绝不会出现 `undefined` 或空白；
- 内置**四个自检工具**：`i18n-check`（字典与占位符）、`bot-i18n-check`（机器人源码覆盖）、`i18n-audit`（三层审计 + 同词异译）、`i18n-shadow-check`（兜底模板是否吞掉专用译文），同步上游后一眼看出差异；
- **另外独立维护了一处 `lib/parser.js` 的中文日志解析补丁**，让总览页能正确解析中文日志（与本仓库的 i18n 无关）：见 [docs/parser-zh.md](./docs/parser-zh.md)。

上游 v2.4.0 的全部功能（多服务器连接、SQLite 服务器隔离、账号活动表格、邮箱掩码、主题预览、移动端布局，以及 v2.3.0 / v2.4.0 新增的积分估值与货币换算、剩余时间估算、多服务器总览过滤、积分目标提醒、调度器补跑修复）均已保留并完成中文化，除语言相关与上述解析补丁外，不改接口、鉴权与数据结构。

### 界面预览

脚本 `5.0.0-ch.12` + 仪表盘 `v2.4.0-i18n.1` 的实机截图（深色模式、简体中文）：

| 总览（积分 / 估值切换、多服务器过滤） | 账号（活动状态 / 展开状态） |
| --- | --- |
| ![总览](./docs/Screenshot-overview.png) | ![账号](./docs/Screenshot-accounts.png) |

| 日志 | 运行（每日积分与历史） |
| --- | --- |
| ![日志](./docs/Screenshot-logs.png) | ![运行](./docs/Screenshot-runs.png) |

| 定时任务 | 连接（多服务器 / 积分估值） |
| --- | --- |
| ![定时任务](./docs/Screenshot-schedule.png) | ![连接](./docs/Screenshot-connections.png) |

| 诊断（会话与错误快照） | 验证码弹窗（6 位 TOTP / 邮箱） |
| --- | --- |
| ![诊断](./docs/Screenshot-diagnostics.png) | ![验证码](./docs/Screenshot-verification-code.png) |

| 配置（完整配置页，长图） |
| --- |
| ![配置](./docs/Screenshot-config.png) |

### 配套脚本（推荐）

本仓库是 **[zPan2327/Microsoft-Rewards-Script-Ch](https://github.com/zPan2327/Microsoft-Rewards-Script-Ch)**
（Microsoft Rewards 自动化脚本 · 中文版）的**官方配套仪表盘**，两者配套使用：

| 仓库 | 职责 |
| --- | --- |
| [Microsoft-Rewards-Script-Ch](https://github.com/zPan2327/Microsoft-Rewards-Script-Ch) | 自动化脚本：中国热搜查询源、微信推送、中文运行摘要；日志正文保持英文原文 |
| **rewards-dashboard-i18n**（本仓库） | 仪表盘：界面与日志的中文化（展示层字典，不改数据） |

当前配套版本：脚本 `5.0.0-ch.12` ↔ 仪表盘 `v2.4.0-i18n.1`。安装步骤见
[脚本侧 README](https://github.com/zPan2327/Microsoft-Rewards-Script-Ch/blob/v5-china/README.md)，
逐版本变化见[脚本侧 CHANGELOG](https://github.com/zPan2327/Microsoft-Rewards-Script-Ch/blob/v5-china/CHANGELOG.md)。

---

## 功能一览

- **总览**：统计卡片（已跟踪账号、积分总计、上次运行、异常账号、定时任务）、运行进度与账号行；积分总计 / 上次获得可在积分与估算价值间切换（按各服务器设置的货币与换算比例估算）；运行中积累至少 3 次可比历史后显示预计剩余时间；顶部选择具体服务器时只统计该服务器，选择「所有服务器」时合并展示。
- **账号**：配置账号与日志观测结果合并展示（当前积分、每日累积条、今日获得、成功 / 失败状态、连续打卡与保护剩余天数，详情抽屉含槽位 / 地区 / 语言 / TOTP / 备用邮箱 / 代理 / 累计获得）；支持批量运行、展开状态（收起 / 展开活动状态 / 全部展开，可记忆）；可勾选「包含已移除和已停用的服务器」查看保留历史（移除会清空该连接的 URL 与令牌）；账号本身在机器人 `.env` 中，本页只读展示。
- **日志**：SSE 推送 + 10 秒轮询兜底；按服务器 / 级别筛选、关键词搜索、暂停缓存、自动滚动、加载更多、下载、清空；翻看旧日志不会被轮询拽底，底部有「回到最新」按钮；已移除 / 已停用服务器只保留仪表盘解析出的历史活动，不再有完整上游日志。
- **运行**：每日获得积分图表（14 / 30 / 90 天），按服务器筛选的历史运行表格（状态、耗时、账号数、积分、脚本版本），支持「加载更早运行」「显示全部记录」；可展开各启用 API 的进程退出记录（只存在于已移除上游 API 的退出记录不可用）。
- **定时任务**：仪表盘自带 cron（预设、实时校验的 cron 输入与说明、账号排除、补跑未执行策略、「已在运行则跳过」、下次 / 上次时间与结果）；Docker 部署时也可选择机器人容器内的 Docker cron（需脚本侧设置 `API_ALLOW_SCHEDULE_WRITE=true`）。
- **配置**：按机器人版本自动置灰不适用的开关（`v5 only` / `v4 only`）；快捷开关 + 原始 JSON 编辑器；保存只提交发生变化的字段（PATCH），不会用脱敏值覆盖真实密钥，误改脱敏字段会被拒绝并说明；机器人校验错误内联展示；Webhook 分组可设置积分目标提醒（余额达到或超过目标时提醒，直到调高或清除）。
- **诊断**：会话管理（登录异常时可清空该账号会话数据）、错误快照（error.txt / DUMP.HTML）；错误首行翻译，堆栈原样保留。
- **连接**：管理多台 Control API，各自独立的账号、历史、定时任务与控制；支持编辑 / 测试 / 停用 / 导出 / 移除；可为每个服务器设置货币、奖励所需积分与价值（自动计算每单位积分比例）或直接填写比例，用于总览估值；已保存令牌支持二次确认删除；可导出单服务器备份 `dashboard-single-server-*.sqlite` 用于回滚（备份可能含敏感历史数据）。

页面顶部始终可见控制条：**开始**、**停止**、**重启**，以及 ⋮ 菜单中的**强制停止**与**关闭控制 API**。登录审批码一旦出现在日志中，会立刻在页面顶部弹出并带倒计时。

---

## 快速开始（Docker）

### 方式一：克隆后本地构建（推荐）

```bash
git clone https://github.com/zPan2327/rewards-dashboard-i18n.git
cd rewards-dashboard-i18n

# 与机器人容器共享的 Docker 网络（已存在时会报 already exists，忽略即可）
docker network create rewards 2>/dev/null || true

# 填写与机器人端一致的 Control API 令牌
cp .env.example .env
vi .env                      # API_TOKEN=...

docker compose up -d --build
```

打开 `http://<宿主机IP>:8890`。

### 方式二：在你要用的目录里直接拉取源码运行

```bash
mkdir rewards-dashboard-i18n && cd rewards-dashboard-i18n
docker network create rewards 2>/dev/null || true
curl -fsSL https://raw.githubusercontent.com/zPan2327/rewards-dashboard-i18n/main/compose.yaml -o compose.yaml
cp .env.example .env 2>/dev/null || printf 'API_TOKEN=your-token\n' > .env
# compose.yaml 里的 build.context 指向 ./rewards-dashboard，所以还要拿到源码
git clone --depth 1 https://github.com/zPan2327/rewards-dashboard-i18n.git src
cp -r src/rewards-dashboard .
docker compose up -d --build
```

### 方式三：使用已构建好的镜像

Release 工作流会把镜像推送到 GitHub Container Registry：

```bash
docker pull ghcr.io/zpan2327/rewards-dashboard-i18n:latest
```

> [!IMPORTANT]
> GHCR 上的 package 默认是 **private**，需要手动改成 public（本仓库已改好，fork 出去的人请自行处理）：
> `GitHub → 你的头像 → Packages → rewards-dashboard-i18n → Package settings → Change visibility`。
> 否则未登录的 `docker pull` 会拉不下来。

常用 tag：

| tag | 说明 |
| --- | --- |
| `latest` | 每次都指向最新一次发布 |
| `v2.4.0-i18n.1` | **当前推荐**：同步上游 v2.4.0（积分估值 / 剩余时间 / 多服务器总览过滤 / 积分目标提醒 / 调度器修复）并完成中文化 |
| `v2.2.0-i18n.14` | 主题文案与选中项汉化、首屏语言防闪（配套脚本 ch.12） |
| `v2.2.0-i18n.13` | 验证码弹窗与人工干预通知转正（beta 线正式版） |
| `v2.2.0-i18n.12` | 登录状态枚举与实机日志残留英文补齐（日志 95% / 错误 98%） |
| `v2.2.0-i18n.11` | 移动端积分回退 / 日志换行与 App 文案修复 |
| `v2.2.0` | 上游基线：多服务器、SQLite 隔离、账号活动表格 |
| `v2.0.1-i18n.1` | 旧版：默认简体中文，可回滚 |
| `v1.3.6-i18n.3` | 更旧：基于上游 v1.3.6，仅供回滚 |

完整 tag 列表见 [Releases](https://github.com/zPan2327/rewards-dashboard-i18n/releases)；
从 v2.2.0 起每个小版本的变更要点已汇总在 `v2.4.0-i18n.1` 的 Release 说明里。

---

## 机器人端需要做什么

在 `microsoft-rewards-script` 一侧开启 Control API：

```yaml
environment:
  API_MODE: "true"
  API_TOKEN: "<一段足够长的随机串>"     # 必须和本项目的 API_TOKEN 相同
  API_ALLOW_CONFIG_WRITE: "true"        # 想让仪表盘能改机器人配置时
  API_ALLOW_SCHEDULE_WRITE: "true"      # 想让仪表盘能改机器人定时任务时
  API_ALLOW_CONFIG_REVEAL: "true"       # 想让仪表盘查看/修改 token 等敏感配置时
```

> [!CAUTION]
> 仪表盘可以查看和修改 `API_TOKEN`、代理密码等敏感配置。只有在确实需要时再开启
> `API_ALLOW_CONFIG_REVEAL`，并确保仪表盘本身已有登录保护。

两个容器必须能互相访问：放进同一个 Docker 网络（`compose.yaml` 已接入外部 `rewards` 网络），
或把服务复制进机器人的 `compose.yaml`，参考 [`sample-stack-compose.yaml`](./sample-stack-compose.yaml)。

---

## 访问认证

面板登录由 `DASHBOARD_USERNAME` 与 `DASHBOARD_PASSWORD` 控制：**两者都非空**才启用 Basic Auth 浏览器登录；任意一个留空则打开面板无需登录（不影响面板与 Control API 之间的令牌鉴权——每个连接的令牌仍需与对应 `API_TOKEN` 一致）。

> [!CAUTION]
> 连接令牌、Webhook 密钥等保存在 SQLite（`data/dashboard.sqlite`）中且未加密。请保护 `data/`、`.env`、Docker 宿主机与备份；面板可被他人访问时务必开启登录保护。

---

## 裸机运行（可选，不用 Docker）

需要 Node **22.13+**（使用内置 `node:sqlite`），面板端无第三方 npm 依赖。

```bash
# 机器人仓库一侧
API_TOKEN=some-long-random-string node scripts/api/server.js

# 仪表盘一侧（CONTROL_API_TOKEN 必须与机器人的 API_TOKEN 相同）
cd rewards-dashboard
cp env.example .env       # 填写初始 CONTROL_API_URL + CONTROL_API_TOKEN
npm start                 # http://localhost:8890
```

> [!NOTE]
> `.env` 里的初始连接只会在首次启动时导入为 **默认服务器（Default Server）**，之后请在「连接」页管理。
> 升级前请先停掉旧面板；迁移时会自动在数据目录生成 `dashboard-before-multiserver-*.sqlite` 备份，自定义表结构可能需要手动迁移。

---

## 升级到 v2.4.0

上游 v2.4.0（含 v2.3.0）新增积分估值与货币换算、预计剩余时间、多服务器总览过滤、积分目标提醒，并修复调度器补跑。本分支已全量合并上游 v2.2.0 → v2.4.0 的改动，保留全部中文文案与 `lib/parser.js` 解析补丁；首次启动会自动为 `dashboard_connections` 补充货币与积分比例等新列，并照常备份。

```bash
git pull
docker compose build --pull
docker compose up -d
```

用 GHCR 镜像时，把 `compose.yaml` 的 `image:` 指向 `v2.4.0-i18n.1` 后 `docker compose up -d`。
仪表盘数据（`./data`）与 `CONTROL_API_URL` / `CONTROL_API_TOKEN` 不需要改。

---

## 语言切换

右上角、主题选择框旁边就是**语言选择框**：

| 选项 | 说明 |
| --- | --- |
| `简体中文` | **默认语言**，完整中文翻译，主题名与状态标签均已汉化 |
| `English` | 英文原版，与上游完全一致（主题名显示英文原名） |

选择保存在浏览器的 `localStorage`（键名 `rewards-dashboard:locale`），刷新或重开浏览器都会保持。
v2.2.0 起切换语言会整页重载，以保证所有动态生成的控件都换到目标语言。

---

## 技术实现

界面文案抽到独立语言资源，业务代码只引用 **key**：

```
rewards-dashboard/
├── public/i18n/
│   ├── index.js              运行时：t() / tp() / setLocale() / applyI18n() …
│   ├── locales/{en,zh-CN}.js 界面文案（英文为权威定义）
│   ├── cronText.js           cron 描述重排成中文
│   ├── logMessages.js        日志正文与标题的展示层字典
│   ├── runtimeErrors.js      进程退出原因 / 错误串本地化
│   ├── botPhrases.js         从机器人源码抽取的日志模板与错误串
│   ├── diagText.js           诊断错误正文
│   └── glossary.js           统一词表（状态词 / 片段 / 日志 / 错误）
└── tools/
    ├── i18n-check.mjs        字典与占位符自检
    ├── bot-i18n-check.mjs    机器人源码文案覆盖检查
    ├── i18n-audit.mjs        三层审计 + 同词异译
    └── i18n-shadow-check.mjs 命中顺序自检（兜底模板遮蔽）
```

- 查找顺序：**当前语言 → 英文 → key 本身**，漏翻时显示英文，不会出现空值；
- key 采用 `namespace.key` 形式，**key 是身份、不是文案** —— 英文措辞变了 key 不动，译文继续生效；
- 支持复数形式 `{ one, other }` 与 `{param}` 插值；
- 英文模式下日期格式完全不干预，切到中文才交给 `Intl`。

### 自检工具

```bash
cd rewards-dashboard
node tools/i18n-check.mjs          # 字典 / 占位符
node tools/bot-i18n-check.mjs      # 机器人源码覆盖
node tools/i18n-audit.mjs          # 三层审计（可加 --strict 接 CI）
node tools/i18n-shadow-check.mjs   # 命中顺序（可加 --strict 接 CI）
```

`i18n-check` 报告缺译、未知 key、占位符不一致、无用 key 等；
`bot-i18n-check` 列出机器人源码中未被翻译的文案；
`i18n-audit` 一次检查缺译、占位符、**同词异译**与机器人源码覆盖率。

---

## 中文日志解析补丁

配合 `microsoft-rewards-script` 的中文日志分支使用时，上游 `lib/parser.js` 只认英文日志，
总览页会解析不出数据。本仓库打了一处补丁，让每条正则同时接受英文与中文写法：

```bash
grep -c "开始处理账户" rewards-dashboard/lib/parser.js    # 输出 0 就是补丁丢了
```

完整说明见 **[docs/parser-zh.md](./docs/parser-zh.md)**。

---

## 本分支的其它本地适配

| 改动 | 原因 |
| --- | --- |
| `public/vendor/phosphor/` 内置图标字体 | 上游从 CDN 现场加载；账号状态轨道是纯图标的，CDN 不可达就完全看不见。这里内置 CSS + woff2（约 220 KB）。 |
| `server.js` 的 MIME 表补 `woff2/woff/ttf` | 静态服务原来把字体当 `application/octet-stream` 返回，Chromium 会放弃加载。 |
| 页脚版本跟随语言、`runAccountMap` 空状态防护 | 上游遗留的小问题：切语言后页脚仍是英文、首帧未收到 `status` 时概览页抛错。 |

升级内置图标时，用同版本的 `style.css` 与 `Phosphor.woff2` 覆盖该目录即可。

---

## 工作原理

- **每个启用的服务器一条 SSE 连接，由面板扇出**：每个 Control API 有独立的流、`Last-Event-ID` 游标与重连退避；浏览器只连面板一条流，面板把事件关联回来源服务器。
- **两条数据路径**：日志一边实时推送到浏览器，一边经解析器写入 SQLite（`lib/store.js`）。API 只在内存保留 2,000 行日志（随进程消失），面板的积分历史、运行记录、活动与定时任务在双方重启后仍保留。
- **实时积分**：机器人运行中打印余额与每次得分，API 汇总为实时累计值（`GET /points`），所以运行期间就能看到积分上涨；账号结束时以 `ACCOUNT-END` 的权威数值替换。
- **鉴权分层**：连接令牌只以 Bearer 形式由面板发往对应 Control API；浏览器侧使用可选的 `DASHBOARD_USERNAME` / `DASHBOARD_PASSWORD`。
- **无第三方前端依赖**：图表是读取 CSS 变量的内联 SVG（`public/charts.js`），跟随主题且可离线使用。

---

## 环境变量

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `CONTROL_API_URL` | — | 首次导入的连接地址；旧数据库回退 `http://microsoft-rewards-script:3010` |
| `CONTROL_API_TOKEN` | — | 首次导入的连接令牌；迁移后不再读取 |
| `DASHBOARD_USERNAME` | — | 可选 Basic Auth 用户名；与密码同时非空才启用登录 |
| `DASHBOARD_PASSWORD` | — | 可选 Basic Auth 密码；任一留空即关闭浏览器登录 |
| `PORT` | `8890` | 面板监听端口 |
| `TZ` | `UTC` | 按天划分积分与计算定时任务的时区，请务必设置（例如 `Asia/Shanghai`） |
| `DASHBOARD_TITLE` | `Microsoft Rewards` | 页面标题 |
| `POLL_MS` | `5000` | 状态轮询间隔（毫秒；日志为流式推送） |
| `LOG_REPLAY` | `300` | 建立日志流时回放的行数 |
| `DATA_DIR` | `./data` | `dashboard.sqlite` 所在目录（唯一写入目录）；Docker 中为 `/data` |

---

## 故障排查

> [!TIP]
> 想隐藏 / 显示账号邮箱（例如截图时），可点击页面右下角页脚的「显示 / 隐藏邮箱地址」开关。

- **提示 “Control API unreachable”**：面板无法建立 TCP 连接，检查「连接」页里的地址；Docker 中 `localhost` 指面板自身容器，应使用 API 的服务名，或 `host.docker.internal` 配合 `extra_hosts`。
- **提示 “Control API rejected our token”**：把连接令牌改为 Control API 的 `API_TOKEN`。
- **浏览器没有弹出登录框**：`DASHBOARD_USERNAME` 与 `DASHBOARD_PASSWORD` 必须都非空；任一为空时登录保护会关闭。
- **保存配置返回 403**：Control API 未开启 `API_ALLOW_CONFIG_WRITE=true`。
- **每日积分柱状图在奇怪的时间换日**：未设置 `TZ`。
- **定时任务没有触发**：查看「定时任务」页的补跑策略、排除账号与「上次结果」；积分目标提醒还需要 Webhook 日志过滤器开启且处于白名单模式。

---

## 跟随上游更新（重点）

核心目标：**上游发新版本时不需要重新翻译一遍**。

```bash
git remote add upstream https://github.com/mgrimace/rewards-dashboard.git
git fetch upstream --tags
git merge upstream/<新tag>          # 当前基线 v2.4.0，上游提交是真正的祖先

cd rewards-dashboard
node tools/i18n-check.mjs
node tools/bot-i18n-check.mjs
node tools/i18n-audit.mjs
```

| 上游的改动 | 你要做的事 |
| --- | --- |
| 改了英文措辞 | **什么都不用做**，译文继续生效 |
| 新增界面文案 | 补 **1 条** `zh-CN.js`（补之前显示英文） |
| 新增配置项 | **什么都不用做**，自动回退英文标签 |
| 机器人新增日志 / 错误串 | 跑 `bot-i18n-check`，按清单补 `botPhrases.js` |
| 删除了某个功能 | 删掉对应旧 key（自检会提示 `UNUSED KEY`） |

详细流程见 [docs/i18n.md](./docs/i18n.md) 第 7 节。

---

## 安全提醒

- `.env`、`data/`（SQLite 数据库）都在 `.gitignore` 里，**不会被提交**；
- 仓库中不含真实 `API_TOKEN`、Webhook 地址或代理凭据；界面截图中的账号均以 `ACCOUNT_N` **脱敏**；
- 仪表盘只暴露 `8890` 端口，请自行用防火墙 / 反向代理限制访问范围；
- 建议始终在 Control API 上设置强 `API_TOKEN`。

---

## 致谢与许可

- 上游项目：[mgrimace/rewards-dashboard](https://github.com/mgrimace/rewards-dashboard)
- 配套机器人：[thenetsky/microsoft-rewards-script](https://github.com/thenetsky/microsoft-rewards-script)
- 本分支沿用上游的 [MIT License](./LICENSE)
如果这个项目对你有用，欢迎点个 **Star** ⭐，这是继续维护的最大动力。
