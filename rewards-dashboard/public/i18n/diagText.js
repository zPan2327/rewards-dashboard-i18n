/**
 * 诊断页 error.txt 的显示层翻译。
 *
 * 诊断文件是机器人写下的原始错误与堆栈，**不修改文件**，只在渲染时按行替换：
 *   - 首行是给人看的一句话，查字典翻成中文；
 *   - `at ... (file:line)` 这类堆栈帧保持原样（路径与行号必须可对应）；
 *   - 其余行先走日志字典（logMessages），命中就翻，未命中原样显示。
 *
 * 这样既能看懂，又不会让复制出去的堆栈失去意义。
 */
import { getLocale, t } from "./index.js";
import { translateLogMessage } from "./logMessages.js";

const HEADLINES = [
  { re: /^Unknown login page$/i, key: "diag.err.unknownLoginPage" },
  {
    re: /^Fatal error: Login timeout: exceeded maximum iterations$/i,
    key: "diag.err.loginTimeout",
  },
  {
    re: /^Fatal error: Login failed or aborted at state: ([A-Z0-9_]+)$/i,
    key: "diag.err.loginAborted",
  },
  {
    re: /^Search session error \| page\.goto: net::(ERR_[A-Z0-9_]+) at (.+)$/i,
    key: "diag.err.searchSession",
  },
  {
    re: /^Browser launch failed: (.+)$/i,
    key: "diag.err.browserLaunch",
  },
];

/** 翻译 error.txt 的一行（去掉 "Error: " 前缀后匹配）。 */
function translateHeadline(body, localeId) {
  for (const { re, key } of HEADLINES) {
    const hit = re.exec(body);
    if (!hit) continue;
    return t(key, {
      state: hit[1] || "",
      code: hit[1] || "",
      url: hit[2] || "",
      message: body,
    });
  }
  return translateLogMessage(body, localeId);
}

export function translateDiagnosticText(text, localeId) {
  if (!text) return "";
  // 英文（源语言）下不需要翻译，原样返回
  if ((localeId || getLocale()) !== "zh-CN") return String(text);
  return String(text)
    .split("\n")
    .map((line) => {
      if (/^\s+at\s/.test(line)) return line; // 堆栈帧保持原样
      const trimmed = line.trim();
      if (!trimmed) return line;
      const prefixed = /^Error:\s*(.+)$/i.exec(trimmed);
      if (prefixed) return `${t("diag.errorPrefix")}${translateHeadline(prefixed[1], localeId)}`;
      return translateLogMessage(trimmed, localeId);
    })
    .join("\n");
}
