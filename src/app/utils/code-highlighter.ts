/**
 * Small dependency-free syntax highlighter for fenced code blocks.
 *
 * Tokenizes code with a single left-to-right regex scan whose alternatives
 * are ordered by priority (comments, strings, numbers, keywords, markup).
 * Each token is wrapped in a `<span class="tok-*">` styled in
 * `styles/_markdown.scss`. Unknown languages simply get the plain escaped
 * text, so highlighting degrades gracefully.
 */

const SCRIPT_LANGUAGES = new Set([
  'c',
  'cpp',
  'cs',
  'csharp',
  'go',
  'java',
  'javascript',
  'js',
  'json',
  'jsx',
  'kt',
  'kotlin',
  'mjs',
  'php',
  'rs',
  'rust',
  'swift',
  'ts',
  'tsx',
  'typescript',
]);

const HASH_COMMENT_LANGUAGES = new Set([
  'bash',
  'conf',
  'dockerfile',
  'ini',
  'py',
  'python',
  'rb',
  'ruby',
  'sh',
  'shell',
  'toml',
  'yaml',
  'yml',
  'zsh',
]);

const MARKUP_LANGUAGES = new Set(['html', 'svg', 'vue', 'xml']);

const SCRIPT_KEYWORDS = [
  'abstract',
  'any',
  'as',
  'async',
  'await',
  'boolean',
  'break',
  'case',
  'catch',
  'class',
  'const',
  'continue',
  'declare',
  'default',
  'delete',
  'do',
  'else',
  'enum',
  'export',
  'extends',
  'false',
  'finally',
  'for',
  'from',
  'function',
  'get',
  'if',
  'implements',
  'import',
  'in',
  'instanceof',
  'interface',
  'keyof',
  'let',
  'namespace',
  'never',
  'new',
  'null',
  'number',
  'object',
  'of',
  'override',
  'private',
  'protected',
  'public',
  'readonly',
  'return',
  'satisfies',
  'set',
  'static',
  'string',
  'super',
  'switch',
  'this',
  'throw',
  'true',
  'try',
  'type',
  'typeof',
  'undefined',
  'unknown',
  'var',
  'void',
  'while',
  'with',
  'yield',
].join('|');

const PYTHON_KEYWORDS = [
  'and',
  'as',
  'assert',
  'async',
  'await',
  'break',
  'class',
  'continue',
  'def',
  'del',
  'elif',
  'else',
  'except',
  'finally',
  'for',
  'from',
  'global',
  'if',
  'import',
  'in',
  'is',
  'lambda',
  'nonlocal',
  'not',
  'or',
  'pass',
  'raise',
  'return',
  'try',
  'while',
  'with',
  'yield',
  'False',
  'None',
  'True',
].join('|');

const SHELL_KEYWORDS = [
  'case',
  'done',
  'elif',
  'else',
  'esac',
  'export',
  'fi',
  'for',
  'function',
  'if',
  'in',
  'local',
  'return',
  'then',
  'while',
].join('|');

function keywordsFor(language: string): string | null {
  if (SCRIPT_LANGUAGES.has(language)) return SCRIPT_KEYWORDS;
  if (language === 'py' || language === 'python') return PYTHON_KEYWORDS;
  if (language === 'sh' || language === 'bash' || language === 'shell' || language === 'zsh') {
    return SHELL_KEYWORDS;
  }
  return null;
}

function buildTokenPattern(language: string): string {
  const alternatives: string[] = [];

  if (SCRIPT_LANGUAGES.has(language)) {
    alternatives.push(String.raw`(?<comment>//[^\n]*)`);
  }
  if (HASH_COMMENT_LANGUAGES.has(language)) {
    alternatives.push(String.raw`(?<comment>#[^\n]*)`);
  }
  alternatives.push(String.raw`(?<comment>/\*[\s\S]*?\*/)`);
  alternatives.push(String.raw`(?<comment><!--[\s\S]*?-->)`);
  // A quoted string followed by `:` is a key (JSON, quoted object keys).
  alternatives.push(String.raw`(?<key>"(?:[^"\\]|\\.)*"(?=\s*:))`);
  alternatives.push(String.raw`(?<string>"(?:[^"\\]|\\[\s\S])*")`);
  alternatives.push(String.raw`(?<string>'(?:[^'\\]|\\[\s\S])*')`);
  // Plain string instead of String.raw, because backticks end template literals.
  alternatives.push('(?<string>`(?:[^`\\\\]|\\\\[\\s\\S])*`)');
  // Numbers, optionally with a time/size unit (`2s`, `10s`), or hex.
  alternatives.push(
    String.raw`(?<number>\b0[xX][\da-fA-F]+\b|\b\d+(?:\.\d+)?(?:ns|us|ms|s|m|h|d|w)?\b)`
  );

  const keywords = keywordsFor(language);
  if (keywords) {
    alternatives.push(`(?<keyword>\\b(?:${keywords})\\b)`);
  }
  if (language === 'css') {
    alternatives.push(String.raw`(?<keyword>@[-\w]+)`);
  }

  if (MARKUP_LANGUAGES.has(language)) {
    alternatives.push(String.raw`(?<tag><\/?[a-zA-Z][-\w]*)`);
    alternatives.push(String.raw`(?<attr>[a-zA-Z][-\w]*(?==))`);
  }

  // Line-leading identifiers (shell commands, Caddyfile directives, Dockerfile
  // instructions) and call sites get the palette's function/command yellow.
  // Listed after keywords so `if (x)` stays a keyword.
  alternatives.push(String.raw`(?<=^[ \t]*)(?<command>[a-zA-Z_][-\w]*)(?=[ \t{])`);
  alternatives.push(String.raw`(?<command>[a-zA-Z_$][\w$]*(?=\s*\())`);

  return alternatives.join('|');
}

function tokenClassOf(match: RegExpExecArray): string {
  const matched = Object.entries(match.groups ?? {}).find(([, value]) => value !== undefined);
  return matched?.[0] ?? 'text';
}

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function highlightCode(code: string, lang: string | undefined): string {
  // Blocks without a language get shell treatment, so at least `#` comments highlight.
  const language = (lang ?? '').match(/^\S*/)?.[0].toLowerCase() || 'sh';
  const tokenRegex = new RegExp(buildTokenPattern(language), 'gm');

  let highlighted = '';
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(code)) !== null) {
    highlighted += escapeHtml(code.slice(lastIndex, match.index));
    highlighted += `<span class="tok-${tokenClassOf(match)}">${escapeHtml(match[0])}</span>`;
    lastIndex = match.index + match[0].length;
  }

  return highlighted + escapeHtml(code.slice(lastIndex));
}
