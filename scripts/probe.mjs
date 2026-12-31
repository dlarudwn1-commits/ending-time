import { writeFile } from 'node:fs/promises';
import { createClient } from '../src/genrank.mjs';
const get = createClient(process.env.GENRANK_API_KEY); const out = [];
for (const k of ['places-realestate', 'services-realestate', 'services-logistics']) { const { questions = [] } = await get(`/categories/${k}/questions`);
  for (const q of questions) { const slug = q.slug ?? q.question?.slug; const text = q.text ?? q.question?.text; if (k !== 'places-realestate' && !/이사|전세|원룸|월세/.test(text)) continue; const a = await get(`/questions/${slug}/results`); const ok = a.responses.filter((x) => x.status === 'ok'); const m = new Map(); for (const x of ok) for (const e of new Map((x.entities ?? []).map((y) => [y.id, y])).values()) { const c = m.get(e.id) ?? { name: e.name, slug: e.slug, n: 0 }; c.n += 1; m.set(e.id, c); }
    const has = (re) => ok.filter((x) => re.test(x.response_text ?? '')).length;
    out.push({ k, slug, text, week: a.week_start, of: ok.length, rent: has(/월세|전세|보증금/), won: has(/\d+\s*(만\s*원|억)/), wage: has(/월급|소득|연봉/), names: [...m.values()].sort((x, y) => y.n - x.n) }); } }
await writeFile('data/home/towns.json', JSON.stringify(out, null, 1));
