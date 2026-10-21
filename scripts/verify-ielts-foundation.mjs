/* Production frontend with intercepted API fixtures. No live backend or IELTS band validation.
 * NODE_PATH=/tmp/kg-ielts-browser/node_modules node scripts/verify-ielts-foundation.mjs
 */
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const AxeBuilder = require('@axe-core/playwright').default;
const base = 'http://127.0.0.1:3239';
const output = '.impeccable/review/ielts';
fs.mkdirSync(output, { recursive: true });
function readFixture(file) { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (cause) { throw new Error(`Invalid fixture: ${file}`, { cause }); } }
const bank = readFixture('content/english/ielts-foundation.json');
const catalog = readFixture('.fixtures/english/catalog.json');
const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '--hostname', '127.0.0.1', '--port', '3239'], { stdio: ['ignore', 'pipe', 'pipe'] });
let serverLog = '';
server.stdout.on('data', d => { serverLog += d; }); server.stderr.on('data', d => { serverLog += d; });
let browser;
const report = { evidence: 'Built frontend, intercepted auth/catalog/history APIs. Not production/backend, not physical mobile, not human pedagogical review.', checks: [], screenshots: [], accessibility: [], errors: [] };
try {
  let ready = false;
  for (let i = 0; i < 80; i++) { try { const r = await fetch(base); if (r.ok) { ready = true; break; } } catch { /* Wait for local server only. */ } await new Promise(r => setTimeout(r, 250)); }
  assert.ok(ready, serverLog);
  browser = await chromium.launch({ headless: true, executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
  const anonymous = await browser.newPage(); await anonymous.goto(`${base}/english?space=ielts`); assert.match(anonymous.url(), /login/); await anonymous.close();
  for (const [device, width, height, theme] of [['desktop', 1440, 1000, 'light'], ['mobile', 390, 844, 'light'], ['desktop', 1440, 1000, 'dark'], ['mobile', 390, 844, 'dark']]) {
    const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' });
    await context.addCookies([{ name: 'kg_session', value: '1', url: base }]);
    await context.addInitScript(t => { localStorage.setItem('kg.theme', t); localStorage.setItem('kg.locale', 'vi'); }, theme);
    const page = await context.newPage(); page.setDefaultTimeout(12000);
    page.on('pageerror', e => report.errors.push(e.message));
    const check = name => report.checks.push({ device, theme, name });
    const user = { id: '11111111-1111-4111-8111-000000009000', email: 'fixture@example.test', displayName: 'IELTS learner', role: 'USER' };
    const token = `eyJhbGciOiJIUzI1NiJ9.${Buffer.from(JSON.stringify({ sub: user.id, exp: Math.floor(Date.now()/1000) + 3600 })).toString('base64url')}.fixture`;
    await page.route('**/api/v1/**', async route => {
      const endpoint = new URL(route.request().url()).pathname.replace('/api/v1', '');
      const headers = { 'access-control-allow-origin': base, 'access-control-allow-credentials': 'true', 'access-control-allow-headers': 'Authorization,Content-Type', 'access-control-allow-methods': 'GET,POST,PUT,OPTIONS' };
      if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
      const data = endpoint === '/auth/refresh' ? { accessToken: token, expiresIn: 3600, user } : endpoint === '/users/me' ? user : endpoint === '/english/exercises' ? catalog : endpoint === '/english/attempts' ? { items: [], page: 1, size: 10, totalElements: 0 } : null;
      assert.ok(data, `Unexpected endpoint ${endpoint}`);
      await route.fulfill({ headers, json: data });
    });
    async function inspect(name, screenshot = false) {
      assert.ok(!await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), `${device}/${theme}/${name} overflow`);
      const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
      report.accessibility.push({ device, theme, name, violations: axe.violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.target) })) });
      if (screenshot) { const path = `${output}/${device}-${theme}-${name}.png`; await page.evaluate(() => window.scrollTo(0, 0)); await page.screenshot({ path, fullPage: true }); report.screenshots.push(path); }
    }
    await page.goto(`${base}/english?space=ielts`);
    await page.getByRole('heading', { name: 'Xây nền vững. Dùng tiếng Anh tự nhiên hơn.' }).waitFor();
    await inspect('catalog', true);
    const search = page.getByRole('searchbox', { name: 'Tìm chủ đề hoặc cụm từ' });
    await search.fill('moi truong'); assert.equal(await page.locator('#ielts-library article').count(), 1);
    await search.fill('xyz-no-such'); await page.getByRole('button', { name: 'Xóa bộ lọc' }).click(); assert.equal(await page.locator('#ielts-library article').count(), 12); check('Search, empty state, clear filters');
    await page.getByRole('combobox', { name: 'Nội dung', exact: true }).selectOption('grammar'); assert.equal(await page.locator('#ielts-library article').count(), 6);
    await page.getByRole('combobox', { name: 'Nội dung', exact: true }).selectOption('all');
    await page.getByRole('button', { name: 'Học Giáo dục & cách học', exact: true }).click();
    await page.getByRole('button', { name: 'Tự đoán rồi xem nghĩa', exact: true }).click(); await page.getByText('học qua thực hành', { exact: true }).waitFor();
    await inspect('learn', device === 'mobile' && theme === 'dark');
    await page.getByRole('button', { name: 'Bắt đầu kiểm tra', exact: true }).click();
    const fields = page.locator('fieldset'); assert.equal(await fields.count(), 8);
    for (let i = 0; i < 8; i++) await fields.nth(i).locator('input').nth(i === 0 ? 1 : i % 4).check();
    page.once('dialog', d => d.dismiss()); await page.getByRole('button', { name: 'Bài luyện 4 kỹ năng', exact: true }).click(); assert.equal(await page.locator('fieldset').count(), 8); check('Dirty tab navigation can be cancelled');
    await inspect('quiz', device === 'desktop' && theme === 'light');
    await page.getByRole('button', { name: 'Kiểm tra & xem giải thích', exact: true }).click(); await page.getByText('7/8 câu đúng.', { exact: false }).waitFor();
    await inspect('result', device === 'mobile' && theme === 'light');
    page.once('dialog', d => d.accept()); await page.getByRole('button', { name: 'Về lộ trình IELTS', exact: true }).click();
    await page.getByRole('button', { name: 'Ôn 1 câu sai', exact: true }).click(); assert.equal(await page.locator('fieldset').count(), 1);
    await page.locator('fieldset input').first().check(); await page.getByRole('button', { name: 'Kiểm tra & xem giải thích', exact: true }).click();
    await page.getByText('1/1 câu đúng.', { exact: false }).waitFor(); check('Review queue corrects a wrong answer without erasing result');
    page.once('dialog', d => d.accept()); await page.getByRole('button', { name: 'Về lộ trình IELTS', exact: true }).click(); await page.getByText('0 câu cần ôn lại', { exact: true }).waitFor();
    await page.getByRole('button', { name: 'Học Thói quen và thay đổi đang diễn ra', exact: true }).click(); await page.getByRole('button', { name: 'Bắt đầu kiểm tra', exact: true }).click();
    const grammar = bank.find(l => l.id === 'ielts-tense');
    for (let i = 0; i < grammar.questions.length; i++) await page.locator('fieldset').nth(i).locator('input').nth(grammar.questions[i].correct).check();
    await page.getByRole('button', { name: 'Kiểm tra & xem giải thích', exact: true }).click(); await page.getByText('4/4 câu đúng.', { exact: false }).waitFor(); check('Grammar explanation and marking');
    await page.getByRole('button', { name: 'Bài luyện 4 kỹ năng', exact: true }).click(); await page.getByRole('heading', { name: 'Dấu vết luyện tập' }).waitFor();
    await page.getByRole('button', { name: 'Nền tảng IELTS', exact: true }).click(); await page.getByText('2/12 bài đã kiểm tra trong lượt này', { exact: true }).waitFor(); check('VSTEP preserved and in-page progress survives tabs');
    await page.reload(); await page.getByText('0/12 bài đã kiểm tra trong lượt này', { exact: true }).waitFor(); check('Reload resets temporary progress as documented');
    await page.getByRole('button', { name: 'English', exact: true }).click();
    await page.getByRole('heading', { name: 'Build your foundation. Make English feel more natural.', exact: true }).waitFor();
    await page.getByRole('button', { name: 'Study Education & learning', exact: true }).click();
    await page.getByRole('button', { name: 'Start practice check', exact: true }).waitFor(); check('English UI and original-language content');
    await context.close();
  }
  assert.deepEqual(report.errors, []);
  assert.ok(report.accessibility.every(v => v.violations.length === 0), JSON.stringify(report.accessibility.filter(v => v.violations.length)));
  console.log(JSON.stringify({ checks: report.checks.length, screenshots: report.screenshots.length, axeScans: report.accessibility.length, errors: report.errors }, null, 2));
} finally {
  fs.writeFileSync(`${output}/report.json`, JSON.stringify(report, null, 2) + '\n');
  if (browser) await browser.close();
  server.kill('SIGTERM');
}
