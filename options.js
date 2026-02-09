function byId(id) {
  return document.getElementById(id);
}

async function load() {
  chrome.runtime.sendMessage({ type: "GET_SETTINGS" }, (resp) => {
    if (!resp?.ok) return;
    const s = resp.settings;
    byId("language").value = s.language || "en-US";
    byId("mode").value = s.mode || "mock";
    byId("endpointUrl").value = s.endpointUrl || "";
    byId("allowRemote").checked = !!s.privacy?.allowRemoteChecks;
    byId("disabledDomains").value = (s.disabledDomains || []).join("\n");
  });
}

async function save() {
  const patch = {
    language: byId("language").value,
    mode: byId("mode").value,
    endpointUrl: byId("endpointUrl").value.trim(),
    privacy: {
      allowRemoteChecks: byId("allowRemote").checked,
      localOnlyByDefault: !byId("allowRemote").checked
    },
    disabledDomains: byId("disabledDomains")
      .value.split("\n")
      .map((v) => v.trim())
      .filter(Boolean)
  };

  chrome.runtime.sendMessage({ type: "SAVE_SETTINGS", patch }, (resp) => {
    byId("saved").textContent = resp?.ok ? "Opgeslagen." : "Opslaan mislukt.";
    setTimeout(() => {
      byId("saved").textContent = "";
    }, 1500);
  });
}

byId("save").addEventListener("click", save);
load();
