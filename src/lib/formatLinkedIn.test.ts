import { describe, expect, it } from 'vitest';
import {
  DEFAULT_OPTIONS,
  LINKEDIN_CHAR_LIMIT,
  NBSP,
  convertMarkdown,
  formatForLinkedIn,
  toBold,
  toBoldItalic,
  toItalic,
} from './formatLinkedIn';

describe('formatForLinkedIn spacing', () => {
  it('fills blank lines with a non-breaking space by default', () => {
    const result = formatForLinkedIn('First paragraph.\n\nSecond paragraph.');
    expect(result.text).toBe(`First paragraph.\n${NBSP}\nSecond paragraph.`);
    expect(result.stats.protectedBlankLines).toBe(1);
  });

  it('keeps normal blank lines when spacing protection is off', () => {
    const result = formatForLinkedIn('First paragraph.\n\nSecond paragraph.', {
      ...DEFAULT_OPTIONS,
      protectSpacing: false,
    });
    expect(result.text).toBe('First paragraph.\n\nSecond paragraph.');
    expect(result.stats.protectedBlankLines).toBe(0);
  });

  it('collapses extra blank lines when tidying is on', () => {
    const result = formatForLinkedIn('One\n\n\n\nTwo\n\n\nThree');
    expect(result.text).toBe(`One\n${NBSP}\nTwo\n${NBSP}\nThree`);
    expect(result.stats.protectedBlankLines).toBe(2);
  });

  it('preserves every blank line when tidying is off', () => {
    const result = formatForLinkedIn('One\n\n\nTwo', {
      ...DEFAULT_OPTIONS,
      tidyBlankLines: false,
    });
    expect(result.text).toBe(`One\n${NBSP}\n${NBSP}\nTwo`);
    expect(result.stats.protectedBlankLines).toBe(2);
  });

  it('trims leading and trailing blank lines', () => {
    const result = formatForLinkedIn('\n\n  Hello there  \n\n\n');
    expect(result.text).toBe('  Hello there');
    expect(result.stats.protectedBlankLines).toBe(0);
  });

  it('keeps single line breaks and adds no extra spacing', () => {
    const result = formatForLinkedIn('Line one\nLine two\nLine three');
    expect(result.text).toBe('Line one\nLine two\nLine three');
    expect(result.stats.protectedBlankLines).toBe(0);
  });

  it('normalizes Windows line endings', () => {
    const result = formatForLinkedIn('One\r\n\r\nTwo\rThree');
    expect(result.text).toBe(`One\n${NBSP}\nTwo\nThree`);
  });

  it('removes zero-width spaces left by other tools', () => {
    const result = formatForLinkedIn(`One\n\u200B\nTwo`);
    expect(result.text).toBe(`One\n${NBSP}\nTwo`);
  });

  it('treats existing NBSP-only lines as blank lines', () => {
    const result = formatForLinkedIn(`One\n${NBSP}\nTwo`);
    expect(result.text).toBe(`One\n${NBSP}\nTwo`);
    expect(result.stats.protectedBlankLines).toBe(1);
  });

  it('returns an empty result for empty or whitespace-only input', () => {
    const result = formatForLinkedIn('  \n \n ');
    expect(result.text).toBe('');
    expect(result.stats).toMatchObject({
      inputCharacters: 0,
      outputCharacters: 0,
      outputCharactersWithoutNbsp: 0,
      words: 0,
      protectedBlankLines: 0,
      overLimit: false,
    });
  });
});

describe('convertMarkdown', () => {
  it('converts bold, italic, bold-italic, and strikethrough', () => {
    expect(convertMarkdown('**bold**')).toBe(toBold('bold'));
    expect(convertMarkdown('*italic*')).toBe(toItalic('italic'));
    expect(convertMarkdown('***both***')).toBe(toBoldItalic('both'));
    expect(convertMarkdown('~~old~~')).toBe('old');
  });

  it('does not convert snake_case or asterisks inside words', () => {
    expect(convertMarkdown('use_named_export and my_file_name')).toBe('use_named_export and my_file_name');
    expect(convertMarkdown('2 * 3 * 4 = 24')).toBe('2 * 3 * 4 = 24');
  });

  it('converts headings to bold text and removes the hash marks', () => {
    expect(convertMarkdown('# Launch day')).toBe(toBold('Launch day'));
    expect(convertMarkdown('### A smaller heading')).toBe(toBold('A smaller heading'));
    expect(convertMarkdown('#AI is not a heading')).toBe('#AI is not a heading');
  });

  it('converts Markdown links and preserves underscores in URLs', () => {
    expect(convertMarkdown('Read [the docs](https://example.com/a_b_c) now.')).toBe(
      'Read the docs (https://example.com/a_b_c) now.',
    );
  });

  it('keeps plain URLs untouched', () => {
    expect(convertMarkdown('Visit https://example.com/a_b_c today.')).toBe(
      'Visit https://example.com/a_b_c today.',
    );
  });

  it('converts bullet lists, task lists, and numbered lists', () => {
    const input = ['- One', '* Two', '+ Three', '- [ ] Todo', '- [x] Done', '1. First'].join('\n');
    expect(convertMarkdown(input)).toBe(['• One', '• Two', '• Three', '☐ Todo', '☑ Done', '1. First'].join('\n'));
  });

  it('removes blockquote markers', () => {
    expect(convertMarkdown('> A useful quote')).toBe('A useful quote');
  });

  it('turns horizontal rules into a clean divider', () => {
    expect(convertMarkdown('Above\n\n---\n\nBelow')).toBe('Above\n\n──────────\n\nBelow');
  });

  it('keeps fenced code content untouched and removes the fences', () => {
    const input = ['Before', '', '```ts', 'const value = a_b_c;', '// *not italic*', '```', '', 'After'].join('\n');
    expect(convertMarkdown(input)).toBe(
      ['Before', '', 'const value = a_b_c;', '// *not italic*', '', 'After'].join('\n'),
    );
  });

  it('keeps inline code untouched and removes the backticks', () => {
    expect(convertMarkdown('Run `npm run build_tool` first.')).toBe('Run npm run build_tool first.');
  });

  it('does not let bold formatting break a protected link', () => {
    expect(convertMarkdown('**[Read this](https://example.com/a_b)**')).toBe(
      `${toBold('Read this')} (https://example.com/a_b)`,
    );
  });

  it('turns markdown images into readable references', () => {
    expect(convertMarkdown('![Architecture diagram](https://example.com/diagram.png)')).toBe(
      'Image: Architecture diagram (https://example.com/diagram.png)',
    );
  });

  it('honors escaped markdown characters', () => {
    expect(convertMarkdown('Use \\*asterisks\\* literally')).toBe('Use *asterisks* literally');
  });

  it('converts HTML line breaks and strips simple HTML tags', () => {
    expect(convertMarkdown('<p>One<br>Two</p>')).toBe('One\nTwo');
  });
});

describe('formatting a real post', () => {
  const post = [
    'Moonshot AI has released Kimi K3.2 Flash, and its pricing is probably the most interesting part.',
    '',
    "It's Moonshot's first Flash model, designed for everyday tasks.",
    '',
    'Key highlights:',
    '',
    '→ 1 million token context window',
    '→ Native image and video understanding',
    '→ $0.30 per million input tokens',
    '',
    'Sources:',
    '',
    'Official announcement:',
    'https://www.kimi.com/en/blog/kimi-k3-2-flash',
    '',
    '#AI #Kimi #LLM',
  ].join('\n');

  it('keeps the wording, bullets, arrows, links, and hashtags intact', () => {
    const result = formatForLinkedIn(post);
    expect(result.text).toContain('→ 1 million token context window');
    expect(result.text).toContain('https://www.kimi.com/en/blog/kimi-k3-2-flash');
    expect(result.text).toContain('#AI #Kimi #LLM');
    expect(result.text).not.toContain('**');
    expect(result.stats.protectedBlankLines).toBe(6);
  });

  it('adds exactly one NBSP character on each protected line', () => {
    const result = formatForLinkedIn(post);
    const blankLines = result.text.split('\n').filter((line) => line === NBSP);
    expect(blankLines).toHaveLength(6);
    expect(result.stats.outputCharacters - result.stats.outputCharactersWithoutNbsp).toBe(6);
  });
});

describe('stats', () => {
  it('counts characters including protected non-breaking spaces', () => {
    const result = formatForLinkedIn('Hi\n\nThere');
    expect(result.stats.outputCharacters).toBe(10);
    expect(result.stats.outputCharactersWithoutNbsp).toBe(9);
    expect(result.stats.words).toBe(2);
  });

  it('flags posts over the LinkedIn character limit', () => {
    const result = formatForLinkedIn('a'.repeat(LINKEDIN_CHAR_LIMIT + 1));
    expect(result.stats.overLimit).toBe(true);

    const ok = formatForLinkedIn('a'.repeat(LINKEDIN_CHAR_LIMIT));
    expect(ok.stats.overLimit).toBe(false);
  });
});
