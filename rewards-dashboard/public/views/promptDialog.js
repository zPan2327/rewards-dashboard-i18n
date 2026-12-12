import { t } from "../i18n/index.js";
import { api } from "../api.js";
import * as U from "../util.js";

/**
 * 人工输入验证码的弹窗：机器人卡在「要一串数字」时，面板由 SSE 推过来，
 * 本人在浏览器填完，提交回控制接口，运行进程继续。
 *
 * 约束：验证码只在内存里停留到提交为止，不写 localStorage / sessionStorage，
 * 关闭弹窗即从 DOM 移除。
 */

let layer = null;
let card = null;
let queue = [];
let active = null;
let timer = null;
let submitting = false;
let serverId = "";

function CARD_TEMPLATE() {
  return `<div class="prompt-card" role="dialog" aria-modal="true" aria-labelledby="promptTitle">
      <div class="prompt-head">
        <div>
          <div class="prompt-title" id="promptTitle"></div>
          <div class="prompt-account"></div>
        </div>
        <div class="prompt-countdown" aria-live="off"><span>0:00</span></div>
      </div>
      <div class="prompt-kind"></div>
      <div class="prompt-cells" role="group"></div>
      <div class="prompt-hint"></div>
      <div class="prompt-error" role="alert" aria-live="polite"></div>
      <div class="prompt-queued" hidden></div>
      <div class="prompt-actions">
        <button type="button" class="btn btn-small prompt-cancel"></button>
        <button type="button" class="btn btn-primary btn-small prompt-submit"></button>
      </div>
    </div>`;
}

function ensureLayer() {
  if (layer) {
    // 上一次 hide() 会把卡片移除；重建一次，避免只剩一个空壳层
    if (!layer.querySelector(".prompt-card")) layer.innerHTML = CARD_TEMPLATE();
    return layer;
  }
  layer = document.createElement("div");
  layer.className = "prompt-layer";
  layer.hidden = true;
  layer.innerHTML = CARD_TEMPLATE();
  document.body.appendChild(layer);
  return layer;
}

function cellsElement() {
  return card.querySelector(".prompt-cells");
}

function buildCells() {
  const box = cellsElement();
  box.innerHTML = "";
  for (let i = 0; i < 6; i += 1) {
    const input = document.createElement("input");
    input.className = "prompt-cell";
    input.type = "text";
    input.inputMode = "numeric";
    input.autocomplete = "one-time-code";
    input.maxLength = 1;
    input.setAttribute("aria-label", `${i + 1}`);
    box.appendChild(input);
  }
}

function cells() {
  return [...cellsElement().querySelectorAll("input")];
}

function readCode() {
  return cells().map((el) => el.value.replace(/\D/g, "")).join("");
}

function clearCode() {
  for (const el of cells()) el.value = "";
  cells()[0]?.focus();
}

function setError(message) {
  card.querySelector(".prompt-error").textContent = message || "";
  card.classList.toggle("has-error", Boolean(message));
}

function remainingSeconds() {
  if (!active) return 0;
  return Math.max(0, Math.ceil((active.expiresAt - Date.now()) / 1000));
}

function paintCountdown() {
  const label = card?.querySelector(".prompt-countdown");
  if (!label || !active) return;
  const left = remainingSeconds();
  const mm = Math.floor(left / 60);
  const ss = String(left % 60).padStart(2, "0");
  label.firstElementChild.textContent = `${mm}:${ss}`;
  label.classList.toggle("is-low", left <= 30);
  if (left <= 0) expireActive();
}

function stopTimer() {
  if (timer) clearInterval(timer);
  timer = null;
}

function expireActive() {
  if (!active) return;
  stopTimer();
  setError(t("prompt.expired"));
  submitting = true;
  card.querySelector(".prompt-submit").disabled = true;
  setTimeout(() => finish(active.id), 1200);
}

function finish(id) {
  queue = queue.filter((item) => item.id !== id);
  active = null;
  if (queue.length) show(queue[0]);
  else hide();
}

function hide() {
  stopTimer();
  if (!layer) return;
  layer.hidden = true;
  layer.classList.remove("is-open");
  card = null;
  document.title = document.title.replace(/^\(\d+\+?\)\s*/, "");
}

function paintQueued() {
  const el = card?.querySelector(".prompt-queued");
  if (!el) return;
  if (queue.length > 1) {
    el.hidden = false;
    el.textContent = t("prompt.queued", { count: queue.length - 1 });
  } else {
    el.hidden = true;
  }
}

function onCellInput(index, event) {
  const input = cells()[index];
  const digits = String(event.target.value).replace(/\D/g, "");
  if (digits.length > 1) {
    // 粘贴/输入法一次给了多位
    const all = digits.slice(0, 6).split("");
    cells().forEach((el, i) => {
      el.value = all[i] || "";
    });
    cells()[Math.min(all.length, 5)].focus();
    return;
  }
  input.value = digits;
  if (digits && index < 5) cells()[index + 1].focus();
}

function onCellKeydown(index, event) {
  if (event.key === "Backspace" && !event.target.value && index > 0) {
    const prev = cells()[index - 1];
    prev.value = "";
    prev.focus();
    event.preventDefault();
    return;
  }
  if (event.key === "Enter") {
    event.preventDefault();
    submit();
  }
}

function onPaste(event) {
  const text = (event.clipboardData || window.clipboardData)?.getData("text") || "";
  const digits = text.replace(/\D/g, "").slice(0, 6);
  if (!digits) return;
  event.preventDefault();
  cells().forEach((el, i) => {
    el.value = digits[i] || "";
  });
  cells()[Math.min(digits.length, 5)].focus();
}

async function submit() {
  if (!active || submitting) return;
  const code = readCode();
  if (code.length !== 6) {
    setError(t("prompt.invalid"));
    return;
  }
  submitting = true;
  const button = card.querySelector(".prompt-submit");
  button.disabled = true;
  button.classList.add("is-busy");
  try {
    await api.forServer(serverId).submitPrompt(active.id, { action: "submit", code });
    clearCode();
    setError("");
    finish(active.id);
  } catch (error) {
    if (error.status === 404 || error.status === 409) {
      setError(t("prompt.expired"));
      setTimeout(() => active && finish(active.id), 1200);
    } else {
      setError(error.body?.code === "INVALID_CODE" ? t("prompt.invalid") : (error.message || t("prompt.invalid")));
      clearCode();
    }
  } finally {
    submitting = false;
    if (button) {
      button.disabled = false;
      button.classList.remove("is-busy");
    }
  }
}

async function cancel() {
  if (!active) return;
  if (!window.confirm(t("prompt.cancelConfirm"))) return;
  const id = active.id;
  try {
    await api.forServer(serverId).submitPrompt(id, { action: "cancel" });
  } catch {
    // 已经失效也无所谓，本地直接收起
  }
  finish(id);
}

function show(prompt) {
  ensureLayer();
  active = prompt;
  layer.hidden = false;
  layer.classList.add("is-open");
  card = layer.querySelector(".prompt-card");
  card.classList.toggle("has-error", false);
  card.querySelector(".prompt-title").textContent = t("prompt.title");
  card.querySelector(".prompt-account").textContent = `${prompt.platform === "mobile" ? t("prompt.platform.mobile") : t("prompt.platform.desktop")} · ${prompt.account || ""}`;
  card.querySelector(".prompt-kind").textContent =
    prompt.kind === "totp" ? t("prompt.kind.totp") : t("prompt.kind.email");
  card.querySelector(".prompt-hint").textContent =
    prompt.kind === "totp" ? t("prompt.hint.totp") : t("prompt.hint.email");
  card.querySelector(".prompt-cancel").textContent = t("prompt.cancel");
  card.querySelector(".prompt-submit").textContent = t("prompt.submit");
  card.querySelector(".prompt-cancel").onclick = cancel;
  card.querySelector(".prompt-submit").onclick = submit;
  buildCells();
  cells().forEach((el, index) => {
    el.addEventListener("input", (event) => onCellInput(index, event));
    el.addEventListener("keydown", (event) => onCellKeydown(index, event));
    el.addEventListener("paste", onPaste);
  });
  if (typeof card.querySelector(".prompt-cells").addEventListener === "function") {
    card.querySelector(".prompt-cells").addEventListener("paste", onPaste);
  }
  setError("");
  paintQueued();
  paintCountdown();
  stopTimer();
  timer = setInterval(paintCountdown, 1000);
  cells()[0]?.focus();

  const count = queue.length;
  document.title = `(${count}) ${document.title.replace(/^\(\d+\+?\)\s*/, "")}`;
}

/** SSE prompt：排队并展示队首 */
export function enqueuePrompt(prompt, currentServerId) {
  if (!prompt?.id) return;
  serverId = currentServerId || serverId;
  if (queue.some((item) => item.id === prompt.id)) return;
  queue.push(prompt);
  if (!active) show(queue[0]);
  else paintQueued();
}

/** SSE prompt-cleared：别处已经处理（取消/超时/换账号） */
export function clearPrompt(id) {
  if (!id) return;
  queue = queue.filter((item) => item.id !== id);
  if (active?.id === id) finish(id);
}

export function resetPrompts() {
  queue = [];
  active = null;
  hide();
}
