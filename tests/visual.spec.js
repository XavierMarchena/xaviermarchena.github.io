const { test, expect } = require('@playwright/test');
const { PAGES, openPage } = require('./helpers');

// Visual regression: pixel comparison against committed baselines, one per
// page and viewport project. Videos are masked because their frames change.

for (const pageInfo of PAGES) {
  test(`${pageInfo.name} full page`, async ({ page }) => {
    await openPage(page, pageInfo.path);
    await expect(page).toHaveScreenshot(`${pageInfo.name}.png`, {
      fullPage: true,
      mask: [page.locator('video')],
    });
  });
}

const HOME_SECTIONS = [
  { name: 'masthead', selector: '.masthead' },
  { name: 'about', selector: '#about' },
  { name: 'work', selector: '#work' },
  { name: 'experience', selector: '#experience' },
  { name: 'resume-band', selector: '#resume' },
  { name: 'education', selector: '#education' },
  { name: 'certifications', selector: '#certifications' },
  { name: 'footer', selector: '.site-footer' },
];

for (const section of HOME_SECTIONS) {
  test(`home section: ${section.name}`, async ({ page }) => {
    await openPage(page, '/index.html');
    // The fixed nav would otherwise be stitched into element captures.
    await page.addStyleTag({ content: '.site-nav { position: absolute !important; }' });
    const target = page.locator(section.selector);
    await target.scrollIntoViewIfNeeded();
    await expect(target).toHaveScreenshot(`home-${section.name}.png`, {
      mask: [page.locator('video')],
    });
  });
}

test('mobile menu open', async ({ page }) => {
  await openPage(page, '/index.html');
  test.skip(page.viewportSize().width > 960, 'menu drawer is only used below 960px');
  await page.locator('.site-nav__toggle').click();
  await expect(page.locator('#primary-menu')).toBeVisible();
  await expect(page).toHaveScreenshot('mobile-menu-open.png');
});
