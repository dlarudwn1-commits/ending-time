// 집을 마련할 때 묻는 질문들에서 AI가 말한 이름을 받는다. 답변 원문은 저장하지 않는다.
import { readFile, writeFile } from 'node:fs/promises';
import { createClient } from '../src/genrank.mjs';
import { GU } from '../src/towns.mjs';
export const TOWNS = ['areas-offer-value-homebuyers-ko', 'realestate-best-general-2', 'places-live-families-ko', 'neighborhoods-live-ko'];
const LOCAL = { agent: 'services-realestate-agents', remodel: 'services-home-remodeling', clean: 'services-home-cleaning' };
const kst = new Date(Date.now() + 9 * 3600e3); kst.setUTCDate(kst.getUTCDate() - kst.getUTCDay()); const thisWeek = kst.toISOString().slice(0, 10);
const old = JSON.parse(await readFile('data/ai.json', 'utf8').catch(() => '{}'));
if (!process.argv.includes('--again') && old.week === thisWeek) { console.log(`${thisWeek} 자료가 이미 있습니다.`); process.exit(0); }
const get = createClient(process.env.GENRANK_API_KEY);
async function read(slug, category) {
  const a = await get(`/questions/${slug}/results`); const ok = a.responses.filter((x) => x.status === 'ok'); const m = new Map();
  for (const x of ok) for (const e of new Map((x.entities ?? []).map((y) => [y.id, y])).values()) { const c = m.get(e.id) ?? { name: e.name, slug: e.slug, n: 0 }; c.n += 1; m.set(e.id, c); }
  // 금액을 말한 답이 몇 개인지만 세고 글은 버린다
  const won = ok.filter((x) => /\d+\s*(만\s*원|억)/.test(x.response_text ?? '')).length;
  return { slug, category, text: a.question.text, week: a.week_start, of: ok.length, won, names: [...m.values()] };
}
const towns = []; for (const s of TOWNS) towns.push(await read(s, 'places-realestate'));
const loan = []; for (const k of ['services-financial-mortgage']) { const { questions = [] } = await get(`/categories/${k}/questions`); for (const q of questions) loan.push(await read(q.slug ?? q.question?.slug, k)); }
const move = []; { const { questions = [] } = await get('/categories/services-logistics/questions'); for (const q of questions) if (/포장이사 서비스|포장이사 견적/.test(q.text ?? q.question?.text)) move.push(await read(q.slug ?? q.question?.slug, 'services-logistics')); }
const { regions } = await get('/regions'); const byId = new Map(regions.map((r) => [r.id, r]));
const regionOf = (gu) => { const [a, b] = gu.split(' '); const up = (r) => byId.get(r.parent_id)?.name_ko ?? ''; return b ? regions.find((r) => r.name_ko === b && up(r).startsWith(a)) ?? regions.find((r) => r.name_ko === `${a}시`) ?? regions.find((r) => r.name_ko === `${a} ${b}`) ?? regions.find((r) => r.name_ko === b && /시|구/.test(r.name_ko) && (r.aliases ?? []).length && a !== '서울' && !['중구', '강서구'].includes(b)) : regions.find((r) => r.name_ko === a || r.name_ko.startsWith(a.replace(/시$/, '')) && r.level === 'sido'); };
const local = {}; const done = new Map();
for (const [gu, code] of Object.entries(GU)) { const r = regionOf(gu); if (!r) { console.log('지역 없음', gu); continue; } local[code] = { place: r.name_ko };
  for (const [k, leaf] of Object.entries(LOCAL)) if (r.leaves.some((l) => l.key === leaf && l.published)) { const slug = `${leaf}--${r.slug}`; if (!done.has(slug)) done.set(slug, await read(slug, leaf)); const { won, ...q } = done.get(slug); local[code][k] = q; } }
await writeFile('data/ai.json', `${JSON.stringify({ week: [...towns.map((q) => q.week)].sort().at(-1), towns, loan, move, local }, null, 1)}\n`);
console.log(`동네 질문 ${towns.length}, 대출 ${loan.length}, 이사 ${move.length}, 지역 질문 ${done.size}`);
