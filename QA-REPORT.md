# Portfolio UI QA Report

**Scope:** `index.html`, `blog.html`, `post-cr-academic.html` (the live site, styled by `assets/css/modern.css`)
**Tools:** Playwright 1.65 (Chromium), visual regression with committed baselines
**Viewports:** desktop 1440×900, tablet 768×1024, mobile 390×844

Run the suite with `npm test`. Refresh baselines after an intentional design change with `npm run test:update`, then review the diff before committing.

## What was broken (fixed)

| Area | Defect | Fix |
|------|--------|-----|
| Layout | `.container`, `.reveal`, `.visually-hidden`, `.skip-link`, `.masthead__line`, `.spec`, `.about__grid`, `.record`, `.cert`, `.entry__team`, `.role`, `.sep`, footer classes and `.btn--on-ink` were used in the HTML but never defined | Defined in `modern.css` |
| Icons | SVG arrows rendered at full page size | Icon sizing applied to links and captions |
| Navigation | `--accent-rgb` undefined, so tag and badge backgrounds were transparent | Token defined |
| Navigation | Mobile drawer used `.active`, but the JS sets `.is-open`, so the menu never opened | CSS now follows the JS state |
| Navigation | `backdrop-filter` on the nav made the fixed drawer position relative to the 64px bar | Backdrop filter removed in the drawer breakpoint |
| Navigation | Hamburger "Menu" label was rendered as a bar | Hidden label, bars styled directly |
| Masthead | Top bar sat under the fixed nav (`margin-top: -8rem`) | Padding clears the nav height |
| Masthead | Meta and action columns overflowed on phones (`span 6` in a 1-column grid) | Full-width spans below 800px |
| Projects | Video frames rendered at about 506px tall on phones instead of 16:9 | Min-height reset below 800px |
| Subpages | Section label touched the nav on phones | `section--top` offset |
| Blog | Card styling lived in inline `style` attributes | Moved to classes |
| Article | Inline `<style>` block overrode the shared typography | Removed |
| Meta | `theme-color` was the old light cream | Set to the dark paper `#121212` |

## Automated checks

**Structural (`tests/layout.spec.js`)**, run on every page at every viewport:
- No horizontal overflow; no element extends past the viewport or the container gutters
- Major sections stack without overlapping
- Masthead bar and subpage headings clear the fixed nav
- SVG icons are icon-sized; text is at least 11px
- All images load; buttons are at least 40px tall
- The portrait appears exactly once, in the hero, with alt text and a decoded image
- Navigation: drawer opens, closes with Escape, closes on link choice, anchors land below the nav
- Scroll reveal runs when content enters the viewport, and first-screen blocks become visible on every page without scrolling
- Media: preview videos play while in view and pause offscreen; the blog promo ships a poster frame
- Article subpage (`post-cr-academic.html`): body text is justified, section headings are left-aligned, the page title stays centred, blocks sit on the centre line, and code blocks stay left-aligned

**Visual (`tests/visual.spec.js`)**: full-page baselines for all three pages at three widths, component baselines for each homepage section, and the open mobile menu. Videos are masked because their frames change.

## Result

Latest run: **160 passed, 0 failed**. The 8 skipped tests are navigation checks that only apply at one viewport width.

## Design notes

- The portrait (`assets/images/xavier_marchena_portrait.jpeg`) appears once, in the masthead hero: a full-colour, circular crop with a hairline ring and no caption. It stacks below the name below 800px and shrinks below 560px.
- The article subpage is a centred reading column: the header meta row, heading, media, back link and footer sit on the centre line, the body text is justified with automatic hyphenation, section headings align to the left edge of the column (only the page title stays centred), lists use inside bullets, and code blocks stay left-aligned. It is scoped to `body.page-post`, so the home page and the blog index keep their left-aligned editorial layout.

## Known limitations

- Fonts are self-hosted in `assets/fonts/` (Space Grotesk and IBM Plex Mono, SIL OFL via Fontsource), so runs no longer depend on the network. The older template pages still load assets from CDNs, but they are out of scope.
- Baselines are rendered on Windows with Chromium. Other operating systems need their own baselines.
- The older template pages (`about.html`, `single.html`, `sidebar-left.html`, `sidebar-right.html`) use a separate stylesheet and external CDN assets. They are not linked from the live site and are out of scope.
- The root `playwright-test.js` is superseded by `tests/` and is no longer run.
- Hover effects do not apply on touch devices. This is expected.
