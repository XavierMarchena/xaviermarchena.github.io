const PAGES = [
  { name: 'home', path: '/index.html' },
  { name: 'blog', path: '/blog.html' },
  { name: 'article', path: '/post-cr-academic.html' },
];

async function openPage(page, path) {
  await page.goto(path, { waitUntil: 'load' });
  await settle(page);
}

// Fonts and lazy images must be fully loaded before measuring or screenshotting.
async function settle(page) {
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < height; y += 400) {
    await page.evaluate((top) => window.scrollTo(0, top), y);
    await page.waitForTimeout(40);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      Array.from(document.images).map((img) =>
        img.complete
          ? null
          : new Promise((resolve) => {
              img.addEventListener('load', resolve, { once: true });
              img.addEventListener('error', resolve, { once: true });
            })
      )
    );
  });
  await page.evaluate(() => document.querySelectorAll('video').forEach((v) => v.pause()));
}

module.exports = { PAGES, openPage, settle };
