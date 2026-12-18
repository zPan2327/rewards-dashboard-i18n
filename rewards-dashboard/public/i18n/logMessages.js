/**
 * 日志正文（`message`）→ 中文渲染。
 *
 * 与 `logTitles.js` 同一思路：日志数据保持英文原样（`lib/parser.js`、日志搜索、
 * CSV 导出都靠英文关键词与 `key=value` 匹配），只在**渲染时**查字典替换。
 *
 * 为什么不是逐句翻译：
 *   一轮真实运行的 472 行日志里有 207 个不同模板，逐句翻既跟不上上游更新，
 *   也会让「没见过的日志」永远是英文。而其中一半以上是结构化形态：
 *
 *       Account balance observed | currentBalance=18457 | initialPoints=18457
 *
 *   所以拆成两个有限集合去翻：**前缀短语** + **字段名**。
 *   值是标识符或数字（`offerId=ENWW_...`、`currentBalance=18457`），照原样保留。
 *
 * 占位符：
 *   {n}   数字（含小数）
 *   {s}   单个非空白 token（邮箱、路径、时区等）
 *   {rest} 行尾剩余内容
 */

import { LOG_PHRASES } from "./botPhrases.js";
import { SHARED_VOCAB } from "./glossary.js";

const PHRASES = [
  // ── 启动 / 配置 ────────────────────────────────────────────────
  ["Starting Microsoft Rewards Script", "启动微软奖励脚本"],
  ["Config ready.", "配置就绪"],
  ["config.json is up to date.", "config.json 已是最新"],
  ["Applied {n} override(s).", "已应用 {n} 项配置覆盖"],
  ["Scheduler started (TZ={s})", "调度器已启动（时区={s}）"],
  ["Applied env schedule: {rest}", "已应用环境变量调度：{rest}"],
  ["Starting Control API on {s}", "启动控制接口：{s}"],
  ["Found {n} account(s) in environment", "环境变量中发现 {n} 个账号"],
  ["Starting run: {rest}", "开始运行：{rest}"],
  ["Run started (pid {n}).", "运行已启动（进程 {n}）"],
  [
    "Browser mode enabled - starting desktop-first, trying Daily Set and More Rewards in the flyout before /earn fallbacks, and using rendered controls for web activities.",
    "浏览器模式已启用：先走桌面端，在浮出面板里尝试每日任务与更多奖励，再回落到 /earn，网页任务使用页面渲染控件",
  ],

  // ── 账号 ───────────────────────────────────────────────────────
  ["Starting account: {s}", "开始处理账号：{s}"],
  ["Finished account: {s}", "账号处理结束：{s}"],
  ["Completed all accounts", "所有账号处理完成"],
  ["Account balance observed", "账号余额"],
  ["Account information observed", "账号信息"],

  // ── 登录 ───────────────────────────────────────────────────────
  ["Starting login process", "开始登录"],
  ["Successfully logged in", "登录成功"],
  ["Selecting Microsoft Authenticator sign-in", "选择 Microsoft Authenticator 登录"],
  ["Please approve login on your authenticator app", "请在身份验证器应用中批准登录"],
  ["Waiting for approval... (timeout after {n} seconds)", "等待批准…（{n} 秒后超时）"],
  ["Still waiting... ({n}/{n} seconds elapsed)", "仍在等待…（{n}/{n} 秒）"],
  ["Approval detected", "已检测到批准"],
  ["Login approved successfully", "登录批准成功"],
  ["State check iteration {n}/{n}", "登录状态检查 {n}/{n}"],
  ["Accepting KMSI prompt", "接受「保持登录」提示"],
  ["Skipping Passkey prompt", "跳过 Passkey 提示"],
  [
    "Discarding saved cookies because the paired fingerprint is unavailable or incompatible",
    "丢弃已保存的 Cookie：配对指纹缺失或不兼容",
  ],
  ["Entering email", "输入邮箱"],
  ["Email entered successfully", "邮箱已输入"],
  ["Entering password", "输入密码"],
  ["Password entered successfully", "密码已输入"],

  // ── 浏览器 ─────────────────────────────────────────────────────
  ["Desktop browser started", "桌面浏览器已启动"],
  ["Mobile browser started", "移动浏览器已启动"],
  ["Browser context closed", "浏览器上下文已关闭"],
  ["Browser was already closed.", "浏览器已关闭"],
  ["Mobile opened for: {s}", "已打开移动端：{s}"],
  ["No rendered visual-search activation control matched", "未找到可用的图片搜索激活控件"],

  // ── 任务 ───────────────────────────────────────────────────────
  ["Starting flyout task pass", "开始浮出面板任务轮次"],
  ["Starting /earn task pass for remaining tasks", "开始 /earn 任务轮（剩余任务）"],
  ["Completed flyout and earn task passes", "浮出面板与 /earn 任务轮次已完成"],
  ["Waiting before next task", "等待下一个任务"],
  ["Bing Search Streak completed today", "Bing 搜索连续天数今日已完成"],
  ["Daily Set Streak completed today", "每日任务连续天数今日已完成"],
  ["Bing App Streak completed today", "Bing 应用连续天数今日已完成"],
  ["Bing App Streak is already completed today; skipping Daily Check-In", "Bing 应用连续天数今日已完成，跳过每日签到"],
  ["Claimable bonus points could not be verified; skipping claim request", "无法确认可领取的奖励积分，跳过领取"],
  ["Bonus point claim", "奖励积分领取"],
  ["Search perk", "搜索加成"],
  ["Streak protection", "连续保护"],
  ["Visual Search", "图片搜索"],
  ["Earnable today", "今日可获取"],
  ["App points available: {n}", "应用端可获取积分：{n}"],
  ["Search summary", "搜索汇总"],
  ["User data source unavailable", "用户数据源不可用"],
  ["Run partial (code {n}).", "运行部分完成（退出码 {n}）"],
  ["Applied {n} response cookie(s) and persisted the updated session", "已应用 {n} 个响应 Cookie 并保存会话"],
  ["Refreshed cookie cache", "刷新 Cookie 缓存"],

  // ── 搜索 ───────────────────────────────────────────────────────
  ["Queries acquired", "搜索词获取完成"],
  ["Search activity", "搜索任务"],
  ["Waiting before next search", "等待下一次搜索"],
  ["Scrolling results", "滚动搜索结果"],
  ["Clicked a result", "点击了一个结果"],
  ["Visit finished", "访问完成"],

  // ── 启动说明（一次性长句）─────────────────────────────────────
  ["Starting session for {s}", "为 {s} 启动会话"],
  ["Read from Chromium", "读取自 Chromium"],
  ["Sign-in evidence", "登录依据"],
  ["Bing session verified successfully", "Bing 会话校验通过"],
  ["App-only API exceptions enabled in browser mode: {rest}", "浏览器模式下仅走 API 的任务例外：{rest}"],

  // ── 任务节奏 / 会话（调试）──────────────────────────────────────
  ["Task delay checked", "任务间隔已检查"],
  ["Task delay unchanged", "任务间隔未变"],
  ["Task delay scheduled", "任务间隔已安排"],
  ["Parsed streak protection", "解析连续保护"],
  ["At Bing page: {rest}", "当前在 Bing 页面：{rest}"],
  ["Daily streak reset", "每日连续天数重置"],
  ["Chromium process closed", "Chromium 进程已关闭"],
  ["Desktop signed in; session saved", "桌面端已登录，会话已保存"],
  ["User data loaded", "用户数据已加载"],
  ["No protection days remain; skipping", "没有剩余保护天数，跳过"],
  ["Cleaned saved session", "已清理保存的会话"],
  [
    "Saved fingerprint locale or browser profile changed; generating a replacement for {s}",
    "已存指纹的语言或浏览器配置已变化，为 {s} 重新生成",
  ],
  ["Passkey prompt skipped", "已跳过 Passkey 提示"],
  ["KMSI prompt accepted", "已接受「保持登录」提示"],
  ["Dismissed: cookie consent banner (Accept)", "已关闭 Cookie 同意横幅（接受）"],
  ["Requesting app access token", "正在请求应用访问令牌"],
  ["Auth URL constructed: {rest}", "已构造授权地址：{rest}"],
  ["OAuth code resolved, exchanging for access token", "已获得授权码，正在换取访问令牌"],
  ["App access token received", "已获取应用访问令牌"],
  ["No eligible pending App Promotions are available", "没有可用的待处理应用推广任务"],
  ["Skipping on mobile - desktop-only activity", "移动端跳过：该任务仅限桌面端"],
  ["Points collected", "积分已统计"],
  ["Sequential sessions: finish and close desktop before opening mobile", "顺序执行：桌面端完成并关闭后再打开移动端"],
  [
    "No visual-search streak in the snapshot - falling back to the activation offer",
    "快照中没有图片搜索连续任务，回退到激活任务",
  ],
  ["Bing App Streak state", "Bing 应用连续天数状态"],
  ["Daily Check-In", "每日签到"],
  ["App data", "应用数据"],
  ["Available sign-in methods: {rest}", "可用登录方式：{rest}"],
  ["Launching bundled Chromium", "启动内置 Chromium"],
  ["Restoring saved browser session", "恢复已保存的浏览器会话"],
  [
    "doVisualSearch will use the rendered Rewards activation control and Bing Visual Search UI.",
    "doVisualSearch 将使用页面渲染的奖励激活控件与 Bing 图片搜索界面。",
  ],
  [
    "doClaimBonusPoints always claims through the API in both modes.",
    "doClaimBonusPoints 在两种模式下始终通过 API 领取。",
  ],
  [
    "Browser mode enabled - starting desktop-first, trying Daily Set and More Rewards in the flyout before /earn fallbacks, and using rendered controls for web activities.",
    "浏览器模式：先走桌面端，在浮出面板里尝试每日任务与更多奖励，再回落到 /earn，网页任务使用页面渲染控件",
  ],

  // ── 调试：登录状态机 ───────────────────────────────────────────
  ["Current state: {state}", "当前状态：{state}"],
  ["Processing state: {state}", "处理状态：{state}"],
  ["State transition: {state} → {state}", "状态流转：{state} → {state}"],
  ["Opening alternative sign-in methods", "打开其它登录方式"],
  ["Handling passwordless authentication", "处理免密登录"],
  ["Passwordless authentication requested", "已请求免密登录"],
  ["Passwordless authentication completed successfully", "免密登录完成"],
  ["Finalizing login", "登录收尾"],
  ["Logged into Microsoft Rewards successfully", "已登录微软奖励"],
  ["Starting Bing session verification", "开始校验 Bing 会话"],
  ["Verifying Bing session", "校验 Bing 会话"],
  ["Verification loop {n}/{n}", "校验循环 {n}/{n}"],
  ["At Bing page: {s}", "当前在 Bing 页面：{s}"],
  ["Acquiring rewards context", "获取奖励上下文"],
  ["Bootstrapping rewards context", "初始化奖励上下文"],
  ["Saving session", "保存会话"],
  ["Login completed, session saved", "登录完成，会话已保存"],
  ["Persisted live browser session", "已保存实时浏览器会话"],
  ["Browser context ready", "浏览器上下文就绪"],
  ["Created context", "已创建浏览器上下文"],
  ["Detected bundled engine {s}", "检测到内置浏览器引擎 {s}"],
  ["Modified request body: {rest}", "已修改请求体：{rest}"],
  ["Email submitted", "邮箱已提交"],
  ["Password submitted", "密码已提交"],

  // ── 调试：页面解析 ─────────────────────────────────────────────
  ["Concatenated flight chunks", "合并页面数据块"],
  ["Parsed offers", "解析优惠项"],
  ["Parsed offer ids", "解析任务 ID"],
  ["Parsed streaks", "解析连续天数"],
  ["Parsed account", "解析账号"],
  ["Parsed quest children", "解析任务子项"],
  ["Snapshot complete", "快照完成"],
  ["Read rendered Bing Rewards flyout", "读取浮出面板渲染结果"],
  ["Read rendered /earn cards", "读取 /earn 卡片"],
  ["Rendered Daily Set readiness unavailable; using displayed cards only", "无法确认每日任务就绪状态，改用已显示卡片"],
  ["Using rendered Daily Set", "使用已渲染的每日任务"],
  ["No search multiplier is available", "当前没有搜索加成"],
  ["Mobile: skip (disabled, quota unavailable)", "移动端：跳过（已禁用或配额不可用）"],
  ["Quest progress", "打卡进度"],
  ["User data received", "已获取用户数据"],
  ["Found {n} incomplete quest(s)", "发现 {n} 个未完成打卡"],
  ["Run cancelled (code {n}).", "运行已取消（退出码 {n}）"],
  ["Browser was already closed.", "浏览器已关闭"],
];

/** 登录状态机的枚举值。这类值只在固定短语里出现，因此单独映射，不做全局替换。 */
const STATES = {
  EMAIL_INPUT: "邮箱输入",
  PASSWORD_INPUT: "密码输入",
  FOOTER_ACTION: "页脚操作",
  SIGN_IN_METHOD_PICKER: "登录方式选择",
  LOGIN_PASSWORDLESS: "免密登录",
  LOGIN_TOTP: "验证码登录",
  LOGIN_CODE: "登录验证码",
  RECOVERY_EMAIL: "备用邮箱验证",
  KMSI_PROMPT: "保持登录提示",
  PASSKEY_ERROR: "Passkey 提示",
  LOGGED_IN: "已登录",
  ACCOUNT_LOCKED: "账号被锁定",
  ERROR: "异常",
  // LoginStateDetector 的完整状态枚举（此前只覆盖了一半，实测日志里
  // RECOVERY_EMAIL_INPUT / OTP_CODE_ENTRY / 2FA_TOTP 仍原样冒英文）
  EMAIL_VERIFICATION_INPUT: "邮箱验证码输入",
  RECOVERY_EMAIL_INPUT: "备用邮箱输入",
  PASSKEY_VIDEO: "Passkey 演示",
  ERROR_ALERT: "错误提示",
  "2FA_TOTP": "验证器验证码",
  PASSWORDLESS_SEND_CODE: "免密登录发送验证码",
  OTP_CODE_ENTRY: "验证码输入",
  PAGE_TRANSITION: "页面跳转中",
  UNKNOWN: "未知状态",
  CHROMEWEBDATA_ERROR: "页面加载错误",
};

/** 状态/结果类枚举值（`status=partial`、`points earned: unverified`）。 */
const VALUES = {
  partial: "部分完成",
  completed: "已完成",
  complete: "已完成",
  failed: "失败",
  success: "成功",
  skipped: "已跳过",
  unavailable: "不可用",
  incomplete: "未完成",
  cancelled: "已取消",
  running: "运行中",
  idle: "空闲",
  unknown: "未知",
  unverified: "未确认",
  no: "否",
  yes: "是",
  verified: "已验证",
  enabled: "已启用",
  disabled: "已禁用",
  "disabled-root": "已禁用(root)",
  true: "是",
  false: "否",
};

/**
 * `|` 分隔的自由文本片段（不是 key=value 形态）。
 * 正文里这类片段最多，不翻就会出现「前半句中文、后半句英文」的夹生行。
 */
const SEGMENTS = {
  "could not be enabled or verified": "无法启用或验证",
  "No streak protection days remain": "没有剩余的连续保护天数",
  "completion not confirmed": "完成状态未确认",
  "claimable bonus unknown": "可领取奖励未知",
  "points earned: unverified": "获得积分：未确认",
  "Offer activation could not be started because its rendered control was not found":
    "未找到渲染控件，无法开始任务激活",
  "Offer activation could not be started": "无法开始任务激活",
  "Request deadline exceeded": "请求超时",
  "No search multiplier is offered to this account": "该账号没有搜索加成",
  Punchcard: "打卡任务",
  Punchcards: "打卡任务",
  "Run cancelled": "运行已取消",
  "Search perk": "搜索加成",
  "Visual Search": "图片搜索",
  "Bonus point claim": "奖励积分领取",
  "User data source unavailable": "用户数据源不可用",
  "could not be verified": "无法确认",
  "unavailable (skipped)": "不可用（已跳过）",
  "pending mobile sign-in": "等待移动端登录",
  "browser and app Chrome versions follow this engine": "浏览器与应用端 Chrome 版本均跟随此引擎",
  "These workers still obtain an app access token and use the Microsoft Rewards app-platform API.":
    "这些任务仍会获取应用访问令牌并调用微软奖励应用平台 API。",
};

/** 形如 `activities: 1 completed, 3 incomplete, …` 的汇总片段。 */
const COUNT_SUMMARY =
  /^activities:\s*(\d+)\scompleted,\s*(\d+)\sincomplete,\s*(\d+)\sunavailable,\s*(\d+)\snot applicable$/;

const FIELDS = {
  // 通用
  status: "状态",
  reason: "原因",
  message: "消息",
  source: "来源",
  via: "经由",
  path: "路径",
  attempt: "尝试次数",
  total: "总数",
  level: "等级",
  warnings: "警告",
  activity: "任务",
  offerId: "任务ID",
  progress: "进度",
  page: "页面",
  pages: "页数",
  chunks: "分块",
  length: "长度",
  reportable: "可上报",

  // 积分 / 连续
  pointsGained: "获得积分",
  claimablePoints: "可领取积分",
  previousBalance: "运行前余额",
  currentBalance: "当前余额",
  initialPoints: "初始积分",
  pointsProgress: "积分类别进度",
  pointsRemaining: "剩余积分",
  bonus: "奖励",
  streak: "连续天数",
  streakCounter: "连续计数",
  durationSeconds: "用时(秒)",
  runtimeMinutes: "耗时(分钟)",
  accountsProcessed: "处理账号数",

  // 时间 / 会话
  waitMs: "等待毫秒",
  elapsedMs: "已耗时(毫秒)",
  remainingMs: "剩余(毫秒)",
  localDate: "本地日期",
  mobile: "移动端",
  desktop: "桌面端",
  shouldUseFingerprint: "需用指纹",
  savedFingerprintPresent: "已存指纹",
  profileMatch: "配置匹配",
  localeMatch: "语言匹配",

  // 任务 / 搜索
  expectedCards: "预期卡片",
  renderedCards: "已渲染卡片",
  maxSearches: "最大搜索次数",
  completedSearches: "已完成搜索",
  offers: "优惠项",
  offerIds: "任务ID列表",
  quests: "任务数",
  cards: "卡片",
  incomplete: "未完成",
  quota: "配额",
  attempts: "尝试次数",
  perSource: "分源",
  streakProtectionEnabled: "连续保护",
  remainingDays: "剩余天数",

  // 启动摘要里用冒号分隔的字段（`Accounts: 1`、`geoLocale: CN`）
  Accounts: "账号数",
  Clusters: "集群数",
  geoLocale: "地区",
  locale: "语言",
  Mobile: "移动端",
  Browser: "浏览器端",
  App: "应用端",
  isRealEdge: "真实 Edge",
  Code: "退出码",
  Signal: "信号",
  "Active workers": "活动子进程",
  headless: "无头模式",
  clicks: "点击方式",
  proxy: "代理",
  tls: "TLS",
  sandbox: "沙箱",
  cookies: "Cookie 数",
  origins: "来源数",
  ageMinutes: "已存分钟",
  profile: "配置",
  engine: "引擎",
  screen: "屏幕",
  pixelRatio: "像素比",
  persisted: "已保存",
  platform: "平台",
  timezone: "时区",
  offset: "偏移(分)",
  userDataSource: "用户数据源",
  previous: "之前",
  current: "当前",
  evidence: "依据",
  operationId: "操作ID",
  lifetimeEarn: "累计积分",
  session: "会话",
  account: "账号",
  dailySet: "每日任务",
  more: "更多奖励",
  bing: "Bing",
  available: "可用",
  toGo: "待获取",
  lifetime: "累计",
  streaks: "连续天数",
  streakProtectionRemainingDays: "连续保护剩余天数",
  "page.waitForFunction": "页面等待函数",
};

/** 把 `{n}` / `{s}` / `{rest}` 模板编译成可复用正则。 */
function compile(pattern) {
  const slots = [];
  let source = "";
  for (let i = 0; i < pattern.length; i += 1) {
    if (pattern.startsWith("{n}", i)) {
      slots.push("n");
      source += "(-?\\d+(?:\\.\\d+)?)";
      i += 2;
    } else if (pattern.startsWith("{s}", i)) {
      slots.push("s");
      source += "(\\S+)";
      i += 2;
    } else if (pattern.startsWith("{state}", i)) {
      slots.push("state");
      // 状态枚举里既有 2FA_TOTP 这种以数字开头的，也有 UNKNOWN 这种纯字母的
      source += "([A-Z0-9][A-Z0-9_]*)";
      i += 6;
    } else if (pattern.startsWith("{rest}", i)) {
      slots.push("rest");
      source += "([\\s\\S]+)";
      i += 5;
    } else {
      source += pattern[i].replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    }
  }
  return { re: new RegExp(`^${source}$`), slots };
}

const COMPILED = PHRASES.map(([pattern, zh]) => ({ ...compile(pattern), zh }));

/** 按模板渲染成中文；未命中返回 null。 */
function renderPhrase(text) {
  for (const { re, slots, zh } of COMPILED) {
    const m = text.match(re);
    if (!m) continue;
    let i = 0;
    // 占位符按出现顺序依次替换；{state} 额外过一次枚举映射
    return zh.replace(/\{(?:n|s|rest|state)\}/g, () => {
      i += 1;
      const value = m[i] ?? "";
      const slot = slots[i - 1];
      if (slot === "state") return STATES[value] || value;
      // `{rest}` 常是一整句尾巴（`Modified request body: …`），能整段命中片段表就换掉
      if (slot === "rest") return SEGMENTS[value.trim()] ?? value;
      return value;
    });
  }
  return null;
}

/**
 * 翻译一个值（`status=partial` 的 `partial`、`points earned: unverified` 的
 * `unverified`、`reason="…"` 里带引号的整句）。
 *
 * 值里也可能嵌多句（用 `; ` 分隔），逐句尝试；都不认识就原样返回。
 */
function renderValue(value) {
  if (!value) return value;
  const quoted = /^"([\s\S]*)"$/.test(value);
  const inner = quoted ? value.slice(1, -1) : value;

  const tryOne = (text) => {
    const trimmed = text.trim();
    if (!trimmed) return null;
    if (VALUES[trimmed] != null) return VALUES[trimmed];
    if (SEGMENTS[trimmed] != null) return SEGMENTS[trimmed];
    const timeout = trimmed.match(/^Timeout ([\d.]+)ms exceeded.$/);
    if (timeout) return `超时 ${timeout[1]}ms`;
    if (VALUES[trimmed] != null) return VALUES[trimmed];
    const counted = trimmed.match(COUNT_SUMMARY);
    if (counted) {
      const [, a, b, c, d] = counted;
      return `任务：已完成 ${a}、未完成 ${b}、不可用 ${c}、不适用 ${d}`;
    }
    const phrase = renderPhrase(trimmed);
    if (phrase != null) return phrase;
    // 「片段名：片段」的组合式原因（`Visual Search: claimable bonus unknown`）
    const composed = trimmed.match(/^([^:]{1,60}):\s*([\s\S]+)$/);
    if (composed) {
      const head = SEGMENTS[composed[1].trim()];
      const tail = SEGMENTS[composed[2].trim()] ?? renderPhrase(composed[2].trim());
      if (head != null && tail != null) return `${head}：${tail}`;
    }
    return null;
  };

  // 整值命中优先（保留未在词表里的部分不动）
  const whole = tryOne(inner);
  if (whole != null) return quoted ? `"${whole}"` : whole;

  // 取值里还嵌着 ` | `（被引号包住的整条错误）：逐段翻译
  if (inner.includes(" | ") && !inner.includes("; ")) {
    const segs = inner.split(" | ");
    const out = segs.map((seg) => tryOne(seg.trim()) ?? seg);
    if (out.some((x, i) => x !== segs[i])) return quoted ? `"${out.join(" | ")}"` : out.join(" | ");
  }

  // 多句：逐句翻译，能翻的翻，翻不了的保留英文
  if (inner.includes("; ")) {
    let any = false;
    const out = inner
      .split("; ")
      .map((part) => {
        const one = tryOne(part);
        if (one != null) {
          any = true;
          return one;
        }
        return part;
      })
      .join("；");
    if (any) return quoted ? `"${out}"` : out;
  }

  return value;
}

/**
 * 拆 `标签：取值`。标签允许带空格与连字符（`Available sign-in methods`），
 * 但只有 FIELDS 里确实收了才认，因此不会误伤普通句子。
 */
function splitLabel(text) {
  const m = text.match(/^([A-Za-z][\w .'/\\-]*?)\s*:\s*([\s\S]*)$/);
  if (!m) return null;
  const key = m[1].trim().replace(/\s+/g, " ");
  const zh = FIELDS[key];
  if (zh == null) return null;
  return { zh, value: m[2] };
}

/** 处理一段 `|` 分隔的内容：命中则返回中文，否则 null。 */
function renderSegment(segment) {
  const kv = segment.match(/^([A-Za-z][\w.]*)(\s*=\s*)([\s\S]*)$/);
  if (kv) {
    const zh = FIELDS[kv[1]];
    const value = renderValue(kv[3]);
    if (zh == null && value === kv[3]) return null;
    return `${zh ?? kv[1]}${kv[2]}${value}`;
  }

  // 冒号形式（`Accounts: 1`、`geoLocale: CN`），键名不认识就原样保留，
  // 避免把 `bing:3/7` 这类指标串改坏。
  const colon = splitLabel(segment);
  if (colon) return `${colon.zh}：${renderValue(colon.value)}`;

  // 键名不是字段名、但整段是「片段名：片段」（`Visual Search: claimable bonus unknown`）
  const composed = segment.match(/^([^:]{1,60}):\s*([\s\S]+)$/);
  if (composed) {
    const head = SEGMENTS[composed[1].trim()];
    const tail = SEGMENTS[composed[2].trim()] ?? renderPhrase(composed[2].trim());
    if (head != null && tail != null) return `${head}：${tail}`;
  }

  const trimmed = segment.trim();
  if (SEGMENTS[trimmed] != null) return SEGMENTS[trimmed];

  const counted = trimmed.match(COUNT_SUMMARY);
  if (counted) {
    const [, a, b, c, d] = counted;
    return `任务：已完成 ${a}、未完成 ${b}、不可用 ${c}、不适用 ${d}`;
  }

  const phrase = renderPhrase(trimmed);
  return phrase;
}

/**
 * 行首可能由多个句子拼成（启动说明类），整句未命中时按句子拆开逐句翻，
 * 全部命中才算成功，避免出现「半句中文半句英文」。
 */
function renderHead(text) {
  // 有些调试日志的正文就是一个状态枚举（如 LOGGED_IN），直接查表
  if (STATES[text.trim()]) return STATES[text.trim()];

  // 先按句拆分：否则像 "…: {rest}" 这样的贪婪模式会把后面整段一起吞掉
  if (text.includes(". ")) {
    const sentences = text.split(/(?<![.…])\.\s+/);
    const parts = sentences.map((x) => renderPhrase(x) ?? SEGMENTS[x.trim()] ?? null);
    if (parts.every((x) => x != null)) return parts.join(" ");
    let any = false;
    const merged = parts.map((x, i) => {
      if (x != null) {
        any = true;
        return x;
      }
      return sentences[i];
    });
    if (any) return merged.join(" ");
    return null;
  }

  return renderPhrase(text) ?? SEGMENTS[text.trim()] ?? null;
}

/**
 * 已翻译的句头里可能还挂着英文尾句 —— 典型如 `…例外：a, b. These workers …`，
 * 短语里的 `{rest}` 会把整段吞掉。这里按句号再扫一遍，只翻译能精确命中的尾句
 * （走 SEGMENTS / 短语表），命不中的保持原样，绝不产出半句中文。
 */
function translateTrailingSentences(text) {
  const m = text.match(/^(.*[.…])\s+([A-Za-z][\s\S]*)$/);
  if (!m) return text;
  const tail = m[2].trim();
  const zh = SEGMENTS[tail] ?? renderPhrase(tail);
  if (zh == null) return text;
  return `${m[1]} ${zh}`;
}

/**
 * 中文行（机器人侧的中文摘要）只翻译开头的英文标签，
 * 例如 `Available sign-in methods: 批准登录请求 …`，避免出现半英半中。
 */
function translateLeadingLabel(message) {
  const label = splitLabel(message);
  if (label == null) return message;
  return `${label.zh}：${label.value}`;
}

/**
 * 中文摘要行里的英文取值：`原因=Visual Search: …; Bonus point claim: …`。
 * 只按 `; ` 拆开逐段走片段表，命不中保持原样。
 */
/**
 * 按 ` | ` 切段，但**不切引号内部**。
 * 真实日志里 `reason="… | query=… | page.waitForURL: …"` 会把分隔符埋进引号，
 * 简单 split 会把一条日志切成碎块，后面的字段名就翻不了了。
 */
/**
 * 取值里中英混排（`reason="Punchcard child: step incomplete; … | query="九寨沟" | …"`）：
 * 按 `; ` 和 ` | ` 拆开、保留分隔符，只翻不含中文的子段。
 */
function translateValueParts(raw) {
  return raw
    .split(/(; |\s\|\s)/)
    .map((tok) => {
      if (tok === "; " || /\s\|\s/.test(tok) && tok.trim() === "|") return tok;
      // 内嵌的 key=value 片段：值含中文时也要把键名翻掉
      const kv = /^([A-Za-z][\w.]*)=(.*)$/.exec(tok.trim());
      if (kv && FIELDS[kv[1]] && /[\u4e00-\u9fa5]/.test(kv[2])) return `${FIELDS[kv[1]]}=${kv[2]}`;
      if (/[\u4e00-\u9fa5]/.test(tok)) return tok;
      return renderSegment(tok.trim()) ?? SEGMENTS[tok.trim()] ?? renderPhrase(tok.trim()) ?? tok;
    })
    .join("");
}

function splitSegments(message) {
  const out = [];
  let cur = "";
  let inQuote = false;
  for (let i = 0; i < message.length; i += 1) {
    if (message[i] === '"') inQuote = !inQuote;
    if (!inQuote && message.startsWith(" | ", i)) {
      out.push(cur);
      cur = "";
      i += 2;
      continue;
    }
    cur += message[i];
  }
  out.push(cur);
  return out;
}

function translateMixedValues(message) {
  const parts = splitSegments(String(message));
  let changed = false;
  const out = parts.map((part) => {
    // key=value：只翻纯英文的值，中文值原样保留
    const eq = part.match(/^([^=]+)=([\s\S]*)$/);
    if (eq) {
      const raw = eq[2];
      if (!raw) return part;
      // 取值里可能中英混排：先剥掉外层引号再逐段翻，含中文的子段原样保留
      const quoted = /^"[\s\S]*"$/.test(raw);
      const inner = quoted ? raw.slice(1, -1) : raw;
      let zh = /[\u4e00-\u9fa5]/.test(inner) ? translateValueParts(inner) : renderValue(inner);
      if (quoted) zh = `"${zh}"`;
      const key = FIELDS[eq[1]];
      if (zh === raw && key == null) return part;
      changed = true;
      return `${key ?? eq[1]}=${zh}`;
    }
    // 普通片段：已含中文只翻开头标签（`More promotions: "设置目标"`），
    // 纯英文走完整翻译链；否则混排行会整条漏译。
    if (/[\u4e00-\u9fa5]/.test(part)) {
      const label = splitLabel(part);
      if (label == null) return part;
      changed = true;
      return `${label.zh}：${label.value}`;
    }
    const zh = renderSegment(part) ?? renderHead(part);
    if (zh != null && zh !== part) {
      changed = true;
      return zh;
    }
    return part;
  });
  if (changed) return out.join(" | ");
  return translateLeadingLabel(message);
}

/** 中文摘要里偶尔还挂着英文的计数尾巴（`任务数：1 completed, 3 incomplete, …`）。 */
const COUNT_TAIL =
  /(\d+)\s+completed,\s*(\d+)\s+incomplete,\s*(\d+)\s+unavailable,\s*(\d+)\s+not applicable/g;
/** Playwright 超时文案（`page.waitForURL: Timeout 42910ms exceeded.`）里的通用短语。 */
const TIMEOUT_TAIL = /Timeout ([\d.]+)ms exceeded\.?/g;

/** 摘要行里 `原因=` 的值会被内嵌的 ` | ` 切断，这里做最后一轮定点替换。 */
const REASON_FIXES = [
  [/Mobile search quota: quota unavailable/g, "移动端搜索配额：配额不可用"],
  [/Desktop search quota: quota unavailable/g, "桌面端搜索配额：配额不可用"],
  [/Bonus point claim: claimable bonus unknown/g, "奖励积分领取：可领取奖励未知"],
  [/Punchcard child: step incomplete/g, "打卡子任务：子步骤未完成"],
  [/Streak protection: could not be enabled or verified/g, "连续保护：无法启用或确认"],
  [/No streak protection days remain/g, "没有剩余的连续保护天数"],
  [/Search: Bing search failed after (\d+) attempt\(s\)/g, "搜索：Bing 搜索重试 $1 次后仍失败"],
  [/Claimable bonus points could not be verified; skipping claim request/g, "可领取奖励积分无法确认，跳过领取请求"],
  [/Microsoft bot-score warning detected/g, "检测到微软机器人评分警告"],
];

function localizeCounts(text) {
  let out = text
    .replace(COUNT_TAIL, "已完成 $1、未完成 $2、不可用 $3、不适用 $4")
    .replace(TIMEOUT_TAIL, "超时 $1ms")
    // Playwright 报错堆栈里的固定短语（这些前缀后面跟着多行结构，没法整句匹配）
    .replace(/The internal HTTP library has thrown an error:/g, "内部 HTTP 库抛出错误：")
    .replace(/Failed to connect to the server\./g, "无法连接到服务器。")
    .replace(/Error reading response stream:/g, "读取响应流出错：")
    .replace(/Reason:/g, "原因：")
    .replace(/Call log:/g, "调用日志：")
    .replace(/waiting for locator/g, "等待选择器")
    .replace(/waiting for fun/g, "等待函数");

  // 摘要行 `原因=` 的值会被内嵌的 ` | ` 切断，定点补最后一轮
  for (const [re, zh] of REASON_FIXES) out = out.replace(re, zh);
  return out;
}

/**
 * 把一条日志正文渲染成中文。
 *
 * 未命中任何规则时**原样返回** —— 宁可显示英文，也不要出现空串或半截文本，
 * 因此上游新增日志只会「保持英文」，不会让界面坏掉。
 */
export function translateLogMessage(message, localeId) {
  if (!message) return "";
  if (localeId !== "zh-CN") return message;

  // 已经是中文的行（机器人侧的中文摘要）只处理其中的英文标签/取值，避免二次处理
  if (/[\u4e00-\u9fa5]/.test(message))
    return localizeIdentifiers(localizeCounts(translateMixedValues(message)));

  const parts = splitSegments(String(message));
  let changed = false;

  // 首段可能是 key=value / key: value，也可能是普通句子：先按分段试，失败再按短语
  const head = renderSegment(parts[0]) ?? renderHead(parts[0]);
  if (head != null) {
    parts[0] = translateTrailingSentences(head);
    changed = true;
  }

  for (let i = 1; i < parts.length; i += 1) {
    const seg = renderSegment(parts[i]);
    if (seg != null && seg !== parts[i]) {
      parts[i] = seg;
      changed = true;
    }
  }

  // 配置覆盖行（`.workers.doPunchCards = [set]`）没有短语也没有字段，
  // 只有末尾的标记需要中文化，因此单独判断一次。
  const hasMarker = /\[set\]|\(forced\)/.test(message);
  if (!changed && !hasMarker) return localizeIdentifiers(message);

  // 配置覆盖那类标记顺手中文化（键名本身保持原样，见 docs/i18n.md 的术语约定）
  return localizeIdentifiers(
    localizeCounts(
      parts
        .join(" | ")
        .replace(/\[set\]/g, "[已设置]")
        .replace(/\(forced\)/g, "（强制）"),
    ),
  );
}

// ── 补充词条 ──────────────────────────────────────────────────────
// 上游新增字段/句式时集中加在这里，避免在长表里改行导致格式错乱。
Object.assign(FIELDS, {
  Desktop: "桌面端",
  resetAt: "重置时间",
  local: "本地时间",
  remainingMinutes: "剩余分钟",
  explore: "探索任务",
  completedSearches: "已完成搜索",
  maxSearches: "最大搜索次数",
  offerId2: "任务ID",
  rewardsMode: "运行模式",
  enabled: "已启用",
  modelDates: "模型日期",
  warnings: "警告",
  sections: "分区数",
  promotionSections: "推广分区",
  catalogItems: "目录条目",
  orders: "订单数",
  suggestions: "建议数",
  "Accept-Language": "接受语言",
});

Object.assign(VALUES, {
  "not offered": "未提供",
  "not offered on this account": "该账号未提供",
  "completed": "已完成",
  "skipped": "已跳过",
  "unavailable": "不可用",
  "pending": "待处理",
  "in progress": "进行中",
  "already complete": "已完成",
  null: "无",
  desktop: "桌面端",
  mobile: "移动端",
  "task-skipped": "任务已跳过",
  "visual-search": "图片搜索",
  completed: "已完成",
  unavailable: "不可用",
  skipped: "已跳过",
  none: "无",
  browser: "浏览器模式",
  api: "接口模式",
});

Object.assign(SEGMENTS, {
  "Dismissed: cookie consent banner (Accept)": "已关闭 Cookie 同意横幅（接受）",
  "points earned: 0": "获得积分：0",
  "These workers still obtain an app access token and use the Microsoft Rewards app-platform API.":
    "这些任务仍会获取应用访问令牌并调用微软奖励应用平台 API。",
  "true (cn.bing.com/)": "是（cn.bing.com）",
});

export default PHRASES;

// ── 高频补漏（按真实日志词频统计补充）────────────────────────────────
// 注意：PHRASES 是在模块初始化时编译成正则的，所以新增短语后必须重建 COMPILED。
PHRASES.push(
  ["Extracted action ids", "提取任务 ID"],
  ["Extracted offers", "提取优惠项"],
  ["Extracted quest ids", "提取任务 ID"],
  ["skip (disabled, quota unavailable)", "跳过（已禁用或配额不可用）"],
  ["skip (disabled, {n}/{n})", "跳过（已禁用，{n}/{n}）"],
);
COMPILED.length = 0;
for (const [pattern, zh] of PHRASES) COMPILED.push({ ...compile(pattern), zh });

Object.assign(FIELDS, {
  Desktop: "桌面端",
  named: "已命名",
  windowState: "窗口状态",
});

Object.assign(VALUES, {
  null: "无",
  desktop: "桌面端",
  mobile: "移动端",
  "task-skipped": "任务已跳过",
  "visual-search": "图片搜索",
  completed: "已完成",
  unavailable: "不可用",
});

Object.assign(FIELDS, {
  delayMs: "延迟毫秒",
  readyAt: "就绪时间",
});

Object.assign(VALUES, {
  "perk-unavailable": "加成不可用",
  unconfirmed: "未确认",
  "activation-control-missing": "缺少激活控件",
  "quota-unavailable": "配额不可用",
});

Object.assign(SEGMENTS, {
  "not applicable (skipped)": "不适用（已跳过）",
  "Activity only applies to desktop": "该任务仅适用于桌面端",
  completed: "已完成",
  failed: "失败",
  skipped: "已跳过",
});

Object.assign(FIELDS, {
  partner: "合作方",
  dayCompleted: "今日已完成",
  activities: "任务数",
  days: "天数",
});

Object.assign(VALUES, {
  "already-complete": "今日已完成",
});

Object.assign(SEGMENTS, {
  "already completed (skipped)": "今日已完成（跳过）",
  "Already completed": "今日已完成",
  "not applicable": "不适用",
});

Object.assign(FIELDS, {
  "Available sign-in methods": "可用登录方式",
  "Sign-in methods": "登录方式",
  "App-only API exceptions enabled in browser mode": "浏览器模式下仅走 API 的任务例外",
});

Object.assign(SEGMENTS, {
  "isFidoSupported set to false": "isFidoSupported 已设为 false",
});

Object.assign(VALUES, {
  login: "登录",
  rewards: "奖励",
  account: "账号",
  confirmed: "已确认",
  "claimable-bonus-unknown": "可领取奖励未知",
  "claim-balance-confirmed": "奖励余额已确认",
  "rewards-desktop-app": "奖励桌面应用",
  "android-browser": "安卓浏览器",
  "no-protection-days": "无保护天数",
  "mobile-not-applicable": "移动端不适用",
  "app-api-exceptions": "应用接口例外",
  "app-data-loaded": "应用数据已加载",
  "app-data": "应用数据",
  "visual-search": "图片搜索",
  true: "是",
  false: "否",
});

Object.assign(SEGMENTS, {
  "Submitting action": "提交操作",
});

Object.assign(FIELDS, {
  name: "名称",
  route: "路由",
  build: "构建版本",
});

// ── 实机日志（2026-11-03 第 4 批）补齐 ────────────────────────────
// 目标：除专业名词（SIGTERM / page.waitForURL / browserContext / config.json 等）外全部中文化。
[
  // 启动与配置
  ["No config.json found - generated from built-in defaults at {s}", "未找到 config.json，已按内置默认值生成于 {s}"],
  ["config.json updated via API (PATCH); applies on the next run.", "config.json 已通过 API 更新（PATCH），下次运行生效"],
  ["No saved browser session found; login may be required", "未找到已保存的浏览器会话，可能需要登录"],
  ["Starting account: {rest}", "开始处理账号：{rest}"],
  ["Desktop browser started | {rest}", "桌面浏览器已启动 | {rest}"],
  ["Mobile browser started | {rest}", "移动端浏览器已启动 | {rest}"],
  ["Waiting {n} seconds before starting the next account ({s})", "等待 {n} 秒后开始下一个账号（{s}）"],

  // 运行生命周期
  ["Run started (pid {n}).", "运行已启动（进程号 {n}）"],
  ["Stopping run (SIGTERM)…", "正在停止运行（SIGTERM）…"],
  ["SIGTERM received; closing sessions and flushing output", "收到 SIGTERM，正在关闭会话并刷新输出"],
  ["Run cancelled (code {n}).", "运行已取消（代码 {n}）"],
  ["Run partial (code {n}).", "运行部分完成（代码 {n}）"],
  ["Run completed (code {n}).", "运行完成（代码 {n}）"],
  ["An error occurred: Run cancelled", "发生错误：运行已取消"],
  ["Fatal error: Run cancelled", "严重错误：运行已取消"],
  ["Failed to save session: {rest}", "保存会话失败：{rest}"],
  ["Completed all accounts", "全部账号已处理完毕"],

  // 登录
  ["Unknown state at {rest}, waiting", "在 {rest} 遇到未知状态，等待中"],

  // 搜索
  ["Starting Bing searches", "开始 Bing 搜索"],
  ["Search points remaining", "剩余搜索积分"],
  ["Searching", "正在搜索"],
  ["Search attempt {n}/{n} failed; reloading Bing before retry", "第 {n}/{n} 次搜索失败，重试前重新加载 Bing"],
  ["Search attempt {n}/{n} failed", "第 {n}/{n} 次搜索失败"],
  ["Bing search failed after {n} attempt(s)", "Bing 搜索重试 {n} 次后仍失败"],
  ["Search session error", "搜索会话出错"],
  ["Desktop search failed", "桌面端搜索失败"],
  ["Desktop search quota", "桌面端搜索配额"],
  ["Mobile search quota", "移动端搜索配额"],
  ["quota unavailable", "配额不可用"],

  // 阅读赚积分
  ["Browser Read to Earn unavailable; trying the app API instead", "浏览器端「阅读赚积分」不可用，改用应用 API"],
  ["Using Read to Earn API fallback", "改用「阅读赚积分」API 兜底"],
  ["Starting Read to Earn", "开始「阅读赚积分」"],
  ["Read to Earn points earned", "「阅读赚积分」获得积分"],
  ["Waiting before next read report", "下次阅读上报前等待"],
  ["Read to Earn", "阅读赚积分"],

  // 打卡 / 促销 / 奖励
  ["Punchcard child", "打卡子任务"],
  ["step incomplete", "子步骤未完成"],
  ["Started solving \"More Promotions\" items", "开始处理「更多促销」条目"],
  ["No eligible pending \"More Promotions\" items in the current data", "当前数据中没有符合条件的待处理「更多促销」项目"],
  ["More promotions: {rest}", "更多促销：{rest}"],
  ["unsupported promotion type", "不支持的促销类型"],
  ["Microsoft bot-score warning detected", "检测到微软机器人评分警告"],
  ["No further available steps", "没有更多可用步骤"],
  ["remaining steps will be checked on the next run", "剩余步骤将在下次运行时检查"],
  ["Mobile opened for: {rest}", "已为 {rest} 打开移动端"],
  ["points earned: {n}", "获得积分：{n}"],
  ["points earned: {s}", "获得积分：{s}"],
  ["page.waitForURL: Timeout {n}ms exceeded.", "page.waitForURL：超时 {n}ms"],
  ["locator.waitFor: Timeout {n}ms exceeded.", "locator.waitFor：超时 {n}ms"],
].forEach(([pattern, zh]) => PHRASES.push([pattern, zh]));
COMPILED.length = 0;
for (const [pattern, zh] of PHRASES) COMPILED.push({ ...compile(pattern), zh });

// 组合式原因（`reason="A: b; C: d"`）按 `片段名: 片段` 拼装，两个词典都要能查到
Object.assign(SEGMENTS, {
  "Punchcard child": "打卡子任务",
  "step incomplete": "子步骤未完成",
  "Mobile search quota": "移动端搜索配额",
  "Desktop search quota": "桌面端搜索配额",
  "quota unavailable": "配额不可用",
  "Not offered in the latest account data; the service did not provide an eligibility reason":
    "该账号最新数据中未提供此活动（服务端未给出原因）",
  "claimable bonus unknown": "可领取奖励未知",
  "Microsoft bot-score warning detected": "检测到微软机器人评分警告",
  "unsupported promotion type": "不支持的促销类型",
  "Streak protection": "连续保护",
  "could not be enabled or verified": "无法启用或确认",
  "Bonus point claim": "奖励积分领取",
  "Claimable bonus points could not be verified; skipping claim request":
    "可领取奖励积分无法确认，跳过领取请求",
  "Search": "搜索",
  "failed": "失败",
  "completion not confirmed": "完成状态未确认",
  "Mobile opened for": "已为…打开移动端",
});

Object.assign(FIELDS, {
  "More promotions": "更多促销",
  search: "第几次搜索",
  query: "查询词",
  language: "语言",
  source: "词源",
  progressCheckEvery: "进度检查间隔",
  browserReads: "浏览器阅读数",
  browserReason: "浏览器原因",
  transport: "通道",
  currentBalance: "当前余额",
  previousBalance: "运行前余额",
  pointsGained: "获得积分",
  runtimeMinutes: "耗时分钟",
  durationSeconds: "用时秒",
  accountsProcessed: "已处理账号数",
  lockedOrDisabled: "已锁定或禁用",
  remainingSteps: "剩余步骤",
  waitMs: "等待毫秒",
  edge: "Edge 端",
  desktop: "桌面端",
  mobile: "移动端",
  read: "阅读次数",
  report: "上报次数",
  browserSession: "浏览器会话",
});

Object.assign(VALUES, {
  unknown: "未知",
  api: "接口模式",
  browser: "浏览器模式",
  partial: "部分完成",
  complete: "完成",
  cancelled: "已取消",
  skipped: "已跳过",
  unavailable: "不可用",
});

Object.assign(FIELDS, {
  remaining: "剩余",
  Call: "调用日志",
});

Object.assign(SEGMENTS, {
  "Failed to find browser context": "找不到对应的浏览器上下文",
  "Call log": "调用日志",
  "waiting for locator": "正在等待选择器",
});

// Playwright 关闭会话时的报错尾巴（id 为十六进制串）
PHRASES.unshift(
  ["Failed to find browser context for id {s}", "找不到 id {s} 对应的浏览器上下文"],
  ["Failed to save session: Error: browserContext.cookies: Protocol error (Storage.getCookies): Failed to find browser context for id {s}",
    "保存会话失败：错误：browserContext.cookies: 协议错误（Storage.getCookies）：找不到 id {s} 对应的浏览器上下文"],
);
COMPILED.length = 0;
for (const [pattern, zh] of PHRASES) COMPILED.push({ ...compile(pattern), zh });


// ── 实机日志（2026-11-04 第 5 批）补齐 ────────────────────────────
PHRASES.unshift(
  // 运行生命周期 / 入口
  ["Starting script...", "开始执行脚本…"],
  ["Script completed successfully.", "脚本执行完成"],
  ["Script finished", "脚本执行结束"],
  ["Current process PID: {n}", "当前进程 PID：{n}"],
  ["Lock acquired successfully (PID: {n})", "成功获取锁（PID {n}）"],
  ["Lock released (PID: {n})", "锁已释放（PID {n}）"],
  ["Sleeping for {n} minutes ({n} seconds)", "休眠 {n} 分钟（{n} 秒）"],
  ["Applied override schedule: {rest}", "已应用调度覆盖：{rest}"],

  // 任务轮次
  ["Starting flyout task pass", "开始浮出面板任务轮次"],
  ["Starting /earn task pass for remaining tasks", "开始 /earn 任务轮次（处理剩余任务）"],
  ["Completed flyout and earn task passes", "浮出面板与 /earn 任务轮次已完成"],
  ["Started solving \"Daily Set\" items", "开始处理「每日任务」条目"],
  ["Daily set: {rest}", "每日任务：{rest}"],

  // 网络错误
  ["Request failed with status code {n}", "请求失败，状态码 {n}"],
  ["Request timeout ({n} ms) exceeded.", "请求超时（{n} 毫秒）"],
  ["Request deadline exceeded", "请求超过截止时间"],
  ["Failed to connect to the server.", "无法连接到服务器"],
  ["Error reading response stream: {rest}", "读取响应流出错：{rest}"],
  ["The internal HTTP library has thrown an error: {rest}", "内部 HTTP 库抛出错误：{rest}"],
  ["Page load failed", "页面加载失败"],
);
COMPILED.length = 0;
for (const [pattern, zh] of PHRASES) COMPILED.push({ ...compile(pattern), zh });

Object.assign(SEGMENTS, {
  "Completed flyout and earn task passes": "浮出面板与 /earn 任务轮次已完成",
  flyout: "浮出面板",
  "Daily set": "每日任务",
  "Request deadline exceeded": "请求超过截止时间",
});

Object.assign(FIELDS, {
  title: "标题",
  reloading: "重新加载",
  retryInMs: "重试等待（毫秒）",
  "Daily set": "每日任务",
});

Object.assign(VALUES, {
  "app-api-exceptions": "应用接口异常",
  "daily-set": "每日任务",
});

Object.assign(SEGMENTS, {
  "app-api-exceptions": "应用接口异常",
});

// ── 补：用户实际遇到的报错 + 上游 v2.2.0 新增消息 ─────────────────
// 这一批此前完全没有译文（实际日志里原样冒英文），逐条补齐。
[
  // 登录 / 账号流程
  ["Fatal error: {rest}", "致命错误：{rest}"],
  ["Login timeout: exceeded maximum iterations", "登录超时：超过最大重试次数"],
  ["Account flow failed for {s}: {rest}", "账号流程失败（{s}）：{rest}"],
  ["Account flow failed for {s}", "账号流程失败（{s}）"],
  ["Account flow failed", "账号流程失败"],
  ["exceeded maximum iterations", "超过最大重试次数"],

  // 运行中断 / 崩溃
  ["Run interrupted (code {s} / signal {s}).", "运行被中断（退出码 {s} / 信号 {s}）"],
  ["Run interrupted (code {s} / signal {s})", "运行被中断（退出码 {s} / 信号 {s}）"],
  ["Run interrupted", "运行被中断"],
  ["chromewebdata error detected, attempting recovery", "检测到 chromewebdata 页面错误，正在尝试恢复"],

  // 配置文件写入失败（Docker 共享目录故障时的典型报错）
  ["EINVAL: invalid argument, lstat '{s}'", "EINVAL：参数无效，lstat '{s}'"],
  ["EINVAL: invalid argument, open '{s}'", "EINVAL：参数无效，打开 '{s}'"],
  ["EINVAL: invalid argument", "EINVAL：参数无效"],
  ["No streak protection days remain", "没有剩余的连续保护天数"],

  // 图片搜索 / 视觉搜索
  ["No rendered visual-search activation control matched", "未找到可用的图片搜索激活控件"],
  ["Visual Search", "图片搜索"],
  [
    "Offer activation could not be started because its rendered control was not found",
    "未找到渲染控件，无法开始任务激活",
  ],

  // 上游 v2.2.0：连接 / 多服务器 / 数据迁移相关消息
  ["Control API restarted - resetting the log cursor.", "控制接口已重启，正在重置日志游标"],
  ["Closed a run stuck 'running' - the backend restarted mid-run.", "已关闭卡在「运行中」的任务：后端在运行中途重启"],
  ["Control API requires a token. Update the connection token.", "控制接口需要令牌，请更新连接令牌"],
  ["Control API authentication was rejected. Check the connection token.", "控制接口鉴权被拒绝，请检查连接令牌"],
  ["Control API authentication was rejected.", "控制接口鉴权被拒绝"],
  ["Control API is unreachable or timed out.", "控制接口不可达或已超时"],
  ["Control API event stream timed out", "控制接口事件流超时"],
  ["Control API unreachable", "无法连接控制接口"],
  ["Connected and authenticated.", "已连接并通过鉴权"],
  ["Could not start connection.", "无法建立连接"],
  ["Connection not found.", "未找到该连接"],
  ["A valid server ID is required.", "需要有效的服务器 ID"],
  ["Cannot migrate historical data without a server identity.", "缺少服务器标识，无法迁移历史数据"],
  [
    "Could not create the pre-migration database backup; migration was not started.",
    "无法创建迁移前的数据库备份，迁移未开始",
  ],
  ["Database integrity check failed.", "数据库完整性检查失败"],
  [
    "Could not export the single-server database. Check the data directory and database.",
    "无法导出单服务器数据库，请检查数据目录与数据库",
  ],
  ["Could not sanitize an upstream event.", "无法清理上游事件数据"],
  [
    "Diagnostic screenshot contains a credential and cannot be displayed.",
    "诊断截图包含凭据，无法显示",
  ],
].forEach(([pattern, zh]) => PHRASES.push([pattern, zh]));

Object.assign(SEGMENTS, {
  "exceeded maximum iterations": "超过最大重试次数",
  "Login timeout: exceeded maximum iterations": "登录超时：超过最大重试次数",
  "No streak protection days remain": "没有剩余的连续保护天数",
  "rendered control was not found": "未找到渲染控件",
});

// PID 统一叫「进程号」，与其它日志一致
PHRASES.forEach((pair) => {
  if (typeof pair[1] === "string" && pair[1].includes("PID")) pair[1] = pair[1].replace(/PID：/g, "进程号：").replace(/PID \{n\}/g, "进程 {n}");
});
// 机器人源码抽取的日志短语（botPhrases.js）
LOG_PHRASES.forEach(([pattern, zh]) => PHRASES.push([pattern, zh]));

COMPILED.length = 0;
for (const [pattern, zh] of PHRASES) COMPILED.push({ ...compile(pattern), zh });

// 状态词与固定原因短语：来自 glossary.js，但只补缺 —— 日志侧已有的译法优先，
// 避免同一句在"日志"与"失败原因"里出现两种译法。
for (const [en, zh] of Object.entries(SHARED_VOCAB)) {
  if (SEGMENTS[en] == null) SEGMENTS[en] = zh;
}

// ── ch.10：`|` 分段与字段名补齐（实测日志里这些片段仍是英文） ──────────
Object.assign(FIELDS, {
  reported: "已上报",
  read: "阅读次数",
  hops: "跳转",
  offers: "任务数",
  waitMs: "等待毫秒",
  attempts: "尝试次数",
  fallbackMinutes: "默认间隔（分钟）",
  candidatesRemaining: "剩余候选",
  skippedSeen: "已见跳过",
  received: "收到",
  queued: "入队",
  topic: "主题",
  main: "主进程",
  bcid: "图片搜索编号",
  seed: "种子",
  origin: "来源",
  input: "输入",
});

Object.assign(SEGMENTS, {
  // 连续天数名称（日志里以 `<名称> completed today` 形式出现）
  "Edge Browsing Streak": "Edge 浏览连续天数",
  "Visual Search Streak": "图片搜索连续天数",
  "Browsing Streak on Edge": "Edge 浏览连续天数",
  // 登录方式 / 账号平台
  Email: "邮箱",
  Password: "密码",
  Mobile: "移动端",
  Desktop: "桌面端",
  "trying another article": "改用另一篇文章重试",
  "trying the app API": "改用应用接口重试",
  "no confirmed progress": "未确认进度",
});

// ch.10：活动汇总行的计数字段
Object.assign(FIELDS, {
  confirmed: "已确认",
  unconfirmed: "未确认",
  skipped: "已跳过",
  failed: "失败",
  round: "轮次",
});

// ch.10：搜索重试尾句与任务来源名称
PHRASES.push(
  ["retrying in {n}ms", "将在 {n} 毫秒后重试"],
  ["ignored: {rest}", "已忽略：{rest}"],
);
Object.assign(SEGMENTS, {
  "Daily Set": "每日任务",
  "More Promotions": "更多推广任务",
  "App Promotions": "应用推广任务",
  "Read to Earn": "阅读赚积分",
  password: "密码",
  email: "邮箱",
});
COMPILED.length = 0;
for (const [pattern, zh] of PHRASES) COMPILED.push({ ...compile(pattern), zh });

// ch.10：活动类型与响应字段（截图里 `acknowledged=是`、`url=` 仍露英文）
Object.assign(FIELDS, {
  acknowledged: "已确认",
  url: "地址",
  type: "类型",
});
Object.assign(VALUES, {
  UrlReward: "链接奖励",
  SearchOnBing: "Bing 搜索",
  DailyCheckIn: "每日签到",
  ReadToEarn: "阅读赚积分",
  edgeBrowsing: "Edge 浏览",
  visualSearch: "图片搜索",
});
Object.assign(VALUES, {
  urlreward: "链接奖励",
  searchonbing: "Bing 搜索",
  dailycheckin: "每日签到",
  readtoearn: "阅读赚积分",
  punchcard: "打卡任务",
  apppromotion: "应用推广",
});

// ══════════════════════════════════════════════════════════════════
// ch.12 补译（2026-12-18 真实日志跑出来的剩余英文）
//   1) 字段 / 取值 / 片段 / 句式补全
//   2) 任务 ID（offerId）→ 中文任务名
//   3) 活动 / worker 机器名（doClaimBonusPoints 等）→ 中文
// ══════════════════════════════════════════════════════════════════

Object.assign(FIELDS, {
  source: "来源", // 修正前面被后写词条覆盖成「词源」的字段名
  bing: "Bing 搜索",
  surface: "界面",
  nextSurface: "下一界面",
  matchedBy: "匹配方式",
  renderedOfferIds: "已渲染任务ID",
  roots: "根选择器",
  timeoutMs: "超时毫秒",
  selector: "选择器",
  containers: "容器数",
  remainingMs: "剩余毫秒",
  step: "步骤",
  scrollTop: "滚动位置",
  distance: "距离",
  children: "子项数",
  scroll: "滚动方式",
  pointProgress: "积分进度",
  reportedCredits: "已上报积分",
  balanceDelta: "余额变化",
  check: "检查",
  expiredCookiesRemoved: "已清理过期Cookie",
  complete: "已完成",
});

Object.assign(VALUES, {
  true: "是",
  false: "否",
  "true (forced)": "是（强制）",
  unconfirmed: "未确认",
  interrupted: "已中断",
  "offer ID": "任务 ID",
  "destination URL": "目标链接",
  direct: "直接",
  flyout: "浮出面板",
  earn: "任务页",
  bingapp: "Bing 应用",
  "rewards-api": "奖励接口",
  "node-http": "Node 内置 HTTP",
  "page-model": "页面模型",
  "unknown->unknown": "未知→未知",
  "offer-not-confirmed": "任务未确认",
  "offer not confirmed": "任务未确认",
  "no-claimable-bonus": "没有可领取的奖励",
  "perk-unavailable": "特权不可用",
  "offer-not-present": "任务未提供",
  "app-data-loaded": "应用数据已加载",
  "already-complete": "已完成",
  "quota-available": "配额可用",
  "no-protection-days": "无可用保护天数",
  "n/a": "无",
  UrlReward: "链接奖励",
  SearchOnBing: "Bing 搜索",
  DailyCheckIn: "每日签到",
  ReadToEarn: "阅读赚积分",
});

Object.assign(SEGMENTS, {
  "no claimable bonus": "没有可领取的奖励",
});

PHRASES.push(
  ["Matched rendered card", "匹配到已渲染卡片"],
  ["GhostCursor click sent", "GhostCursor 已发送点击"],
  ["Quest snapshot", "打卡任务快照"],
  ["Locating rendered card", "定位已渲染卡片"],
  ["Jumping directly to matched card", "直接跳转到匹配卡片"],
  ["Checking rendered surface", "检查已渲染界面"],
  ["Rendered surface has no usable card", "已渲染界面没有可用卡片"],
  ["Using rendered earn fallback", "使用已渲染任务页回退"],
  ["Clicking rendered Rewards card", "点击已渲染奖励卡片"],
  ["Offer verification", "任务验证"],
  ["Browser card verified", "浏览器卡片已验证"],
  ["Card scroll containers ready", "卡片滚动容器就绪"],
  ["Jumping to check lazy cards", "跳转检查懒加载卡片"],
  [
    "Card not matched in the DOM; checking lazy content with instant scroll jumps",
    "DOM 中未找到卡片，改用即时滚动检查懒加载内容",
  ],
  ["Nothing to claim", "没有可领取的积分"],
  ["skip (quota unavailable)", "跳过（配额不可用）"],
  ["skip (complete, {n}/{n})", "跳过（已完成，{n}/{n}）"],
  ["Run completed with incomplete activities.", "运行完成，但存在未完成的任务。"],
);

// 新增 PHRASES 之后必须重建编译缓存
COMPILED.length = 0;
for (const [pattern, zh] of PHRASES) COMPILED.push({ ...compile(pattern), zh });

// 任务 ID（offerId）→ 中文任务名：offerId=、Parsed offer ids 列表等所有位置
const OFFER_NAMES = {
  WW_pcparent_RewardsApp_weekly_Exclusive_Decw3_2026_punchcard:
    "奖励应用每周专属打卡（2026年12月第3周）",
  ENWW_pcparent_FY27_BingMonthlyPC_Dec_punchcard: "Bing 电脑端月度打卡（FY27·12月）",
  ZHstar_Rewards_DailyGlobalOffer_Evergreen_Monday: "每日全球任务·周一（常驻）",
  ZHstar_Rewards_DailyGlobalOffer_Evergreen_Thursday: "每日全球任务·周四（常驻）",
  ZHstar_Rewards_DailyGlobalOffer_Evergreen_Tuesday: "每日全球任务·周二（常驻）",
  WW_Bing_Campaign_v5_Sweeps_AnnounceIW_banner: "Bing 抽奖活动 v5 公告横幅",
  WW_Bing_Campaign_v5_Sweeps_InstantWin_banner: "Bing 抽奖活动 v5 即时开奖横幅",
  WW_Rewards_DRW_Hero_Banner_202610: "奖励主页主横幅（2026-10）",
  WW_Rewards_Campaign_RAF_Engagement_20250926_2: "推荐好友互动活动（2025-09-26）之二",
  eligibility_edgeBarChrome_100points_202507: "Edge 边栏 100 积分（2025-07）",
  Gamification_DailySet_ZHCN_20261218_Child1: "每日任务（2026-12-18）第 1 项",
  Gamification_DailySet_ZHCN_20261218_Child2: "每日任务（2026-12-18）第 2 项",
  Gamification_DailySet_ZHCN_20261218_Child3: "每日任务（2026-12-18）第 3 项",
  Gamification_Sapphire_DailyCheckIn: "每日签到（蓝宝石）",
  ENUS_readarticle3_30points: "阅读文章 3 篇（30 积分）",
};

// 活动 / worker 机器名 → 中文
const ACTIVITY_NAMES = {
  doClaimBonusPoints: "领取奖励积分",
  doEnsureStreakProtection: "确保连续保护",
  doActivateSearchPerk: "激活搜索特权",
  doDailyCheckIn: "每日签到",
  doDailySet: "每日任务",
  doMorePromotions: "更多推广任务",
  doPunchCards: "打卡任务",
  doAppPromotions: "应用推广任务",
  doDesktopSearch: "桌面搜索",
  doMobileSearch: "移动搜索",
  doBonusSearches: "额外搜索",
  doReadToEarn: "阅读赚积分",
  "more-promotions": "更多推广任务",
  "mobile-search-quota": "移动端搜索配额",
  "desktop-search-quota": "桌面端搜索配额",
  "daily-check-in": "每日签到",
  "read-to-earn": "阅读赚积分",
  "app-data": "应用数据",
};

// 句式修正（在标识符替换之前执行，保证整句命中）
const CH12_FIXES = [
  [
    /doClaimBonusPoints always claims through the API in both modes\./g,
    "领取奖励积分在两种模式下始终通过 API 领取。",
  ],
  [/doDailyCheckIn, doAppPromotions\./g, "每日签到、应用推广任务。"],
  [/More promotions \(([^)]*)\): offer not confirmed/g, "更多推广任务（$1）：任务未确认"],
  [/Ntfy delivery failed \(HTTP (\d+)\)\./g, "Ntfy 通知发送失败（HTTP $1）。"],
  [/Run started\. Waiting for completion…/g, "运行已开始，等待完成…"],
  [
    /Live state: memory-only; completed summaries: config\/run-history\.json/g,
    "实时状态：仅内存；已完成摘要：config/run-history.json",
  ],
  [/\bconfig writes: on\b/g, "配置写入：开启"],
  [/\bschedule writes: on\b/g, "调度写入：开启"],
  [/\bsession deletion: account-scoped\b/g, "会话清理：按账号隔离"],
  [/Auth: shared token required \(API_TOKEN\)/g, "鉴权：需要共享令牌（API_TOKEN）"],
  [/CORS origin: \*/g, "CORS 来源：*"],
  [
    /microsoft-rewards-script control API listening on (http:\/\/\S+)(?: \(headless - no UI\))?/g,
    "微软奖励脚本控制接口监听于 $1（无界面模式）",
  ],
  [/\bLaunch command: /g, "启动命令："],
  [
    /Control API requested stop; closing sessions and flushing output/g,
    "控制接口请求停止；正在关闭会话并刷新输出",
  ],
  [/dailyset:(\d+\/\d+)/g, "每日任务：$1"],
  [/bingapp:(\d+\/\d+)/g, "Bing 应用：$1"],
  [/领取奖励积分 在两种模式下/g, "领取奖励积分在两种模式下"],
  [/每日签到、应用推广任务。 这些任务/g, "每日签到、应用推广任务。这些任务"],
  [/(\.\w[\w.]* = )true\b/g, "$1是"],
  [/(\.\w[\w.]* = )false\b/g, "$1否"],
];

// [RUN-PLAN] 调试 JSON 里的说明文字（仅 5 句，整句替换）
const RUN_PLAN_TEXT = [
  [
    "Signs in first. Retains its browser for rendered Rewards tasks; closes when browser work finishes",
    "先登录；为已渲染奖励任务保留浏览器，浏览器工作完成后关闭",
  ],
  [
    "Opens after desktop work and browser cleanup when needed. Retains its browser for rendered Rewards tasks; closes when browser work finishes",
    "在桌面端任务完成并按需清理浏览器后打开；为已渲染奖励任务保留浏览器，浏览器工作完成后关闭",
  ],
  ["Unavailable until authenticated Rewards data is read", "读取到已认证的奖励数据前不可用"],
  ["Next run; restart the API for its environment settings", "下次运行时生效；环境设置需重启接口"],
  ["rendered Rewards tasks", "已渲染奖励任务"],
];

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// 已翻译中文句子里偶尔仍以英文出现的取值/数据源名
const LITERAL_NAMES = {
  "rewards-api": "奖励接口",
  "node-http": "Node 内置 HTTP",
  "page-model": "页面模型",
};
// 长的先替换，避免短名吃掉长名
const IDENT_REPLACERS = Object.entries({ ...OFFER_NAMES, ...ACTIVITY_NAMES, ...LITERAL_NAMES })
  .sort((a, b) => b[0].length - a[0].length)
  .map(([id, zh]) => ({
    // 前面不能紧挨字母/数字/下划线/连字符/点：`.workers.doPunchCards` 这类配置键名保持原样
    re: new RegExp(`(?<![A-Za-z0-9_.-])${escapeRe(id)}(?![A-Za-z0-9_-])`, "g"),
    zh,
  }));

/**
 * 渲染后的最后一步：把任务 ID / 活动名换成中文，并处理 `(skip)` 等尾巴。
 * 未收录的 ID / 机器名保持原样（上游新增任务时不会乱翻）。
 */
function localizeIdentifiers(text) {
  if (!text) return text;
  let out = String(text);
  for (const [re, zh] of CH12_FIXES) out = out.replace(re, zh);
  for (const [en, zh] of RUN_PLAN_TEXT) out = out.split(en).join(zh);
  for (const { re, zh } of IDENT_REPLACERS) out = out.replace(re, zh);
  // 「UrlReward」这类引号里的枚举值走 VALUES
  out = out.replace(/「([A-Za-z][\w-]*)」/g, (m, w) => VALUES[w] ?? m);
  out = out.replace(/\(skip\)/g, "（跳过）");
  return out;
}
