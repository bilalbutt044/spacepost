# SpacePost

**A paste-to-LinkedIn formatter that keeps your spacing.**

**Live app:** [spacepost.vercel.app](https://spacepost.vercel.app)

LinkedIn's editor — especially on mobile — collapses blank lines when you paste a post. SpacePost fixes that by putting an invisible non-breaking space (`U+00A0`) on every blank line, so LinkedIn treats the gap as real content. It also cleans up Markdown into text that looks good in a LinkedIn post.

![SpacePost preview](public/og-image.png)

## What it does

- **Protects blank lines** — paragraph breaks survive paste on desktop and mobile.
- **Converts Markdown** — `**bold**` and `*italic*` become Unicode bold/italic, headings become bold lines, `- lists` become `•` lists, and links become `label (url)`.
- **Keeps code intact** — fenced code blocks and inline code keep their contents and lose only the backticks.
- **LinkedIn-style preview** — see the post as it will look, or switch to the exact copy-ready text.
- **Character counter** — tracks the 3,000-character limit, words, and how many blank lines were locked.
- **Optional formatting** — turn off spacing protection, Markdown conversion, or blank-line tidying at any time.
- **One-click copy** — copies the exact output, including the invisible spacing characters.
- **Private by design** — everything runs in the browser. No backend, account, cookies, or analytics.

## Why non-breaking spaces?

A blank line in a LinkedIn post is fragile: the editor can trim it during paste or render it away on mobile.

A line containing only a non-breaking space (`\u00A0`) is **not empty** — it's a real character. LinkedIn keeps it, and it looks like a normal blank line to readers. SpacePost swaps every blank line for one of those lines before copying.

You can see the exact output under the **Text** tab.

## Tech stack

- [React 19](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
- [Vite 8](https://vite.dev/)
- [Vitest](https://vitest.dev/) for formatter tests
- Self-hosted [DM Sans](https://fonts.google.com/specimen/DM+Sans) and [Instrument Serif](https://fonts.google.com/specimen/Instrument+Serif) via Fontsource
- No UI framework, no backend, no database

## Run locally

```bash
npm install
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173`).

```bash
npm test        # 28 formatter tests
npm run build   # type-check + production build
npm run preview # preview the production build
```

## Deploy

The repo is ready for both Vercel and Netlify.

### Vercel

1. Import the GitHub repo at [vercel.com/new](https://vercel.com/new).
2. Keep the detected settings (`vite`, build command `npm run build`, output `dist`).
3. Deploy.

Or from the CLI:

```bash
npx vercel --prod
```

### Netlify

1. Import the GitHub repo at [app.netlify.com/start](https://app.netlify.com/start).
2. `netlify.toml` already sets the build command and publish directory.
3. Deploy.

Or from the CLI:

```bash
npx netlify-cli deploy --prod --build
```

## Project structure

```text
src/
  App.tsx                    UI, preview, copy behavior
  index.css                  Design system and responsive styles
  components/BrandIcons.tsx  Logo and brand icons
  lib/formatLinkedIn.ts      Formatting engine
  lib/formatLinkedIn.test.ts Formatter test suite
  lib/example.ts             Example draft
public/
  favicon.svg
  og-image.png
  robots.txt
  sitemap.xml
  site.webmanifest
scripts/
  og-template.html           Source used to render the social preview image
```

## Formatting notes

- Normal paragraphs are separated by one blank line.
- Consecutive blank lines are collapsed by default; switch off **Tidy gaps** to keep them.
- Existing bullets (`•`, `→`) and hashtags pass through untouched.
- URLs with underscores (for example `https://example.com/a_b`) are protected during Markdown conversion.
- `use_named_export` and similar snake_case identifiers are left alone.
- Unicode bold/italic look like styling on most modern devices, but they are not searchable like plain text and some screen readers read them differently. Turn off **Convert Markdown** if that matters for your post.
- Images in Markdown become `Image: alt text (url)` because LinkedIn doesn't render Markdown images from pasted text.
- If the async Clipboard API is blocked in an embedded browser, SpacePost falls back to a selection-based copy.

## License

MIT
