import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Braces,
  Check,
  CircleCheck,
  Clipboard,
  Code,
  Copy,
  Eraser,
  Eye,
  Info,
  Lock,
  ShieldCheck,
  Sparkles,
  WandSparkles,
} from 'lucide-react';
import { GitHubIcon, LinkedInIcon, LogoMark } from './components/BrandIcons';
import { EXAMPLE_POST } from './lib/example';
import {
  DEFAULT_OPTIONS,
  LINKEDIN_CHAR_LIMIT,
  formatForLinkedIn,
  type FormatOptions,
} from './lib/formatLinkedIn';

const GITHUB_URL = 'https://github.com/bilalbutt044/spacepost';
const numberFormat = new Intl.NumberFormat('en-US');

type View = 'preview' | 'raw';

const OPTION_ITEMS: Array<{
  key: keyof FormatOptions;
  label: string;
  hint: string;
}> = [
  {
    key: 'protectSpacing',
    label: 'Protect spacing',
    hint: 'Puts an invisible non-breaking space on blank lines so LinkedIn keeps them.',
  },
  {
    key: 'convertMarkdown',
    label: 'Convert Markdown',
    hint: 'Turns headings, bold, italic, links, and lists into clean LinkedIn text.',
  },
  {
    key: 'tidyBlankLines',
    label: 'Tidy gaps',
    hint: 'Collapses two or more blank lines into one.',
  },
];

const FAQ_ITEMS = [
  {
    question: 'Why do my blank lines disappear on LinkedIn?',
    answer:
      'LinkedIn’s editor — especially on mobile — treats repeated empty lines as extra whitespace and collapses them when you paste. SpacePost replaces each blank line with a line containing a single non-breaking space (U+00A0). LinkedIn sees a real character, so the gap survives.',
  },
  {
    question: 'What happens to my Markdown?',
    answer:
      'Bold and italic become Unicode bold and italic text, headings become bold lines, bullets become •, and links become “label (url)”. Fenced code blocks and inline code keep their contents untouched, just without the backticks.',
  },
  {
    question: 'Is my draft uploaded anywhere?',
    answer:
      'No. The formatter runs entirely in your browser. There is no account, no backend, no cookie, and no analytics script. Close the tab and your draft is gone.',
  },
  {
    question: 'Will styled bold and italic text work everywhere?',
    answer:
      'Unicode styled text looks bold or italic on most modern phones and desktops, but some screen readers pronounce it differently and it is not searchable like plain text. If accessibility matters for your post, switch off “Convert Markdown” to keep plain text.',
  },
];

function legacyCopy(text: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const helper = document.createElement('textarea');
    helper.value = text;
    helper.setAttribute('readonly', '');
    helper.style.position = 'fixed';
    helper.style.top = '0';
    helper.style.left = '-9999px';
    document.body.appendChild(helper);
    helper.focus();
    helper.select();

    try {
      const copied = document.execCommand('copy');
      document.body.removeChild(helper);
      if (copied) resolve();
      else reject(new Error('Copy command was blocked.'));
    } catch (error) {
      document.body.removeChild(helper);
      reject(error);
    }
  });
}

async function writeToClipboard(text: string): Promise<void> {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch {
      // Some embedded browsers reject the async clipboard API even on a click.
      // Fall through to the selection-based copy path below.
    }
  }

  return legacyCopy(text);
}

function App() {
  const [draft, setDraft] = useState('');
  const [options, setOptions] = useState<FormatOptions>(DEFAULT_OPTIONS);
  const [view, setView] = useState<View>('preview');
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const copyTimerRef = useRef<number | undefined>(undefined);

  const result = useMemo(() => formatForLinkedIn(draft, options), [draft, options]);
  const isEmpty = result.text.length === 0;
  const overBy = Math.max(0, result.stats.outputCharacters - LINKEDIN_CHAR_LIMIT);
  const meterPercent = Math.min(100, (result.stats.outputCharacters / LINKEDIN_CHAR_LIMIT) * 100);

  useEffect(() => {
    return () => window.clearTimeout(copyTimerRef.current);
  }, []);

  function updateDraft(value: string) {
    setDraft(value);
    setCopied(false);
    setCopyError(false);
  }

  function loadExample() {
    updateDraft(EXAMPLE_POST);
    setView('preview');
    window.requestAnimationFrame(() => {
      document.getElementById('studio')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  function clearDraft() {
    updateDraft('');
    textareaRef.current?.focus();
  }

  function focusEditor() {
    document.getElementById('studio')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    window.setTimeout(() => textareaRef.current?.focus({ preventScroll: true }), 450);
  }

  function toggleOption(key: keyof FormatOptions) {
    setOptions((current) => ({ ...current, [key]: !current[key] }));
    setCopied(false);
    setCopyError(false);
  }

  async function handleCopy() {
    if (isEmpty) return;

    try {
      await writeToClipboard(result.text);
      setCopyError(false);
      setCopied(true);
      window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 2600);
    } catch {
      setCopied(false);
      setCopyError(true);
    }
  }

  function handleEditorKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      void handleCopy();
    }
  }

  return (
    <div className="page" id="top">
      <a className="skip-link" href="#studio">
        Skip to formatter
      </a>

      <header className="site-header">
        <div className="container nav-shell">
          <a className="brand" href="#top" aria-label="SpacePost home">
            <LogoMark size={36} />
            <span className="brand-word">
              Space<span>Post</span>
            </span>
          </a>

          <nav className="nav-links" aria-label="Primary navigation">
            <a className="nav-link" href="#how">
              How it works
            </a>
            <a className="nav-link nav-link-github" href={GITHUB_URL} target="_blank" rel="noreferrer">
              <GitHubIcon size={17} />
              <span>GitHub</span>
              <ArrowUpRight size={14} aria-hidden="true" />
            </a>
          </nav>
        </div>
      </header>

      <main>
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-grid" aria-hidden="true" />
          <div className="hero-orb hero-orb-one" aria-hidden="true" />
          <div className="hero-orb hero-orb-two" aria-hidden="true" />
          <div className="container hero-content">
            <span className="eyebrow">
              <Sparkles size={14} strokeWidth={2.2} aria-hidden="true" />
              Free LinkedIn post formatter
            </span>
            <h1 id="hero-title">
              Make your post <br className="hero-break" />
              <em>breathe.</em>
            </h1>
            <p className="hero-copy">
              LinkedIn quietly collapses the blank lines you paste. SpacePost locks them in place — and
              turns Markdown into clean, copy-ready text.
            </p>
            <div className="hero-actions">
              <button type="button" className="btn btn-primary btn-large" onClick={focusEditor}>
                Format a post
                <ArrowDown size={17} aria-hidden="true" />
              </button>
              <a className="btn btn-quiet btn-large" href="#how">
                See how it works
              </a>
            </div>
            <ul className="trust-list" aria-label="Good to know">
              <li>
                <ShieldCheck size={16} aria-hidden="true" />
                Runs in your browser
              </li>
              <li>
                <CircleCheck size={16} aria-hidden="true" />
                No sign-up
              </li>
              <li>
                <CircleCheck size={16} aria-hidden="true" />
                Always free
              </li>
            </ul>
          </div>
        </section>

        <section className="container studio-wrap" id="studio" aria-labelledby="studio-title">
          <h2 id="studio-title" className="sr-only">
            LinkedIn post formatter
          </h2>

          <div className="studio">
            <div className="studio-bar">
              <div className="studio-bar-left">
                <span className="pulse-dot" aria-hidden="true" />
                <span className="studio-bar-title">Live formatter</span>
                <span className="studio-bar-sub">Draft in, LinkedIn-ready out</span>
              </div>
              <span className="privacy-pill">
                <Lock size={12} aria-hidden="true" />
                Nothing leaves your browser
              </span>
            </div>

            <div className="studio-grid">
              <div className="editor-panel">
                <div className="panel-head">
                  <div className="panel-title-group">
                    <span className="step-pill">01</span>
                    <div>
                      <h3>Paste your draft</h3>
                      <p>Plain text or Markdown — both work.</p>
                    </div>
                  </div>
                  <span className="mini-badge">
                    <Braces size={13} aria-hidden="true" />
                    Markdown ready
                  </span>
                </div>

                <div className="editor-shell">
                  <textarea
                    ref={textareaRef}
                    id="draft"
                    className="editor-input"
                    value={draft}
                    onChange={(event) => updateDraft(event.target.value)}
                    onKeyDown={handleEditorKeyDown}
                    placeholder={
                      'Paste your post here...\n\nLeave a blank line between paragraphs.\nMarkdown like **bold** and - lists works too.'
                    }
                    spellCheck="true"
                    aria-describedby="draft-help"
                  />
                </div>

                <div className="editor-toolbar">
                  <span id="draft-help" className="toolbar-count">
                    {numberFormat.format(result.stats.inputCharacters)}{' '}
                    {result.stats.inputCharacters === 1 ? 'character' : 'characters'} in
                  </span>
                  <div className="toolbar-actions">
                    <button type="button" className="text-btn" onClick={loadExample}>
                      <WandSparkles size={15} aria-hidden="true" />
                      Try an example
                    </button>
                    <button type="button" className="text-btn" onClick={clearDraft} disabled={!draft}>
                      <Eraser size={15} aria-hidden="true" />
                      Clear
                    </button>
                  </div>
                </div>

                <div className="options-block">
                  <span className="options-label">Formatting</span>
                  <div className="toggles" role="group" aria-label="Formatting options">
                    {OPTION_ITEMS.map((item) => {
                      const isOn = options[item.key];

                      return (
                        <button
                          key={item.key}
                          type="button"
                          role="switch"
                          aria-checked={isOn}
                          aria-label={item.label}
                          title={item.hint}
                          className={`toggle ${isOn ? 'is-on' : ''}`}
                          onClick={() => toggleOption(item.key)}
                        >
                          <span className="toggle-track" aria-hidden="true">
                            <span className="toggle-thumb" />
                          </span>
                          <span className="toggle-label">{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                  <p className="options-note">
                    Protected gaps use invisible non-breaking spaces — the trick that keeps them on
                    LinkedIn mobile.
                  </p>
                </div>
              </div>

              <div className="preview-panel">
                <div className="panel-head">
                  <div className="panel-title-group">
                    <span className="step-pill step-pill-alt">02</span>
                    <div>
                      <h3>LinkedIn-ready</h3>
                      <p>Preview it, then copy.</p>
                    </div>
                  </div>

                  <div className="view-tabs" role="tablist" aria-label="Output view">
                    <button
                      type="button"
                      role="tab"
                      id="tab-preview"
                      aria-selected={view === 'preview'}
                      aria-controls="output-panel"
                      className={`view-tab ${view === 'preview' ? 'is-active' : ''}`}
                      onClick={() => setView('preview')}
                    >
                      <Eye size={14} aria-hidden="true" />
                      Preview
                    </button>
                    <button
                      type="button"
                      role="tab"
                      id="tab-raw"
                      aria-selected={view === 'raw'}
                      aria-controls="output-panel"
                      className={`view-tab ${view === 'raw' ? 'is-active' : ''}`}
                      onClick={() => setView('raw')}
                    >
                      <Code size={14} aria-hidden="true" />
                      Text
                    </button>
                  </div>
                </div>

                <div
                  id="output-panel"
                  className="preview-stage"
                  role="tabpanel"
                  aria-labelledby={view === 'preview' ? 'tab-preview' : 'tab-raw'}
                >
                  {isEmpty ? (
                    <div className="empty-state">
                      <div className="empty-art" aria-hidden="true">
                        <span className="empty-avatar" />
                        <div className="empty-lines">
                          <span />
                          <span />
                          <span className="is-short" />
                          <span className="is-gap" />
                          <span />
                          <span className="is-short" />
                        </div>
                      </div>
                      <h4>Your post will appear here</h4>
                      <p>Paste a draft on the left, or load the example to see the spacing magic.</p>
                      <button type="button" className="btn btn-soft" onClick={loadExample}>
                        Try an example
                        <ArrowRight size={16} aria-hidden="true" />
                      </button>
                    </div>
                  ) : view === 'preview' ? (
                    <article className="linkedin-card" aria-label="LinkedIn post preview">
                      <div className="linkedin-head">
                        <div className="linkedin-avatar" aria-hidden="true">
                          You
                        </div>
                        <div className="linkedin-author">
                          <strong>Your Name</strong>
                          <span>Your headline · Just now</span>
                        </div>
                        <span className="linkedin-mark" aria-hidden="true">
                          <LinkedInIcon size={18} />
                        </span>
                      </div>
                      <div className="linkedin-text">{result.text}</div>
                      <div className="linkedin-foot" aria-hidden="true">
                        <span>Like</span>
                        <span>Comment</span>
                        <span>Repost</span>
                        <span>Send</span>
                      </div>
                    </article>
                  ) : (
                    <div className="raw-wrap">
                      <div className="raw-note">
                        <Info size={14} aria-hidden="true" />
                        This is the exact text that gets copied. The blank lines below hold invisible
                        non-breaking spaces.
                      </div>
                      <pre className="raw-output" tabIndex={0}>
                        {result.text}
                      </pre>
                    </div>
                  )}
                </div>

                <div className="preview-footer">
                  <div className="meter-head">
                    <span className={overBy > 0 ? 'is-over' : ''}>
                      {numberFormat.format(result.stats.outputCharacters)}{' '}
                      <span className="meter-limit">/ {numberFormat.format(LINKEDIN_CHAR_LIMIT)} characters</span>
                    </span>
                    <span>
                      {numberFormat.format(result.stats.words)} {result.stats.words === 1 ? 'word' : 'words'}
                    </span>
                  </div>
                  <div
                    className={`meter-track ${overBy > 0 ? 'is-over' : ''}`}
                    role="progressbar"
                    aria-label="LinkedIn character limit"
                    aria-valuemin={0}
                    aria-valuemax={LINKEDIN_CHAR_LIMIT}
                    aria-valuenow={Math.min(result.stats.outputCharacters, LINKEDIN_CHAR_LIMIT)}
                  >
                    <span style={{ width: `${meterPercent}%` }} />
                  </div>
                  <div className="preview-footer-row">
                    {result.stats.protectedBlankLines > 0 ? (
                      <span className="locked-note">
                        <ShieldCheck size={15} aria-hidden="true" />
                        {result.stats.protectedBlankLines}{' '}
                        {result.stats.protectedBlankLines === 1 ? 'blank line' : 'blank lines'} locked
                      </span>
                    ) : (
                      <span className="locked-note is-muted">
                        <Info size={15} aria-hidden="true" />
                        {isEmpty ? 'Waiting for a draft' : 'No blank lines to lock'}
                      </span>
                    )}

                    {overBy > 0 ? (
                      <span className="limit-warning">
                        <AlertTriangle size={15} aria-hidden="true" />
                        {numberFormat.format(overBy)} over limit
                      </span>
                    ) : (
                      <span className="limit-ok">
                        <CircleCheck size={15} aria-hidden="true" />
                        Fits LinkedIn’s limit
                      </span>
                    )}
                  </div>
                </div>

                <div className="copy-bar">
                  <div className="copy-message" aria-live="polite">
                    {copyError ? (
                      <>
                        <strong>Clipboard was blocked.</strong>
                        <span>Switch to “Text”, select all, and copy manually.</span>
                      </>
                    ) : copied ? (
                      <>
                        <strong>Copied to clipboard.</strong>
                        <span>Now paste it into LinkedIn and publish.</span>
                      </>
                    ) : (
                      <>
                        <strong>Ready when you are.</strong>
                        <span>Copy, paste into LinkedIn, and publish.</span>
                      </>
                    )}
                  </div>
                  <button
                    type="button"
                    className={`btn btn-copy ${copied ? 'is-copied' : ''}`}
                    onClick={() => void handleCopy()}
                    disabled={isEmpty}
                    title="Copy the formatted post (Ctrl/⌘ + Enter)"
                  >
                    {copied ? <Check size={18} aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />}
                    <span>{copied ? 'Copied!' : 'Copy for LinkedIn'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="studio-footnote">
            <span className="footnote-icon" aria-hidden="true">
              <Info size={16} />
            </span>
            <p>
              <strong>Why the invisible spaces?</strong> LinkedIn’s editor drops empty lines on paste. A
              line holding only a non-breaking space counts as real content, so your paragraph breaks
              survive on desktop and mobile. You won’t see them, and you don’t need to edit them.
            </p>
          </div>
        </section>

        <section className="how-section" id="how" aria-labelledby="how-title">
          <div className="container">
            <div className="section-head">
              <span className="eyebrow eyebrow-soft">How it works</span>
              <h2 id="how-title">
                From messy paste to <em>ready to publish.</em>
              </h2>
              <p>No settings to learn. Paste, copy, post.</p>
            </div>

            <div className="steps-grid">
              <article className="step-card">
                <span className="step-index" aria-hidden="true">
                  01
                </span>
                <span className="step-icon step-icon-blue" aria-hidden="true">
                  <Clipboard size={24} />
                </span>
                <h3>Paste your draft</h3>
                <p>
                  Bring plain text or Markdown from Docs, Notion, ChatGPT, or your notes app. No cleanup
                  needed.
                </p>
              </article>

              <article className="step-card step-card-featured">
                <span className="step-index" aria-hidden="true">
                  02
                </span>
                <span className="step-icon step-icon-lime" aria-hidden="true">
                  <ShieldCheck size={24} />
                </span>
                <h3>We lock the spacing</h3>
                <p>
                  Every blank line gets an invisible non-breaking space — a real character LinkedIn keeps
                  instead of collapsing.
                </p>
              </article>

              <article className="step-card">
                <span className="step-index" aria-hidden="true">
                  03
                </span>
                <span className="step-icon step-icon-coral" aria-hidden="true">
                  <Copy size={24} />
                </span>
                <h3>Copy once and post</h3>
                <p>
                  One click copies the exact output. Paste it into LinkedIn, add your hook, and hit
                  publish.
                </p>
              </article>
            </div>
          </div>
        </section>

        <section className="faq-section" aria-labelledby="faq-title">
          <div className="container faq-layout">
            <div className="faq-intro">
              <span className="eyebrow eyebrow-soft">Good to know</span>
              <h2 id="faq-title">
                Questions, <em>answered.</em>
              </h2>
              <p>
                A tiny tool with one job: make your writing look the way you intended when you hit
                publish.
              </p>
            </div>

            <div className="faq-list">
              {FAQ_ITEMS.map((item) => (
                <details className="faq-item" key={item.question}>
                  <summary>
                    <span>{item.question}</span>
                    <span className="faq-plus" aria-hidden="true">
                      +
                    </span>
                  </summary>
                  <p>{item.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <div className="footer-brand">
            <a className="brand" href="#top" aria-label="SpacePost home">
              <LogoMark size={32} />
              <span className="brand-word">
                Space<span>Post</span>
              </span>
            </a>
            <p>Make your next post easier to read.</p>
          </div>
          <div className="footer-meta">
            <a href={GITHUB_URL} target="_blank" rel="noreferrer">
              <GitHubIcon size={16} />
              View source
            </a>
            <span className="footer-dot" aria-hidden="true">
              ·
            </span>
            <span>No cookies. No uploads. No tracking.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
