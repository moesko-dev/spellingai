import { checkText } from "./checker/index.js";
import { getDomainFromUrl, getSettings, saveSettings } from "./lib/storage.js";
import { hashText } from "./lib/utils.js";

const cache = new Map();
const lastCheckByField = new Map();
const tabIssueCount = new Map();

function cacheKey({ tabId, fieldId, language, mode, text }) {
  return `${tabId}:${fieldId}:${language}:${mode}:${hashText(text)}`;
}

async function shouldCheckOnUrl(url) {
  const settings = await getSettings();
  const domain = getDomainFromUrl(url);
  return !settings.disabledDomains.includes(domain);
}

async function setBadge(tabId, count) {
  const text = count > 0 ? String(Math.min(99, count)) : "";
  await chrome.action.setBadgeText({ tabId, text });
  await chrome.action.setBadgeBackgroundColor({ tabId, color: count > 0 ? "#d93025" : "#5f6368" });
}

chrome.runtime.onInstalled.addListener(async () => {
  await chrome.action.setBadgeText({ text: "" });
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  (async () => {
    if (message.type === "CHECK_TEXT") {
      const tabId = sender.tab?.id ?? message.tabId;
      if (typeof tabId !== "number") {
        sendResponse({ ok: false, error: "Geen tabId" });
        return;
      }

      const enabledForSite = await shouldCheckOnUrl(message.url || sender.tab?.url || "");
      if (!enabledForSite) {
        sendResponse({ ok: true, issues: [], disabled: true });
        return;
      }

      const throttleKey = `${tabId}:${message.fieldId}`;
      const now = Date.now();
      const lastAt = lastCheckByField.get(throttleKey) || 0;
      if (now - lastAt < 2000 && !message.force) {
        sendResponse({ ok: true, issues: message.previousIssues || [], throttled: true });
        return;
      }
      lastCheckByField.set(throttleKey, now);

      const settings = await getSettings();
      const key = cacheKey({
        tabId,
        fieldId: message.fieldId,
        language: message.language || settings.language,
        mode: settings.mode,
        text: message.text
      });

      if (cache.has(key)) {
        const cached = cache.get(key);
        sendResponse({ ok: true, issues: cached.issues, cached: true });
        return;
      }

      try {
        const result = await checkText({
          text: message.text,
          language: message.language || settings.language,
          mode: settings.mode,
          endpointUrl: settings.endpointUrl
        });

        const ignored = new Set(settings.ignoredRules || []);
        const dictionary = new Set((settings.dictionary || []).map((w) => w.toLowerCase()));
        const filteredIssues = result.issues.filter((issue) => {
          if (ignored.has(issue.ruleId)) return false;
          const fragment = message.text.slice(issue.offset, issue.offset + issue.length).toLowerCase();
          return !dictionary.has(fragment);
        });

        cache.set(key, { issues: filteredIssues, createdAt: now });
        tabIssueCount.set(tabId, filteredIssues.length);
        await setBadge(tabId, filteredIssues.length);
        sendResponse({ ok: true, issues: filteredIssues });
      } catch (error) {
        sendResponse({ ok: false, error: error.message || "Onbekende fout" });
      }
      return;
    }

    if (message.type === "UPDATE_BADGE") {
      const tabId = sender.tab?.id;
      if (typeof tabId === "number") {
        tabIssueCount.set(tabId, message.count || 0);
        await setBadge(tabId, message.count || 0);
      }
      sendResponse({ ok: true });
      return;
    }

    if (message.type === "GET_TAB_STATUS") {
      const tabId = message.tabId;
      const settings = await getSettings();
      const domain = getDomainFromUrl(message.url || "");
      const disabledOnSite = settings.disabledDomains.includes(domain);
      sendResponse({
        ok: true,
        issueCount: tabIssueCount.get(tabId) || 0,
        disabledOnSite,
        domain
      });
      return;
    }

    if (message.type === "TOGGLE_SITE") {
      const settings = await getSettings();
      const disabled = new Set(settings.disabledDomains || []);
      if (message.disabled) disabled.add(message.domain);
      else disabled.delete(message.domain);
      const next = await saveSettings({ disabledDomains: [...disabled] });
      sendResponse({ ok: true, disabledDomains: next.disabledDomains });
      return;
    }

    if (message.type === "GET_SETTINGS") {
      sendResponse({ ok: true, settings: await getSettings() });
      return;
    }

    if (message.type === "SAVE_SETTINGS") {
      const next = await saveSettings(message.patch || {});
      sendResponse({ ok: true, settings: next });
    }
  })();

  return true;
});
