// 받은 자료 둘을 화면용으로 묶는다
/** 집에서 트는 영화가 아닌 것(극장 상영작)을 묻는 질문은 첫 화면의 고르기에서 뺀다 */
export const pickable = (q) => !/극장에서|개봉한|감독은/.test(q.text);
/** 개봉한 지 반년이 안 됐을 수 있는 영화는 길이가 임시값이거나 극장에서만 볼 수 있어 뺀다 */
export function settled(year, week) {
  const [y, m] = week.split('-').map(Number);
  return Boolean(year) && (y - year >= 2 || (y - year === 1 && m >= 7));
}
export function assemble(ai, runtimes) {
  const bySlug = new Map(runtimes.films.filter((f) => settled(f.year, ai.week)).flatMap((f) => (f.slugs ?? [f.slug]).map((s) => [s, f])));
  const films = new Map(); const questions = [];
  for (const q of ai.questions) {
    const inside = new Map();
    for (const n of q.names) { const f = bySlug.get(n.slug); if (f) inside.set(f.slug, Math.max(inside.get(f.slug) ?? 0, n.answers)); }
    if (inside.size < 3) continue;
    const item = { slug: q.slug, text: q.text, category: q.category, categoryName: q.categoryName, answers: q.answers, count: inside.size };
    questions.push({ ...item, pick: pickable(q) && inside.size >= 5 });
    for (const [slug, answers] of inside) {
      const f = films.get(slug) ?? { ...bySlug.get(slug), questions: [] };
      f.questions.push({ slug: q.slug, text: q.text, answers, of: q.answers });
      films.set(slug, f);
    }
  }
  const list = [...films.values()].map((f) => ({ ...f, known: f.questions.some((q) => q.answers >= 3) }));
  return { week: ai.week, checkedAt: runtimes.checkedAt, asked: runtimes.asked, films: list, questions };
}
