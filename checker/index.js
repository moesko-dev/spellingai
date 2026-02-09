import { runMockCheck } from "./mockChecker.js";
import { runLanguageToolCheck } from "./languageToolChecker.js";

export async function checkText({ text, language, mode, endpointUrl }) {
  if (!text || !text.trim()) {
    return { issues: [] };
  }

  if (mode === "mock") {
    return runMockCheck(text);
  }

  if (mode === "languagetool") {
    return runLanguageToolCheck({ text, language, endpointUrl });
  }

  throw new Error(`Onbekende checker mode: ${mode}`);
}
