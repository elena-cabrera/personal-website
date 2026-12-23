/**
 * Render the share cards (og:image): one for the site, one per blog post and
 * one per project page.
 *
 * Usage: npm run generate:og
 * Set CHROMIUM_PATH to use a browser other than Playwright's own.
 */
import { mkdir, readdir, readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import sharp from 'sharp';

const root = new URL('../', import.meta.url);
const out = new URL('public/og/', root);
const pages = ['blog', 'projects'].map((name) => new URL(`src/content/${name}/`, root));

function field(markdown, name) {
  const value = markdown.match(new RegExp(`^${name}: *(.+)$`, 'm'))?.[1].trim();
  return value?.replace(/^(["'])(.*)\1$/, '$2');
}

const cards = [{ file: 'og-image.jpg' }];
for (const folder of pages) {
  for (const name of await readdir(folder)) {
    if (!name.endsWith('.md')) continue;
    const markdown = await readFile(new URL(name, folder), 'utf8');
    const slug = name.slice(0, -3);
    cards.push({
      file: `${slug}.jpg`,
      slug,
      title: field(markdown, 'shortTitle') ?? field(markdown, 'title'),
      note: field(markdown, 'note') ?? '',
    });
  }
}

await mkdir(out, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.goto(new URL('scripts/og/og-card.html', root).href);
  for (const card of cards) {
    await page.evaluate(async (data) => {
      window.show(data);
      await Promise.all(['400', '500', 'italic 400'].map((style) => document.fonts.load(`${style} 40px Geist`)));
      await Promise.all([...document.images].map((image) => image.decode()));
    }, card);
    await sharp(await page.screenshot())
      .jpeg({ quality: 92, chromaSubsampling: '4:4:4', mozjpeg: true })
      .toFile(new URL(card.file, out).pathname);
    console.log(`public/og/${card.file}`);
  }
} finally {
  await browser.close();
}
