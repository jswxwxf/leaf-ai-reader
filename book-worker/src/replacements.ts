export interface TextReplacement {
  pattern: RegExp;
  replacement: string;
}

interface TextReplacementConfig {
  source?: RegExp;
  rules: readonly TextReplacement[];
}

const replacementConfigs: readonly TextReplacementConfig[] = [
  {
    rules: [{ pattern: /\bNS(?=[A-Z])/g, replacement: '$& ' }],
  },
];

export function getTextReplacements(url?: URL): TextReplacement[] {
  return replacementConfigs
    .filter(config => !config.source || (url && config.source.test(url.href)))
    .flatMap(config => config.rules);
}

export function replaceText(text: string, rules: readonly TextReplacement[]): string {
  for (const { pattern, replacement } of rules) {
    text = text.replace(pattern, replacement);
  }
  return text;
}
