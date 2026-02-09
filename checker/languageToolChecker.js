export async function runLanguageToolCheck({ text, language, endpointUrl }) {
  if (!endpointUrl) {
    throw new Error("LanguageTool endpoint ontbreekt. Stel dit in op de Options-pagina.");
  }

  const url = endpointUrl.replace(/\/$/, "") + "/v2/check";
  const params = new URLSearchParams({
    text,
    language
  });

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: params.toString()
  });

  if (!response.ok) {
    throw new Error(`LanguageTool gaf status ${response.status}`);
  }

  const data = await response.json();
  const issues = (data.matches || []).map((match, i) => ({
    id: `${match.rule?.id || "LT_RULE"}-${match.offset}-${i}`,
    offset: match.offset,
    length: match.length,
    message: match.message,
    shortMessage: match.shortMessage || match.rule?.description || "Grammar issue",
    ruleId: match.rule?.id || "LT_RULE",
    category: (match.rule?.category?.id || "style").toLowerCase(),
    replacements: (match.replacements || []).slice(0, 5),
    explanation: match.rule?.description || "Gedetecteerd door LanguageTool"
  }));

  return { issues };
}
