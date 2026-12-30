import { MIN, clock, say, span, nextAt, firstLimit, endOf, fitting, progress, invite, minuteOfDay } from './lib/night.js';
const $ = (s) => document.querySelector(s);
const data = JSON.parse($('#data').textContent);
const films = new Map(data.films.map((f) => [f.slug, f]));
const questions = new Map(data.questions);
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { /* 저장이 막힌 브라우저에서도 쓸 수 있게 둔다 */ } } };
const url = new URL(location.href);
const STEP = 10 * MIN;

let limit; let base; // 막대의 첫 칸
let film = films.get(url.searchParams.get('m')) ?? null;
let fixed = Boolean(film); // 사람이 고른 영화는 시각이 지나도 바꾸지 않는다
let watch = store.get('watch', null);
let party = film && /^\d{9,11}$/.test(url.searchParams.get('at') ?? '') ? { film, at: Number(url.searchParams.get('at')) * 1000 } : null;
const passed = new Set();
const seen = () => new Set(store.get('seen', []).map((s) => s.slug));

function setBar(now) {
  base = Math.ceil((now + 40 * MIN) / STEP) * STEP;
  limit ??= firstLimit(now, store.get('bed', 0));
  limit = Math.max(limit, base);
  $('#limit').max = Math.max(54, (limit - base) / STEP);
  $('#limit').value = (limit - base) / STEP;
}
const rest = () => ($('#rest').checked ? 10 : 0);
const pool = () => { const q = $('#want').value; return q ? data.films.filter((f) => f.q.includes(q)) : data.films.filter((f) => f.known); };

function pick(now) {
  const list = fitting(pool(), { now, limit, rest: rest(), seen: new Set([...seen(), ...passed]) });
  if (!list.length && passed.size) { passed.clear(); return pick(now); }
  // 끝나는 시각이 거의 같은 영화가 많다. 남는 시간이 10분 안쪽인 것 가운데서 고른다
  const near = list.filter((f) => list[0].min - f.min <= 10);
  return near[Math.floor(Math.random() * near.length)] ?? null;
}
function show(end, tail = '끝') { const c = clock(end); $('#word').textContent = c.word; $('#time').textContent = c.time; $('.end').textContent = tail; }
const only = (id) => { for (const s of ['choose', 'watching', 'finished', 'together']) $(`#${s}`).hidden = s !== id; document.body.dataset.mode = id; };
const set = (id, text) => { if ($(id).textContent !== text) $(id).textContent = text; };
function face(f) { set('#film', f.title); $('#film').href = `m/${encodeURI(f.slug)}/`; set('#sub', f.sub); $('#where').href = `https://search.naver.com/search.naver?query=${encodeURIComponent(`${f.title} 영화 ${f.year ?? ''} 볼 수 있는 곳`)}`; }

function drawChoose(now) {
  only('choose');
  setBar(now);
  const same = film && pool().includes(film);
  let note = '';
  if (!fixed && film && (!same || endOf(film, now, rest()) > limit)) film = null;
  film ??= pick(now);
  set('#limit-say', say(limit));
  $('#limit').setAttribute('aria-valuetext', say(limit));
  $('#play').disabled = !film; $('#ask').disabled = !film;
  if (!film) {
    const short = [...pool()].filter((f) => !seen().has(f.slug)).sort((a, b) => a.min - b.min)[0];
    if (!short) { set('#lead', '이 질문의 영화를 다 보셨어요'); show(limit, ''); set('#film', '다른 질문을 골라 주세요'); set('#sub', ''); set('#last', ''); set('#from', ''); return; }
    const end = endOf(short, now, rest());
    set('#lead', '가장 짧은 영화도'); show(end); face(short);
    set('#last', `${say(limit)}까지 끝나는 영화가 없습니다. ‘+’를 눌러 시각을 늦춰 보세요.`); set('#from', ''); $('#reel').style.width = '0'; return;
  }
  const end = endOf(film, now, rest());
  set('#lead', '지금 틀면'); show(end); face(film);
  const spare = (limit - end) / MIN; const last = limit - (film.min + rest()) * MIN;
  if (spare < 0) note = `${say(limit)}보다 ${span(-spare)} 늦게 끝납니다. 시각을 늦추거나 다른 영화를 골라 보세요.`;
  else if (spare < 1) note = `지금 바로 틀면 ${say(limit)}에 딱 맞습니다.`;
  else note = `늦어도 ${say(last)}에는 틀어야 ${say(limit)}까지 끝납니다.`;
  set('#last', note);
  $('#reel').style.width = `${Math.max(0, Math.min(100, 100 - spare / 1.2))}%`;
  const q = $('#want').value || film.q[0];
  if ($('#from').dataset.q !== q + film.slug) {
    $('#from').dataset.q = q + film.slug;
    $('#from').innerHTML = '<a></a> 이 질문에 AI가 말한 영화입니다.';
    $('#from a').textContent = `“${questions.get(q)}”`; $('#from a').href = `q/${q}/`; $('#source').href = `https://www.genrank.com/ko-kr/q/${q}`;
  }
}
function drawWatch(now) {
  const f = films.get(watch.slug) ?? watch; const p = progress(watch, now);
  face(f);
  if (p.done) { only('finished'); set('#lead', '이 영화는'); show(p.end); set('#last', ''); return; }
  only('watching');
  set('#lead', watch.pausedAt ? '지금 다시 틀면' : '이 영화는'); show(p.end);
  set('#last', p.played < watch.min / 2 ? `절반은 ${say(p.end - watch.min / 2 * MIN)}입니다.` : '절반을 넘겼습니다.');
  set('#left', watch.pausedAt ? `멈춘 지 ${span((now - watch.pausedAt) / MIN)}, ${span(Math.ceil(p.left))} 남음` : `${span(Math.ceil(p.left))} 남음`);
  set('#pause', watch.pausedAt ? '다시 틀었어요' : '멈췄어요');
  $('#reel').style.width = `${p.played / watch.min * 100}%`;
}
function drawParty(now) {
  only('together'); face(party.film);
  const i = invite(party.at, party.film.min, now);
  set('#lead', `${say(party.at)}에 같이 틀면`); show(party.at + party.film.min * MIN);
  set('#last', '같은 시각에 틀면 멀리 있어도 함께 끝납니다.');
  $('#join').hidden = i.state !== 'running'; $('#reel').style.width = '0';
  if (i.state === 'before') set('#together-say', `${span(Math.ceil(i.wait))} 뒤에 시작`);
  if (i.state === 'running') set('#together-say', i.from < 1 ? '지금 트세요' : `${i.from}분 전에 시작했습니다. 영화의 ${i.from}분 자리부터 틀면 함께 끝납니다.`);
  if (i.state === 'over') { set('#together-say', '이 약속은 이미 끝났습니다.'); set('#last', ''); }
}
function draw() { const now = Date.now(); if (watch) drawWatch(now); else if (party) drawParty(now); else drawChoose(now); }

function flip() { const c = $('#card'); c.classList.remove('flip'); void c.offsetWidth; c.classList.add('flip'); }
function start(f, at) { watch = { slug: f.slug, title: f.title, sub: f.sub, min: f.min, start: at, held: 0, pausedAt: null }; store.set('watch', watch); clearUrl(); draw(); scrollTo({ top: 0, behavior: 'smooth' }); }
function clearUrl() { party = null; if (location.search) history.replaceState(null, '', location.pathname); }

function move(n) { limit = Math.max(base, limit + n * STEP); fixed = false; remember(); draw(); }
// 밤에 고른 시각만 자는 시각으로 기억한다
function remember() { const m = minuteOfDay(limit); if (m >= 21 * 60 || m <= 4 * 60) store.set('bed', m); }
$('#earlier').onclick = () => move(-1);
$('#later').onclick = () => move(1);
$('#limit').oninput = (e) => { limit = base + e.target.value * STEP; fixed = false; remember(); draw(); };
$('#want').onchange = () => { film = null; fixed = false; passed.clear(); flip(); draw(); };
$('#rest').onchange = draw;
$('#other').onclick = () => { if (film) passed.add(film.slug); film = null; fixed = false; flip(); draw(); };
$('#play').onclick = () => { const now = Date.now(); start(film, now); };
$('#pause').onclick = () => { const now = Date.now(); if (watch.pausedAt) { watch.held += now - watch.pausedAt; watch.pausedAt = null; } else watch.pausedAt = now; store.set('watch', watch); draw(); };
const quit = () => { watch = null; film = null; store.set('watch', null); draw(); };
$('#stop').onclick = quit;
$('#yes').onclick = () => { store.set('seen', [{ slug: watch.slug, title: watch.title, on: new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10) }, ...store.get('seen', []).filter((s) => s.slug !== watch.slug)].slice(0, 300)); quit(); drawSeen(); };
$('#no').onclick = quit;
$('#join').onclick = () => start(party.film, party.at);
$('#mine').onclick = () => { film = null; fixed = false; clearUrl(); draw(); };

function drawSeen() {
  const list = store.get('seen', []); $('#seen').hidden = !list.length;
  $('#seen-list').replaceChildren(...list.map((s) => {
    const li = document.createElement('li'); const a = document.createElement('a'); a.textContent = s.title; a.href = `m/${encodeURI(s.slug)}/`;
    const t = document.createElement('span'); const [, m, d] = s.on.split('-').map(Number); t.textContent = `${m}월 ${d}일`;
    const b = document.createElement('button'); b.type = 'button'; b.textContent = '지우기'; b.setAttribute('aria-label', `${s.title} 지우기`);
    b.onclick = () => { store.set('seen', store.get('seen', []).filter((x) => x.slug !== s.slug)); drawSeen(); };
    li.append(a, t, b); return li;
  }));
}

let askAt;
const drawAsk = () => { set('#ask-at', say(askAt)); set('#ask-end', `둘 다 ${say(askAt + film.min * MIN)}에 끝납니다.`); };
$('#ask').onclick = () => { fixed = true; askAt = Math.ceil((Date.now() + 10 * MIN) / (5 * MIN)) * 5 * MIN; drawAsk(); $('#ask-box').showModal(); };
$('#ask-early').onclick = () => { if (askAt - 5 * MIN > Date.now()) askAt -= 5 * MIN; drawAsk(); };
$('#ask-late').onclick = () => { askAt += 5 * MIN; drawAsk(); };
$('#ask-close').onclick = () => $('#ask-box').close();
$('#ask-send').onclick = async () => {
  const link = new URL(`./?m=${encodeURIComponent(film.slug)}&at=${askAt / 1000}`, location.href.split('?')[0]).href;
  const text = `${say(askAt)}에 〈${film.title}〉 같이 틀래? ${say(askAt + film.min * MIN)}에 끝나.`;
  $('#ask-box').close();
  if (navigator.share) { try { await navigator.share({ text, url: link }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(`${text}\n${link}`); set('#said', '초대장을 복사했습니다. 대화창에 붙여 넣으세요.'); } catch { set('#said', `이 주소를 보내 주세요: ${link}`); }
};

const wanted = url.searchParams.get('q');
if (wanted && questions.has(wanted)) $('#want').value = wanted;
if (store.get('watch', null) && party) party = null;
drawSeen(); draw(); setInterval(draw, 1000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) draw(); });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
