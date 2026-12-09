#!/usr/bin/env node
/**
 * 词典“命中顺序”自检：找出永远命中不到的译文。
 *
 *   node tools/i18n-shadow-check.mjs           # 摘要 + 问题清单
 *   node tools/i18n-shadow-check.mjs --json    # 机器可读
 *   node tools/i18n-shadow-check.mjs --strict  # 有问题就退出码 1（可接 CI）
 *
 * 背景：日志/错误翻译是「按顺序逐条正则匹配，先命中先用」。兜底模板
 * （`Skip {s}: {rest}`、`Skipping activation: {rest}` 之类）如果排在具体原因之前，
 * 就会把「跳过 XX：具体原因」整条吞掉，后面那些专用译文永远不生效——
 * 界面上表现成「一半中文一半英文」，但字典里明明有译文。
 *
 * 检查方式：把每条模板的占位符填成样例值，跑一遍真实的翻译函数，
 * 与这条模板自己的译文比对。不一致说明它被前面的规则截胡了。
 *
 * 两类条目豁免：
 *   - 含 `{state}` 的模板：取值会被 STATES 表再映射一次（EMAIL_INPUT → 邮箱输入），
 *     与模板译文必然不同，属预期行为。
 *   - 同一条英文在多处登记且译文一致：无害重复，只提示不报错。
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const asJson = process.argv.includes('--json');
const strict = process.argv.includes('--strict');

const { LOG_PHRASES, BOT_ERRORS } = await import(
  new URL('../public/i18n/botPhrases.js', import.meta.url).href
);
const { translateLogMessage } = await import(new URL('../public/i18n/logMessages.js', import.meta.url).href);
const { localizeRuntimeError } = await import(new URL('../public/i18n/runtimeErrors.js', import.meta.url).href);

const fill = (template) =>
  template
    .replace(/\{n\}/g, '5')
    .replace(/\{s\}/g, 'ENWW123')
    .replace(/\{rest\}/g, 'some detail here');

const shadowed = [];
for (const [en, zh] of LOG_PHRASES) {
  if (en.includes('{state}')) continue;
  const out = translateLogMessage(fill(en), 'zh-CN');
  const expected = fill(zh);
  if (out !== expected) shadowed.push({ kind: 'log', en, expected, actual: out });
}

for (const [en, zh] of Object.entries(BOT_ERRORS)) {
  if (en.includes('{state}') || !/\{(?:n|s|rest)\}/.test(en)) continue;
  const out = localizeRuntimeError(fill(en), 'zh-CN');
  const expected = fill(zh);
  if (out !== expected) shadowed.push({ kind: 'error', en, expected, actual: out });
}

// 同一英文登记多次、译文还不一致：只有第一条生效，后面那条属于白写
const seen = new Map();
const conflicts = [];
for (const [en, zh] of LOG_PHRASES) {
  if (!seen.has(en)) {
    seen.set(en, zh);
    continue;
  }
  if (seen.get(en) !== zh) conflicts.push({ en, first: seen.get(en), later: zh });
}

const report = {
  root,
  logPhrases: LOG_PHRASES.length,
  errorRules: Object.keys(BOT_ERRORS).length,
  shadowed,
  conflicts,
};

if (asJson) {
  console.log(JSON.stringify(report, null, 2));
} else {
  console.log(`日志模板 ${report.logPhrases} 条 / 错误规则 ${report.errorRules} 条`);
  console.log(`被前序规则遮蔽：${shadowed.length}  同词异译重复：${conflicts.length}`);
  for (const item of shadowed.slice(0, 30)) {
    console.log(`\n  [${item.kind}] ${item.en}`);
    console.log(`    期望：${item.expected}`);
    console.log(`    实际：${item.actual}`);
  }
  for (const item of conflicts.slice(0, 20)) {
    console.log(`\n  [重复] ${item.en}`);
    console.log(`    生效：${item.first}`);
    console.log(`    无效：${item.later}`);
  }
  if (!shadowed.length && !conflicts.length) console.log('\n全部条目都能命中。');
}

if (strict && (shadowed.length || conflicts.length)) process.exit(1);
