import * as U from "../util.js";
import { getLocale, hasKey, t } from "../i18n/index.js";
import { localizeRuntimeError } from "../i18n/runtimeErrors.js";
import { currencyOptions, currencySymbol, rateFromReward } from "../pointsValue.js";

let rootEl;
let context;
let connections = [];
let editing = null;
let busy = false;
let dragging = null;
let armedRemove = null; // two-step remove, same pattern as the accounts page
let armedAt = null;
let refreshSequence = 0;

// 连接测试结果由服务端按 kind 返回英文消息，这里按 kind 换成中文。
const testStatus = (result) => {
  const key = `connections.test.${result.kind}`;
  if (!hasKey(key)) return result.message;
  const status = /HTTP (\d+)/.exec(result.message || "")?.[1];
  return t(key, { status: status || "?" });
};

// 少量固定的接口错误串
const SERVER_ERRORS = {
  "Connection not found.": "connections.err.notFound",
  "Enter the token again to test a different URL.": "connections.err.tokenAgain",
  "A valid server ID is required.": "connections.err.serverId",
  "Control API requires a token. Update the connection token.": "connections.err.needToken",
  "Choose a currency from the list.": "connections.err.currency",
  "Points per unit must be a number greater than zero.": "connections.err.pointsPerUnit",
  "Set both a currency and a points rate, or leave both blank.": "connections.err.currencyRatePair",
  "Set both the reward cost and worth, or leave both blank.": "connections.err.rewardPair",
  "Reward cost and worth must be numbers greater than zero.": "connections.err.rewardPositive",
  "The points rate must match the reward cost divided by its worth.": "connections.err.rateMismatch",
};
const localizeError = (msg) => {
  const key = SERVER_ERRORS[msg];
  return key && hasKey(key) ? t(key) : msg;
};

let currencyChoices = null;

function currencySelectOptions(selected) {
  currencyChoices ||= currencyOptions();
  const options = [...currencyChoices];
  // keep a stored value selectable even if this browser's list lacks it
  if (selected && !options.some((option) => option.code === selected))
    options.push({ code: selected, label: selected });
  return `<option value="">${U.escapeHtml(t("common.notSet"))}</option>${options.map((option) =>
    `<option value="${U.escapeAttr(option.code)}"${option.code === selected ? " selected" : ""}>${U.escapeHtml(option.label)}</option>`).join("")}`;
}

// "$1", "CHF 1", "\u20ac1": one unit of the currency, formatted by Intl.
function oneUnit(code) {
  try {
    return new Intl.NumberFormat(getLocale(), { style: "currency", currency: code, maximumFractionDigits: 0 }).format(1);
  } catch {
    return `${code} 1`;
  }
}

function valueMeta(connection) {
  if (!connection.currency || !connection.pointsPerUnit) return "";
  return ` \u00b7 ${t("connections.valueMeta", {
    rate: Number(connection.pointsPerUnit).toLocaleString(getLocale()),
    unit: oneUnit(connection.currency),
  })}`;
}

function pointsValueTemplate(edited) {
  const symbol = edited?.currency ? currencySymbol(edited.currency) : "";
  const unit = symbol || t("connections.pointsValue.unit");
  return `
        <div class="field-item field-wide points-value" role="group" aria-labelledby="points-value-title">
          <span id="points-value-title" class="points-value-title">${U.escapeHtml(t("connections.pointsValue.title"))} <span class="field-hint">${U.escapeHtml(t("connections.form.optional"))}</span></span>
          <span class="field-hint">${U.escapeHtml(t("connections.pointsValue.hint"))}</span>
          <div class="field-grid">
            <label class="field field-item">
              <span>${U.escapeHtml(t("connections.pointsValue.currency"))}</span>
              <select class="input" name="currency">${currencySelectOptions(edited?.currency || "")}</select>
            </label>
            <label class="field field-item">
              <span>${U.escapeHtml(t("connections.pointsValue.rewardCost"))}</span>
              <input class="input" name="rewardCost" data-calc="points" type="number" inputmode="decimal" min="0" step="any"
                autocomplete="off" value="${U.escapeAttr(edited?.rewardCost ?? "")}">
            </label>
            <label class="field field-item">
              <span id="points-worth-label">${U.escapeHtml(symbol ? t("connections.pointsValue.worthWithSymbol", { symbol }) : t("connections.pointsValue.worth"))}</span>
              <input class="input" name="rewardWorth" data-calc="worth" type="number" inputmode="decimal" min="0" step="any"
                autocomplete="off" value="${U.escapeAttr(edited?.rewardWorth ?? "")}">
            </label>
            <label class="field field-item">
              <span id="points-rate-label">${U.escapeHtml(t("connections.pointsValue.rate", { unit }))}</span>
              <input class="input" name="pointsPerUnit" type="number" inputmode="decimal" min="0" step="any"
                autocomplete="off" value="${U.escapeAttr(edited?.pointsPerUnit ?? "")}" aria-describedby="points-calc-hint">
            </label>
            <button type="button" class="btn btn-warn" data-action="clear-points-value" title="${U.escapeAttr(t("connections.pointsValue.clearTitle"))}">${U.escapeHtml(t("common.clear"))}</button>
          </div>
          <span id="points-calc-hint" class="field-hint">${U.escapeHtml(t("connections.pointsValue.calcHint"))}</span>
        </div>`;
}

function formTemplate(edited) {
  const nameHidden = Boolean(edited?.nameRedacted);
  const urlHidden = Boolean(edited?.apiUrlRedacted);
  const hasToken = Boolean(edited?.hasToken);
  return `
    <form id="connection-form" class="connection-form form" aria-labelledby="connection-form-heading">
      <h3 id="connection-form-heading" class="connection-form-title">${edited ? U.escapeHtml(t("connections.editTitle", { name: edited.name })) : U.escapeHtml(t("connections.addServer"))}</h3>
      <div class="field-grid">
        <label class="field field-item">
          <span>${U.escapeHtml(t("connections.form.name"))}</span>
          <input class="input" name="name" ${nameHidden ? "" : "required"} maxlength="120" autocomplete="off"
            placeholder="${nameHidden ? U.escapeAttr(t("connections.hiddenKeep")) : "alpha"}"
            value="${U.escapeAttr(nameHidden ? "" : edited?.name || "")}">
        </label>
        <label class="field field-item">
          <span>${U.escapeHtml(t("connections.form.apiUrl"))}</span>
          <input class="input" name="apiUrl" type="url" inputmode="url" ${urlHidden ? "" : "required"} maxlength="2048"
            autocomplete="off" autocapitalize="off" spellcheck="false"
            placeholder="${urlHidden ? U.escapeAttr(t("connections.hiddenKeep")) : "http://server:3010"}"
            value="${U.escapeAttr(urlHidden ? "" : edited?.apiUrl || "")}">
        </label>
        <div class="field field-item field-wide">
          <label for="connection-token">${U.escapeHtml(t("connections.form.token"))} <span class="field-hint">${U.escapeHtml(t("connections.form.optional"))}</span></label>
          <div class="input-group">
            <input class="input input--mono" id="connection-token" name="apiToken" type="password" maxlength="4096"
              autocomplete="new-password" autocapitalize="off" spellcheck="false" aria-describedby="connection-token-hint"
              placeholder="${hasToken ? U.escapeAttr(t("connections.tokenPlaceholderStored")) : U.escapeAttr(t("connections.tokenPlaceholderNew"))}">
            <button type="button" class="btn" data-action="toggle-token" aria-controls="connection-token" aria-pressed="false">${U.escapeHtml(t("connections.show"))}</button>
            ${hasToken ? `<button type="button" class="btn btn-danger" data-action="arm-clear-token">${U.escapeHtml(t("connections.tokenDelete"))}</button>
            <span class="acc-delete-confirm" data-token-confirm hidden>
              <button type="button" class="btn btn-icon" data-action="cancel-clear-token" aria-label="${U.escapeAttr(t("connections.cancelDeleteToken"))}" title="${U.escapeAttr(t("connections.cancelDeleteToken"))}"><i class="ph ph-x" aria-hidden="true"></i></button>
              <button type="button" class="btn btn-danger btn-icon" data-action="clear-token" aria-label="${U.escapeAttr(t("connections.confirmDeleteToken"))}" title="${U.escapeAttr(t("connections.deleteTokenTitle"))}"><i class="ph ph-trash" aria-hidden="true"></i></button>
            </span>
            <input type="hidden" name="clearToken" value="1" disabled>` : ""}
          </div>
          <span id="connection-token-hint" class="field-hint">${hasToken
            ? U.escapeHtml(t("connections.tokenStoredHint"))
            : U.escapeHtml(t("connections.tokenNewHint"))}</span>
        </div>
        ${pointsValueTemplate(edited)}
      </div>
      ${nameHidden || urlHidden ? `<p class="hint">${U.escapeHtml(t("connections.fieldsHiddenHint"))}</p>` : ""}
      <div id="connection-message" class="notice" role="status" hidden></div>
      <div class="form-actions">
        <button type="submit" class="btn btn-primary">${edited ? U.escapeHtml(t("connections.saveChanges")) : U.escapeHtml(t("connections.addServer"))}</button>
        <button type="button" class="btn" data-action="test-form">${U.escapeHtml(t("connections.testConnection"))}</button>
        <button type="button" class="btn" data-action="cancel">${U.escapeHtml(t("connections.cancel"))}</button>
      </div>
    </form>`;
}

function render() {
  const edited = connections.find((connection) => connection.id === editing);
  const formOpen = editing !== null;
  rootEl.innerHTML = `
    <section class="panel" aria-labelledby="connections-heading">
      <div class="panel-head">
        <h2 id="connections-heading">${U.escapeHtml(t("connections.heading"))}</h2>
        <button type="button" class="btn btn-primary" data-action="add" ${formOpen ? "disabled" : ""}>${U.escapeHtml(t("connections.addServer"))}</button>
      </div>
      <div class="connections-intro">
        <p class="hint">${U.escapeHtml(t("connections.intro"))}</p>
        ${connections.length > 1 ? `<p class="hint" id="connection-reorder-help">${U.escapeHtml(t("connections.reorderHelp"))}</p>` : ""}
      </div>
      ${formOpen ? formTemplate(edited) : '<div id="connection-message" class="notice" role="status" hidden></div>'}
      <div class="connection-list">
        ${connections.length ? connections.map((connection) => `
          <article class="connection-row" data-connection-id="${U.escapeAttr(connection.id)}">
            <button type="button" class="connection-grab" data-grab="${U.escapeAttr(connection.id)}"
              aria-label="${U.escapeAttr(t("connections.reorderAria", { name: connection.name }))}" ${connections.length > 1 ? 'aria-describedby="connection-reorder-help"' : ""}
              title="${U.escapeAttr(t("connections.reorderTitle"))}" ${connections.length < 2 || formOpen ? "disabled" : ""}>
              <i class="ph ph-dots-nine" aria-hidden="true"></i>
            </button>
            <div class="connection-info">
              <div class="connection-title">
                <h3>${U.escapeHtml(connection.name)}</h3>
                <span class="pill ${connection.status === "connected" ? "pill-success" : connection.status === "disabled" ? "pill-idle" : "pill-warn"}">${U.escapeHtml(hasKey(`connections.status.${connection.status}`) ? t(`connections.status.${connection.status}`) : connection.status)}</span>
              </div>
              <span class="connection-meta">${U.escapeHtml(connection.apiUrl)}${U.escapeHtml(valueMeta(connection))} · ${connection.checkedAt ? U.escapeHtml(t("connections.checkedAt", { time: U.fmtDateTime(connection.checkedAt) })) : U.escapeHtml(t("connections.notChecked"))}${connection.lastError ? ` · ${U.escapeHtml(localizeRuntimeError(connection.lastError))}` : ""}</span>
            </div>
            <div class="connection-actions">
              <button type="button" class="btn btn-small" data-action="edit" data-id="${U.escapeAttr(connection.id)}">${U.escapeHtml(t("connections.edit"))}</button>
              <button type="button" class="btn btn-small" data-action="test" data-id="${U.escapeAttr(connection.id)}">${U.escapeHtml(t("connections.test"))}</button>
              <button type="button" class="btn btn-small" data-action="toggle" data-id="${U.escapeAttr(connection.id)}">${U.escapeHtml(connection.enabled ? t("connections.disable") : t("connections.enable"))}</button>
              <button type="button" class="btn btn-small btn-collapse" data-action="export" data-id="${U.escapeAttr(connection.id)}" aria-label="${U.escapeAttr(t("connections.exportAria", { name: connection.name }))}" ${formOpen ? "disabled" : ""} title="${U.escapeAttr(t("connections.exportTitle"))}"><i class="ph ph-export btn-collapse-icon" aria-hidden="true"></i><span class="btn-collapse-label">${U.escapeHtml(t("connections.export"))}</span></button>
              ${armedRemove === connection.id
                ? `<span class="acc-delete-confirm">
                    <button type="button" class="btn btn-icon btn-small" data-action="cancel-remove" data-id="${U.escapeAttr(connection.id)}" aria-label="${U.escapeAttr(t("connections.cancelRemove"))}" title="${U.escapeAttr(t("connections.cancelRemove"))}"><i class="ph ph-x" aria-hidden="true"></i></button>
                    <button type="button" class="btn btn-danger btn-icon btn-small" data-action="remove" data-id="${U.escapeAttr(connection.id)}" aria-label="${U.escapeAttr(t("connections.confirmRemoveAria", { name: connection.name }))}" title="${U.escapeAttr(t("connections.removeConfirmTitle"))}"><i class="ph ph-trash" aria-hidden="true"></i></button>
                  </span>`
                : `<button type="button" class="btn btn-danger btn-small btn-collapse" data-action="arm-remove" data-id="${U.escapeAttr(connection.id)}" aria-label="${U.escapeAttr(t("connections.removeAria", { name: connection.name }))}" title="${U.escapeAttr(formOpen ? t("connections.removeBlockedTitle") : t("connections.removeTitle"))}" ${formOpen ? "disabled" : ""}><i class="ph ph-trash btn-collapse-icon" aria-hidden="true"></i><span class="btn-collapse-label">${U.escapeHtml(t("connections.remove"))}</span></button>`}
            </div>
          </article>`).join("") : `<p class="empty-note">${U.escapeHtml(t("connections.empty"))}</p>`}
      </div>
    </section>`;
}

function message(text, ok) {
  const el = U.$("#connection-message", rootEl);
  el.hidden = false;
  el.className = `notice ${ok ? "notice--success" : "notice--warn"}`;
  el.textContent = text;
}

function formValues() {
  const form = U.$("#connection-form", rootEl);
  if (!form.reportValidity()) return null;
  const data = new FormData(form);
  const edited = connections.find((connection) => connection.id === editing);
  const body = {};
  if (!edited?.nameRedacted || data.get("name")) body.name = data.get("name");
  if (!edited?.apiUrlRedacted || data.get("apiUrl")) body.apiUrl = data.get("apiUrl");
  const token = data.get("apiToken");
  if (token || data.has("clearToken") || editing === "new") body.apiToken = data.has("clearToken") ? "" : token;
  const currency = data.get("currency") || null;
  const rateText = String(data.get("pointsPerUnit") ?? "").trim();
  const pointsPerUnit = rateText === "" ? null : Number(rateText);
  const costText = String(data.get("rewardCost") ?? "").trim();
  const worthText = String(data.get("rewardWorth") ?? "").trim();
  const rewardCost = costText === "" ? null : Number(costText);
  const rewardWorth = worthText === "" ? null : Number(worthText);
  if ((rewardCost === null) !== (rewardWorth === null) ||
      (rewardCost !== null && (!(rewardCost > 0) || !(rewardWorth > 0)))) {
    message(t("connections.formError.rewardPair"), false);
    return null;
  }
  if (rewardCost !== null) {
    const calculated = rateFromReward(rewardCost, rewardWorth);
    if (!Number.isFinite(calculated) || calculated <= 0) {
      message(t("connections.formError.rateRounded"), false);
      return null;
    }
  }
  if ((currency === null) !== (pointsPerUnit === null) || (pointsPerUnit !== null && !(pointsPerUnit > 0))) {
    message(t("connections.formError.currencyRatePair"), false);
    return null;
  }
  body.currency = currency;
  body.pointsPerUnit = pointsPerUnit;
  body.rewardCost = rewardCost;
  body.rewardWorth = rewardWorth;
  return body;
}

// Keep the currency symbol in the labels, and fill the rate from a reward's
// cost and worth ("6,500 pts is worth 5" -> 1,300 points per 1).
function syncCurrencyLabels() {
  const code = U.$('#connection-form [name="currency"]', rootEl)?.value;
  const symbol = code ? currencySymbol(code) : "";
  const rate = U.$("#points-rate-label", rootEl);
  const worth = U.$("#points-worth-label", rootEl);
  const unit = symbol || t("connections.pointsValue.unit");
  if (rate) rate.textContent = t("connections.pointsValue.rate", { unit });
  if (worth)
    worth.textContent = symbol
      ? t("connections.pointsValue.worthWithSymbol", { symbol })
      : t("connections.pointsValue.worth");
}

function syncRateFromReward() {
  const points = U.$('#connection-form [data-calc="points"]', rootEl)?.value;
  const worth = U.$('#connection-form [data-calc="worth"]', rootEl)?.value;
  const rate = rateFromReward(points, worth);
  U.$('#connection-form [name="pointsPerUnit"]', rootEl).value = Number.isFinite(rate) && rate > 0 ? String(rate) : "";
}

async function run(action) {
  if (busy) return;
  busy = true;
  try { await action(); }
  catch (error) { message(localizeError(error.message), false); }
  finally { busy = false; }
}

function reorderedIds(id, beforeId) {
  const ids = connections.map((connection) => connection.id);
  const from = ids.indexOf(id);
  if (from < 0 || (beforeId !== null && !ids.includes(beforeId))) return null;
  const to = beforeId === null ? ids.length : ids.indexOf(beforeId);
  ids.splice(from, 1);
  ids.splice(to - (from < to ? 1 : 0), 0, id);
  return ids.every((item, index) => item === connections[index].id) ? null : ids;
}

function clearDrag() {
  rootEl.querySelectorAll(".connection-row").forEach((row) =>
    row.classList.remove("connection-row--dragging", "connection-row--drop-before", "connection-row--drop-after"));
  dragging = null;
}

export default {
  id: "connections",
  labelKey: "tab.connections",
  interval: 10000,
  mount(root, ctx) {
    rootEl = root;
    context = ctx;
    const persistOrder = (ids, focusId) => {
      if (!ids) return;
      refreshSequence++;
      void run(async () => {
        await context.api.reorderConnections(ids);
        await this.refresh(context, { force: true });
        message(t("connections.orderUpdated"), true);
        if (focusId) {
          [...root.querySelectorAll("[data-grab]")].find((handle) => handle.dataset.grab === focusId)?.focus();
        }
      });
    };
    root.addEventListener("pointerdown", (event) => {
      const handle = event.target.closest("button[data-grab]");
      if (!handle || handle.disabled || busy || editing !== null || event.button !== 0) return;
      refreshSequence++;
      dragging = { id: handle.dataset.grab, pointerId: event.pointerId, x: event.clientX, y: event.clientY, moved: false, beforeId: null };
      handle.setPointerCapture(event.pointerId);
      handle.closest(".connection-row").classList.add("connection-row--dragging");
    });
    root.addEventListener("pointermove", (event) => {
      if (!dragging || dragging.pointerId !== event.pointerId) return;
      if (!dragging.moved && Math.hypot(event.clientX - dragging.x, event.clientY - dragging.y) < 6) return;
      dragging.moved = true;
      const rows = [...root.querySelectorAll(".connection-row")];
      rows.forEach((row) => row.classList.remove("connection-row--drop-before", "connection-row--drop-after"));
      const before = rows.find((row) => {
        const rect = row.getBoundingClientRect();
        return event.clientY < rect.top + rect.height / 2;
      });
      dragging.beforeId = before?.dataset.connectionId || null;
      if (before) before.classList.add("connection-row--drop-before");
      else rows.at(-1)?.classList.add("connection-row--drop-after");
      event.preventDefault();
    });
    root.addEventListener("pointerup", (event) => {
      if (!dragging || dragging.pointerId !== event.pointerId) return;
      const { id, beforeId, moved } = dragging;
      clearDrag();
      if (moved) persistOrder(reorderedIds(id, beforeId), id);
    });
    root.addEventListener("pointercancel", (event) => {
      if (dragging?.pointerId === event.pointerId) clearDrag();
    });
    root.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && editing !== null && !busy && event.target.closest("#connection-form")) {
        event.preventDefault();
        U.$('#connection-form [data-action="cancel"]', rootEl).click();
        return;
      }
      const handle = event.target.closest("button[data-grab]");
      if (!handle || handle.disabled || busy || dragging || editing !== null || !["ArrowUp", "ArrowDown"].includes(event.key)) return;
      event.preventDefault();
      const index = connections.findIndex((connection) => connection.id === handle.dataset.grab);
      if (index < 0) return;
      const before = event.key === "ArrowUp" ? connections[index - 1] : connections[index + 2];
      if (event.key === "ArrowUp" && !before) return;
      if (event.key === "ArrowDown" && index === connections.length - 1) return;
      persistOrder(reorderedIds(handle.dataset.grab, before?.id || null), handle.dataset.grab);
    });
    root.addEventListener("input", (event) => {
      if (event.target.matches?.("#connection-form [data-calc]")) syncRateFromReward();
      else if (event.target.matches?.('#connection-form [name="pointsPerUnit"]')) {
        U.$('#connection-form [name="rewardCost"]', rootEl).value = "";
        U.$('#connection-form [name="rewardWorth"]', rootEl).value = "";
      }
    });
    root.addEventListener("change", (event) => {
      if (event.target.matches?.('#connection-form [name="currency"]')) syncCurrencyLabels();
    });
    root.addEventListener("submit", (event) => {
      if (event.target.id !== "connection-form") return;
      event.preventDefault();
      const body = formValues();
      if (!body) return;
      void run(async () => {
        if (editing === "new") await context.api.addConnection(body);
        else await context.api.updateConnection(editing, body);
        location.reload();
      });
    });
    root.addEventListener("click", (event) => {
      const button = event.target.closest("button[data-action]");
      if (!button || busy || dragging) return;
      const { action, id } = button.dataset;
      if (editing !== null && ["arm-remove", "cancel-remove", "remove", "export"].includes(action)) return;
      if (action === "remove" && !U.confirmReady(armedAt)) return;
      const connection = connections.find((item) => item.id === id);
      if (action === "toggle-token") {
        const input = U.$("#connection-token", rootEl);
        const show = input.type === "password";
        input.type = show ? "text" : "password";
        button.textContent = show ? t("connections.hide") : t("connections.show");
        button.setAttribute("aria-pressed", String(show));
        return;
      }
      if (action === "clear-points-value") {
        const form = U.$("#connection-form", rootEl);
        U.$('[name="currency"]', form).value = "";
        for (const name of ["rewardCost", "rewardWorth", "pointsPerUnit"]) U.$(`[name="${name}"]`, form).value = "";
        syncCurrencyLabels();
        return;
      }
      if (["arm-clear-token", "cancel-clear-token", "clear-token"].includes(action)) {
        const form = U.$("#connection-form", rootEl);
        const armBtn = U.$('[data-action="arm-clear-token"]', form);
        const confirmEl = U.$("[data-token-confirm]", form);
        if (action === "clear-token") {
          if (!U.confirmReady(armedAt)) return;
          const input = U.$("#connection-token", form);
          input.value = "";
          input.disabled = true;
          input.placeholder = t("connections.tokenWillBeDeleted");
          U.$('[name="clearToken"]', form).disabled = false;
          U.$('[data-action="toggle-token"]', form).disabled = true;
          U.$("#connection-token-hint", form).textContent = t("connections.tokenRemovedOnSave");
        }
        armedAt = action === "arm-clear-token" ? performance.now() : null;
        confirmEl.hidden = action !== "arm-clear-token";
        armBtn.hidden = action !== "cancel-clear-token";
        if (action === "cancel-clear-token") armBtn.focus();
        else if (action === "arm-clear-token") U.$('[data-action="cancel-clear-token"]', form).focus();
        return;
      }
      if (action === "arm-remove" || action === "cancel-remove") {
        armedRemove = action === "arm-remove" ? id : null;
        armedAt = armedRemove ? performance.now() : null;
        render();
        const next = action === "arm-remove" ? "cancel-remove" : "arm-remove";
        [...rootEl.querySelectorAll(`[data-action="${next}"]`)].find((b) => b.dataset.id === id)?.focus();
        return;
      }
      if (action === "add" || action === "edit" || action === "cancel") {
        armedRemove = null;
        armedAt = null;
        const previous = editing;
        editing = action === "add" ? "new" : action === "edit" ? id : null;
        render();
        if (editing !== null) U.$("#connection-form input:not([type=hidden])", rootEl)?.focus();
        else if (previous === "new") U.$('[data-action="add"]', rootEl)?.focus();
        else [...rootEl.querySelectorAll('[data-action="edit"]')].find((b) => b.dataset.id === previous)?.focus();
        return;
      }
      void run(async () => {
        if (action === "test-form") {
          const body = formValues();
          if (!body) return;
          if (editing !== "new") body.id = editing;
          const result = await context.api.testConnection(body);
          message(testStatus(result), result.ok);
        } else if (action === "test" && connection) {
          const result = await context.api.testConnection({ id });
          message(`${connection.name}: ${testStatus(result)}`, result.ok);
        } else if (action === "toggle" && connection) {
          await context.api.updateConnection(id, { enabled: !connection.enabled });
          location.reload();
        } else if (action === "export" && connection) {
          const result = await context.api.exportConnection(id);
          message(t("connections.exportSaved", { filename: result.filename }), true);
        } else if (action === "remove" && connection) {
          armedRemove = null;
          armedAt = null;
          await context.api.removeConnection(id);
          location.reload();
        }
      });
    });
  },
  async refresh(ctx, { force = false } = {}) {
    if (editing !== null || dragging || (!force && (busy || rootEl.contains(document.activeElement)))) return;
    const sequence = ++refreshSequence;
    const next = (await ctx.api.connections()).connections || [];
    if (sequence !== refreshSequence || dragging || editing !== null || (!force && busy)) return;
    connections = next;
    render();
  },
};