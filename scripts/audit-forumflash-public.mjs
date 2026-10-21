/* Read-only public UI inventory. Never logs in, reverse-engineers APIs, or imports exercises.
 * NODE_PATH=/tmp/kg-ielts-browser/node_modules node scripts/audit-forumflash-public.mjs
 */
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const origin = 'https://www.forumflashstudy.com';
const output = 'docs/research/forumflash-public.json';
const robotsResponse = await fetch(`${origin}/robots.txt`, { signal: AbortSignal.timeout(20000) });
if (!robotsResponse.ok) throw new Error(`Cannot verify robots policy: ${robotsResponse.status}`);
const robots = await robotsResponse.text();
// Conservative: stop for any nonempty Disallow rather than trying to bypass it.
if (/^\s*Disallow:\s*\S+/im.test(robots)) throw new Error('Disallow rule present; manual review required before collection.');
const browser = await chromium.launch({ headless: true, executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
try {
  const page = await browser.newPage();
  const response = await page.goto(origin, { waitUntil: 'networkidle' });
  if (!response?.ok()) throw new Error(`Homepage unavailable: ${response?.status()}`);
  const views = [];
  async function inventory(name) {
    views.push({ name, url: page.url(), ...await page.evaluate(() => ({
      title: document.title,
      headings: [...document.querySelectorAll('h1,h2,h3')].map(e => e.textContent.trim()),
      controls: [...document.querySelectorAll('button')].map(e => e.textContent.trim()).filter(Boolean),
      publicLinks: [...document.querySelectorAll('a[href]')].map(e => ({ title: e.textContent.trim(), href: e.href })),
      accessNotice: document.body.innerText.split('\n').filter(line => /khách|học thử|đăng nhập|5.000|101|250|chủ đề/i.test(line)).slice(0, 20)
    })) });
  }
  await inventory('home');
  const roadmap = page.getByRole('button', { name: 'Lộ trình', exact: true });
  if (await roadmap.count() === 1) { await roadmap.click(); await page.waitForTimeout(1000); await inventory('public-roadmap'); }
  const vocabulary = page.getByRole('button', { name: 'Từ vựng', exact: true });
  if (await vocabulary.count() === 1) { await vocabulary.click(); await page.waitForTimeout(1000); await inventory('public-vocabulary-roadmap'); }
  const publicVocabularyTopics = (views.find(v => v.name === 'public-vocabulary-roadmap')?.controls ?? []).flatMap(label => {
    const match = label.match(/^(\d{2})(.+?)\d+\/\d+ bài đã hoàn thành/);
    return match ? [{ number: Number(match[1]), title: match[2].trim(), sourceUrl: origin, access: 'Public topic title; full cards require login' }] : [];
  });
  const report = { collectedAt: new Date().toISOString(), source: origin, publicVocabularyTopics, robots: robots.trim(), scope: 'Anonymous rendered public UI only. No lesson bank, audio, login-only data or hidden API extraction.', redistributionLicense: 'Not established; do not republish source lessons.', advertisedCounts: { grammarLessons: 101, vocabularyTopics: 25, vocabularyLessons: 250, vocabularyEntries: 5000 }, countsStatus: 'Homepage claims, not independently verified catalog totals', views };
  fs.mkdirSync('docs/research', { recursive: true });
  fs.writeFileSync(output, JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({ output, views: views.map(v => ({ name: v.name, headings: v.headings, accessNotice: v.accessNotice })) }, null, 2));
} finally { await browser.close(); }
