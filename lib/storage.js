export const DEFAULT_SETTINGS = {
  language: "en-US",
  mode: "mock",
  endpointUrl: "",
  privacy: {
    localOnlyByDefault: true,
    allowRemoteChecks: false
  },
  disabledDomains: [],
  ignoredRules: [],
  dictionary: []
};

export async function getSettings() {
  const values = await chrome.storage.sync.get(DEFAULT_SETTINGS);
  return {
    ...DEFAULT_SETTINGS,
    ...values,
    privacy: {
      ...DEFAULT_SETTINGS.privacy,
      ...(values.privacy || {})
    }
  };
}

export async function saveSettings(patch) {
  const current = await getSettings();
  const next = {
    ...current,
    ...patch,
    privacy: {
      ...current.privacy,
      ...(patch.privacy || {})
    }
  };
  await chrome.storage.sync.set(next);
  return next;
}

export function getDomainFromUrl(url) {
  try {
    return new URL(url).hostname;
  } catch {
    return "";
  }
}
