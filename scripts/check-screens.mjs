// dist 를 폭 360, 390, 1280의 브라우저에서 끝까지 눌러 본다. Playwright가 필요하다.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const shots = process.argv[2];
const types = { html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript', webmanifest: 'application/manifest+json', svg: 'image/svg+xml', png: 'image/png', woff2: 'font/woff2' };
const server = createServer(async (req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html');
  try { const b = await readFile(`dist${p}`); res.writeHead(200, { 'content-type': types[p.split('.').pop()] ?? 'text/plain' }).end(b); } catch { res.writeHead(404).end(); }
}).listen(0);
const base = `http://localhost:${server.address().port}/`;
const audit = () => {
  const bad = [];
  if (document.documentElement.scrollWidth > innerWidth) bad.push(`가로 넘침 ${document.documentElement.scrollWidth}`);
  const lum = (c) => c.map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const rgb = (s) => s.match(/[\d.]+/g).map(Number);
  for (const el of document.querySelectorAll('body *')) {
    if (!el.checkVisibility() || el.closest('.skip,svg,script')) continue;
    const label = `${el.tagName}.${el.className} ${el.textContent.trim().slice(0, 20)}`; const cs = getComputedStyle(el);
    if ([...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && !el.disabled) {
      if (parseFloat(cs.fontSize) < 15) bad.push(`작은 글자 ${cs.fontSize} ${label}`);
      let p = el; while (p && (rgb(getComputedStyle(p).backgroundColor)[3] ?? 1) === 0) p = p.parentElement;
      // 커튼 무늬에서는 가장 밝은 주름으로 잰다
      const back = !p || p === document.body ? (getComputedStyle(document.body).backgroundImage === 'none' ? [27, 4, 8] : [94, 19, 34]) : rgb(getComputedStyle(p).backgroundColor).slice(0, 3);
      const [a, b] = [lum(rgb(cs.color).slice(0, 3)), lum(back)]; const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      if (ratio < 4.5) bad.push(`대비 ${ratio.toFixed(2)} ${label}`);
    }
    if (el.matches('a,button,input,select,summary') && (el.offsetHeight < 32 || el.offsetWidth < 32)) bad.push(`작은 단추 ${el.offsetWidth}x${el.offsetHeight} ${label}`);
  }
  return bad;
};
const browser = await chromium.launch(); const problems = [];
await Promise.all([360, 390, 1280].map(async (width) => {
  const ctx = await browser.newContext({ viewport: { width, height: 844 }, timezoneId: 'America/New_York', serviceWorkers: 'block', permissions: ['clipboard-read', 'clipboard-write'] });
  const page = await ctx.newPage(); const T = (s) => new Date(`2026-12-${s}+09:00`);
  await page.clock.install({ time: T('30T21:40:00') });
  page.on('pageerror', (e) => problems.push(`${width} 오류 ${e.message}`));
  page.on('request', (r) => { if (!r.url().startsWith(base)) problems.push(`${width} 바깥 요청 ${r.url()}`); });
  const text = (s) => page.innerText(s); const expect = (ok, what) => { if (!ok) problems.push(`${width} 실패: ${what}`); };
  const look = async (name) => { await page.evaluate(() => document.fonts.ready); await page.clock.runFor(700); problems.push(...(await page.evaluate(audit)).map((b) => `${width} ${name}: ${b}`)); if (shots) await page.screenshot({ path: `${shots}/${width}-${name}.png`, fullPage: !/home|watch/.test(name) }); };
  const mins = async () => Number((await text('#sub')).match(/(\d+)분/)[1]);
  await page.goto(base); await look('home');
  expect((await text('#limit-say')) === '자정', `밤 첫 시각: ${await text('#limit-say')}`);
  const m = await mins(); expect(m <= 139 && m >= 125, `자정에 맞는 길이 ${m}`);
  const before = await text('#film'); await page.click('#other'); expect((await text('#film')) !== before, '다른 영화');
  await page.click('#earlier'); await page.click('#earlier'); await page.click('#earlier'); expect((await text('#limit-say')) === '밤 11:30' && await mins() <= 110, `앞당기기: ${await text('#limit-say')} ${await mins()}`);
  await page.check('#rest'); expect(await mins() <= 100, '10분 쉬기');
  for (let i = 0; i < 9; i += 1) await page.click('#earlier'); if (await page.isDisabled('#play')) { expect(/늦춰 보세요/.test(await text('#last')), '맞는 영화 없음 안내'); await look('none'); } else problems.push(`${width} 실패: 짧은 시간`);
  for (let i = 0; i < 14; i += 1) await page.click('#later'); await page.uncheck('#rest');
  await page.selectOption('#want', { label: '한국 로맨스 영화 명작 추천해 줘' }); expect(/한국 로맨스/.test(await text('#from')), '질문 출처'); expect((await page.getAttribute('#source', 'href')).endsWith('/ko-kr/q/film-korean-best-general-3'), 'GenRank 질문 링크');
  const f = await text('#film'); const len = await mins();
  await page.click('#ask'); await look('ask'); await page.click('#ask-late'); await page.click('#ask-send'); await page.waitForFunction(() => /복사/.test(document.querySelector('#said').textContent));
  const invited = (await page.evaluate(() => navigator.clipboard.readText())); expect(invited.includes(f), `초대장 ${invited}`);
  const told = await text('#time'); await page.click('#play'); expect((await text('#time')) === told, '틀기 전후의 시각'); expect(await page.isVisible('#watching') && (await text('#left')).endsWith('남음'), '보는 중'); await look('watch');
  const end = await text('#time'); await page.clock.runFor(20 * 60_000); await page.click('#pause'); await page.clock.runFor(10 * 60_000); expect((await text('#time')) !== end, '멈추면 밀림'); await page.click('#pause');
  await page.reload(); expect(await page.isVisible('#watching') && (await text('#film')) === f, '새로 열어도 이어짐');
  await page.clock.runFor(len * 60_000); await page.waitForSelector('#finished:not([hidden])'); await page.click('#yes'); expect((await text('#seen-list')).includes(f), '끝까지 본 영화'); await look('seen');
  const link = invited.split('\n')[1]; await page.evaluate(() => localStorage.clear());
  await page.clock.setSystemTime(T('30T21:50:00')); await page.goto(link); expect(/뒤에 시작/.test(await text('#together-say')) && !(await page.isVisible('#join')), `초대 전: ${await text('#together-say')}`); await look('invite');
  await page.clock.setSystemTime(T('30T22:20:00')); await page.goto(link); expect(/분 자리부터/.test(await text('#together-say')), `초대 뒤: ${await text('#together-say')}`); await page.click('#join'); expect(await page.isVisible('#watching') && !page.url().includes('at='), '같이 보기 시작'); await page.click('#stop');
  await page.goto(`${base}?m=nothing&at=abc&q=x`); expect(await page.isVisible('#choose'), '깨진 주소');
  await page.clock.setSystemTime(T('30T10:03:00')); await page.goto(base); expect(/오후 12:40/.test(await text('#limit-say')), `낮: ${await text('#limit-say')}`);
  await page.clock.setSystemTime(T('30T21:40:00')); const href = await page.getAttribute('#film', 'href'); await page.goto(base + href); expect(/끝/.test(await text('#tail')), '영화 화면'); await look('film');
  await page.click('.sheet a.go'); expect(await page.isVisible('#choose') && !(await page.isDisabled('#play')), '이 영화로 정하기');
  await page.goto(`${base}films/`); await look('films'); await page.click('.sheet > ul a'); await look('question'); await page.goto(`${base}about/`); await look('about');
}));
await browser.close(); server.close();
console.log(problems.length ? [...new Set(problems)].join('\n') : '문제 없음'); process.exitCode = problems.length ? 1 : 0;
