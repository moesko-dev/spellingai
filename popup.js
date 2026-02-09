async function getActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

async function init() {
  const tab = await getActiveTab();
  if (!tab?.id) return;

  chrome.runtime.sendMessage({ type: "GET_TAB_STATUS", tabId: tab.id, url: tab.url }, (resp) => {
    if (!resp?.ok) return;
    document.getElementById("status").textContent = `Issues: ${resp.issueCount || 0}`;
    document.getElementById("toggleSite").checked = resp.disabledOnSite;
    document.getElementById("toggleSite").dataset.domain = resp.domain;
  });

  document.getElementById("checkNow").addEventListener("click", () => {
    chrome.tabs.sendMessage(tab.id, { type: "CHECK_NOW" });
  });

  document.getElementById("fixAll").addEventListener("click", () => {
    chrome.tabs.sendMessage(tab.id, { type: "FIX_ALL" });
  });

  document.getElementById("toggleSite").addEventListener("change", (event) => {
    const domain = event.target.dataset.domain;
    chrome.runtime.sendMessage({
      type: "TOGGLE_SITE",
      domain,
      disabled: event.target.checked
    });
  });
}

init();
