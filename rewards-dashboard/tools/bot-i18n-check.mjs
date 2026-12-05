#!/usr/bin/env node
/**
 * 机器人端文案覆盖检查（Microsoft-Rewards-Script-Ch → 面板中文渲染）。
 *
 *   node tools/bot-i18n-check.mjs                    # 默认读 ../script
 *   node tools/bot-i18n-check.mjs --src D:/bot       # 指定源码目录
 *   node tools/bot-i18n-check.mjs --json             # 机器可读
 *   BOT_SRC=/path/to/bot node tools/bot-i18n-check.mjs
 *
 * 抽取四类用户可见文案：
 *   1. logger.info/warn/error/debug(…, TAG, '…') 的日志正文
 *   2. throw new Error('…') 的错误串
 *   3. 对象字面量里的 error/message/reason/… 字段
 *   4. 形如句子的字符串常量（兜底，覆盖 processManager 这类非 throw 路径）
 *
 * 然后逐条用面板的 logMessages / runtimeErrors 试翻，统计覆盖率并列出未命中项。
 * 机器人升级后先跑这个，不用再从面板上一条条找漏翻。
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const dashboard = path.resolve(here, "..");

const args = process.argv.slice(2);
const json = args.includes("--json");
const srcArg = args.indexOf("--src");
const botSrc = path.resolve(
  srcArg >= 0 && args[srcArg + 1] ? args[srcArg + 1] : process.env.BOT_SRC || path.resolve(dashboard, "../../script"),
);

if (!fs.existsSync(botSrc)) {
  console.error(`找不到机器人源码：${botSrc}\n用 --src 或 BOT_SRC 指定。`);
  process.exit(2);
}

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!/node_modules|dist|\.git/.test(full)) walk(full, out);
    } else if (/\.(ts|js|mjs|cjs)$/.test(entry.name)) out.push(full);
  }
  return out;
}

/** 是否是给人看的句子（过滤选择器、URL、代码片段）。 */
function looksLikeMessage(value) {
  const v = value.trim();
  if (!/^[A-Z(]/.test(v)) return false;
  if (v.length < 10 || v.length > 160) return false;
  if (!/\s/.test(v)) return false;
  if (/[{}<>$`]/.test(v)) return false;
  if (v.includes("://")) return false;
  if (v.includes("\\n")) return false;
  if (/^[a-z-]+\s*[:=]/.test(v)) return false;
  // 路由、SQL、全大写常量、平台标识都不是给终端用户看的消息
  if (/^[A-Z]{2,}\s+\//.test(v)) return false;
  if (/^(SELECT|UPDATE|INSERT|DELETE FROM)\b/i.test(v)) return false;
  if (/^[A-Z0-9][A-Z0-9 _/.:-]+$/.test(v)) return false;
  if (/^(Windows|Linux|Darwin|Mac OS)\b/.test(v)) return false;
  return true;
}

const files = walk(path.join(botSrc, "src"));
const logs = new Set();
const errors = new Set();

const add = (set, raw) => {
  const value = raw.replace(/\$\{[^}]*\}/g, "{x}");
  if (value.trim()) set.add(value);
};

for (const file of files) {
  const text = fs.readFileSync(file, "utf8");

  for (const m of text.matchAll(/logger\.(?:info|warn|error|debug)\(\s*[^,]+,\s*'[A-Z0-9-]+'\s*,\s*([\s\S]{0,400}?)\)/g)) {
    const literal = /^['"`]([\s\S]*?)['"`]/.exec(m[1].trim());
    if (literal) add(logs, literal[1]);
  }

  for (const m of text.matchAll(/throw new Error\(\s*(['"`])([\s\S]*?)\1/g)) add(errors, m[2]);

  for (const m of text.matchAll(/\b(?:error|message|reason|detail|title|label|summary)\s*[:=]\s*(['"`])([^'"`\n]{4,160})\1/g)) {
    if (looksLikeMessage(m[2])) add(errors, m[2]);
  }

  // 兜底：泛型句子常量，但要过滤掉注释、路由、SQL、枚举值等非消息文本
  for (const m of text.matchAll(/(['"`])([A-Z][^'"`\n]{9,159})\1/g)) {
    if (looksLikeMessage(m[2])) add(errors, m[2]);
  }
  // processManager.js 这类三元表达式里的错误串（对象字段兜底抓不到）
  for (const m of text.matchAll(/\?\s*(['"`])([^'"`\n]{10,160})\1\s*:\s*(['"`])([^'"`\n]{10,160})\3/g)) {
    if (looksLikeMessage(m[2])) add(errors, m[2]);
    if (looksLikeMessage(m[4])) add(errors, m[4]);
  }
}

// 模板里的 ${…} / {x} 换成样例值，才能验证 {n}/{s}/{rest} 这些占位符规则
const sample = (text) => text.replace(/\$\{[^}]*\}/g, "3").replace(/\{x\}/g, "3");

const { translateLogMessage } = await import(pathToFileURL(path.join(dashboard, "public/i18n/logMessages.js")).href);
const { localizeRuntimeError } = await import(pathToFileURL(path.join(dashboard, "public/i18n/runtimeErrors.js")).href);

const logList = [...logs].map(sample);
const errorList = [...errors].map(sample);

const missLog = [];
const missErr = [];
let coveredLog = 0;
let coveredErr = 0;

for (const line of logList) {
  if (translateLogMessage(line, "zh-CN") !== line) coveredLog += 1;
  else missLog.push(line);
}
for (const line of errorList) {
  if (localizeRuntimeError(line, "zh-CN") !== line) coveredErr += 1;
  else missErr.push(line);
}

const pct = (a, b) => (b ? `${Math.round((a / b) * 100)}%` : "0%");
const result = {
  botSrc,
  files: files.length,
  logs: { total: logList.length, covered: coveredLog, percent: pct(coveredLog, logList.length), missing: missLog.sort() },
  errors: { total: errorList.length, covered: coveredErr, percent: pct(coveredErr, errorList.length), missing: missErr.sort() },
};

if (json) {
  console.log(JSON.stringify(result, null, 2));
} else {
  console.log(`机器人源码：${botSrc}（${files.length} 个文件）`);
  console.log(`日志模板 ${logList.length} 条：已翻译 ${coveredLog}（${result.logs.percent}），未命中 ${missLog.length}`);
  console.log(`错误串   ${errorList.length} 条：已翻译 ${coveredErr}（${result.errors.percent}），未命中 ${missErr.length}`);
  if (missLog.length) {
    console.log("\n未命中的日志模板：");
    for (const line of missLog.slice(0, 40)) console.log("  - " + line.slice(0, 120));
    if (missLog.length > 40) console.log(`  … 其余 ${missLog.length - 40} 条见 --json`);
  }
  if (missErr.length) {
    console.log("\n未命中的错误串：");
    for (const line of missErr.slice(0, 40)) console.log("  - " + line.slice(0, 120));
    if (missErr.length > 40) console.log(`  … 其余 ${missErr.length - 40} 条见 --json`);
  }
  if (!missLog.length && !missErr.length) console.log("\n全部命中 🎉");
}

process.exit(missLog.length || missErr.length ? 1 : 0);
