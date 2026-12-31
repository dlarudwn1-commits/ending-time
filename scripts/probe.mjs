import { writeFile, mkdir } from 'node:fs/promises';
import { createClient } from '../src/genrank.mjs';
const get = createClient(process.env.GENRANK_API_KEY);
const { regions } = await get('/regions');
const PLAN = { 'places-dining-korean': 24, 'places-dining-chinese': 14, 'places-dining-japanese': 10, 'places-dining-western': 10, 'places-cafes': 12 };
const out = [];
for (const [leaf, n] of Object.entries(PLAN)) {
  const rs = regions.filter((x) => x.leaves.some((l) => l.key === leaf && l.published));
  for (let i = 0; i < n; i += 1) {
    const r = rs[Math.floor((i + 0.5) * rs.length / n)];
    const a = await get(`/questions/${leaf}--${r.slug}/results`).catch((e) => (console.log(e.message), null)); if (!a) continue;
    const ok = a.responses.filter((x) => x.status === 'ok'); const m = new Map();
    for (const x of ok) for (const e of new Map((x.entities ?? []).map((y) => [y.id, y])).values()) { const c = m.get(e.id) ?? { name: e.name, slug: e.slug, n: 0 }; c.n += 1; m.set(e.id, c); }
    out.push({ leaf, region: r.id, text: a.question.text, week: a.week_start, of: ok.length, names: [...m.values()] });
  }
}
await mkdir('data/food', { recursive: true });
await writeFile('data/food/ai.json', JSON.stringify({ regions: regions.map(({ id, slug, level, parent_id, name_ko, aliases }) => ({ id, slug, level, parent_id, name_ko, aliases })), questions: out }));
console.log('질문', out.length, '이름', out.reduce((s, q) => s + q.names.length, 0));
