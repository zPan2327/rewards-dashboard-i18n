import * as U from "../util.js";
import { t, tp, logTitle, logTitleHasLabel, logMessage, getLocale } from "../i18n/index.js";

const MAX_LINES = 3000;
const LEVEL_RANK = { debug: 0, info: 1, warn: 2, error: 3 };
let rootEl = null;
let entries = []; // sorted by id
let seen = new Set();
let paused = false;
let pendingWhilePaused = 0;
let filterLevel = "all";
let filterText = "";
let filterServer = "all";
let servers = [];
let loaded = new Set();
let autoscroll = true;
// 是否「跟随到底」：只有用户本来就停在最新一行时才自动滚动
let follow = true;
// 上一次渲染的 HTML，内容没变就不重建 DOM（否则 10s 轮询会把滚动位置冲掉）
let lastHtml = "";
let hasRemovedHistory = false;

// 机器人侧的 sanitizeLogMessage 会把真实换行转成字面 `\n`，以保证一条日志一行；
// 通知推送已经还原，仪表盘这里只在展示/下载时还原，搜索和解析仍用原始正文。
export function restoreLogNewlines(message) {
  return String(message ?? "").replace(/\\n/g, "\n");
}

const matches = (e) => {
  // 机器人侧的中文摘要（ACCOUNT-END-摘要 等）是数据层固定的中文；英文界面下
  // 隐藏它，避免英文界面里冒出中文。英文对照行（ACCOUNT-END / RUN-END）仍在。
  if (getLocale() !== "zh-CN" && /-摘要$/.test(e.title || "")) return false;
  if (filterServer !== "all" && e.serverId !== filterServer) return false;
  if (
    filterLevel !== "all" &&
    (LEVEL_RANK[e.level] ?? 1) < LEVEL_RANK[filterLevel]
  )
    return false;
  if (!filterText) return true;
  // 中文界面下同时匹配原文与译文，用户既可以搜 "points earned" 也可以搜 "积分"
  const rawTitle = e.title || "";
  const rawMessage = e.message || e.raw || "";
  const hay = `${e.serverName || ""} ${rawTitle} ${logTitle(rawTitle)} ${e.platform || ""} ${e.accountName || e.user || e.email || e.userName || ""} ${rawMessage} ${logMessage(rawMessage)}`.toLowerCase();
  return hay.includes(filterText);
};

function lineHtml(e) {
  const timestamp = e.ts || e.receivedAt;
  const time = timestamp ? U.fmtTime(timestamp) : "";
  // 标签按当前语言显示（LOGIN → 登录），但原始 title 保留在悬停提示里，
  // 方便按英文关键词对照日志 / 搜索。
  const rawTitle = e.title || "";
  const tag = rawTitle ? logTitle(rawTitle) : e.level;
  const tagTitle = rawTitle && logTitleHasLabel(rawTitle) ? ` title="${U.escapeAttr(rawTitle)}"` : "";
  const accountName = e.accountName || e.user || e.email || e.userName || "";
  const account = accountName
    ? `<span class="log-account">${U.escapeHtml(accountName)}</span>`
    : "";
  // 正文同理：显示译文，英文原文留在悬停提示里（命中字典时才有提示）
  const rawMessage = e.message || e.raw || "";
  // 先翻译再还原换行，避免把译文里可能出现的 `\n` 当原文处理。
  const translated = logMessage(rawMessage);
  const message = restoreLogNewlines(translated);
  const msgTitle = translated !== rawMessage ? ` title="${U.escapeAttr(rawMessage)}"` : "";
  return `<div class="log-line log-line--${U.escapeAttr(e.level)}" data-log-key="${U.escapeAttr(entryKey(e))}" data-server-id="${U.escapeAttr(e.serverId || "")}">
        <span class="log-time">${U.escapeHtml(time)}</span>
        <span class="log-server${hasRemovedHistory ? "" : " multi-server-only"}">${U.escapeHtml(e.serverName || e.serverId)}</span>
        <span class="log-level log-level--${U.escapeAttr(e.level)}">${U.escapeHtml(e.level)}</span>
        <span class="log-tag"${tagTitle}>${U.escapeHtml(tag || "")}</span>
        ${account}
        <span class="log-msg"${msgTitle}>${U.escapeHtml(message || "")}</span>
    </div>`;
}

function atBottom(box) {
  return box.scrollHeight - box.scrollTop - box.clientHeight < 60;
}

function firstVisibleLine(box) {
  const children = box.children;
  if (!children.length) return null;
  const boxTop = box.getBoundingClientRect().top;
  let lo = 0;
  let hi = children.length - 1;
  let found = null;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (children[mid].getBoundingClientRect().bottom > boxTop) {
      found = children[mid];
      hi = mid - 1;
    } else {
      lo = mid + 1;
    }
  }
  return found;
}

function findLineByKey(box, key) {
  for (const child of box.children) {
    if (child.dataset.logKey === key) return child;
  }
  return null;
}

// 重建日志 DOM 后的 scrollTop：
// - 跟随时贴底；
// - 否则以重建前的「第一条可见日志」为锚点还原阅读位置（新日志只追加在底部时位置完全不变，
//   轮询补行/顶部裁掉旧行也不会把视口往下拽）；
// - 锚点找不到（被过滤/裁掉）时退回重建前的 scrollTop。
export function resolveLogScrollTop({
  following,
  scrollTopAfter,
  prevTop,
  maxScroll,
  anchorBefore,
  anchorAfter,
}) {
  const clamp = (n) => Math.max(0, Math.min(maxScroll, n));
  if (following) return maxScroll;
  if (Number.isFinite(anchorBefore) && Number.isFinite(anchorAfter))
    return clamp(scrollTopAfter + (anchorAfter - anchorBefore));
  return clamp(prevTop);
}

function renderAll() {
  const box = U.$("#logBox", rootEl);
  const visible = entries.filter(matches);
  const html = visible.length
    ? visible.slice(-MAX_LINES).map(lineHtml).join("")
    : `<p class="empty-note">${U.escapeHtml(t("logs.noMatch"))}</p>`;
  // 内容没变就不动 DOM：轮询兜底每 10s 跑一次，重建会把阅读位置冲掉
  if (html !== lastHtml) {
    const following = autoscroll && follow;
    const shown = box.clientHeight > 0;
    const prevTop = box.scrollTop;
    let anchor = null;
    if (!following && shown) {
      const line = firstVisibleLine(box);
      if (line) {
        anchor = {
          key: line.dataset.logKey,
          offset: line.getBoundingClientRect().top - box.getBoundingClientRect().top,
        };
      }
    }
    box.innerHTML = html;
    lastHtml = html;
    if (shown) {
      if (following) {
        box.scrollTop = box.scrollHeight;
      } else {
        let anchorAfter = NaN;
        if (anchor && anchor.key) {
          const line = findLineByKey(box, anchor.key);
          if (line)
            anchorAfter = line.getBoundingClientRect().top - box.getBoundingClientRect().top;
        }
        box.scrollTop = resolveLogScrollTop({
          following: false,
          scrollTopAfter: box.scrollTop,
          prevTop,
          maxScroll: Math.max(0, box.scrollHeight - box.clientHeight),
          anchorBefore: anchor ? anchor.offset : NaN,
          anchorAfter,
        });
      }
    }
  }
  updateMeta();
  updateJump();
}

// 回到最新：滚动到底并恢复跟随
function jumpToLatest() {
  const box = U.$("#logBox", rootEl);
  if (!box) return;
  follow = true;
  box.scrollTop = box.scrollHeight;
  updateJump();
}

function updateJump() {
  const btn = U.$("#logJump", rootEl);
  if (!btn) return;
  // 自动滚动关闭 或 已经在底部时，不需要这个按钮
  btn.hidden = !(autoscroll && !follow);
}

function updateMeta() {
  U.$("#logCount", rootEl).textContent = tp("logs.buffered", entries.length, {
    count: entries.length.toLocaleString(),
  });
  const btn = U.$("#logPause", rootEl);
  btn.textContent = paused
    ? pendingWhilePaused
      ? t("logs.resumePending", { count: pendingWhilePaused })
      : t("logs.resume")
    : t("logs.pause");
  btn.classList.toggle("btn-primary", paused);
}

function entryKey(entry) {
  return JSON.stringify([entry.serverId, entry.historical ? "history" : "live", entry.id]);
}

function addEntry(entry, live) {
  if (!entry || entry.id == null || !entry.serverId || seen.has(entryKey(entry))) return false;
  seen.add(entryKey(entry));

  const timestamp = (e) => String(e.ts || e.receivedAt || "");
  const inOrder = !entries.length || timestamp(entry) >= timestamp(entries[entries.length - 1]);
  if (inOrder) entries.push(entry);
  else {
    entries.push(entry);
    entries.sort((a, b) => timestamp(a).localeCompare(timestamp(b)));
  }

  if (entries.length > MAX_LINES * 2) {
    const dropped = entries.splice(0, entries.length - MAX_LINES);
    for (const d of dropped) seen.delete(entryKey(d));
  }

  if (!live) return true;

  if (paused) {
    pendingWhilePaused++;
    updateMeta();
    return true;
  }

  if (!inOrder) {
    renderAll();
    return true;
  }

  if (matches(entry)) {
    const box = U.$("#logBox", rootEl);
    // 面板隐藏（切到其他标签页）时 clientHeight 为 0，atBottom 会误判成「在底部」，
    // 不能因此把 follow 重置为 true；保持切走前的跟随状态。
    const shown = box.clientHeight > 0;
    const wasAtBottom = shown ? atBottom(box) : follow;
    const stick = autoscroll && wasAtBottom;
    if (box.querySelector(".empty-note")) { box.innerHTML = ""; lastHtml = ""; }
    box.insertAdjacentHTML("beforeend", lineHtml(entry));
    while (box.childElementCount > MAX_LINES) {
      const first = box.firstElementChild;
      const removedHeight = first.offsetHeight;
      first.remove();
      // 顶部裁掉旧行时同步补偿滚动位置，避免正在阅读的位置往上跳
      if (shown && !stick) box.scrollTop = Math.max(0, box.scrollTop - removedHeight);
    }
    // 用户翻看旧日志时不要拽回底部；只有原本就在底部才跟随
    follow = wasAtBottom;
    if (shown && stick) box.scrollTop = box.scrollHeight;
    lastHtml = ""; // 增量插入后与快照不一致，等下次整渲染重新同步
    updateJump();
  }
  updateMeta();
  return true;
}

function download() {
  const text = entries
    .filter(matches)
    .map((e) => `[${e.serverName || e.serverId}] ${restoreLogNewlines(e.raw || e.message || "")}`)
    .join("\n");
  const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `rewards-log-${new Date().toISOString().replace(/[:.]/g, "-")}.txt`;
  a.click();
  URL.revokeObjectURL(url);
}

export default {
  id: "logs",
  labelKey: "tab.logs",
  interval: 10000, // 推送为主 + 10s 轮询兜底

  mount(root, ctx) {
    rootEl = root;
    root.innerHTML = `
            <section class="panel" aria-labelledby="logs-heading">
                <div class="panel-head">
                    <h2 id="logs-heading" data-i18n="logs.title">Live logs</h2>
                    <span class="panel-sub" id="logCount">${U.escapeHtml(
                      tp("logs.buffered", 0),
                    )}</span>
                </div>

                <div class="toolbar">
                    <label class="field field--inline multi-server-only" id="logServerField"><span data-i18n="logs.server">Server</span><select id="logServer" class="input"><option value="all" data-i18n="logs.allServers">All servers</option></select></label>
                    <label class="field field--inline">
                        <span data-i18n="logs.level">Level</span>
                        <select id="logLevel" class="input">
                            <option value="all" data-i18n="logs.levelAll">All</option>
                            <option value="info" data-i18n="logs.levelInfo">Info and up</option>
                            <option value="warn" data-i18n="logs.levelWarn">Warnings and up</option>
                            <option value="error" data-i18n="logs.levelError">Errors only</option>
                        </select>
                    </label>
                    <label class="field field--grow">
                        <span class="visually-hidden" data-i18n="logs.search">Search</span>
                        <input id="logSearch" class="input" type="search" placeholder="Filter lines\u2026" data-i18n-placeholder="logs.filterPlaceholder" autocomplete="off">
                    </label>
                    <label class="check">
                        <input type="checkbox" id="logAutoscroll" checked>
                        <span data-i18n="logs.autoscroll">Autoscroll</span>
                    </label>
                    <button type="button" id="logPause" class="btn" data-i18n="logs.pause">Pause</button>
                    <button type="button" id="logMore" class="btn" data-i18n="logs.loadMore">Load 5000</button>
                    <button type="button" id="logDownload" class="btn" data-i18n="common.download">Download</button>
                    <button type="button" id="logClear" class="btn" data-i18n="common.clear">Clear</button>
                </div>
                <p class="notice notice--warn" id="logErrors" hidden></p>
                <p class="hint multi-server-only" id="logHistoryHint" data-i18n="logs.historyHint">Removed and disabled servers show retained dashboard activity, not full upstream logs.</p>

                <div class="log-wrap">
                    <div class="log-box" id="logBox" tabindex="0" aria-live="off">
                        <p class="empty-note" data-i18n="logs.waiting">Waiting for log lines…</p>
                    </div>
                    <button type="button" class="log-jump" id="logJump" hidden
                            title="Jump to latest" data-i18n-title="logs.jumpToLatest"
                            aria-label="Jump to latest" data-i18n-aria-label="logs.jumpToLatest">
                        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none"
                             stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M12 5v14"></path>
                            <path d="m6 13 6 6 6-6"></path>
                        </svg>
                    </button>
                </div>
            </section>`;

    U.$("#logServer", root).addEventListener("change", (e) => {
      filterServer = e.target.value;
      renderAll();
    });
    U.$("#logLevel", root).addEventListener("change", (e) => {
      filterLevel = e.target.value;
      renderAll();
    });
    U.$("#logSearch", root).addEventListener(
      "input",
      U.debounce((e) => {
        filterText = e.target.value.trim().toLowerCase();
        renderAll();
      }, 200),
    );
    U.$("#logAutoscroll", root).addEventListener("change", (e) => {
      autoscroll = e.target.checked;
      if (autoscroll) {
        follow = true;
        const box = U.$("#logBox", rootEl);
        box.scrollTop = box.scrollHeight;
      }
      updateJump();
    });
    // 用户往上翻就停止跟随；翻回底部自动恢复（并隐藏跳转按钮）
    U.$("#logBox", root).addEventListener(
      "scroll",
      U.debounce(() => {
        const box = U.$("#logBox", rootEl);
        // 面板隐藏时（切到其他标签页）不更新 follow，否则会被误判成「回到底部」
        if (!box || box.clientHeight === 0) return;
        const bottom = atBottom(box);
        if (bottom !== follow) {
          follow = bottom;
          updateJump();
        }
      }, 80),
    );
    U.$("#logJump", root).addEventListener("click", jumpToLatest);
    U.$("#logPause", root).addEventListener("click", () => {
      paused = !paused;
      if (!paused) {
        pendingWhilePaused = 0;
        renderAll();
      }
      updateMeta();
    });
    U.$("#logClear", root).addEventListener("click", () => {
      entries = [];
      seen = new Set();
      pendingWhilePaused = 0;
      renderAll();
    });
    U.$("#logDownload", root).addEventListener("click", download);
    U.$("#logMore", root).addEventListener("click", async () => {
      try {
        await load(ctx, 5000, true);
        renderAll();
        U.toast(
          t("logs.bufferFilled", {
            count: entries.length.toLocaleString(),
          }),
          "success",
        );
      } catch (e) {
        U.toast(e.message, "error");
      }
    });
  },

  async refresh(ctx) {
    // 推送是主通道；这里每 10s 强制拉一次兜底，SSE 断线或切页签期间漏掉的行按 id 去重补回
    if (!rootEl) return;
    await load(ctx, 500, true);
    renderAll();
  },

  onLog(entry) {
    const server = servers.find((item) => item.id === entry.serverId);
    // 页面未挂载时也先缓存，挂载后一次渲染（以前会直接丢弃）
    addEntry({ ...entry, serverName: server?.name || entry.serverId }, Boolean(rootEl));
  },

  onConnections(list, ctx) {
    for (const previous of servers) {
      if (previous.enabled && !list.some((item) => item.id === previous.id)) loaded.delete(previous.id);
    }
    for (const server of list) {
      const previous = servers.find((item) => item.id === server.id);
      if (previous && previous.enabled !== server.enabled) loaded.delete(server.id);
      for (const entry of entries) {
        if (entry.serverId === server.id) entry.serverName = server.name;
      }
    }
    void load(ctx, 500, false).then(renderAll).catch((error) => U.toast(error.message, "error"));
  },

  onReset(serverId) {
    entries = entries.filter((entry) => entry.serverId !== serverId || entry.historical);
    seen = new Set(entries.map(entryKey));
    loaded.delete(serverId);
    pendingWhilePaused = 0;
    if (rootEl) renderAll();
  },

  redraw() {
    if (rootEl) renderAll();
  },
};

async function load(ctx, limit, force) {
  servers = (await ctx.api.connections(true)).connections;
  const select = U.$("#logServer", rootEl);
  if (filterServer !== "all" && !servers.some((server) => server.id === filterServer)) filterServer = "all";
  select.innerHTML = `<option value="all">${U.escapeHtml(t("logs.allServers"))}</option>` + servers.map((server) =>
    `<option value="${U.escapeAttr(server.id)}">${U.escapeHtml(server.name)}${server.deletedAt ? ` (${U.escapeHtml(t("logs.removed"))})` : !server.enabled ? ` (${U.escapeHtml(t("logs.disabled"))})` : ""}</option>`).join("");
  select.value = filterServer;
  const pending = servers.filter((server) => force || !loaded.has(server.id));
  const results = await Promise.allSettled(pending.map((server) =>
    ctx.api.forServer(server.id, !server.enabled || Boolean(server.deletedAt)).logs(limit)));
  const errors = [];
  results.forEach((result, index) => {
    const server = pending[index];
    if (result.status === "rejected") {
      errors.push(`${server.name}: ${result.reason.message}`);
      return;
    }
    loaded.add(server.id);
    for (const entry of result.value.logs || [])
      addEntry({ ...entry, serverId: server.id, serverName: server.name, historical: Boolean(result.value.historical) }, false);
  });
  const error = U.$("#logErrors", rootEl);
  error.hidden = !errors.length;
  error.textContent = errors.join(" · ");
  const removedIds = new Set(servers.filter((server) => server.deletedAt).map((server) => server.id));
  hasRemovedHistory = entries.some((entry) => removedIds.has(entry.serverId));
  U.$("#logServerField", rootEl).classList.toggle("multi-server-only", !hasRemovedHistory);
  U.$("#logHistoryHint", rootEl).classList.toggle("multi-server-only", !hasRemovedHistory);
  if (!hasRemovedHistory && !document.documentElement.hasAttribute("data-multi-server")) {
    filterServer = "all";
    select.value = filterServer;
  }
}
