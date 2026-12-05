#!/usr/bin/env node
/**
 * 机器人端文案覆盖检查（Microsoft-Rewards-Script-Ch → 面板中文渲染）。
 *
 *   node tools/bot-i18n-check.mjs                    # 默认读 ../script
 *   node tools/bot-i18n-check.mjs --src D:/bot       # 指定源码目录
 *   node tools/bot-i18n-check.mjs --json             # 机器可读
 *   BOT_SRC=/path/to/bot node tools/bot-i18n-check.mjs
 *
 * 它做三件事：
 *   1. 从机器人源码抽取所有日志模板（logger.*(…, TAG, '…')）与错误串（throw new Error('…')）
 *   2. 用面板的 logMessages / runtimeErrors 逐条翻译，统计覆盖率
 *   3. 列出未命中的文案，直接照着补 public/i18n/botPhrases.js 即可
 *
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

const files = walk(path.join(botSrc, "src"));
const logs = new Set();
const errors = new Set();

for (const file of files) {
  const text = fs.readFileSync(file, "utf8");
  for (const m of text.matchAll(/logger\.(?:info|warn|error|debug)\(\s*[^,]+,\s*'[A-Z0-9-]+'\s*,\s*([\s\S]{0,400}?)\)/g)) {
    const literal = /^['"`]([\s\S]*?)['"`]/.exec(m[1].trim());
    if (literal) logs.add(literal[1].replace(/\$\{[^}]*\}/g, "{x}"));
  }
  for (const m of text.matchAll(/throw new Error\(\s*(['"`])([\s\S]*?)\1/g)) {
    errors.add(m[2].replace(/\$\{[^}]*\}/g, "{x}"));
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
