/**
 * 运行/退出相关的错误文案 → 中文。
 *
 * 这类文本是机器人进程抛出的运行时消息（进程退出原因、账号失败原因），
 * 不是界面文案，所以不走 `locales/` 的键值体系，而是像 `logMessages.js`
 * 那样做「显示层翻译」：源文本保持不变（导出、搜索、对照日志都还可用），
 * 只在渲染时替换。
 *
 * 覆盖来源分两层：
 *   1. `botPhrases.js` —— 从机器人源码抽取的 129 条错误串（含占位符模板）
 *   2. 本文件内置的少量运行期消息（进程/连接/诊断）
 * 未命中的一律原样返回。
 */
import { getLocale, hasKey, t } from "./index.js";
import { translateLogMessage } from "./logMessages.js";
import { BOT_ERRORS } from "./botPhrases.js";

const PLACEHOLDER = /\{(rest|n|s)\}/;
const escapeRe = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** 机器人错误串里的占位符 → 依次填充捕获组。 */
const fillOrdered = (template, groups) => {
  let i = 0;
  return template.replace(/\{(rest|n|s)\}/g, () => (groups[i++] == null ? "" : groups[i - 1]));
};

/** 带占位符的机器人错误串编译成正则规则。 */
const BOT_RULES = Object.entries(BOT_ERRORS)
  .filter(([en]) => PLACEHOLDER.test(en))
  .map(([en, zh]) => {
    const source = en
      .split(/(\{(?:rest|n|s)\})/)
      .map((part) =>
        part === "{rest}" ? "(.*)" : part === "{n}" ? "([0-9.]+)" : part === "{s}" ? "(\\S+)" : escapeRe(part),
      )
      .join("");
    return { re: new RegExp(`^${source}$`, "i"), template: zh };
  });

/** 无占位符的机器人错误串直接精确匹配。 */
const BOT_EXACT = Object.fromEntries(Object.entries(BOT_ERRORS).filter(([en]) => !PLACEHOLDER.test(en)));

/** 内置的完整匹配（EN → ZH）。 */
const EXACT = {
  // 登录
  "Login timeout: exceeded maximum iterations": "登录超时：超过最大重试次数",
  "Unknown login page": "未知的登录页面",
  "Could not verify the signed-in Bing session": "无法验证已登录的 Bing 会话",
  "Could not send another passwordless authentication request": "无法再次发送免密码登录请求",
  "Email verification failed": "邮箱验证失败",
  "Email input field not found": "未找到邮箱输入框",
  "Email input field not found after maximum attempts": "多次尝试后仍未找到邮箱输入框",
  "Email verification input not found": "未找到邮箱验证码输入框",
  "Code input field not found": "未找到验证码输入框",
  "Email-code authentication requires interactive stdin; unavailable in background mode":
    "邮箱验证码登录需要交互式输入，后台模式不可用",
  "State check iteration limit reached": "登录状态检查次数已达上限",
  "Sign-in was cancelled": "登录已取消",

  // 运行 / 进程
  "Worker exited before reporting account results": "子进程在返回账号结果前退出",
  "Microsoft bot-score warning detected": "检测到微软机器人评分警告",
  "Run cancelled": "运行已取消",
  "Run cancelled before final account verification": "运行在最终账号验证前被取消",

  // 浏览器 / 页面
  "Bing request left the authenticated Bing session": "Bing 请求离开了已登录的会话",
  "Bing search page crashed": "Bing 搜索页面崩溃",
  "Browser mode requires an open browser page": "浏览器模式需要一个已打开的页面",
  "Browser page unavailable for /earn tasks": "执行 /earn 任务时浏览器页面不可用",
  "Browser page unavailable for task passes": "执行任务轮次时浏览器页面不可用",
  "Browser task runner unavailable": "浏览器任务执行器不可用",
  "Browser timezone has not been captured": "尚未获取浏览器时区",
  "Chromium process is unavailable": "Chromium 进程不可用",
  "Chromium did not return a valid timezone and UTC offset": "Chromium 未返回有效的时区与 UTC 偏移",
  "Could not open MSN feed": "无法打开 MSN 信息流",
  "Invalid Bing Visual Search result URL": "Bing 图片搜索结果地址无效",
  "Ghostclick page closed before the click": "点击前页面已关闭",
  "Initialize the browser engine before sending app requests": "发送应用请求前需先初始化浏览器引擎",
  "Launch Chromium before preparing its browser identity": "准备浏览器身份前需先启动 Chromium",

  // 控制接口 / 配置
  "Cannot enable the schedule without a cron expression.": "没有 cron 表达式时无法启用定时任务。",
  "Cannot start: a restart is in progress.": "无法启动：正在重启。",
  "Cannot start: the control API is shutting down.": "无法启动：控制接口正在关闭。",
  "Cannot stop: no run is in progress.": "无法停止：当前没有运行中的任务。",
  "Cannot stop: the requested run is no longer active.": "无法停止：该次运行已结束。",
  "A restart is already in progress.": "正在重启中。",
  "Config must be a JSON object": "配置必须是 JSON 对象",
  "Config could not be normalized to the documented defaults": "配置无法按文档默认值规范化",
  "Body must be a JSON object.": "请求体必须是 JSON 对象。",
  "Invalid JSON body.": "请求体不是合法 JSON。",
  "Invalid query topic ID": "查询主题 ID 无效",
  "Expected a Bing request URL": "需要一个 Bing 请求地址",
  "Expected a list of nonempty query strings": "需要非空查询字符串列表",
  "Expected a query entry object": "需要查询条目对象",
  "Expected an array of run summaries": "需要运行摘要数组",
};

// 机器人源码里的错误串优先级更高（同键覆盖内置项）
Object.assign(EXACT, BOT_EXACT);

const fill = (template, params) =>
  template.replace(/\{(\w+)\}/g, (_, key) => (params[key] == null ? "" : String(params[key])));

/** 带参数的模板（正则 → 中文模板）。 */
const RULES = [
  { re: /^Login failed or aborted at state: (.+)$/i, template: "在状态 {state} 登录失败或中止" },
  { re: /^Browser launch failed: (.+)$/i, template: "浏览器启动失败：{message}" },
  { re: /^Unknown login page \((.+)\)$/i, template: "未知的登录页面（{state}）" },
  { re: /^Account flow failed for (.+?): (.+)$/i, template: "账号流程失败（{email}）：{message}" },
  {
    re: /^page\.goto: net::(ERR_[A-Z0-9_]+) at (.+)$/i,
    template: "页面打开失败：网络错误（{code}）：{url}",
  },
];

const slug = (text) =>
  String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(" ")
    .map((w, i) => (i ? w.charAt(0).toUpperCase() + w.slice(1) : w))
    .join("");

/** 活动名（"Read to Earn" → 阅读赚取），没有对应键就原样保留。 */
const localizeName = (name) => {
  const key = "activity.name." + slug(name);
  return hasKey(key) ? t(key) : name;
};

/** 片段级规则（用 ; 分隔的复合原因里的一段）。 */
const SEGMENT_RULES = [
  {
    re: /^No points were earned for the last read after (\d+) verification checks$/i,
    template: "最近一次阅读在 {n} 次校验后仍未获得积分",
  },
  { re: /^skipping further reads$/i, template: "跳过后续阅读" },
  { re: /^claimable bonus unknown$/i, template: "可领取奖励未知" },
  { re: /^completion not confirmed$/i, template: "完成状态未确认" },
  { re: /^not offered on this account$/i, template: "该账号未提供此活动" },
  { re: /^already complete$/i, template: "已完成" },
  { re: /^app data unavailable$/i, template: "应用数据不可用" },
  { re: /^step incomplete$/i, template: "步骤未完成" },
  { re: /^points unverified$/i, template: "积分未确认" },
  { re: /^offer not confirmed$/i, template: "完成状态未确认" },
  { re: /^quota unavailable$/i, template: "配额不可用" },
  { re: /^no points earned$/i, template: "未获得积分" },
];

/** 翻译一个片段（不含分号）。 */
function translateSegment(segment, localeId) {
  const text = segment.trim();
  if (!text) return text;
  if (EXACT[text]) return EXACT[text];
  for (const rule of RULES) {
    const hit = rule.re.exec(text);
    if (hit)
      return fill(rule.template, {
        state: hit[1],
        message: hit[2],
        email: hit[1],
        code: hit[1],
        url: hit[2],
      });
  }
  for (const rule of BOT_RULES) {
    const hit = rule.re.exec(text);
    if (hit) return fillOrdered(rule.template, hit.slice(1));
  }
  for (const rule of SEGMENT_RULES) {
    const hit = rule.re.exec(text);
    if (hit) return fill(rule.template, { n: hit[1] });
  }
  // "Read to Earn: xxx" 这种 "名称: 原因" 结构，两侧分别再试一次
  const split = /^(.+?):\s*(.+)$/.exec(text);
  if (split) {
    const headRaw = split[1].trim();
    const tailRaw = split[2].trim();
    const head = localizeName(headRaw);
    const tail = translateSegment(tailRaw, localeId);
    if (head !== headRaw && tail.includes(head)) return tail; // 去掉重复表述
    if (head !== headRaw || tail !== tailRaw) return `${head}：${tail}`;
  }
  const viaLog = translateLogMessage(text, localeId);
  return viaLog === text ? text : viaLog;
}

/**
 * 翻译一条运行/退出错误。多行时只处理首行（其余通常是堆栈或补充信息）。
 */
export function localizeRuntimeError(text, localeId) {
  const raw = text == null ? "" : String(text);
  if (!raw.trim()) return raw;
  if ((localeId || getLocale()) !== "zh-CN") return raw;

  const lines = raw.split("\n");
  const first = lines[0].trim();
  if (!first) return raw;

  let translated = EXACT[first] || null;
  if (!translated) {
    for (const rule of BOT_RULES) {
      const hit = rule.re.exec(first);
      if (hit) {
        translated = fillOrdered(rule.template, hit.slice(1));
        break;
      }
    }
  }
  if (!translated) {
    for (const rule of RULES) {
      const hit = rule.re.exec(first);
      if (!hit) continue;
      translated = fill(rule.template, {
        state: hit[1],
        message: hit[2],
        email: hit[1],
        code: hit[1],
        url: hit[2],
      });
      break;
    }
  }
  if (!translated) {
    // 复合原因："A: x; B: y; C" —— 逐段翻译后重新拼接
    translated = first
      .split(/;\s*/)
      .map((seg) => translateSegment(seg, localeId))
      .join("；");
  }
  if (!translated || translated === first) return raw;
  lines[0] = raw.split("\n")[0].replace(first, translated);
  return lines.join("\n");
}
