import test from 'node:test';
import assert from 'node:assert/strict';
import { MIN, say, clock, span, nextAt, firstLimit, endOf, fitting, progress, invite } from '../site/lib/night.js';
const at = (s) => Date.parse(`2026-12-30T${s}+09:00`);
test('한국 시각으로 읽는다', () => {
  assert.equal(say(at('22:05:00')), '밤 10:05'); assert.equal(say(at('00:07:00')), '밤 12:07'); assert.equal(say(at('00:00:00')), '자정');
  assert.equal(say(at('01:30:00')), '새벽 1:30'); assert.deepEqual(clock(at('12:00:00')), { word: '오후', time: '12:00' });
  assert.equal(span(112), '1시간 52분'); assert.equal(span(60), '1시간'); assert.equal(span(0), '0분');
});
test('처음 보여 줄 시각', () => {
  assert.equal(firstLimit(at('20:30:00')), Date.parse('2026-12-31T00:00+09:00'));
  assert.equal(firstLimit(at('10:03:00')), at('12:40:00'));
  assert.equal(firstLimit(at('23:30:00')), Date.parse('2026-12-31T02:00+09:00'));
  assert.equal(firstLimit(at('23:30:00'), 90), Date.parse('2026-12-31T01:30+09:00') );
  assert.equal(nextAt(at('00:30:00'), 0), Date.parse('2026-12-31T00:00+09:00'));
});
test('끝나는 시각과 맞는 영화', () => {
  const f = [{ slug: 'a', min: 90 }, { slug: 'b', min: 120 }, { slug: 'c', min: 121 }];
  const now = at('22:00:00'); const limit = Date.parse('2026-12-31T00:00+09:00');
  assert.equal(endOf(f[0], at('22:00:10')), at('23:31:00'));
  assert.deepEqual(fitting(f, { now, limit }).map((x) => x.slug), ['b', 'a']);
  assert.deepEqual(fitting(f, { now, limit, rest: 10 }).map((x) => x.slug), ['a']);
  assert.deepEqual(fitting(f, { now, limit, seen: new Set(['b']) }).map((x) => x.slug), ['a']);
});
test('멈추면 끝나는 시각이 밀린다', () => {
  const w = { start: at('22:00:00'), min: 100, held: 5 * MIN, pausedAt: at('22:30:00') };
  const p = progress(w, at('22:40:00'));
  assert.equal(p.end, at('23:55:00')); assert.equal(p.played, 25); assert.equal(p.done, false);
  assert.equal(progress({ ...w, pausedAt: null }, at('23:45:00')).done, true);
});
test('틀기 전과 튼 뒤의 끝나는 시각이 같다', () => {
  const start = at('22:00:10');
  assert.equal(progress({ start, min: 96, held: 0, pausedAt: null }, start + 1000).end, endOf({ min: 96 }, start));
});
test('같이 보기', () => {
  assert.deepEqual(invite(at('22:00:00'), 100, at('21:50:00')), { state: 'before', wait: 10 });
  assert.deepEqual(invite(at('22:00:00'), 100, at('22:08:30')), { state: 'running', from: 8 });
  assert.equal(invite(at('22:00:00'), 100, at('23:50:00')).state, 'over');
});
