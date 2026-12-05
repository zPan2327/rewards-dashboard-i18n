/**
 * 统一词表（glossary）——面板与机器人两侧共用的唯一翻译来源。
 *
 * 以前翻译散在三处，同一个英文可能有两种译法：
 *   1. `locales/{en,zh-CN}.js` —— 面板界面文案（键值）
 *   2. `logMessages.js` 的 SEGMENTS / VALUES —— 日志正文里的词与片段
 *   3. `runtimeErrors.js` + `botPhrases.js` —— 退出原因、错误串、机器人日志模板
 *
 * 现在把 2、3 里**属于"词汇/句子"的部分集中到这里**，其余模块只 import：
 *   - `LOG_PHRASES`     机器人日志模板（来自 botPhrases.js，保留原位作为数据源）
 *   - `BOT_ERRORS`      机器人错误串
 *   - `SHARED_VOCAB`    状态词与固定原因短语（"not offered" → 未提供）
 *   - `SEGMENT_PATTERNS` 带参数的片段模板（"…after {n} verification checks"）
 *
 * 面板界面文案仍留在 locales 里（它们需要键、复数、占位符校验）；
 * `tools/i18n-audit.mjs` 会把三层合起来查：缺译、同词异译、机器人源码覆盖。
 */
import { BOT_ERRORS, LOG_PHRASES } from "./botPhrases.js";

/** 状态词 / 固定原因短语（日志的裸片段与失败原因片段的共同来源）。 */
export const SHARED_VOCAB = {
  // 活动状态
  "not offered": "未提供",
  "not offered on this account": "该账号未提供此活动",
  "already complete": "已完成",
  "in progress": "进行中",
  pending: "待处理",
  skipped: "已跳过",
  completed: "已完成",
  unavailable: "不可用",

  // 原因短语
  "claimable bonus unknown": "可领取奖励未知",
  "completion not confirmed": "完成状态未确认",
  "offer not confirmed": "完成状态未确认",
  "app data unavailable": "应用数据不可用",
  "step incomplete": "步骤未完成",
  "points unverified": "积分未确认",
  "quota unavailable": "配额不可用",
  "no points earned": "未获得积分",
  "skipping further reads": "跳过后续阅读",
};

/** 带参数的片段模板（正则 → 中文）。与 BOT_ERRORS 的占位符语法一致：{n}/{s}/{rest}。 */
export const SEGMENT_PATTERNS = [
  {
    re: /^No points were earned for the last read after (\d+) verification checks$/i,
    template: "最近一次阅读在 {n} 次校验后仍未获得积分",
  },
  { re: /^(.+?) was not offered on this account$/i, template: "{rest}（该账号未提供）" },
];

/** 供审计工具遍历的清单。 */
export const GLOSSARY = {
  log: LOG_PHRASES,
  errors: BOT_ERRORS,
  vocab: SHARED_VOCAB,
  segments: SEGMENT_PATTERNS,
};

/**
 * 同词异译检查：同一英文出现在多处且译文不一致时返回冲突列表。
 * 只比较**完全相同的英文句子/词**，参数化模板不参与。
 */
export function findConflicts() {
  const seen = new Map();
  for (const [source, entries] of [
    ["vocab", Object.entries(SHARED_VOCAB)],
    ["error", Object.entries(BOT_ERRORS)],
    ["log", LOG_PHRASES.filter(([en]) => !/\{\w+\}/.test(en))],
  ]) {
    for (const [en, zh] of entries) {
      const key = en.trim().toLowerCase();
      if (!seen.has(key)) seen.set(key, { en, zh, sources: [source] });
      else {
        const row = seen.get(key);
        row.sources.push(source);
        if (row.zh !== zh) row.conflict = [row.zh, zh];
      }
    }
  }
  return [...seen.values()].filter((row) => row.conflict);
}
