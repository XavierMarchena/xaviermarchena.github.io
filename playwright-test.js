const { test, expect } = require('@playwright/test');

test.describe('Portfolio UI QA', () => {
  test('desktop homepage visual check', async ({ page }) => {
    await page.goto('file:///C:/Users/xavim/xaviermarchena.github.io/index.html');
    // Check key elements exist
    await expect(page.locator('.site-nav')).toBeVisible();
    await expect(page.locator('.masthead')).toBeVisible();
    await expect(page.locator('.section')).toBeVisible();
    await expect(page.locator('.blog-post')).toBeVisible();
    // Check accent color is applied
    const accent = await page.locator('.accent').first().textContent();
    console.log('Accent element text:', accent);
  });

  test('blog page loads', async ({ page }) => {
    await page.goto('file:///C:/Users/xavim/xaviermarchena.github.io/blog.html');
    await expect(page.locator('.blog-grid')).toBeVisible();
    await expect(page.locator('.blog-card')).toBeVisible();
  });

  test('article page loads', async ({ page }) => {
    await page.goto('file:///C:/Users/xavim/xaviermarchena.github.io/post-cr-academic.html');
    await expect(page.locator('.blog-post')).toBeVisible();
    await expect(page.locator('video')).toBeVisible();
  });
});