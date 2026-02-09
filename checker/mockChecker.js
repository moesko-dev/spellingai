const SIMPLE_RULES = [
  {
    id: "MOCK_REPEAT_WORD",
    category: "grammar",
    regex: /\b(\w+)\s+\1\b/gi,
    replacement: (m) => m.split(/\s+/)[0],
    message: "Dubbel woord gevonden.",
    shortMessage: "Herhaald woord"
  },
  {
    id: "MOCK_TEH",
    category: "spelling",
    regex: /\bteh\b/gi,
    replacement: () => "the",
    message: "Mogelijke spelfout: 'teh'.",
    shortMessage: "Spelling"
  },
  {
    id: "MOCK_SPACE_BEFORE_DOT",
    category: "punctuation",
    regex: /\s+\./g,
    replacement: () => ".",
    message: "Geen spatie voor een punt.",
    shortMessage: "Interpunctie"
  },
  {
    id: "MOCK_LOWERCASE_I",
    category: "style",
    regex: /\bi\b/g,
    replacement: () => "I",
    message: "Overweeg hoofdletter voor 'I'.",
    shortMessage: "Stijl"
  }
];

export async function runMockCheck(text) {
  const issues = [];
  for (const rule of SIMPLE_RULES) {
    let match;
    while ((match = rule.regex.exec(text)) !== null) {
      const matchedText = match[0];
      issues.push({
        id: `${rule.id}-${match.index}`,
        offset: match.index,
        length: matchedText.length,
        message: rule.message,
        shortMessage: rule.shortMessage,
        ruleId: rule.id,
        category: rule.category,
        replacements: [{ value: rule.replacement(matchedText) }],
        explanation: "Mock-rule voor offline demo modus."
      });
      if (match.index === rule.regex.lastIndex) {
        rule.regex.lastIndex += 1;
      }
    }
    rule.regex.lastIndex = 0;
  }

  return { issues };
}
