import { writeFile, mkdir } from 'node:fs/promises';
import { createClient } from '../src/genrank.mjs';
const get = createClient(process.env.GENRANK_API_KEY);
const { categories } = await get('/categories'); const { regions } = await get('/regions');
const flat = []; const walk = (c, up) => { flat.push({ key: c.key, name: c.name ?? c.name_ko, up }); (c.children ?? []).forEach((x) => walk(x, c.name ?? c.name_ko)); }; categories.forEach((c) => walk(c, ''));
const pub = {}; for (const r of regions) for (const l of r.leaves) if (l.published) (pub[l.key] ??= []).push(r.name_ko);
const want = flat.filter((c) => /부동산|아파트|주택|집|주거|이사|인테리어|리모델|가구|침대|매트리스|대출|은행|보험|청소|가전|냉장고|세탁|에어컨|보일러|인터넷|도어|조명|커튼|페인트|방충|해충|건설|건축|중개|학교|학원|어린이집|유치원|헬스|공원|마트|병원|도서관|지역|동네|여행지|홈|수리|철물|자재|정수기|공기청정/.test(c.name));
console.log('ALL', flat.length); const out = [];
for (const c of want) { const r = await get(`/categories/${c.key}/questions`).catch(() => null); const qs = (r?.questions ?? []).map((q) => q.text ?? q.question?.text); out.push({ ...c, regions: pub[c.key]?.length ?? 0, qs, slugs: (r?.questions ?? []).map((q) => q.slug ?? q.question?.slug) }); }
await mkdir('data/home', { recursive: true }); await writeFile('data/home/cats.json', JSON.stringify({ flat, pub: Object.fromEntries(Object.entries(pub).map(([k, v]) => [k, v.length])), out }));
