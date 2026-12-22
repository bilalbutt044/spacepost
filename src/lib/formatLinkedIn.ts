export const LINKEDIN_CHAR_LIMIT = 3000;
export const NBSP = '\u00A0';

export type FormatOptions = {
  /** Put a non-breaking space on blank lines so LinkedIn keeps the gap. */
  protectSpacing: boolean;
  /** Turn headings, bold, italic, links, and lists into LinkedIn-friendly text. */
  convertMarkdown: boolean;
  /** Collapse runs of blank lines into a single blank line. */
  tidyBlankLines: boolean;
};

export type FormatStats = {
  inputCharacters: number;
  outputCharacters: number;
  outputCharactersWithoutNbsp: number;
  words: number;
  protectedBlankLines: number;
  overLimit: boolean;
};

export type FormatResult = {
  text: string;
  stats: FormatStats;
};

export const DEFAULT_OPTIONS: FormatOptions = {
  protectSpacing: true,
  convertMarkdown: true,
  tidyBlankLines: true,
};

const TOKEN_START = '\uE000';
const TOKEN_END = '\uE001';
const TOKEN_CHAR_BASE = 0xE100;
const TOKEN_CHAR_MAX = 0xF8FF;
const TOKEN_RE = /\uE000([\uE100-\uF8FF])\uE001/g;

const BOLD_UPPER_A = 0x1d5d4;
const BOLD_LOWER_A = 0x1d5ee;
const BOLD_DIGIT_ZERO = 0x1d7ec;
const ITALIC_UPPER_A = 0x1d608;
const ITALIC_LOWER_A = 0x1d622;
const BOLD_ITALIC_UPPER_A = 0x1d63c;
const BOLD_ITALIC_LOWER_A = 0x1d656;

type Vault = {
  put: (value: string) => string;
  restore: (value: string) => string;
};

function createVault(): Vault {
  const values: string[] = [];

  return {
    put(value: string) {
      const index = values.push(value) - 1;
      const tokenChar = String.fromCharCode(TOKEN_CHAR_BASE + (index % (TOKEN_CHAR_MAX - TOKEN_CHAR_BASE + 1)));
      return `${TOKEN_START}${tokenChar}${TOKEN_END}`;
    },
    restore(value: string) {
      return value.replace(TOKEN_RE, (match, tokenChar: string) => {
        const index = tokenChar.charCodeAt(0) - TOKEN_CHAR_BASE;
        return values[index] ?? match;
      });
    },
  };
}

function mapCharacters(value: string, map: (codePoint: number) => number | null): string {
  let result = '';

  for (const char of value) {
    const codePoint = char.codePointAt(0);
    if (codePoint === undefined) continue;
    const mapped = map(codePoint);
    result += mapped === null ? char : String.fromCodePoint(mapped);
  }

  return result;
}

export function toBold(value: string): string {
  return mapCharacters(value, (codePoint) => {
    if (codePoint >= 65 && codePoint <= 90) return BOLD_UPPER_A + codePoint - 65;
    if (codePoint >= 97 && codePoint <= 122) return BOLD_LOWER_A + codePoint - 97;
    if (codePoint >= 48 && codePoint <= 57) return BOLD_DIGIT_ZERO + codePoint - 48;
    return null;
  });
}

export function toItalic(value: string): string {
  return mapCharacters(value, (codePoint) => {
    if (codePoint >= 65 && codePoint <= 90) return ITALIC_UPPER_A + codePoint - 65;
    if (codePoint >= 97 && codePoint <= 122) return ITALIC_LOWER_A + codePoint - 97;
    return null;
  });
}

export function toBoldItalic(value: string): string {
  return mapCharacters(value, (codePoint) => {
    if (codePoint >= 65 && codePoint <= 90) return BOLD_ITALIC_UPPER_A + codePoint - 65;
    if (codePoint >= 97 && codePoint <= 122) return BOLD_ITALIC_LOWER_A + codePoint - 97;
    if (codePoint >= 48 && codePoint <= 57) return BOLD_DIGIT_ZERO + codePoint - 48;
    return null;
  });
}

function countCharacters(value: string): number {
  return Array.from(value).length;
}

/**
 * Lightweight Markdown conversion aimed at LinkedIn, which does not render
 * Markdown. Code blocks and links are protected with placeholders so their
 * contents are never altered by emphasis conversion.
 */
export function convertMarkdown(input: string): string {
  const vault = createVault();
  let text = input;

  // Fenced code blocks: keep the code, drop the fences.
  text = text.replace(
    /^[ \t]*(`{3,}|~{3,})[^\n]*\n([\s\S]*?)^[ \t]*\1[ \t]*$/gm,
    (_match, _fence: string, body: string) => vault.put(body.replace(/\n$/, '')),
  );

  // Inline code: keep the code, drop the backticks.
  text = text.replace(/`([^`\n]+)`/g, (_match, code: string) => vault.put(code));

  // Escaped Markdown characters should stay literal.
  text = text.replace(/\\([\\`*_{}[\]()#+\-.!>~|])/g, (_match, char: string) => vault.put(char));

  // Links and images: turn Markdown links into readable "label (url)" text.
  text = text.replace(
    /!?\[([^\]\n]*)\]\(\s*((?:[^()\s*]+|\([^()\s*]*\))+)(?:\s+["'][^"'\n]*["'])?\s*\)/g,
    (match, rawLabel: string, rawUrl: string) => {
      const isImage = match.startsWith('!');
      const label = rawLabel.trim();
      const url = rawUrl.replace(/^<|>$/g, '');

      // Keep the URL protected, but leave the label in the main text so
      // wrapping emphasis such as **[Read this](url)** still applies to it.
      if (!label || label === url) return vault.put(url);
      if (isImage) return `Image: ${label} (${vault.put(url)})`;
      return `${label} (${vault.put(url)})`;
    },
  );

  // <https://example.com> style autolinks.
  text = text.replace(/<((?:https?:\/\/|mailto:)[^>\s]+)>/gi, (_match, url: string) => vault.put(url));

  // HTML copied from a rich-text editor: keep line breaks, drop tags.
  text = text.replace(/<br\s*\/?>/gi, '\n');
  text = text.replace(/<\/?[a-z][^>]*>/gi, '');

  const lines = text.split('\n').map((line) => {
    const trimmed = line.trim();

    if (!trimmed) return '';
    if (/^\uE000[\uE100-\uF8FF]\uE001$/.test(trimmed)) return trimmed;

    if (/^[ \t]{0,3}([-*_])(?:[ \t]*\1){2,}[ \t]*$/.test(line)) {
      return '──────────';
    }

    const quote = line.match(/^[ \t]{0,3}>[ \t]?(.*)$/);
    if (quote) return quote[1];

    const heading = line.match(/^[ \t]{0,3}#{1,6}[ \t]+(.+?)(?:[ \t]+#+)?[ \t]*$/);
    if (heading) return toBold(heading[1].trim());

    const bullet = line.match(/^([ \t]*)[-*+][ \t]+(.*)$/);
    if (bullet) {
      const content = bullet[2];
      const task = content.match(/^\[([ xX])\][ \t]+(.*)$/);
      if (task) {
        return `${bullet[1]}${task[1].toLowerCase() === 'x' ? '☑' : '☐'} ${task[2]}`;
      }
      return `${bullet[1]}• ${content}`;
    }

    return line.replace(/[ \t]+$/, '');
  });

  text = lines.join('\n');

  // Emphasis. Bold-italic must run before bold, and bold before italic.
  text = text.replace(/\*\*\*(?!\s)([^*\n]+?)(?<!\s)\*\*\*/g, (_match, inner: string) => toBoldItalic(inner));
  text = text.replace(
    /(?<![\p{L}\p{N}_])___(?!\s)([^_\n]+?)(?<!\s)___(?![\p{L}\p{N}_])/gu,
    (_match, inner: string) => toBoldItalic(inner),
  );
  text = text.replace(/\*\*(?!\s)([^*\n]+?)(?<!\s)\*\*/g, (_match, inner: string) => toBold(inner));
  text = text.replace(
    /(?<![\p{L}\p{N}_])__(?!\s)([^_\n]+?)(?<!\s)__(?![\p{L}\p{N}_])/gu,
    (_match, inner: string) => toBold(inner),
  );
  text = text.replace(
    /(?<![\p{L}\p{N}*])\*(?![\s*])([^*\n]+?)(?<![\s*])\*(?![\p{L}\p{N}*])/gu,
    (_match, inner: string) => toItalic(inner),
  );
  text = text.replace(
    /(?<![\p{L}\p{N}_])_(?![\s_])([^_\n]+?)(?<![\s_])_(?![\p{L}\p{N}_])/gu,
    (_match, inner: string) => toItalic(inner),
  );
  text = text.replace(/~~(?!\s)([^~\n]+?)(?<!\s)~~/g, '$1');

  return vault.restore(text);
}

/**
 * Format pasted draft content for LinkedIn.
 *
 * The important bit: blank lines can collapse when pasted into LinkedIn.
 * A line containing only a non-breaking space is treated as real content by
 * LinkedIn's editor, so the visual gap survives.
 */
export function formatForLinkedIn(input: string, options: FormatOptions = DEFAULT_OPTIONS): FormatResult {
  const normalized = input
    .replace(/^\uFEFF/, '')
    .replace(/\r\n?/g, '\n')
    .replace(/\u200B/g, '');

  const inputCharacters = countCharacters(normalized.trim());
  let text = normalized;

  if (options.convertMarkdown) {
    text = convertMarkdown(text);
  }

  text = text.replace(/[ \t]+$/gm, '');
  let lines = text.split('\n');

  // Never start or end a post with empty lines.
  while (lines.length > 0 && lines[0].trim() === '') lines.shift();
  while (lines.length > 0 && lines[lines.length - 1].trim() === '') lines.pop();

  if (options.tidyBlankLines) {
    const tidiedLines: string[] = [];

    for (const line of lines) {
      const isBlank = line.trim() === '';
      if (isBlank && (tidiedLines.length === 0 || tidiedLines[tidiedLines.length - 1] === '')) {
        continue;
      }
      tidiedLines.push(isBlank ? '' : line);
    }

    lines = tidiedLines;
  }

  let protectedBlankLines = 0;
  const outputLines = lines.map((line) => {
    if (line.trim() !== '') return line;

    if (options.protectSpacing) {
      protectedBlankLines += 1;
      return NBSP;
    }

    return '';
  });

  const output = outputLines.join('\n');
  const outputCharacters = countCharacters(output);

  return {
    text: output,
    stats: {
      inputCharacters,
      outputCharacters,
      outputCharactersWithoutNbsp: outputCharacters - protectedBlankLines,
      words: output.split(/\s+/).filter(Boolean).length,
      protectedBlankLines,
      overLimit: outputCharacters > LINKEDIN_CHAR_LIMIT,
    },
  };
}
