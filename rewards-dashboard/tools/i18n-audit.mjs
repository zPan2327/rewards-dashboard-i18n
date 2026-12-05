#!/usr/bin/env node
/**
 * 三层翻译审计：界面字典（locales）+ 统一词表（glossary）+ 机器人源码覆盖。
 *
 *   node tools/i18n-audit.mjs            # 摘要 + 问题清单
 *   node tools/i18n-audit.mjs --json     # 机器可读
 *   node tools/i18n-audit.mjs --strict   # 有任何问题就退出码 1（可接 CI）
 *
 * 检查项
 *   1. locales：en/zh 键数一致、有无缺译、占位符是否一一对应
 *   2. 未使用的键（public 里没有任何 t("…") / data-i18n 引用）
 *   3. glossary：同一条英文是否在不同层被译成不同中文（同词异译）
 *   4. 机器人源码覆盖率（调用 tools/bot-i18n-check.mjs）
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const args = process.argv.slice(2);
const asJson = args.includes("--json");
const strict = args.includes("--strict");

const en = (await import(pathToFileURL(path.join(root, "public/i18n/locales/en.js")).href)).default;
const zhCN = (await import(pathToFileURL(path.join(root, "public/i18n/locales/zh-CN.js")).href)).default;
const glossary = await import(pathToFileURL(path.join(root, "public/i18n/glossary.js")).href);

const enKeys = Object.keys(en);
const zhKeys = Object.keys(zhCN);
const missingZh = enKeys.filter((key) => zhCN[key] == null || zhCN[key] === "");

// 复数对象（{ one, other }）取各形态占位符的并集再比较
const placeholders = (value) => {
  const flat =
    typeof value === "object" && value !== null
      ? Object.values(value).join(" | ")
      : String(value);
  return [...new Set(flat.match(/\{\w+\}/g) || [])].sort().join(",");
};
const mismatch = enKeys
  .filter((key) => zhCN[key] != null)
  .filter((key) => placeholders(en[key]) !== placeholders(zhCN[key]))
  .map((key) => ({ key, en: en[key], zh: zhCN[key] }));

// 粗粒度"未使用"：在 public/**/*.js 里查找 t("key") / data-i18n="key"
const sources = [];
(function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!/vendor|locales|node_modules/.test(full)) walk(full);
    } else if (/\.(js|mjs|html)$/.test(entry.name)) sources.push(full);
  }
})(path.join(root, "public"));
const haystack = sources.map((file) => fs.readFileSync(file, "utf8")).join("\n");
const unused = enKeys.filter((key) => !haystack.includes(`"${key}"`) && !haystack.includes(`'${key}'`));

const conflicts = glossary.findConflicts();

let bot = null;
try {
  const raw = execFileSync(process.execPath, [path.join(here, "bot-i18n-check.mjs"), "--json"], {
    cwd: root,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  bot = JSON.parse(raw);
} catch (error) {
  if (error.stdout) {
    try {
      bot = JSON.parse(error.stdout);
    } catch {
      bot = { error: String(error.message || error) };
    }
  } else bot = { error: String(error.message || error) };
}

const report = {
  locales: {
    en: enKeys.length,
    zh: zhKeys.length,
    missingZh,
    placeholderMismatch: mismatch,
    unused,
  },
  glossary: {
    logTemplates: glossary.GLOSSARY.log.length,
    errors: Object.keys(glossary.GLOSSARY.errors).length,
    vocab: Object.keys(glossary.GLOSSARY.vocab).length,
    conflicts,
  },
  bot,
};

if (asJson) console.log(JSON.stringify(report, null, 2));
else {
  const ok = (n) => (n ? "✗" : "✓");
  console.log("面板字典");
  console.log(`  en ${report.locales.en} 键 / zh ${report.locales.zh} 键`);
  console.log(`  ${ok(missingZh.length)} 缺译 ${missingZh.length}`);
  console.log(`  ${ok(mismatch.length)} 占位符不一致 ${mismatch.length}`);
  console.log(`  · 可能未被直接引用 ${unused.length}（含动态拼接键，仅供参考）`);

  console.log("统一词表（glossary）");
  console.log(`  机器人日志模板 ${report.glossary.logTemplates} 条 / 错误串 ${report.glossary.errors} 条 / 共享词 ${report.glossary.vocab} 条`);
  console.log(`  ${ok(conflicts.length)} 同词异译 ${conflicts.length}`);
  for (const c of conflicts.slice(0, 10)) console.log(`     - ${c.en}：${c.conflict.join(" vs ")}（${c.sources.join("/")}）`);

  if (bot && !bot.error) {
    console.log("机器人源码覆盖");
    console.log(`  日志 ${bot.logs.covered}/${bot.logs.total}（${bot.logs.percent}）  错误 ${bot.errors.covered}/${bot.errors.total}（${bot.errors.percent}）`);
  } else {
    console.log(`机器人源码覆盖：跳过（${bot?.error || "未找到源码，可用 --src 指定"}）`);
  }

  if (unused.length) console.log(`\n可能未被直接引用的键：${unused.slice(0, 12).join(", ")}${unused.length > 12 ? " …" : ""}`);
  if (missingZh.length) console.log(`\n缺译键：${missingZh.slice(0, 12).join(", ")}`);
}

const bad = missingZh.length + mismatch.length + conflicts.length;
process.exit(strict && bad ? 1 : 0);
