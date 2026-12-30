// 한국 시각 셈. 시각은 모두 1970년부터의 밀리초로 다룬다.
export const MIN = 60_000;
const KST = 9 * 60 * MIN;
const DAY = 1440 * MIN;

/** 그날 0시부터 지난 분 (한국 시각) */
export const minuteOfDay = (t) => Math.floor((((t + KST) % DAY) + DAY) % DAY / MIN);

/** 끝나는 시각을 실제보다 이르게 말하지 않도록 분 아래는 올린다 */
export const ceilMin = (t) => Math.ceil(t / MIN) * MIN;

/** "밤 11:52" */
export function clock(t) {
  const m = minuteOfDay(t);
  const h = Math.floor(m / 60);
  const word = h < 6 ? '새벽' : h < 12 ? '오전' : h < 18 ? '오후' : h < 21 ? '저녁' : '밤';
  return { word: h === 0 ? '밤' : word, time: `${h % 12 || 12}:${String(m % 60).padStart(2, '0')}` };
}
export const say = (t) => { const c = clock(t); return m0(t) ? '자정' : `${c.word} ${c.time}`; };
const m0 = (t) => minuteOfDay(t) === 0;

/** "1시간 52분" */
export function span(min) {
  const n = Math.max(0, Math.round(min));
  const [h, m] = [Math.floor(n / 60), n % 60];
  return [h && `${h}시간`, (m || !h) && `${m}분`].filter(Boolean).join(' ');
}

/** 하루 중 minute분이 다음으로 오는 때 */
export function nextAt(now, minute) {
  const start = now - ((now + KST) % DAY);
  const t = start + minute * MIN;
  return t > now ? t : t + DAY;
}

/** 저녁에는 자는 시각(처음에는 자정), 다른 때는 두 시간 반 뒤를 먼저 보여 준다 */
export function firstLimit(now, bed = 0) {
  const h = minuteOfDay(now) / 60;
  const t = nextAt(now, bed);
  if ((h >= 17 || h < 3) && t - now >= 80 * MIN && t - now <= 9 * 60 * MIN) return t;
  return Math.ceil((now + 150 * MIN) / (10 * MIN)) * 10 * MIN;
}

export const endOf = (film, start, rest = 0) => ceilMin(start) + (film.min + rest) * MIN;

/** 그 시각까지 끝나는 영화. 남는 시간이 적은 것부터 */
export function fitting(films, { now, limit, rest = 0, seen = new Set() }) {
  return films.filter((f) => !seen.has(f.slug) && endOf(f, now, rest) <= limit).sort((a, b) => b.min - a.min || a.slug.localeCompare(b.slug));
}

/** 보는 중. 멈춘 동안은 끝나는 시각이 함께 밀린다 */
export function progress(w, now) {
  const held = w.held + (w.pausedAt ? now - w.pausedAt : 0);
  const played = Math.min(Math.max(0, now - w.start - held), w.min * MIN);
  return { end: ceilMin(w.start + held) + w.min * MIN, played: played / MIN, left: w.min - played / MIN, done: played >= w.min * MIN };
}

/** 같이 보기 약속: 시작 전인지, 어디부터 틀면 함께 끝나는지 */
export function invite(at, min, now) {
  const late = (now - at) / MIN;
  if (late < 0) return { state: 'before', wait: -late };
  if (late < min) return { state: 'running', from: Math.floor(late) };
  return { state: 'over' };
}
