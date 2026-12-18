// Imported first on purpose: ES modules evaluate their imports depth-first in
// source order, so every view module below already sees the locale restored
// from localStorage by the time it runs module-scope code.
import {
  LOCALES,
  applyI18n,
  getLocale,
  hasKey,
  initI18n,
  onLocaleChange,
  setLocale,
  t,
  tp,
} from "./i18n/index.js";

import { themes } from "./themes/index.js";
import {
  applyTheme,
  getStoredThemeId,
  setStoredThemeId,
  getStoredMode,
  setStoredMode,
  systemPrefersDark,
} from "./themeManager.js";
import { createThemeSelector } from "./themeSelector.js";

import { api, invalidate, selectedServer, selectServer } from "./api.js";
import { setServerPresentation } from "./serverViews.js";
import * as U from "./util.js";
import { initEmailMask } from "./emailMask.js";
import { localizeRuntimeError } from "./i18n/runtimeErrors.js";
import { clearPrompt, enqueuePrompt, resetPrompts } from "./views/promptDialog.js";

import overview from "./views/overview.js";
import accounts from "./views/accounts.js";
import logs from "./views/logs.js";
import runs from "./views/runs.js";
import schedule from "./views/schedule.js";
import configView from "./views/config.js";
import diagnostics from "./views/diagnostics.js";
import connections from "./views/connections.js";

function initVersion() {
  const version = window.APP_VERSION || "Development";

  if (els.footerVersion) {
    els.footerVersion.textContent = t("app.footerDashboard", { version });
  }
}

const VIEWS = [
  overview,
  accounts,
  logs,
  runs,
  schedule,
  configView,
  diagnostics,
  connections,
];
const TARGETED_VIEWS = new Set(["schedule", "config", "diagnostics"]);

const els = {
  statusBadge: U.$("#statusBadge"),
  statusText: U.$("#statusText"),
  modeToggle: U.$("#modeToggle"),
  modeIcon: U.$("#modeIcon"),
  themeSelect: U.$("#themeSelect"),
  langSelect: U.$("#langSelect"),
  themeMenu: U.$("#themeMenu"),
  themeSelectLabel: U.$("#themeSelectLabel"),
  tabBar: U.$("#tabBar"),
  tabPanels: U.$("#tabPanels"),
  ctlPill: U.$("#ctlPill"),
  serverSelect: U.$("#serverSelect"),
  ctlDetail: U.$("#ctlDetail"),
  btnStart: U.$("#btnStart"),
  btnStop: U.$("#btnStop"),
  btnRestart: U.$("#btnRestart"),
  btnMore: U.$("#btnMore"),
  ctlMenu: U.$("#ctlMenu"),
  btnForceStop: U.$("#btnForceStop"),
  btnShutdown: U.$("#btnShutdown"),
  loginCodesSection: U.$("#loginCodesSection"),
  loginCodesList: U.$("#loginCodesList"),
  loginCodesAnnounce: U.$("#loginCodesAnnounce"),
  footerStatus: U.$("#footerStatus"),
  footerScriptVersion: U.$("#footerScriptVersion"),
  footerVersion: U.$("#footerVersion"),
};

const state = {
  status: null,
  statuses: new Map(),
  serverCodes: new Map(),
  serverNames: new Map(),
  servers: [],
  configuredCount: 0,
  codes: [],
  activeTab: null,
  streamOpen: false,
};

const mounted = new Set();
let refreshTimer = null;
let sleepWasShown = false;
let knownCodeKeys = new Set();

const ctx = {
  api,
  invalidate,
  toast: U.toast,
  get status() {
    return state.status;
  },
  statusFor: (id) => state.statuses.get(id),
  selectedServer,
  refresh: () => refreshActive(true),
};

let currentThemeId = null;
let currentMode = "light";
let themeSelector = null;

const findTheme = (id) => themes.find((t) => t.id === id) || themes[0] || null;

// Theme names live in the dictionaries (`themes.<id>`), so the picker follows
// the interface language. A theme added upstream without a translation keeps
// the name declared in its own module as the fallback.
function themeLabel(theme) {
  const key = `themes.${theme.id}`;
  return hasKey(key) ? t(key) : theme.name;
}

// Rebuilt on every language switch; the English name stays in `title` so the
// original spelling is still discoverable while the UI is Chinese.
function renderThemeOptions() {
  if (!els.themeSelect) return;
  els.themeSelect.innerHTML = themes
    .map(
      (theme) =>
        `<option value="${U.escapeAttr(theme.id)}" title="${U.escapeAttr(theme.name)}">${U.escapeHtml(themeLabel(theme))}</option>`,
    )
    .join("");
  if (currentThemeId) els.themeSelect.value = currentThemeId;
}

function setMode(mode, persist) {
  currentMode = mode;
  els.modeIcon.classList.toggle("ph-sun", mode === "dark");
  els.modeIcon.classList.toggle("ph-moon", mode !== "dark");
  const label =
    mode === "dark"
      ? t("app.themeSwitchToLight")
      : t("app.themeSwitchToDark");
  els.modeToggle.setAttribute("aria-label", label);
  els.modeToggle.title = label;
  if (persist) setStoredMode(mode);
  const theme = findTheme(currentThemeId);
  if (theme) {
    applyTheme(theme, currentMode);
    themeSelector.update(theme, currentMode);
  }
  redrawActive();
}

function setTheme(id, persist) {
  const theme = findTheme(id);
  if (!theme) return;
  currentThemeId = theme.id;
  if (persist) setStoredThemeId(theme.id);
  applyTheme(theme, currentMode);
  themeSelector.update(theme, currentMode);
}

function initTheme() {
  if (!themes.length) return;
  // 主题名走 i18n（theme.<id>），菜单项在创建时取本地化后的名字
  themeSelector = createThemeSelector(
    els.themeSelect,
    els.themeSelectLabel,
    els.themeMenu,
    themes.map((theme) => ({ ...theme, name: themeLabel(theme) })),
    (id) => setTheme(id, true),
    { ariaLabel: (name) => `${t("app.themeLabel")}: ${name}` },
  );

  const storedThemeId = getStoredThemeId();
  currentMode = getStoredMode() || (systemPrefersDark() ? "dark" : "light");
  setTheme(
    storedThemeId && findTheme(storedThemeId) ? storedThemeId : themes[0].id,
    false,
  );
  setMode(currentMode, false);

  initEmailMask(selectedServer);
  els.modeToggle.addEventListener("click", () =>
    setMode(currentMode === "dark" ? "light" : "dark", true),
  );
}

// language

// The picker is built from the locale registry, so adding a locale file plus
// one LOCALES entry is all it takes for it to show up here.
//
// 切换语言后整页重载：上游 v2.2.0 的界面由主题菜单、服务器选择器、各视图
// 的 mount() 等多处生成，重载是唯一能保证所有文案都跟着切换的方式。
function initLanguage() {
  if (!els.langSelect) return;

  els.langSelect.innerHTML = LOCALES.map(
    (l) =>
      `<option value="${U.escapeAttr(l.id)}">${U.escapeHtml(l.label)}</option>`,
  ).join("");
  els.langSelect.value = getLocale();
  els.langSelect.addEventListener("change", () => {
    setLocale(els.langSelect.value);
    location.reload();
  });
}

// tabs

function initTabs() {
  els.tabBar.innerHTML = VIEWS.map(
    (v) => `<button type="button" role="tab" class="tab" id="tab-btn-${v.id}"
                 aria-controls="tab-panel-${v.id}" aria-selected="false" data-tab="${v.id}">${U.escapeHtml(
      v.labelKey ? t(v.labelKey) : v.label,
    )}</button>`,
  ).join("");

  els.tabPanels.innerHTML = VIEWS.map(
    (v) =>
      `<div class="tab-panel" id="tab-panel-${v.id}" role="tabpanel" aria-labelledby="tab-btn-${v.id}" hidden></div>`,
  ).join("");

  els.tabBar.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-tab]");
    if (btn) location.hash = btn.dataset.tab;
  });

  els.tabBar.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const i = VIEWS.findIndex((v) => v.id === state.activeTab);
    const next =
      VIEWS[
      (i + (e.key === "ArrowRight" ? 1 : VIEWS.length - 1)) % VIEWS.length
      ];
    location.hash = next.id;
    U.$(`#tab-btn-${next.id}`)?.focus();
    e.preventDefault();
  });

  window.addEventListener("hashchange", () => activate(location.hash.slice(1)));
  activate(location.hash.slice(1));
}

function activate(id) {
  const view = VIEWS.find((v) => v.id === id) || VIEWS[0];
  if (state.activeTab === view.id) return;
  state.activeTab = view.id;

  for (const v of VIEWS) {
    const on = v.id === view.id;
    U.$(`#tab-btn-${v.id}`).setAttribute("aria-selected", String(on));
    U.$(`#tab-btn-${v.id}`).classList.toggle("tab--active", on);
    U.$(`#tab-panel-${v.id}`).hidden = !on;
  }

  const panel = U.$(`#tab-panel-${view.id}`);
  if (!mounted.has(view.id)) {
    view.mount(panel, ctx);
    if (TARGETED_VIEWS.has(view.id)) mountTargetContent(panel);
    // A view builds its own markup, so its data-i18n attributes have to be
    // resolved *after* mount; the initial applyI18n() only saw index.html.
    applyI18n(panel);
    mounted.add(view.id);
  }

  renderServerTarget();
  refreshActive(true);

  clearInterval(refreshTimer);
  if (view.interval)
    refreshTimer = setInterval(() => refreshActive(false), view.interval);
}

function currentView() {
  return VIEWS.find((v) => v.id === state.activeTab);
}

async function refreshActive(force) {
  const view = currentView();
    if (!view || !view.refresh) return;
  if (TARGETED_VIEWS.has(view.id) && !selectedServer()) return;
  if (force) invalidate();
  try {
    await view.refresh(ctx);
    // Views rewrite parts of their markup on refresh; re-resolving the
    // declarative bindings keeps those parts in the current language.
    applyI18n(U.$(`#tab-panel-${view.id}`));
    renderFooter();
  } catch (e) {
        console.error(`[${view.id}] refresh failed`, e);
  }
}

function redrawActive() {
  const view = currentView();
  if (view?.redraw) view.redraw(ctx);
}

function connectStream() {
  // 换服务器/重连时，旧的挂起提示一律作废，避免把 A 服务器的码填到 B
  resetPrompts();
  // 把右上角选中的语言带给面板，由它透传到控制接口，人工干预通知按这个语言发
  const lang = encodeURIComponent(getLocale());
  const es = new EventSource(`/api/events?serverId=${encodeURIComponent(selectedServer())}&lang=${lang}`);

  es.addEventListener("open", () => {
    state.streamOpen = true;
    renderStatusBadge();
    // 打开面板/断线重连时，先补一次挂起中的验证码请求：
    // SSE 只推新事件，页面晚打开就会漏掉已经弹过的窗口。
    void api
      .forServer(selectedServer())
      .prompts()
      .then(({ prompts }) => {
        for (const prompt of prompts || []) enqueuePrompt(prompt, selectedServer());
      })
      .catch(() => {});
  });

  es.addEventListener("state", (e) => {
    state.streamOpen = true;
    const next = JSON.parse(e.data);
    if (next.serverId) {
      state.statuses.set(next.serverId, next);
      setCodes(next.serverId, next.codes || []);
    }
    if (!next.serverId || next.serverId === selectedServer()) applyState(next);
    else currentView()?.onState?.(next, ctx);
  });

  es.addEventListener("log", (e) => {
    const entry = JSON.parse(e.data);
    // 广播给所有视图：日志页在后台时也要继续收，否则切回来会缺行
    for (const v of VIEWS) v.onLog?.(entry, ctx);
  });

  es.addEventListener("codes", (e) => {
    const payload = JSON.parse(e.data);
    if (payload.serverId) setCodes(payload.serverId, payload.codes || []);
  });

  es.addEventListener("prompt", (e) => {
    const prompt = JSON.parse(e.data);
    // 多服务器时 hub 会把所有服务器的事件广播过来，只认当前选中那台
    if (prompt.serverId && prompt.serverId !== selectedServer()) return;
    enqueuePrompt(prompt, selectedServer());
  });

  es.addEventListener("prompt-cleared", (e) => {
    const payload = JSON.parse(e.data);
    clearPrompt(payload?.id);
  });

  es.addEventListener("reset", (e) => {
    const { serverId } = JSON.parse(e.data);
    for (const v of VIEWS) v.onReset?.(serverId, ctx);
    resetPrompts();
    if (serverId === selectedServer()) U.toast(t("toast.controlRestarted"), "warn");
  });

  es.addEventListener("connections", (e) => {
    const list = JSON.parse(e.data).connections || [];
    if (selectedServer() && !list.some((item) => item.id === selectedServer() && item.enabled)) {
      selectServer("");
      location.reload();
      return;
    }
    if (!selectedServer() && list.length === 1 && list[0].enabled) {
      selectServer(list[0].id);
      location.reload();
      return;
    }
    renderServerSelect(list);
    if (state.activeTab === "connections") refreshActive(true);
    currentView()?.onConnections?.(list, ctx);
    if (["overview", "accounts", "runs"].includes(state.activeTab)) refreshActive(true);
  });

  es.onerror = () => {
    state.streamOpen = false;
    renderStatusBadge();
  };
}

function applyState(next) {
  state.status = next;
  U.setTimeZone(next.timezone);
  renderStatusBadge();
  renderControlStrip();
  renderFooter();
  currentView()?.onState?.(next, ctx);
}

// status
function renderStatusBadge() {
  const s = state.status;
  const badge = els.statusBadge;
  badge.classList.remove(
    "status-live",
    "status-warn",
    "status-down",
    "status-unknown",
  );

  if (!selectedServer() && state.streamOpen) {
    badge.classList.add("status-unknown");
    els.statusText.textContent = state.configuredCount === 0
      ? "Add a server in Connections"
      : state.configuredCount === 1 && state.servers.length === 0
        ? "Enable the server in Connections"
        : "Select a server for controls";
  } else if (!state.streamOpen && !s) {
    badge.classList.add("status-down");
    els.statusText.textContent = t("status.dashboardUnreachable");
  } else if (!s) {
    badge.classList.add("status-unknown");
    els.statusText.textContent = t("status.connecting");
  } else if (!s.reachable) {
    badge.classList.add("status-down");
    els.statusText.textContent = t("status.botOffline");
  } else if (s.authOk === false) {
    badge.classList.add("status-warn");
    els.statusText.textContent = t("status.tokenRejected");
  } else if (s.botRunning) {
    badge.classList.add("status-live");
    els.statusText.textContent = t("status.runningNow");
  } else {
    badge.classList.add("status-live");
    els.statusText.textContent = t("status.connected");
  }
  badge.title = localizeRuntimeError(s?.lastError) || els.statusText.textContent;
}

function renderFooter() {
  const { footerStatus, footerScriptVersion } = els;
  if (!footerStatus) return;

  const s = state.status;
  const outcome = s?.botOutcome;

  footerStatus.textContent = !s
    ? t("status.connecting")
    : !s.reachable
      ? t("status.disconnected")
      : outcome === "error"
        ? t("status.error")
        : outcome === "interrupted"
          ? t("status.interrupted")
          : outcome === "stopped"
            ? t("status.stopped")
            : outcome === "success"
              ? t("status.success")
              : s.botRunning
                ? t("status.running")
                : t("status.connected");

  // The dashboard version is a translated string too, so it has to be
  // rewritten here rather than once at boot - otherwise it keeps whatever
  // language was active on first paint after the user switches.
  if (els.footerVersion) {
    els.footerVersion.textContent = t("app.footerDashboard", {
      version: window.APP_VERSION || "Development",
    });
  }

  footerScriptVersion.textContent = t("app.footerScript", {
    version: s?.version || "\u2013",
  });
}

function renderControlStrip() {
  const s = state.status;
  const botState = s?.botState || "unknown";
  const outcome = s?.botOutcome;
  const usable = Boolean(s?.reachable && s?.authOk !== false);
  const running = Boolean(s?.botRunning);

  const sleepSec = U.sleepRemainingSec(s);
  const wasSleeping = sleepWasShown;
  sleepWasShown = sleepSec != null;
  if (wasSleeping && !sleepWasShown) redrawActive();
  const { cls, label } = U.pillParts(
    sleepSec != null
      ? "sleeping"
      : outcome || (botState === "unknown" ? "idle" : botState),
  );
  els.ctlPill.className = `pill ${cls}`;
  els.ctlPill.textContent = label;

  const bot = s?.bot;
  const run = bot?.run;
  const bits = [];
  if (sleepSec != null) {
    bits.push(t("ctl.runStartsIn", { duration: U.fmtDuration(sleepSec) }));
  } else if (running) {
    if (bot?.pid) bits.push(t("ctl.pid", { pid: bot.pid }));
    if (bot?.startedAt) bits.push(t("ctl.startedAt", { time: U.fmtRelativeDetailed(bot.startedAt) }));
    if (run?.accountsTotal)
      bits.push(t("ctl.accounts", { seen: run.accountsSeen || 0, total: run.accountsTotal }));
    if (run?.collected != null) bits.push(t("ctl.points", { points: U.fmtSigned(run.collected) }));
    const estimate = U.runEstimateLabel(s);
    if (estimate) bits.push(estimate);
  } else if (outcome) {
    const processed = run?.accountsSeen || run?.totals?.accountsProcessed || run?.accountsTotal;
    if (processed) bits.push(t("ctl.accountsProcessed", { count: processed }));
    if (run?.collected != null && run.collected !== 0)
      bits.push(t("ctl.pointsEarned", { points: U.fmtSigned(run.collected) }));
  }
  if (!running && s?.schedule?.enabled && s.schedule.nextRunAt) {
    bits.push(t("ctl.nextRun", { time: U.fmtDateTime(s.schedule.nextRunAt) }));
  }
  if (!running && !bits.length && bot?.lastExit) {
    const code = bot.lastExit.code ?? "n/a";
    bits.push(
      bot.lastExit.signal
        ? t("ctl.lastExitSignal", { code, signal: bot.lastExit.signal })
        : t("ctl.lastExit", { code }),
    );
  }
  U.renderTicker(
    els.ctlDetail,
    bits.join(" \u00b7 ") ||
      t(usable ? "ctl.ready" : "ctl.unavailable"),
  );

  els.btnStart.disabled = !usable || running;
  els.btnStop.disabled = !usable || !running;
  els.btnRestart.disabled = !usable;
  els.btnForceStop.disabled = !usable || !running;
  els.btnShutdown.disabled = !usable;
}

async function control(action, body, { confirm: confirmMsg, success } = {}) {
  const name = els.serverSelect.selectedOptions[0]?.textContent || "";
  if (!selectedServer()) {
    U.toast(t("ctl.selectServerFirst"), "warn");
    return;
  }
  if (confirmMsg && !window.confirm(`${confirmMsg}\n\nServer: ${name}`)) return;
  try {
    await api.control(action, body || {});
    U.toast(success || t("toast.actionSent", { action }), "success");
  } catch (e) {
    U.toast(e.message, e.status === 409 ? "warn" : "error");
  }
}

function initControls() {
  els.btnStart.addEventListener("click", () =>
    control("start", {}, { success: t("toast.runStarted") }),
  );
  els.btnStop.addEventListener("click", () =>
    control("stop", { force: false }, { success: t("toast.stopSent") }),
  );
  els.btnRestart.addEventListener("click", () =>
    control(
      "restart",
      {},
      {
        confirm: t("confirm.restart"),
        success: t("toast.restarting"),
      },
    ),
  );
  els.btnForceStop.addEventListener("click", () => {
    closeMenu();
    control(
      "stop",
      { force: true },
      {
        confirm: t("confirm.forceStop"),
        success: t("toast.forceStopSent"),
      },
    );
  });
  els.btnShutdown.addEventListener("click", () => {
    closeMenu();
    control(
      "shutdown",
      {},
      {
        confirm: t("confirm.shutdown"),
        success: t("toast.shutdownSent"),
      },
    );
  });

  els.btnMore.addEventListener("click", (e) => {
    e.stopPropagation();
    const open = els.ctlMenu.hidden;
    els.ctlMenu.hidden = !open;
    els.btnMore.setAttribute("aria-expanded", String(open));
  });
  document.addEventListener("click", closeMenu);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeMenu();
  });
}

function closeMenu() {
  els.ctlMenu.hidden = true;
  els.btnMore.setAttribute("aria-expanded", "false");
}

// login code

const codeKey = (c) => `${c.serverId}:${c.userName}:${c.number}:${c.issuedAt}`;

function setCodes(serverId, codes) {
  state.serverCodes.set(serverId, codes);
  state.codes = [...state.serverCodes].flatMap(([id, list]) =>
    list.map((code) => ({ ...code, serverId: id, serverName: state.serverNames.get(id) || id })));
  const fresh = state.codes.filter((c) => !knownCodeKeys.has(codeKey(c)));
  if (fresh.length) {
    els.loginCodesAnnounce.textContent = fresh
      .map(
        (c) =>
          t("loginCodes.announceServer", {
            server: c.serverName,
            user: c.userName,
            number: c.number,
          }),
      )
      .join(" ");
  }
  knownCodeKeys = new Set(state.codes.map(codeKey));
  renderCodes();
}

function renderCodes() {
  state.codes = state.codes.filter((c) => Date.parse(c.expiresAt) > Date.now());
  els.loginCodesSection.hidden = state.codes.length === 0;
  if (!state.codes.length) return;

  els.loginCodesList.innerHTML = state.codes
    .map((c) => {
      const secsLeft = Math.max(
        0,
        Math.round((Date.parse(c.expiresAt) - Date.now()) / 1000),
      );
      return `
                <div class="login-code-card" data-server-id="${U.escapeAttr(c.serverId || "")}">
                    <div class="login-code-number">${U.escapeHtml(c.number)}</div>
                    <div class="login-code-info">
                        <span class="login-code-name">${U.escapeHtml(c.userName)}</span>
                        <span class="login-code-name multi-server-only">${U.escapeHtml(c.serverName)}</span>
                        <span class="login-code-countdown ${secsLeft <= 15 ? "urgent" : ""}">${U.escapeHtml(
                            t("loginCodes.expiresIn", { seconds: secsLeft }),
                        )}</span>
                    </div>
                </div>`;
    })
    .join("");
}

// init

function renderServerSelect(list) {
  setServerPresentation(list, document.documentElement);
  state.configuredCount = list.length;
  const enabled = list.filter((item) => item.enabled);
  state.servers = enabled;
  state.serverNames = new Map(enabled.map((item) => [item.id, item.name]));
  for (const id of state.serverCodes.keys()) {
    if (!state.serverNames.has(id)) state.serverCodes.delete(id);
  }
  for (const id of state.statuses.keys()) {
    if (!state.serverNames.has(id)) state.statuses.delete(id);
  }
  state.codes = [...state.serverCodes].flatMap(([id, codes]) =>
    codes.map((code) => ({ ...code, serverId: id, serverName: state.serverNames.get(id) || id })));
  renderCodes();
  renderServerTarget();
  renderStatusBadge();
}

function renderServerTarget() {
  const options = `<option value="">${U.escapeHtml(t("server.selectPlaceholder"))}</option>` +
    state.servers.map((item) => `<option value="${U.escapeAttr(item.id)}">${U.escapeHtml(item.name)}</option>`).join("");
  els.serverSelect.innerHTML = options;
  els.serverSelect.value = selectedServer();
  els.serverSelect.disabled = state.servers.length === 0;
  for (const panel of els.tabPanels.querySelectorAll("[data-target-content]")) {
    panel.hidden = !selectedServer();
    panel.previousElementSibling.hidden = Boolean(selectedServer());
  }
}

function changeTarget(select) {
  const previous = selectedServer();
  if (select.value === previous) return;
  if (currentView()?.canChangeServer?.() === false) {
    select.value = previous;
    return;
  }
  selectServer(select.value);
  location.reload();
}

function mountTargetContent(panel) {
  const content = document.createElement("div");
  content.dataset.targetContent = "";
  while (panel.firstChild) content.appendChild(panel.firstChild);
  panel.innerHTML = `<p class="empty-note">${U.escapeHtml(t("server.selectForTab"))}</p>`;
  panel.appendChild(content);
}

async function init() {
  // i18n 必须最先跑：把恢复的语言映射到 <html lang> 并解析 index.html 里的 data-i18n
  initI18n();
  initVersion();
  initTheme();
  initLanguage();
  try {
    const list = (await api.connections()).connections || [];
    const enabled = list.filter((item) => item.enabled);
    if (!enabled.some((item) => item.id === selectedServer())) selectServer("");
    if (!selectedServer() && list.length === 1 && enabled.length === 1) selectServer(enabled[0].id);
    renderServerSelect(list);
  } catch (error) {
    renderServerSelect([]);
    U.toast(error.message, "error");
  }
  els.serverSelect.addEventListener("change", () => changeTarget(els.serverSelect));
  initControls();
  initTabs();
  connectStream();
}

void init();

setInterval(renderCodes, 1000);
setInterval(() => {
  if (U.sleepRemainingSec(state.status) != null || sleepWasShown) {
    renderControlStrip();
    currentView()?.onTick?.(ctx);
  }
}, 1000);
// While a run is active, the "started Xh Ym ago" text in the control strip
// only changes with the clock, not with SSE pushes, so repaint it on a timer.
setInterval(() => {
  if (state.status?.botRunning) renderControlStrip();
  currentView()?.onTick?.(ctx);
}, 15000);
window.addEventListener("focus", () => refreshActive(true));
window.addEventListener(
  "resize",
  U.debounce(() => {
    redrawActive();
    renderControlStrip();
  }, 200),
);