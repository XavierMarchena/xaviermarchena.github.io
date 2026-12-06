const { test, expect } = require('@playwright/test');
const { PAGES, openPage } = require('./helpers');

// Structural checks: sizing, spacing, stacking and overflow. They run on every
// page and every viewport project (desktop, tablet, mobile).

for (const pageInfo of PAGES) {
  test.describe(`${pageInfo.name} layout`, () => {
    test.beforeEach(async ({ page }) => {
      await openPage(page, pageInfo.path);
    });

    test('has no horizontal overflow', async ({ page }) => {
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth
      );
      expect(overflow, 'page is wider than the viewport').toBeLessThanOrEqual(0);
    });

    test('no element extends past the viewport edge', async ({ page }) => {
      const offenders = await page.evaluate(() => {
        const limit = document.documentElement.clientWidth + 1;
        return Array.from(document.body.querySelectorAll('*'))
          .filter((el) => {
            const r = el.getBoundingClientRect();
            return r.width > 0 && r.height > 0 && r.right > limit;
          })
          .map((el) => `${el.tagName.toLowerCase()}.${el.className}`.slice(0, 120));
      });
      expect(offenders).toEqual([]);
    });

    test('content stays inside the container gutters', async ({ page }) => {
      const offenders = await page.evaluate(() => {
        const out = [];
        document.querySelectorAll('.container').forEach((container) => {
          const cs = getComputedStyle(container);
          const contentRight =
            container.getBoundingClientRect().right - parseFloat(cs.paddingRight);
          container.querySelectorAll('*').forEach((el) => {
            if (el.closest('.site-nav__links')) return;
            const r = el.getBoundingClientRect();
            if (r.width > 0 && r.right > contentRight + 1) {
              out.push(`${el.tagName.toLowerCase()}.${el.className}`.slice(0, 120));
            }
          });
        });
        return out;
      });
      expect(offenders).toEqual([]);
    });

    test('major sections stack without overlapping', async ({ page }) => {
      const boxes = await page.evaluate(() =>
        Array.from(document.querySelectorAll('header.masthead, main > section, footer.site-footer')).map(
          (el) => {
            const r = el.getBoundingClientRect();
            return { id: el.id || el.className, top: r.top + window.scrollY, bottom: r.bottom + window.scrollY, height: r.height };
          }
        )
      );
      expect(boxes.length).toBeGreaterThan(0);
      for (let i = 0; i < boxes.length; i++) {
        expect(boxes[i].height, `${boxes[i].id} has height`).toBeGreaterThan(40);
        if (i > 0) {
          expect(boxes[i].top, `${boxes[i].id} starts after ${boxes[i - 1].id}`).toBeGreaterThanOrEqual(boxes[i - 1].bottom - 1);
        }
      }
    });

    test('masthead bar is not hidden under the fixed nav', async ({ page }) => {
      const result = await page.evaluate(() => {
        const nav = document.querySelector('.site-nav').getBoundingClientRect();
        const bar = document.querySelector('.masthead__bar');
        if (!bar) return { ok: true };
        return { ok: bar.getBoundingClientRect().top >= nav.bottom };
      });
      expect(result.ok).toBe(true);
    });

    test('subpage heading clears the fixed nav bar', async ({ page }) => {
      const result = await page.evaluate(() => {
        if (document.querySelector('.masthead')) return { skip: true };
        const nav = document.querySelector('.site-nav').getBoundingClientRect();
        const head = document.querySelector('main .section-head__index');
        return { skip: false, gap: head.getBoundingClientRect().top - nav.bottom };
      });
      test.skip(result.skip, 'home page starts with the masthead');
      expect(result.gap).toBeGreaterThanOrEqual(24);
    });

    test('SVG icons are icon-sized', async ({ page }) => {
      const offenders = await page.evaluate(() =>
        Array.from(document.querySelectorAll('svg'))
          .map((svg) => ({ r: svg.getBoundingClientRect(), html: svg.outerHTML.slice(0, 80) }))
          .filter((s) => s.r.width > 24 || s.r.height > 24)
          .map((s) => `${Math.round(s.r.width)}x${Math.round(s.r.height)} ${s.html}`)
      );
      expect(offenders).toEqual([]);
    });

    test('text is at least 11px', async ({ page }) => {
      const offenders = await page.evaluate(() => {
        const out = [];
        document.querySelectorAll('body *').forEach((el) => {
          const hasText = Array.from(el.childNodes).some(
            (n) => n.nodeType === Node.TEXT_NODE && n.textContent.trim().length > 0
          );
          if (!hasText) return;
          const r = el.getBoundingClientRect();
          if (r.width === 0 || r.height === 0) return;
          const size = parseFloat(getComputedStyle(el).fontSize);
          if (size < 11) out.push(`${size}px ${el.tagName.toLowerCase()}.${el.className}`);
        });
        return out;
      });
      expect(offenders).toEqual([]);
    });

    test('all images have loaded', async ({ page }) => {
      const broken = await page.evaluate(() =>
        Array.from(document.images)
          .filter((img) => !(img.complete && img.naturalWidth > 0))
          .map((img) => img.getAttribute('src'))
      );
      expect(broken).toEqual([]);
    });

    test('buttons and links are comfortable to tap', async ({ page }) => {
      const small = await page.evaluate(() =>
        Array.from(document.querySelectorAll('.btn, .site-nav__toggle'))
          .filter((el) => el.getBoundingClientRect().height > 0)
          .map((el) => ({ r: el.getBoundingClientRect(), label: el.textContent.trim().slice(0, 30) }))
          .filter((b) => b.r.height < 40)
          .map((b) => `${b.label} (${Math.round(b.r.height)}px)`)
      );
      expect(small).toEqual([]);
    });
  });
}

// The article subpage is a centred reading column: text must be centre-aligned
// and every block must sit on the container's centre line.
test.describe('article centering', () => {
  test.beforeEach(async ({ page }) => {
    await openPage(page, '/post-cr-academic.html');
  });

  test('article body text is justified and headings stay centred', async ({ page }) => {
    const offenders = await page.evaluate(() => {
      const check = (selectors, expected) =>
        selectors.filter((sel) => {
          const el = document.querySelector(sel);
          return !el || getComputedStyle(el).textAlign !== expected;
        });
      return [
        ...check(['.blog-post p', '.blog-post li', '.blog-post blockquote'], 'justify'),
        ...check(
          [
            '.section-head__index',
            '.section-head h1',
            '.blog-post h2',
            '.blog-post__back',
            '.footer-flourish',
          ],
          'center'
        ),
      ];
    });
    expect(offenders).toEqual([]);
  });

  test('article blocks sit on the centre line', async ({ page }) => {
    const offenders = await page.evaluate(() => {
      const selectors = [
        '.section-head h1',
        '.blog-post',
        '.blog-post__media video',
        '.blog-post blockquote',
        '.blog-post pre',
        '.blog-post__back .btn',
        '.footer-flourish',
        '.site-footer__bottom p',
      ];
      const out = [];
      for (const sel of selectors) {
        const el = document.querySelector(sel);
        if (!el) {
          out.push(`${sel} missing`);
          continue;
        }
        const r = el.getBoundingClientRect();
        const p = el.parentElement.getBoundingClientRect();
        const delta = Math.abs((r.left + r.right) / 2 - (p.left + p.right) / 2);
        if (delta > 2) out.push(`${sel} off centre by ${Math.round(delta)}px`);
      }
      return out;
    });
    expect(offenders).toEqual([]);
  });

  test('code blocks stay left-aligned', async ({ page }) => {
    const alignments = await page.evaluate(() =>
      Array.from(document.querySelectorAll('.blog-post pre')).map(
        (el) => getComputedStyle(el).textAlign
      )
    );
    expect(alignments.length).toBeGreaterThan(0);
    expect(alignments).toEqual(alignments.map(() => 'left'));
  });
});

test.describe('portrait', () => {
  test('appears once, in the hero, with alt text and a decoded image', async ({ page }) => {
    await openPage(page, '/index.html');

    const imgs = page.locator('img[src="assets/images/xavier_marchena_portrait.jpeg"]');
    await expect(imgs).toHaveCount(1);
    const img = imgs.first();
    await expect(img).toHaveAttribute('alt', 'Portrait of Xavier Marchena');
    expect(await img.evaluate((el) => !!el.closest('.masthead__hero'))).toBe(true);
    expect(
      await img.evaluate((el) => el.complete && el.naturalWidth > 0 && el.naturalHeight > 0)
    ).toBe(true);

    // Full colour (no grayscale filter) and a round crop, with no caption text.
    const style = await img.evaluate((el) => {
      const fig = el.closest('.masthead__portrait');
      return {
        filter: getComputedStyle(el).filter,
        radius: getComputedStyle(fig).borderRadius,
        square: Math.abs(fig.getBoundingClientRect().width - fig.getBoundingClientRect().height) < 2,
        caption: fig.textContent.trim(),
      };
    });
    expect(style.filter).toBe('none');
    expect(style.radius).toBe('50%');
    expect(style.square).toBe(true);
    expect(style.caption).toBe('');
  });
});

test.describe('navigation', () => {
  test('primary links are visible on wide screens and the toggle is hidden', async ({ page }) => {
    await openPage(page, '/index.html');
    const width = page.viewportSize().width;
    if (width > 960) {
      await expect(page.locator('.site-nav__links')).toBeVisible();
      await expect(page.locator('.site-nav__toggle')).toBeHidden();
    }
  });

  test('menu toggle opens and closes the mobile drawer', async ({ page }) => {
    await openPage(page, '/index.html');
    if (page.viewportSize().width > 960) test.skip(true, 'drawer only exists below 960px');

    const toggle = page.locator('.site-nav__toggle');
    const menu = page.locator('#primary-menu');
    await expect(toggle).toBeVisible();
    await expect(menu).toBeHidden();

    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(menu).toBeVisible();

    const box = await page.locator('#primary-menu a[href="#work"]').boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize().width);

    await page.keyboard.press('Escape');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(menu).toBeHidden();
  });

  test('choosing a link closes the drawer and scrolls past the fixed nav', async ({ page }) => {
    await openPage(page, '/index.html');
    if (page.viewportSize().width > 960) test.skip(true, 'drawer only exists below 960px');

    await page.locator('.site-nav__toggle').click();
    await page.locator('#primary-menu a[href="#work"]').click();
    await expect(page.locator('.site-nav__toggle')).toHaveAttribute('aria-expanded', 'false');
    await expect.poll(async () => page.evaluate(() => Math.round(document.getElementById('work').getBoundingClientRect().top))).toBeLessThanOrEqual(80);
  });

  test('anchor links land below the fixed nav bar', async ({ page }) => {
    await openPage(page, '/index.html');
    if (page.viewportSize().width <= 960) test.skip(true, 'desktop links only');

    await page.locator('.site-nav__links a[href="#experience"]').click();
    await expect.poll(async () =>
      page.evaluate(() => Math.round(document.getElementById('experience').getBoundingClientRect().top))
    ).toBeLessThanOrEqual(80);
    const active = await page.locator('.site-nav__links a.is-active').textContent();
    expect(active.trim()).toBe('Experience');
  });
});

test.describe('scroll reveal', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('reveal elements appear once scrolled into view', async ({ page }) => {
    await page.goto('/index.html');
    await expect(page.locator('.reveal').first()).toBeAttached();
    const total = await page.locator('.reveal').count();
    expect(total).toBeGreaterThan(0);

    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < height; y += 300) {
      await page.evaluate((top) => window.scrollTo(0, top), y);
      await page.waitForTimeout(60);
    }
    await expect(page.locator('.reveal:not(.is-visible)')).toHaveCount(0);
  });

  // A reveal block already inside the first screen must show without any
  // scrolling: a percentage threshold can never be met by an element much
  // taller than the viewport (the 4300px article stayed at opacity 0).
  for (const pageInfo of PAGES) {
    test(`first-screen reveals show on ${pageInfo.name} without scrolling`, async ({ page }) => {
      await page.goto(pageInfo.path, { waitUntil: 'load' });
      await expect
        .poll(
          () =>
            page.evaluate(() => {
              const firstScreen = Array.from(document.querySelectorAll('.reveal')).filter((el) => {
                const r = el.getBoundingClientRect();
                return r.top < window.innerHeight * 0.9 && r.bottom > 0;
              });
              return (
                firstScreen.length === 0 ||
                firstScreen.every((el) => el.classList.contains('is-visible'))
              );
            }),
          { timeout: 5000 }
        )
        .toBe(true);
    });
  }
});

// Regression: a preview video that never plays renders as a frozen frame or an
// empty box, and masking videos in the visual suite hides exactly this bug.
// These bypass openPage()/settle() — settle() pauses every video after loading,
// which would mask the very behaviour under test.
test.describe('media playback', () => {
  const playing = (locator) =>
    expect.poll(() => locator.evaluate((v) => !v.paused && v.currentTime > 0), { timeout: 10000 });
  const paused = (locator) =>
    expect.poll(() => locator.evaluate((v) => v.paused), { timeout: 10000 });

  test('blog promo video has a poster and plays while in view', async ({ page }) => {
    await page.goto('/blog.html', { waitUntil: 'load' });
    const video = page.locator('.blog-card__media video');
    await expect(video).toHaveAttribute('poster', /\.jpg$/);
    await playing(video).toBe(true);

    // It must also stop when it no longer intersects the viewport. The blog page
    // is too short for scrolling to fully hide the video at any viewport, so
    // take it out of the layout to produce a real intersection change.
    await page.addStyleTag({ content: '.blog-card__media { display: none; }' });
    await paused(video).toBe(true);
  });

  test('project preview videos play while in view', async ({ page }) => {
    await page.goto('/index.html', { waitUntil: 'load' });
    const video = page.locator('.plate__media video').first();
    await video.scrollIntoViewIfNeeded();
    await playing(video).toBe(true);
  });
});
