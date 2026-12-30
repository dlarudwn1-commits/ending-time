import test from 'node:test';
import assert from 'node:assert/strict';
import { parseName, choose, runtime } from '../src/film.mjs';
test('이름에서 제목과 연도를 읽는다', () => {
  assert.deepEqual(parseName('와호장룡 (Crouching Tiger, Hidden Dragon, 2000)'), { titles: ['와호장룡', 'Crouching Tiger, Hidden Dragon'], year: 2000 });
  assert.deepEqual(parseName('클래식 (2003년 한국 영화)'), { titles: ['클래식'], year: 2003 });
  assert.deepEqual(parseName('〈패왕별희〉').titles, ['패왕별희']);
  assert.deepEqual(parseName('2001: 스페이스 오디세이'), { titles: ['2001: 스페이스 오디세이'], year: null });
  assert.deepEqual(parseName('호루몽 (김현지 감독의 2026년 영화)').titles, ['호루몽']);
});
test('같은 제목은 연도, 나라, 알려진 정도로 가리고, 못 가리면 쓰지 않는다', () => {
  const c = (qid, year, countries, links) => ({ qid, year, countries, links });
  const l = [c('a', 1994, ['미국'], 10), c('b', 2018, ['멕시코'], 60), c('d', 2010, ['대한민국'], 1)];
  assert.equal(choose(l, { year: 1995 }).qid, 'a');
  assert.equal(choose(l, { countries: ['대한민국'] }).qid, 'd');
  assert.equal(choose(l).qid, 'b');
  assert.equal(choose([l[0], { ...l[1], links: 12 }]), null);
  assert.equal(choose(l, { year: 1980 }), null);
});
test('확장판은 따로 적는다', () => {
  assert.deepEqual(runtime([263, 201]), { min: 201, long: 263 });
  assert.deepEqual(runtime([115.6, 110]), { min: 116 });
  assert.equal(runtime([12]), null);
});
