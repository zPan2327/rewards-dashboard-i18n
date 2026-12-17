/**
 * Minimal, dependency-free i18n runtime for the Rewards Dashboard.
 *
 * Design goals (see docs/i18n.md):
 *   - English stays the single source of truth; `locales/en.js` owns every key.
 *   - A translation is a *flat* dictionary of "namespace.key" -> string.
 *     Adding a language means adding one dictionary file and one entry in
 *     LOCALES below - no view or business code changes.
 *   - Lookups always fall back: active locale -> English -> the key itself.
 *     A missing or empty translation therefore renders English (never
 *     `undefined`, never blank).
 *   - The chosen locale is persisted in localStorage and applied to
 *     <html lang> so the browser (fonts, hyphenation, spelling) follows it.
 *
 * Only presentation text lives here. API paths, payload shapes and every
 * other behaviour of the dashboard are untouched by this module.
 */

import en from "./locales/en.js";
import zhCN from "./locales/zh-CN.js";
import { hasLogTitle, logTitleLabel } from "./logTitles.js";
import { translateLogMessage } from "./logMessages.js";

/** Every locale the dashboard can render. `dict` is a flat key/value map. */
export const LOCALES = [
  { id: "en", label: "English", dict: en },
  { id: "zh-CN", label: "简体中文", dict: zhCN },
];

/**
 * Locale used until the visitor picks another one. This fork deliberately
 * starts in Simplified Chinese; English is one click away and still owns
 * every key as the source language (see docs/i18n.md).
 */
export const DEFAULT_LOCALE = "zh-CN";

const STORAGE_KEY = "rewards-dashboard:locale";

const listeners = new Set();
let currentId = DEFAULT_LOCALE;

function getDict(id) {
  const locale = LOCALES.find((l) => l.id === id);
  return locale ? locale.dict : null;
}

function readStoredLocale() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored && getDict(stored) ? stored : null;
  } catch {
    // storage unavailable (private browsing, disabled cookies) - the
    // dashboard simply starts in the default locale.
    return null;
  }
}

function writeStoredLocale(id) {
  try {
    localStorage.setItem(STORAGE_KEY, id);
  } catch {
    /* storage unavailable - the choice just won't persist */
  }
}

// Restore the remembered choice as early as possible: this module is the
// first import of app.js, so module-scope consumers of t() below it in the
// graph already see the right locale.
const storedLocale = readStoredLocale();
if (storedLocale) currentId = storedLocale;

/**
 * Resolves one dictionary entry for a given set of params.
 *
 * An entry is either a plain string, or - when the text depends on a count -
 * an object of the shape `{ one, other }`. `params.count` picks the variant.
 * Anything missing/empty resolves to null so the caller can fall back.
 */
function variantOf(entry, params) {
  if (entry == null) return null;
  if (typeof entry === "string") return entry === "" ? null : entry;
  const count = Number(params?.count);
  const variant = count === 1 ? "one" : "other";
  return entry[variant] ?? entry.other ?? entry.one ?? null;
}

function interpolate(text, params) {
  if (!params) return text;
  return text.replace(/\{(\w+)\}/g, (match, name) =>
    params[name] == null ? match : String(params[name]),
  );
}

/**
 * Translate `key`. Falls back to English, then to the key itself, so a
 * caller can never end up rendering `undefined` or an empty string.
 */
export function t(key, params) {
  const own = variantOf(getDict(currentId)?.[key], params);
  if (own != null) return interpolate(own, params);

  const fallback = variantOf(en[key], params);
  if (fallback != null) return interpolate(fallback, params);

  return key;
}

/** Shorthand for count-based messages: tp("key", n) === t("key", { count: n }). */
export function tp(key, count, params) {
  return t(key, { ...params, count });
}

/**
 * 日志标题的展示标签（`LOGIN` → 登录）。
 *
 * 只影响渲染；日志数据里的 `title` 保持英文原样，解析与搜索依旧按英文匹配。
 * 未收录的标题原样返回，因此机器人新增日志不会让界面出现空标签。
 */
export function logTitle(title) {
  return logTitleLabel(title, currentId);
}

/** 该日志标题是否有译文（用于决定是否附带英文原文的悬停提示）。 */
export function logTitleHasLabel(title) {
  return hasLogTitle(title);
}

/**
 * 日志正文的展示文本（`Account balance observed | currentBalance=1`
 * → `账户余额 | 当前余额=1`）。
 *
 * 与 logTitle 一样只影响渲染：搜索、解析、导出仍然用原始英文 `message`，
 * 这样 parser 的 17 处正则匹配不会被翻译破坏。
 */
export function logMessage(message) {
  return translateLogMessage(message, currentId);
}

export function getLocale() {
  return currentId;
}

/**
 * The locale to hand to Intl/toLocaleString for dates and times, or null when
 * the dashboard is in its original English mode - callers then keep whatever
 * browser default they used before, so English output is byte-identical to
 * the pre-i18n dashboard. Numbers are deliberately excluded: `toLocaleString`
 * on a plain integer is identical in en and zh-CN, so fmtNumber/fmtSigned are
 * left untouched.
 */
export function dateLocale() {
  // English keeps the browser default (byte-identical output to the original
  // dashboard); every other locale gets an explicit Intl tag.
  return currentId === "en" ? null : currentId;
}

export function getLocaleLabel(id = currentId) {
  return LOCALES.find((l) => l.id === id)?.label || id;
}

export function onLocaleChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Switch locale, persist it, and notify every listener. */
export function setLocale(id, { persist = true } = {}) {
  const next = getDict(id) ? id : DEFAULT_LOCALE;
  if (persist) writeStoredLocale(next);
  if (next === currentId) return currentId;
  currentId = next;
  if (typeof document !== "undefined") document.documentElement.lang = next;
  for (const fn of listeners) fn(next);
  return currentId;
}

/**
 * Applies translations to markup that lives in index.html or was written by
 * a view's mount():
 *   data-i18n="key"           -> textContent
 *   data-i18n-html="key"      -> innerHTML (for entries that intentionally
 *                               contain markup such as <code>)
 *   data-i18n-title="key"     -> title attribute
 *   data-i18n-aria-label="key"-> aria-label attribute
 *   data-i18n-placeholder     -> placeholder attribute
 * Dynamic (JS-built) text uses t() directly at render time instead.
 */
const ATTR_BINDINGS = [
  ["data-i18n-title", "title"],
  ["data-i18n-aria-label", "aria-label"],
  ["data-i18n-placeholder", "placeholder"],
];

export function applyI18n(root = document) {
  root.querySelectorAll("[data-i18n]").forEach((node) => {
    const key = node.getAttribute("data-i18n");
    if (key) node.textContent = t(key);
  });
  root.querySelectorAll("[data-i18n-html]").forEach((node) => {
    const key = node.getAttribute("data-i18n-html");
    if (key) node.innerHTML = t(key);
  });
  for (const [dataAttr, target] of ATTR_BINDINGS) {
    root.querySelectorAll(`[${dataAttr}]`).forEach((node) => {
      const key = node.getAttribute(dataAttr);
      if (key) node.setAttribute(target, t(key));
    });
  }
}

/** Called once at startup: mirrors the restored locale onto <html lang>. */
export function initI18n() {
  document.documentElement.lang = currentId;
  applyI18n(document);
  // 词典已应用，撤掉 index.html 首屏防闪遮罩
  document.documentElement.classList.remove("i18n-pending");
}

/** Test/debug helper: does any locale define this key? */
export function hasKey(key) {
  return typeof en[key] !== "undefined";
}
