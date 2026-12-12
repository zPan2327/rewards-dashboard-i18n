# 面板验证码对话框：UI 与前端方案

状态：设计稿（未实现）
分支：`feat/panel-code-input`
配套：脚本仓库 `docs/design/panel-code-input.md`（传输、协议、安全）

## 1. 前提

面板目前**没有模态框组件**：`public/style.css` 里只有 toast、`--z-overlay` 令牌和表单控件（`.btn` / `.btn-primary` / `.btn-small` / `.field` / `.input`），`views/*` 全是页面内区块。
所以对话框要**用现有令牌新写一个组件**，不引入 UI 库，视觉与「配置」「账号详情」保持同一套语言：`--surface` 底、`--border` 描边、`--radius-lg` 圆角、`--space-*` 间距、`--accent` 强调色。

## 2. 何时出现

| 触发 | 来源 |
| --- | --- |
| 运行中的账号需要验证器代码（未配 `totpSecret`） | SSE `event: prompt`，`kind: "totp"` |
| 运行中的账号需要邮箱/短信验证码 | SSE `event: prompt`，`kind: "email"` |

不做「轮询才出现」：面板已连 `/api/events`，prompt 事件即时到。

## 3. 形态

**桌面端**：右下角浮层（宽 380px），不遮断页面操作；同时只展示一条，多条排队时显示「还有 N 个账号在等」。
**移动端**：底部抽屉，宽度 100%，顶部留 12px 圆角，`max-height: 80vh`。

```
┌─────────────────────────────────────────┐
│  需要验证码                    ⏱ 2:47   │  ← 标题 + 倒计时
│  ACCOUNT_2 · z***@qq.com               │  ← 账号标识（邮箱掩码）
│  验证器代码（6 位）                      │  ← 模式标签
│  ┌───┬───┬───┬───┬───┬───┐              │
│  │ 1 │ 2 │ 3 │ 4 │ 5 │ 6 │              │  ← 6 格输入
│  └───┴───┴───┴───┴───┴───┘              │
│  在 Authenticator 里查看当前代码          │  ← 提示语（按 kind 切换）
│  <错误提示区，aria-live="polite">        │
│  [取消]                        [提交]    │
└─────────────────────────────────────────┘
```

交互细节：

- 聚焦后自动定位第 1 格；输入一位自动前进；退格回退；**支持整段粘贴 6 位**（粘贴时按字符拆格）。
- 6 位填满后**不自动提交**（避免误提交触发微软计数），保留「提交」按钮；回车等价提交。
- 倒计时环随 `expiresAt` 递减；剩余 30s 变 `--danger` 色；到 0 自动关闭并提示「已超时，本轮已跳过」。
- 「取消」需二次确认（这一轮该账号会直接失败，不是跳过一项任务）。
- 提交中禁用按钮并显示转圈；返回 `409/404` 时提示「已失效」，不再重试。

## 4. 状态与文案

| 状态 | 展示 |
| --- | --- |
| waiting | 6 格可输入、倒计时走动 |
| submitting | 按钮 loading、输入框只读 |
| rejected（微软判错） | 错误区红字「代码不正确，请重新输入」，清空并回焦第 1 格，剩余次数减 1 |
| exhausted | 「已连续输错 3 次，本轮放弃」+ 仅保留「关闭」 |
| expired | 「已超时」+ 关闭 |
| cancelled | 直接关闭，toast 一句「已取消，本轮该账号跳过」 |

语言键（中英各一份，沿用 `public/i18n/locales/*.js` 的命名习惯）：

```
prompt.title           需要验证码 / Verification code needed
prompt.kind.totp       验证器代码（6 位） / Authenticator code (6 digits)
prompt.kind.email      邮箱验证码（6 位） / Email code (6 digits)
prompt.hint.totp       在 Authenticator 里查看当前代码 / Open your authenticator app
prompt.hint.email      查看 {email} 收到的邮件 / Check the email sent to {email}
prompt.account         ACCOUNT_{index} · {email}
prompt.submit          提交 / Submit
prompt.cancel          取消 / Cancel
prompt.cancelConfirm   取消后本轮该账号会直接失败，确定？ / This account will fail this run. Continue?
prompt.invalid         请输入 6 位数字 / Enter 6 digits
prompt.rejected        代码不正确，请重新输入 / Incorrect code, try again
prompt.exhausted       已连续输错 {count} 次，本轮放弃 / Too many attempts, giving up
prompt.expired         已超时，本轮已跳过 / Timed out, skipped this run
prompt.queued          还有 {count} 个账号在等 / {count} more waiting
```

## 5. 提醒方式（不然没人会注意到）

1. 弹出时页面标题前缀 `(1) ` 并闪烁（`prefers-reduced-motion` 下只改标题不闪）；
2. 现有 toast 一条「账号 X 需要验证码」；
3. 浏览器标签不可见时，`document.title` 保持提示，回到页面自动清除；
4. 可选声音：默认关闭，配置页给一个开关（不引外部音频文件，用 WebAudio 短提示音）。

不做桌面通知（`Notification` 权限），打扰太强，且手机上本来就在前台。

## 6. 前端改动

- `public/views/promptDialog.js`（新）：组件渲染、6 格输入逻辑、倒计时、提交/取消；
- `public/app.js`：`es.addEventListener("prompt", …)` 挂载/更新队列；`prompt.cleared` 时关闭；
- `public/api.js`：`prompts: { list, submit }` 两个方法（走 `/api/prompts`）；
- `server.js`：`/api/prompts`、`/api/prompts/:id` 转发到控制接口，沿用现有 `forward()` 与鉴权；
- `public/style.css`：新增 `.prompt-card` / `.prompt-cells` / `.prompt-cell` 等，全部使用既有变量。

## 7. 浏览器侧安全

- 输入框 `autocomplete="one-time-code"`、`inputmode="numeric"`、`pattern="[0-9]*"`；
- 提交后立刻 `value = ""`，不写 localStorage / sessionStorage / URL；
- 不把验证码回填到任何状态对象，除提交请求体外不复制；
- 关闭对话框时清空 DOM 节点，避免留在内存里被 DevTools 翻到（意义有限，但成本为零）；
- 面板本身已有 Basic Auth；prompt 接口额外要求 `API_TOKEN`，前端不接触该令牌（由面板服务端转发）。

## 8. 多账号与排队

- 每个 prompt 独立等待，不阻塞其他账号；
- 队列按到达时间排序，只显示队首，其余折叠成「还有 N 个」；
- 同一账号连续两次 prompt（先邮箱后验证器）按顺序串行，不合并；
- 运行结束时（SSE `reset` 或 `status=idle`）清空队列。

## 9. 可用性评估

| 维度 | 判断 |
| --- | --- |
| 上手成本 | 低：一个输入框两个按钮，与常见验证码弹窗一致 |
| 误操作 | 中：自动提交易触发微软计数，故改为手动提交；取消需二次确认 |
| 打扰程度 | 中：只在账号卡住时出现，且 3 分钟自动消失 |
| 手机端 | 好：底部抽屉 + 数字键盘，单手可操作 |
| 无面板场景 | 不受影响：不弹、行为与现在一致 |
| 可发现性 | 依赖标题闪烁 + toast；如果用户不看标签页，仍会超时（可接受） |

## 10. 已知取舍

- **不做「记住这个账号」**：验证码是一次性的，记住没有意义；
- **不做批量输入**：多账号同时卡住时逐个填，避免把 A 账号的码填给 B；
- **不显示完整邮箱**：沿用面板现有的掩码规则；
- **不提供「重新发送邮件」按钮**：微软的重发受冷却限制，脚本侧也没有对应接口，误点反而增加风控信号。

## 11. 验收

1. 桌面与移动端各测一遍：布局不遮挡、输入法可用、粘贴可用；
2. 键盘：Tab 顺序正确、Esc = 取消（带确认）、回车 = 提交；
3. 超时/失效/连错三种状态文案正确，且不会残留对话框；
4. 关闭浏览器再打开，不会出现「幽灵 prompt」；
5. 中英文切换后所有文案都有译文（`npm run i18n:check`）。

## 12. 实现状态（分支 `feat/panel-code-input`）

| 位置 | 内容 |
| --- | --- |
| `public/views/promptDialog.js` | 6 格输入、自动前进/退格、整段粘贴、倒计时、提交/取消、队列折叠 |
| `public/style.css` | `.prompt-layer/.prompt-card/.prompt-cell`，沿用 surface/border/radius/accent 令牌；≤640px 变底部抽屉 |
| `public/app.js` | SSE `prompt` / `prompt-cleared` 接入；切换服务器与 `reset` 时清空队列 |
| `lib/eventHub.js` | 上游 `prompt`、`prompt-cleared` 原样转发（不落库、不缓冲） |
| `server.js` | `/api/prompts`、`/api/prompts/:id` 代理，id 必须是 `p_` + hex |
| `public/api.js` | `prompts()` / `submitPrompt(id, body)` |
| 文案 | 中英各 13 条 `prompt.*` |

行为与设计一致：填满 6 位不自动提交；取消需二次确认；超时自动收起并提示「已超时，本轮已跳过」；
验证码不写 localStorage/sessionStorage，关闭即从 DOM 移除。

验证：`npm test` 28/28（新增事件转发与模块/文案齐备两例）、`npm run i18n:check` 通过。
