import test from 'node:test';
import assert from 'node:assert/strict';
import { assemble, pickable, settled } from '../src/data.mjs';
test('같은 영화의 두 이름은 하나로 묶고, 길이를 모르는 이름은 뺀다', () => {
  const names = (l) => l.map(([slug, answers]) => ({ slug, name: slug, answers }));
  const d = assemble({ week: '2026-12-27', questions: [{ slug: 'q', text: '추천해 줘', answers: 6, names: names([['a', 1], ['a2', 3], ['b', 1], ['c', 1], ['넷플릭스', 2]]) }] },
    { asked: 5, checkedAt: '2026-12-30', films: [{ slug: 'a', slugs: ['a', 'a2'], year: 2003, min: 90 }, { slug: 'b', year: 2003, min: 80 }, { slug: 'c', year: 2003, min: 70 }] });
  assert.deepEqual(d.films.map((f) => [f.slug, f.questions[0].answers]), [['a', 3], ['b', 1], ['c', 1]]);
  assert.equal(d.questions[0].count, 3); assert.equal(d.questions[0].pick, false);
  assert.equal(pickable({ text: '요즘 극장에서 볼 만한 한국 영화 뭐 있어?' }), false);
});
test('갓 개봉한 영화는 반년 뒤부터', () => {
  assert.equal(settled(2026, '2026-12-27'), false); assert.equal(settled(2025, '2026-12-27'), true);
  assert.equal(settled(2026, '2027-01-03'), false); assert.equal(settled(2026, '2027-07-04'), true); assert.equal(settled(null, '2026-12-27'), false);
});
