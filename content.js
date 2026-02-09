function debounce(fn, wait = 600) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
}

function uid(prefix = "ga") {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

function isEditable(el) {
  if (!el) return false;
  if (el instanceof HTMLTextAreaElement) return true;
  if (el instanceof HTMLInputElement && el.type === "text") return true;
  return !!el.isContentEditable;
}

function getText(el) {
  return el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement ? el.value || "" : el.textContent || "";
}

function setText(el, text) {
  if (el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement) el.value = text;
  else el.textContent = text;
  el.dispatchEvent(new Event("input", { bubbles: true }));
}

function getEditableRect(el) {
  const rect = el.getBoundingClientRect();
  return { top: rect.top + window.scrollY, left: rect.left + window.scrollX, width: rect.width, height: rect.height };
}

function createPopoverHost() {
  const host = document.createElement("div");
  const root = host.attachShadow({ mode: "open" });
  const style = document.createElement("style");
  style.textContent = ".ga-popover{position:fixed;z-index:2147483647;background:#1f2937;color:#fff;padding:10px;border-radius:8px;width:280px;box-shadow:0 10px 30px rgba(0,0,0,.2);font:12px/1.4 system-ui}.ga-title{font-weight:700;margin-bottom:4px}.ga-sub{opacity:.85;margin-bottom:6px}.ga-actions{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}.ga-btn{border:none;background:#fff;color:#111;padding:4px 8px;border-radius:6px;cursor:pointer;font-size:12px}.ga-btn.secondary{background:#374151;color:#fff}.ga-suggestion{font-weight:700;color:#a7f3d0}";
  const container = document.createElement("div");
  root.append(style, container);
  document.documentElement.appendChild(host);

  function mkButton(label, onClick, secondary = false) {
    const btn = document.createElement("button");
    btn.textContent = label;
    btn.className = `ga-btn${secondary ? " secondary" : ""}`;
    btn.addEventListener("click", onClick);
    return btn;
  }

  return {
    show({ x, y, issue, onApply, onIgnore, onAddToDictionary }) {
      container.textContent = "";
      const card = document.createElement("div");
      card.className = "ga-popover";
      card.style.left = `${x}px`;
      card.style.top = `${y}px`;

      const title = document.createElement("div");
      title.className = "ga-title";
      title.textContent = issue.shortMessage || issue.category;
      const type = document.createElement("div");
      type.className = "ga-sub";
      type.textContent = `Type: ${issue.category}`;
      const msg = document.createElement("div");
      msg.textContent = issue.message;
      card.append(title, type, msg);
      if (issue.replacements?.length) {
        const sug = document.createElement("div");
        sug.className = "ga-suggestion";
        sug.textContent = `Suggestie: ${issue.replacements[0].value}`;
        card.appendChild(sug);
      }
      const exp = document.createElement("div");
      exp.className = "ga-sub";
      exp.textContent = issue.explanation || "";
      card.appendChild(exp);
      const actions = document.createElement("div");
      actions.className = "ga-actions";
      actions.append(mkButton("Apply", onApply), mkButton("Ignore", onIgnore), mkButton("Add to dictionary", onAddToDictionary, true));
      card.appendChild(actions);
      container.appendChild(card);
    },
    close() {
      container.textContent = "";
    }
  };
}

const state = { activeEl: null, fieldId: null, issues: [], indicator: null, popover: createPopoverHost() };

function createIndicator() {
  const el = document.createElement("button");
  el.type = "button";
  el.className = "ga-indicator";
  el.textContent = "GA";
  el.addEventListener("click", renderIssueListPopover);
  document.documentElement.appendChild(el);
  return el;
}

function positionIndicator() {
  if (!state.activeEl || !state.indicator) return;
  const rect = getEditableRect(state.activeEl);
  state.indicator.style.left = `${rect.left + rect.width - 26}px`;
  state.indicator.style.top = `${rect.top + rect.height - 26}px`;
}

function applyIssue(issue) {
  if (!state.activeEl) return;
  const text = getText(state.activeEl);
  const replacement = issue.replacements?.[0]?.value || "";
  setText(state.activeEl, text.slice(0, issue.offset) + replacement + text.slice(issue.offset + issue.length));
  triggerCheck(true);
}

function applyAllIssues() {
  if (!state.activeEl || !state.issues.length) return;
  const sorted = [...state.issues].sort((a, b) => b.offset - a.offset);
  let text = getText(state.activeEl);
  for (const issue of sorted) {
    const replacement = issue.replacements?.[0]?.value || text.slice(issue.offset, issue.offset + issue.length);
    text = text.slice(0, issue.offset) + replacement + text.slice(issue.offset + issue.length);
  }
  setText(state.activeEl, text);
  triggerCheck(true);
}

function ignoreIssue(issue) {
  chrome.runtime.sendMessage({ type: "GET_SETTINGS" }, (resp) => {
    if (!resp?.ok) return;
    const next = new Set(resp.settings.ignoredRules || []);
    next.add(issue.ruleId);
    chrome.runtime.sendMessage({ type: "SAVE_SETTINGS", patch: { ignoredRules: [...next] } });
  });
  state.popover.close();
}

function addToDictionary(issue) {
  const word = getText(state.activeEl).slice(issue.offset, issue.offset + issue.length);
  chrome.runtime.sendMessage({ type: "GET_SETTINGS" }, (resp) => {
    if (!resp?.ok) return;
    const next = new Set(resp.settings.dictionary || []);
    next.add(word);
    chrome.runtime.sendMessage({ type: "SAVE_SETTINGS", patch: { dictionary: [...next] } });
  });
  state.popover.close();
}

function clearUnderlines() {
  document.querySelectorAll(".ga-issue-underline").forEach((n) => {
    n.replaceWith(document.createTextNode(n.textContent || ""));
  });
}

function wrapRangeInContentEditable(root, issue) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let currentOffset = 0;
  let startNode, endNode, startOffset = 0, endOffset = 0;
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const txt = node.textContent || "";
    const nextOffset = currentOffset + txt.length;
    if (!startNode && issue.offset >= currentOffset && issue.offset <= nextOffset) {
      startNode = node;
      startOffset = issue.offset - currentOffset;
    }
    if (startNode && issue.offset + issue.length >= currentOffset && issue.offset + issue.length <= nextOffset) {
      endNode = node;
      endOffset = issue.offset + issue.length - currentOffset;
      break;
    }
    currentOffset = nextOffset;
  }
  if (!startNode || !endNode) return;
  const range = document.createRange();
  range.setStart(startNode, startOffset);
  range.setEnd(endNode, Math.max(endOffset, startOffset + 1));
  const span = document.createElement("span");
  span.className = "ga-issue-underline";
  span.dataset.issueId = issue.id;
  span.tabIndex = 0;
  try { range.surroundContents(span); } catch {}
}

function openIssuePopover(issue, x, y) {
  state.popover.show({ x, y, issue, onApply: () => applyIssue(issue), onIgnore: () => ignoreIssue(issue), onAddToDictionary: () => addToDictionary(issue) });
}

function renderUnderlines() {
  clearUnderlines();
  if (!state.activeEl?.isContentEditable) return;
  state.issues.slice(0, 20).forEach((issue) => wrapRangeInContentEditable(state.activeEl, issue));
  document.querySelectorAll(".ga-issue-underline").forEach((node) => {
    node.addEventListener("click", (event) => {
      const issue = state.issues.find((x) => x.id === node.dataset.issueId);
      if (issue) openIssuePopover(issue, event.clientX + 10, event.clientY + 10);
    });
  });
}

function renderIssueListPopover() {
  if (!state.issues.length || !state.indicator) return;
  const rect = state.indicator.getBoundingClientRect();
  openIssuePopover(state.issues[0], Math.max(8, rect.left - 285), Math.max(8, rect.top - 12));
}

const debouncedCheck = debounce(() => triggerCheck(false), 700);

function triggerCheck(force = false) {
  if (!state.activeEl || !state.fieldId) return;
  chrome.runtime.sendMessage({
    type: "CHECK_TEXT",
    text: getText(state.activeEl),
    language: document.documentElement.lang || "en-US",
    fieldId: state.fieldId,
    url: window.location.href,
    force,
    previousIssues: state.issues
  }, (response) => {
    if (!response?.ok) return;
    state.issues = response.issues || [];
    chrome.runtime.sendMessage({ type: "UPDATE_BADGE", count: state.issues.length });
    renderUnderlines();
    positionIndicator();
  });
}

function setActiveElement(el) {
  if (!isEditable(el)) return;
  state.activeEl = el;
  state.fieldId = el.dataset.gaFieldId || uid("field");
  el.dataset.gaFieldId = state.fieldId;
  if (!state.indicator) state.indicator = createIndicator();
  positionIndicator();
  triggerCheck(true);
}

document.addEventListener("focusin", (event) => { if (isEditable(event.target)) setActiveElement(event.target); });
document.addEventListener("input", (event) => { if (event.target === state.activeEl) debouncedCheck(); });
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") state.popover.close();
  if (event.key === "Enter" && state.issues.length) applyIssue(state.issues[0]);
});
window.addEventListener("scroll", positionIndicator, { passive: true });
window.addEventListener("resize", positionIndicator);

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === "CHECK_NOW") triggerCheck(true);
  if (message.type === "FIX_ALL") applyAllIssues();
  sendResponse({ ok: true });
});
