// data/ 를 읽어 dist/ 에 화면을 만든다
import { readFile, readdir, writeFile, mkdir, rm, cp } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { assemble } from '../src/data.mjs';
import { home, filmPage, questionPage, filmsPage, aboutPage, lastStart, TITLE } from '../src/pages.mjs';
import { ogImage, icon } from './og.mjs';
const out = 'dist';
const [owner, repo] = (process.env.GITHUB_REPOSITORY ?? 'example/ending-time').split('/');
const base = process.env.SITE_URL ?? `https://${owner}.github.io/${repo}/`;
const latest = (await readdir('data/genrank')).filter((f) => /^\d{4}-/.test(f)).sort().at(-1);
const read = async (f) => JSON.parse(await readFile(f, 'utf8'));
const d = assemble(await read(`data/genrank/${latest}`), await read('data/films.json'));
d.questions.sort((a, b) => a.categoryName.localeCompare(b.categoryName, 'ko'));
const lead = d.questions.findIndex((q) => /한국 로맨스/.test(q.text));
if (lead > 0) d.questions.unshift(...d.questions.splice(lead, 1));
d.example = d.films.find((f) => f.known) ?? d.films[0];
if (d.films.length < 50) throw new Error(`영화가 ${d.films.length}편뿐입니다.`);

await rm(out, { recursive: true, force: true });
await cp('site', out, { recursive: true });
await mkdir(`${out}/fonts`);
let css = '';
for (const [family, pkg, key] of [['Song Myung', 'song-myung', 'title'], ['Gowun Dodum', 'gowun-dodum', 'body']]) for (const [part, name, range] of [['korean', 'ko', ''], ['latin', 'latin', 'U+0000-00FF,U+2013-2014,U+2018-201D,U+2026']]) {
  await cp(`node_modules/@fontsource/${pkg}/files/${pkg}-${part}-400-normal.woff2`, `${out}/fonts/${key}-${name}.woff2`);
  css += `@font-face{font-family:'${family}';src:url(fonts/${key}-${name}.woff2) format('woff2');font-display:swap;${range && `unicode-range:${range};`}}\n`;
}
await writeFile(`${out}/fonts.css`, css);
const paths = [];
const put = async (path, html) => { await mkdir(`${out}/${path}`, { recursive: true }); await writeFile(`${out}/${path}index.html`, html); paths.push(path); };
await put('', home(d, base));
await put('films/', filmsPage(d, base));
await put('about/', aboutPage(d, base));
for (const q of d.questions) await put(`q/${q.slug}/`, questionPage(q, d, base));
for (const f of d.films) {
  await put(`m/${f.slug}/`, filmPage(f, d, base));
  await writeFile(`${out}/m/${f.slug}/og.png`, await ogImage({ lead: f.title, big: lastStart(f.min), tail: '시작, 자정 끝', note: `${f.min}분, ${TITLE}` }));
}
await writeFile(`${out}/og.png`, await ogImage({ lead: '지금 틀면', big: '밤 11:52', tail: '끝', note: '엔딩은 몇 시. 자기 전에 끝나는 영화 고르기' }));
const svg = await readFile('site/icon.svg', 'utf8');
for (const s of [192, 512]) await writeFile(`${out}/icon-${s}.png`, icon(svg, s));
await writeFile(`${out}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${paths.map((p) => `<url><loc>${base}${encodeURI(p)}</loc><lastmod>${d.week}</lastmod></url>`).join('')}</urlset>\n`);
await writeFile(`${out}/robots.txt`, `User-agent: *\nAllow: /\nSitemap: ${base}sitemap.xml\n`);
const sw = await readFile(`${out}/sw.js`, 'utf8');
await writeFile(`${out}/sw.js`, sw.replace('__VERSION__', createHash('sha1').update(await readFile(`${out}/index.html`)).update(await readFile(`${out}/style.css`)).update(await readFile(`${out}/app.js`)).digest('hex').slice(0, 10)));
console.log(`영화 ${d.films.length}편(함께 말한 영화 ${d.films.filter((f) => f.known).length}편), 질문 ${d.questions.length}개, 화면 ${paths.length}개`);
