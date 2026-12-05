import * as U from "../util.js";
import { hasKey, t, tp } from "../i18n/index.js";
import { localizeRuntimeError } from "../i18n/runtimeErrors.js";

// 活动/连续记录名称来自机器人日志（英文），已知名称查字典，未知原样显示。
const slug = (text) =>
  String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(" ")
    .map((w, i) => (i ? w.charAt(0).toUpperCase() + w.slice(1) : w))
    .join("");
const nameKey = (name) => "activity.name." + slug(name);
const localizeName = (name) => (hasKey(nameKey(name)) ? t(nameKey(name)) : name);

// 跳过原因（deferral）由服务端按 kind 生成英文标签，这里按 kind 查字典。
const deferralKey = (kind) =>
  "activity.deferral." +
  String(kind || "skipped")
    .toLowerCase()
    .replace(/[-_]+(.)/g, (_, c) => c.toUpperCase());
const localizeDeferral = (d) =>
  d && hasKey(deferralKey(d.kind)) ? t(deferralKey(d.kind)) : d?.label || "";

// 平台名（Desktop/Mobile/App）本地化
const localizePlatform = (platform) => {
  const key = "activity.platform." + slug(platform).replace(/^./, (c) => c.toLowerCase());
  return hasKey(key) ? t(key) : humanize(platform);
};

// 浏览器网络错误：取首行并换成中文说明（保留错误码便于排查）
const tidyMessage = (message) => {
  const first = String(message || "").split("\n")[0].trim();
  const hit = first.match(/net::(ERR_[A-Z0-9_]+)/);
  if (!hit) return localizeRuntimeError(first);
  const key =
    "activity.net." +
    hit[1].replace(/^ERR_/, "").toLowerCase().replace(/_([a-z0-9])/g, (_, c) => c.toUpperCase());
  const text = hasKey(key) ? t(key) : null;
  return text
    ? t("activity.netErrorDetail", { message: text, code: hit[1] })
    : t("activity.netError", { code: hit[1] });
};

// 已知的固定原因短语（如 v4 的 bot-score 提示）查字典，动态错误保持原文。
const localizeReason = (reason) => {
  const full = "activity.reason." + slug(reason).replace(/^./, (c) => c.toLowerCase());
  return hasKey(full) ? t(full) : reason;
};

/**
 * Renders one account's activity accounting for one Rewards day:
 *   - a points table (one row per activity group, expandable to its items)
 *   - a reconciliation footer (collected vs attributed vs unattributed)
 *   - a streak board and streak/level facts
 *
 * Input comes from GET /api/activity-days (see lib/activityModel.js). Every
 * function here is pure: state (selected day, expanded rows) is owned by the
 * caller and passed in.
 */

const STATES = {
  done: { labelKey: "activity.state.done", icon: "ph-check-circle", cls: "done" },
  // v4 reports points per source but never says an activity was completed.
  reported: { labelKey: "activity.state.reported", icon: "ph-receipt", cls: "reported" },
  partial: { labelKey: "activity.state.partial", icon: "ph-circle-half", cls: "partial" },
  unverified: { labelKey: "activity.state.unverified", icon: "ph-question", cls: "unverified" },
  unavailable: { labelKey: "activity.state.unavailable", icon: "ph-prohibit", cls: "unavailable" },
  attention: { labelKey: "activity.state.attention", icon: "ph-warning-circle", cls: "attention" },
  pending: { labelKey: "activity.state.pending", icon: "ph-clock", cls: "pending" },
  "n/a": { labelKey: "activity.state.na", icon: "ph-minus-circle", cls: "na" },
};

// Plain-language text for the cause codes produced by classifyDetail() and the
// script's own reason codes. Unknown codes fall back to the script's message.
const CAUSE_TEXT = {
  confirmed: "activity.cause.confirmed",
  "not-offered": "activity.cause.notOffered",
  "likely-not-offered": "activity.cause.likelyNotOffered",
  "listed-without-card": "activity.cause.listedWithoutCard",
  "not-applicable": "activity.cause.notApplicable",
  "quota-unavailable": "activity.cause.quotaUnavailable",
  "activation-data-unavailable": "activity.cause.activationDataUnavailable",
  "offer-not-confirmed": "activity.cause.offerNotConfirmed",
  "claim-not-confirmed": "activity.cause.claimNotConfirmed",
  "claimable-bonus-unknown": "activity.cause.claimableBonusUnknown",
  "app-data-unavailable": "activity.cause.appDataUnavailable",
  "app-token-unavailable": "activity.cause.appTokenUnavailable",
  "offer-progress-unchanged": "activity.cause.offerProgressUnchanged",
  "switch-unavailable": "activity.cause.switchUnavailable",
  "desktop-token-unavailable": "activity.cause.desktopTokenUnavailable",
  "ambiguous-target": "activity.cause.ambiguousTarget",
  "activation-control-missing": "activity.cause.activationControlMissing",
  "search-attempt-limit-reached": "activity.cause.searchAttemptLimitReached",
  "earn-pass-incomplete": "activity.cause.earnPassIncomplete",
  "step-incomplete": "activity.cause.stepIncomplete",
  failed: "activity.cause.failed",
};

const humanize = (code) =>
  String(code || "")
    .replace(/[-_]+/g, " ")
    .replace(/^./, (c) => c.toUpperCase());

const shorten = (text, n) => (text.length > n ? `${text.slice(0, n - 1)}\u2026` : text);

// A failure's own error text is the useful part ("net::ERR_HTTP2_PROTOCOL_ERROR"),
// so show it instead of a bare "Failed".
const causeText = (item) =>
  item.cause === "failed" && item.message
    ? t("activity.failedWith", { message: shorten(tidyMessage(item.message), 140) })
    : CAUSE_TEXT[item.cause]
      ? t(CAUSE_TEXT[item.cause])
      : item.message
        ? localizeRuntimeError(item.message)
        : humanize(item.cause || item.reason);

/**
 * A chip that collapses to icons on mobile (see the Accounts mobile block in
 * style.css). The words stay in the DOM for screen readers and in the tooltip;
 * `short` is trusted HTML (an icon and/or a count) shown beside the icon when
 * collapsed. `iconAlways: false` keeps the icon mobile-only, so a chip that has
 * never had one does not gain it on desktop.
 */
function compactChip(cls, label, icon, short, iconAlways) {
  return `<span class="act-state act-state--${cls}" title="${U.escapeAttr(label)}"><i class="ph ${icon}${iconAlways ? "" : " act-icon-mobile"}" aria-hidden="true"></i><span class="act-state-label">${U.escapeHtml(label)}</span>${short ? `<span class="act-state-short" aria-hidden="true">${short}</span>` : ""}</span>`;
}

export function stateChip(state, labelOverride, iconOverride, short) {
  const s = STATES[state] || STATES["n/a"];
  const label = labelOverride || t(s.labelKey);
  const icon = iconOverride || s.icon;
  if (short !== undefined) return compactChip(s.cls, label, icon, short, true);
  return `<span class="act-state act-state--${s.cls}"><i class="ph ${icon}" aria-hidden="true"></i>${U.escapeHtml(label)}</span>`;
}

const ESTIMATE_HINT = () =>
  t("activity.estimateHint");

function pointsCell(points, known, estimated = 0) {
  if (points > 0)
    return `<span class="act-pts">${U.fmtSigned(points)}${known ? "" : `<sup class="act-pts-unknown" title="${U.escapeAttr(estimated > 0 ? t("activity.pointsEstimated", { points: estimated }) : t("activity.pointsNotReported"))}">?</sup>`}</span>`;
  if (!known && estimated > 0)
    return `<span class="act-pts act-pts--est" title="${U.escapeAttr(ESTIMATE_HINT())}">~${U.fmtSigned(estimated)}</span>`;
  if (!known)
    return `<span class="act-pts act-pts--unknown" title="${U.escapeAttr(t("activity.pointsUnknown"))}">?</span>`;
  return '<span class="act-pts act-pts--zero">\u2013</span>';
}

/** "Oct week 4: 6/8 · 2 locked (as of Oct 28)" for each known punch card. */
export function punchcardText(cards) {
  return (cards || [])
    .map((c) => {
      const bits = [`${c.done}/${c.total}`];
      if (c.done >= c.total) bits[0] += " " + t("activity.completeSuffix");
      if (c.locked) bits.push(t("activity.lockedCount", { count: c.locked }));
      if (c.points != null)
        bits.push(`${U.fmtSigned(c.points)}${c.pointsAvailable != null ? ` ${U.escapeHtml(t("activity.ofTotal", { total: U.fmtNumber(c.pointsAvailable) }))}` : ""} ${U.escapeHtml(t("activity.pts"))}`);
      let text = `${c.title ? `${c.title}: ` : ""}${bits.join(" \u00b7 ")}`;
      if (c.asOf) text += ` ${t("activity.asOf", { date: U.localDateLabel(c.asOf, { month: "short", day: "numeric" }) })}`;
      return text;
    })
    .join("; ");
}

function groupDetail(g, day) {
  const parts = [];
  if (g.id === "promotions" && day.schema === "v4") parts.push(t("activity.splitNote"));
  let sameCause = false;
  const active = g.items.length - g.counts.unavailable - g.counts["n/a"];

  if (g.id === "punchcards" && day.punchcards && day.punchcards.length) {
    parts.push(punchcardText(day.punchcards));
  }
  if (g.id === "search" && day.searchSummary) {
    const s = day.searchSummary;
    parts.push(
      `${t("activity.pcShort")} ${U.fmtNumber(s.desktop)} \u00b7 ${t("activity.mobileShort")} ${U.fmtNumber(s.mobile)}${s.bonus ? ` \u00b7 ${t("activity.bonusShort")} ${U.fmtNumber(s.bonus)}` : ""}`,
    );
  } else if (g.items.length > 1 && active > 0) {
    // Desktop and mobile flows often report the same problem twice; say it once.
    const live = g.items.filter((it) => it.state !== "unavailable" && it.state !== "n/a");
    sameCause = !g.counts.done && live.every((it) => it.cause === live[0].cause);
    parts.push(sameCause ? causeText(live[0]) : t("activity.doneOfTotal", { done: g.counts.done, total: active }));
  } else if (g.id === "edge-browsing" && day.schema === "v4" && g.items.length === 1 && g.items[0].message) {
    parts.push(g.items[0].message); // e.g. "6/6 reports"
  } else if (g.items.length === 1 && g.state !== "done" && g.state !== "reported") {
    parts.push(causeText(g.items[0]));
  }
  if (g.items.length > 1 && !sameCause) {
    if (g.counts.attention) parts.push(tp("activity.needAttention", g.counts.attention));
    if (g.counts.unverified) parts.push(tp("activity.unverifiedCount", g.counts.unverified));
  }
  if (!g.pointsKnown && g.counts.done && !(g.id === "edge-browsing" && day.schema === "v4"))
    parts.push(
      g.estimatedPoints > 0
        ? t("activity.estimatedFromBalance", { points: U.fmtNumber(g.estimatedPoints) })
        : t("activity.pointsNotReportedShort"),
    );
  return parts.join(" \u00b7 ");
}

// In narrow cards the Detail column is hidden (CSS) and this line shows under the name instead.
const inlineDetail = (text) =>
  text ? `<span class="act-detail-inline">${U.escapeHtml(text)}</span>` : "";

function itemRows(g, keyBase, hidden) {
  return g.items
    .map((it) => {
      const name = localizeName(it.title || it.label || it.activity);
      const detail = [it.platform ? localizePlatform(it.platform) : "", causeText(it)]
        .filter(Boolean)
        .join(" \u00b7 ");
      return `<tr class="act-item-row" data-act-items="${U.escapeAttr(keyBase)}" ${hidden ? "hidden" : ""}>
        <td class="act-name"><span class="act-item-name">${U.escapeHtml(name)}</span>${inlineDetail(detail)}</td>
        <td>${stateChip(it.state)}</td>
        <td class="act-num">${pointsCell(it.points, it.pointsKnown || it.state !== "done", it.pointsKnown ? 0 : it.estimatedPoints)}</td>
        <td class="act-detail">${U.escapeHtml(detail)}</td>
      </tr>`;
    })
    .join("");
}

function groupRow(g, day, email, expanded) {
  const key = `${email}|${day.day}|${g.id}`;
  const open = expanded.has("*") || expanded.has(key);
  const detail = groupDetail(g, day);
  const count = g.items.length > 1 ? `<span class="act-count">${g.items.length}</span>` : "";
  return `<tr class="act-row act-row--${(STATES[g.state] || STATES["n/a"]).cls}">
      <td class="act-name"><button type="button" class="act-toggle" data-act-toggle="${U.escapeAttr(key)}" aria-expanded="${open}" title="${U.escapeAttr(t(open ? "activity.hideItems" : "activity.showItems"))}"><i class="ph ph-caret-right" aria-hidden="true"></i><span>${U.escapeHtml(localizeName(g.label))}</span>${count}</button>${inlineDetail(detail)}</td>
      <td>${stateChip(g.state)}</td>
      <td class="act-num">${pointsCell(g.points, g.pointsKnown, g.estimatedPoints)}</td>
      <td class="act-detail">${U.escapeHtml(detail)}</td>
    </tr>${itemRows(g, key, !open)}`;
}

const QUIET_STATES = new Set(["unavailable", "n/a"]);

/** What a v4 day cannot show, tagged the way the config view tags v5-only options. */
function v5OnlyRow() {
  return `<tr class="act-row act-row--quiet">
      <td colspan="4"><span class="cfg-version-tag">${U.escapeHtml(t("activity.v5Only"))}</span>
        <span class="act-quiet-list">${U.escapeHtml(t("activity.quietFeatures"))}</span></td>
    </tr>`;
}

function quietRow(groups) {
  if (!groups.length) return "";
  return `<tr class="act-row act-row--quiet">
      <td colspan="4"><span class="act-state act-state--unavailable">${U.escapeHtml(t("activity.offeredNa"))}</span>
        <span class="act-quiet-list">${U.escapeHtml(groups.map((g) => localizeName(g.label)).join(" \u00b7 "))}</span></td>
    </tr>`;
}

function syntheticRows(day) {
  const rows = [];
  if (day.punchcards && day.punchcards.length && !day.groups.some((g) => g.id === "punchcards")) {
    const complete = day.punchcards.every((c) => c.done >= c.total);
    const text = punchcardText(day.punchcards);
    const pts = day.punchcards.reduce((s, c) => s + (c.points || 0), 0);
    rows.push(`<tr class="act-row act-row--${complete ? "done" : "pending"}">
      <td class="act-name"><span class="act-static">${U.escapeHtml(t("activity.punchCards"))}</span>${inlineDetail(text)}</td>
      <td>${stateChip(complete ? "done" : "pending", complete ? t("activity.complete") : t("activity.inProgress"))}</td>
      <td class="act-num">${pts > 0 ? pointsCell(pts, true) : '<span class="act-pts act-pts--zero">\u2013</span>'}</td>
      <td class="act-detail">${U.escapeHtml(text)}</td>
    </tr>`);
  }
  if (day.schema === "v4" && day.earnable) {
    const e = day.earnable;
    const bits = [[t("activity.pcSearches"), e.browser], [t("activity.mobileSearches"), e.mobile], [t("activity.app"), e.app]]
      .filter(([, v]) => Number.isFinite(v))
      .map(([k, v]) => `${k} ${U.fmtNumber(v)}`);
    if (bits.length) {
      const text = bits.join(" \u00b7 ");
      rows.push(`<tr class="act-row">
      <td class="act-name"><span class="act-static">${U.escapeHtml(t("activity.availableAtStart"))}</span>${inlineDetail(text)}</td>
      <td><span class="act-state act-state--na">\u2014</span></td>
      <td class="act-num"><span class="act-pts act-pts--zero">\u2013</span></td>
      <td class="act-detail">${U.escapeHtml(text)}</td>
    </tr>`);
    }
  }
  const app = day.schema === "v4" ? 0 : Number(day.earnable && day.earnable.app);
  if (app > 0) {
    rows.push(`<tr class="act-row act-row--pending">
      <td class="act-name"><span class="act-static">${U.escapeHtml(t("activity.appPromotions"))}</span>${inlineDetail(t("activity.appPointsAvailable", { points: U.fmtNumber(app) }))}</td>
      <td>${stateChip("pending", t("activity.availableToEarn"))}</td>
      <td class="act-num"><span class="act-pts act-pts--zero">\u2013</span></td>
      <td class="act-detail">${U.escapeHtml(t("activity.appPointsAvailable", { points: U.fmtNumber(app) }))}</td>
    </tr>`);
  }
  if (day.points.unattributed) {
    const est = day.points.estimatedUnattributed || 0;
    const why = est > 0 ? t("activity.unattributedWhyEstimate", { points: U.fmtNumber(est) }) : t("activity.unattributedWhy");
    rows.push(`<tr class="act-row act-row--unattributed">
      <td class="act-name"><span class="act-static">${U.escapeHtml(t("activity.unattributed"))}</span>${inlineDetail(why)}</td>
      <td><span class="act-state act-state--na">\u2014</span></td>
      <td class="act-num"><span class="act-pts">${U.fmtSigned(day.points.unattributed)}</span></td>
      <td class="act-detail">${U.escapeHtml(why)}</td>
    </tr>`);
  }
  return rows.join("");
}

function totals(day) {
  const p = day.points;
  const delta =
    p.balanceStart != null && p.balanceEnd != null ? p.balanceEnd - p.balanceStart : null;
  const diff = p.gained - p.attributed - p.unattributed;
  const cell = (label, value, cls = "") =>
    `<div class="act-total ${cls}"><dt>${label}</dt><dd>${value}</dd></div>`;
  return `<dl class="act-totals">
      ${cell(t("activity.botCollected"), U.fmtSigned(p.gained))}
      ${cell(t("activity.attributed"), U.fmtSigned(p.attributed))}
      ${cell(t("activity.unattributed"), U.fmtSigned(p.unattributed))}
      ${cell(t("activity.balance"), p.balanceEnd != null ? `${U.fmtNumber(p.balanceEnd)}${delta != null ? ` <span class="act-total-sub">(${U.fmtSigned(delta)})</span>` : ""}` : "\u2013")}
    </dl>${p.reconciled ? "" : `<p class="act-warn"><i class="ph ph-warning" aria-hidden="true"></i> ${U.escapeHtml(t("activity.reconcileWarn", { diff: U.fmtSigned(diff) }))}</p>`}`;
}

function streakBoard(day, now, isLatest) {
  if (day.schema === "v4")
    return `<p class="act-empty">${U.escapeHtml(t("activity.streakBoard"))} <span class="cfg-version-tag">${U.escapeHtml(t("activity.v5Only"))}</span></p>`;
  if (!day.streaks.length)
    return `<p class="act-empty">${U.escapeHtml(t("activity.noStreakData"))}</p>`;
  const own = Date.parse(day.resetAt);
  const resetAt = Number.isFinite(own)
    ? own
    : day.streaks.map((s) => Date.parse(s.resetAt)).find(Number.isFinite);
  const resetLine =
    isLatest && resetAt && resetAt > now
      ? `<p class="act-reset">${U.escapeHtml(t("activity.resetsIn", { duration: U.fmtDuration((resetAt - now) / 1000) }))}${day.resetAtSource === "estimated" ? U.escapeHtml(t("activity.estimatedSuffix")) : ""}</p>`
      : "";
  return `<div class="act-streaks">${day.streaks
    .map((s) => {
      const total = s.totalDays || 7;
      const dots = Array.from({ length: total }, (_, i) => {
        const n = i + 1;
        const done = n <= s.completedDays;
        const today = done && n === s.completedDays && s.completedToday;
        // Today's step, not yet completed. The script's currentDay is a 0-based
        // index (it equals completedDays - 1 once today's step is done).
        const next =
          !done && !s.completedToday && s.isEnabled !== false &&
          Number.isInteger(s.currentDay) && n === s.currentDay + 1;
        const reward = Array.isArray(s.dailyPoints) ? s.dailyPoints[i] : null;
        return `<li class="act-dot${done ? " act-dot--done" : ""}${today ? " act-dot--today" : ""}${next ? " act-dot--next" : ""}" title="${U.escapeAttr(t("activity.dayDotTitle", { day: n }))}${reward != null ? ` \u00b7 ${U.escapeHtml(t("activity.ptsValue", { points: reward }))}` : ""}${next ? ` \u00b7 ${U.escapeHtml(t("activity.todayStep"))}` : ""}">${reward != null ? U.escapeHtml(String(reward)) : ""}</li>`;
      }).join("");
      return `<div class="act-streak">
        <div class="act-streak-head"><span>${U.escapeHtml(localizeName(String(s.label || s.partner).replace(/ Streak$/, "")))}</span><span class="act-streak-count">${s.isEnabled === false ? U.escapeHtml(t("activity.notActive")) : `${s.completedDays}/${total}`}</span></div>
        <ol class="act-dots" aria-label="${U.escapeAttr(t("activity.streakAria", { label: s.label, done: s.completedDays, total }))}">${dots}</ol>
      </div>`;
    })
    .join("")}</div>${resetLine}`;
}

function facts(day) {
  const p = day.streakProtection;
  const items = [];
  if (p && p.streakCounter != null)
    items.push([t("activity.dailyStreak"), tp("activity.days", p.streakCounter)]);
  if (p)
    items.push([
      t("activity.streakProtection"),
      p.enabled ? tp("activity.daysLeft", p.remainingDays ?? 0) : t("activity.off"),
    ]);
  if (p && p.updatedAt) items.push([t("activity.protectionChecked"), U.fmtRelative(p.updatedAt)]);
  if (day.level != null) items.push([t("activity.level"), t("activity.levelValue", { level: day.level })]);
  if (!items.length) return "";
  return `<dl class="act-facts">${items
    .map(([k, v]) => `<div><dt>${U.escapeHtml(k)}</dt><dd>${U.escapeHtml(v)}</dd></div>`)
    .join("")}</dl>`;
}

export function verdictText(day) {
  const v = day.verdict;
  switch (v.state) {
    case "complete": return t("activity.complete");
    case "complete-unverified": return t("activity.completeUnverified", { count: v.unverified });
    case "attention": return t("activity.needsAttention", { count: v.attention });
    case "pending": return t("activity.pendingCount", { count: v.pending });
    case "not-run": return `${t("activity.notRun")} \u00b7 ${day.deferral ? localizeDeferral(day.deferral) : t("activity.skipped")}`;
    case "basic": return t("activity.basicView");
    default: return "";
  }
}

const VERDICT_CLASS = {
  complete: "done",
  "complete-unverified": "unverified",
  attention: "attention",
  pending: "pending",
  "not-run": "attention",
  basic: "reported",
};

const unverifiedIcon = `<i class="ph ${STATES.unverified.icon}" aria-hidden="true"></i>`;

// Collapsed (mobile) form of each verdict: [icon, short]. "Complete" is a check
// alone; "Complete \u00b7 4 unverifiable" is a check plus the unverified icon and
// 4; "Needs attention \u00b7 1" is a warning icon plus 1.
export function verdictChip(day) {
  const v = day.verdict;
  const cls = VERDICT_CLASS[v.state] || "na";
  const text = verdictText(day);
  const compact = {
    complete: [STATES.done.icon, ""],
    "complete-unverified": [STATES.done.icon, `${unverifiedIcon}${Number(v.unverified)}`],
    attention: [STATES.attention.icon, String(Number(v.attention))],
    pending: [STATES.pending.icon, String(Number(v.pending))],
    "not-run": ["ph-prohibit", ""],
    basic: [STATES.reported.icon, "v4"],
  }[v.state];
  if (!compact) return `<span class="act-state act-state--${cls}">${U.escapeHtml(text)}</span>`;
  return compactChip(cls, text, compact[0], compact[1], false);
}

/** Amber chip for an account that has no v5 activity data yet. */
export function migrationChip(major) {
  return major === 4
    ? stateChip("pending", "Appears after the next run", "ph-hourglass-medium", "")
    : stateChip("partial", "Migration completes on the first full v5 run", "ph-hourglass-medium", "");
}

/** Red chip when the latest run did not (fully) run the account. */
function deferralChip(day) {
  const d = day.deferral;
  if (!d) return "";
  return stateChip("attention", `${U.escapeHtml(d.cutShort ? t("activity.runStoppedEarly") : t("activity.latestRunSkipped"))} \u00b7 ${U.escapeHtml(d.label)}`, "ph-prohibit", "");
}

/** What the collapsed "Activity Status" line shows: the verdict, plus any deferral. */
export function summaryChips(day) {
  return verdictChip(day) + (day.deferral && day.verdict.state !== "not-run" ? deferralChip(day) : "");
}

const notice = (kind, icon, title, text) =>
  `<div class="act-notice act-notice--${kind}" role="status"><i class="ph ${icon}" aria-hidden="true"></i><div><strong>${U.escapeHtml(title)}</strong>${text ? `<p>${U.escapeHtml(text)}</p>` : ""}</div></div>`;

export function renderMigration(major) {
  if (major === 4)
    return notice(
      "info",
      "ph-info",
      t("activity.basicViewNote"),
      "On v4 it shows points per source, the search split and points available. v5 adds per-activity status, streaks and more.",
    );
  return notice(
    "warn",
    "ph-hourglass-medium",
    "Activity details will appear after this account\u2019s first full v5 run.",
    "Runs from before v5 don\u2019t include the data this table uses, so there is nothing to show yet.",
  );
}

export const renderLoading = (text = t("activity.loadingActivity")) => `<p class="act-empty">${U.escapeHtml(text)}</p>`;

export function renderLoadError(message) {
  return notice(
    "error",
    "ph-warning-circle",
    t("activity.loadHistoryFailed"),
    t("activity.loadHistoryReason", { message }),
  );
}

function notRunNotice(day) {
  const d = day.deferral || { kind: "skipped", label: "skipped", reason: "" };
  const when = day.lastEndedAt
    ? " " + t("activity.lastAttempt", { time: U.fmtRelative(day.lastEndedAt) })
    : "";
  if (d.kind === "bot-score")
    return notice(
      "error",
      "ph-prohibit",
      U.escapeHtml(t("activity.notRunWithReason", { reason: localizeDeferral(d) })),
      `${U.escapeHtml(t("activity.botScoreExplain"))}${U.escapeHtml(when)}`,
    );
  return notice(
    "error",
    "ph-prohibit",
    U.escapeHtml(t("activity.notRunWithReason", { reason: localizeDeferral(d) })),
    `${U.escapeHtml(t("activity.scriptSaidWithReason", { reason: localizeReason(d.reason) }))}${U.escapeHtml(when)}`,
  );
}

export function pickDay(days, selected) {
  return days.find((d) => d.day === selected) || days[0];
}

function dayLabel(d, index) {
  const label = U.localDateLabel(d.day, { weekday: "short", month: "short", day: "numeric" });
  return `${label}${index === 0 ? " " + t("activity.latestSuffix") : ""} \u00b7 ${U.fmtSigned(d.points.gained)}`;
}

/**
 * @param {object[]} days      one account's days, newest first
 * @param {{email:string, selectedDay?:string, expanded:Set<string>, now?:number}} opts
 */
export function renderActivity(days, { email, selectedDay, expanded, now = Date.now() }) {
  const day = pickDay(days, selectedDay);
  const isLatest = day === days[0];
  const options = days
    .map(
      (d, i) =>
        `<option value="${U.escapeAttr(d.day)}" ${d === day ? "selected" : ""}>${U.escapeHtml(dayLabel(d, i))}</option>`,
    )
    .join("");
  const rows =
    day.groups
      .filter((g) => !QUIET_STATES.has(g.state))
      .map((g) => groupRow(g, day, email, expanded))
      .join("") +
    syntheticRows(day) +
    quietRow(day.groups.filter((g) => QUIET_STATES.has(g.state))) +
    (day.schema === "v4" ? v5OnlyRow() : "");

  const grid = `<div class="act-grid">
      <section class="act-card" aria-label="${U.escapeAttr(t("activity.pointsBreakdown"))}">
        <h3 class="act-card-title">${U.escapeHtml(t("activity.pointsBreakdown"))}</h3>
        <div class="act-table-wrap">
          <table class="act-table">
            <thead><tr><th scope="col">${U.escapeHtml(t("activity.th.activity"))}</th><th scope="col">${U.escapeHtml(t("activity.th.status"))}</th><th scope="col" class="act-num">${U.escapeHtml(t("activity.th.points"))}</th><th scope="col">${U.escapeHtml(t("activity.th.detail"))}</th></tr></thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
        ${totals(day)}
      </section>
      <section class="act-card" aria-label="${U.escapeAttr(t("activity.streaksProgress"))}">
        <h3 class="act-card-title">${U.escapeHtml(t("activity.streaksProgress"))}</h3>
        ${streakBoard(day, now, isLatest)}
        ${facts(day)}
      </section>
    </div>`;

  return `<div class="act-panel">
    <div class="act-head">
      <span class="act-head-chips">${day.verdict.state === "not-run" ? "" : deferralChip(day)}</span>
      <label class="act-day"><span class="act-day-label">${U.escapeHtml(t("activity.day"))}</span>
        <select class="act-day-select" data-act-day-select="${U.escapeAttr(email)}" aria-label="${U.escapeAttr(t("activity.rewardsDay"))}">${options}</select>
      </label>
    </div>
    ${day.verdict.state === "not-run" ? notRunNotice(day) : grid}
  </div>`;
}
