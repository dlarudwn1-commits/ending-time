// 정적 화면
import { span } from '../site/lib/night.js';
export const TITLE = '엔딩은 몇 시';
export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const day = (d) => { const [y, m, n] = d.split('-').map(Number); return `${y}년 ${m}월 ${n}일`; };
const RATING = { All: '전체 관람가', 12: '12세 이상 관람가', 15: '15세 이상 관람가', 'Adults only': '청소년 관람불가' };
const gen = (path) => `https://www.genrank.com/ko-kr/${path}`;
export const sub = (f) => [f.year && `${f.year}년`, f.countries?.slice(0, 2).join('·'), `${f.min}분`, RATING[f.rating]].filter(Boolean).join(', ');

export function layout({ title, desc, path, up, body, base, script, cls = 'page', image = 'og.png' }) {
  return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${base}${path}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${base}${path}">
<meta property="og:image" content="${base}${image}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#4A0D18">
<link rel="icon" href="${up}icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="${up}icon-192.png">
<link rel="manifest" href="${up}app.webmanifest">
<link rel="stylesheet" href="${up}fonts.css">
<link rel="stylesheet" href="${up}style.css">
</head>
<body class="${cls}">
<a class="skip" href="#main">본문으로 건너뛰기</a>
${body}
${script ? `<script type="module" src="${up}${script}"></script>` : ''}
</body>
</html>
`;
}
const top = (up) => `<header class="top"><a class="mark" href="${up}">${TITLE}</a><nav><a href="${up}films/">영화 전부</a><a href="${up}about/">자료 안내</a></nav></header>`;
export const foot = (up, d) => `<footer><p>출처: <a href="https://www.genrank.com/ko-kr">GenRank.com</a> (${day(d.week)} 주 측정). 상영 시간: <a href="https://www.wikidata.org/">위키데이터</a> (${day(d.checkedAt)} 확인).</p><p>‘끝’은 엔딩 크레딧까지입니다. 광고 시간은 넣지 않았습니다. <a href="${up}about/">자료 안내</a></p></footer>`;

export function home(d, base) {
  const groups = Map.groupBy(d.questions.filter((q) => q.pick), (q) => q.categoryName);
  const first = d.example;
  return layout({ title: `${TITLE} | 지금 틀면 언제 끝나나`, desc: 'AI가 추천한 영화를 끝나는 시각으로 고릅니다. 자야 할 시각을 정하면 그 전에 끝나는 영화와 늦어도 틀어야 하는 시각을 알려 줍니다.', path: '', up: './', base, script: 'app.js', cls: 'home', body: `<header class="top"><a class="mark" href="./">${TITLE}</a><nav><a href="films/">영화 전부</a><a href="about/">자료 안내</a></nav></header>
<main id="main">
<section class="screen" aria-live="polite" aria-atomic="true">
<div class="card" id="card">
<p class="lead" id="lead">지금 틀면</p>
<h1><span class="when"><span id="word">밤</span> <b id="time">--:--</b></span><span class="end">끝</span></h1>
<p class="film"><a id="film" href="m/${encodeURI(first.slug)}/">${esc(first.title)}</a></p>
<p class="sub" id="sub">${esc(sub(first))}</p>
<p class="last" id="last"></p>
</div>
<div class="reel" aria-hidden="true"><i id="reel"></i></div>
</section>
<section class="desk" id="choose">
<div class="limit"><label for="limit">몇 시까지 끝나야 하나요?</label><output id="limit-say" for="limit"></output>
<div class="dial"><button type="button" id="earlier" aria-label="10분 앞으로">−</button><input type="range" id="limit" min="0" max="60" step="1"><button type="button" id="later" aria-label="10분 뒤로">+</button></div></div>
<div class="want"><label for="want">어떤 영화가 좋아요?</label>
<select id="want"><option value="">아무거나 좋아요</option>${[...groups].map(([g, qs]) => `<optgroup label="${esc(g)}">${qs.map((q) => `<option value="${esc(q.slug)}">${esc(q.text)}</option>`).join('')}</optgroup>`).join('')}</select></div>
<label class="rest"><input type="checkbox" id="rest"> 중간에 10분 쉴게요</label>
<div class="do"><button type="button" class="go" id="play">틀었어요</button><button type="button" id="other">다른 영화</button><button type="button" id="ask">같이 보자고 하기</button></div>
<p class="from" id="from"></p>
<p class="from"><a id="source" href="https://www.genrank.com/ko-kr">GenRank에서 이 질문의 답 보기</a></p>
<p class="from"><a id="where" href="https://search.naver.com/">볼 수 있는 곳 찾기</a></p>
<p class="said" id="said" role="status"></p>
</section>
<section class="desk" id="watching" hidden>
<p class="left" id="left"></p>
<div class="do"><button type="button" class="go" id="pause">멈췄어요</button><button type="button" id="stop">그만 볼래요</button></div>
<p id="hint">멈춘 만큼 끝나는 시각이 뒤로 갑니다. 화면을 닫아도 이어집니다.</p>
</section>
<section class="desk" id="finished" hidden><p class="left">끝까지 보셨나요?</p><div class="do"><button type="button" class="go" id="yes">다 봤어요</button><button type="button" id="no">다음에 이어 볼래요</button></div></section>
<section class="desk" id="together" hidden><p class="left" id="together-say"></p><div class="do"><button type="button" class="go" id="join">같이 틀었어요</button><button type="button" id="mine">내 영화 고르기</button></div></section>
<dialog id="ask-box" aria-labelledby="ask-title"><h2 id="ask-title">몇 시에 같이 틀까요?</h2><p class="ask-time"><button type="button" id="ask-early" aria-label="5분 앞으로">−</button><b id="ask-at"></b><button type="button" id="ask-late" aria-label="5분 뒤로">+</button></p><p id="ask-end"></p><div class="do"><button type="button" class="go" id="ask-send">초대장 보내기</button><button type="button" id="ask-close">닫기</button></div></dialog>
<section class="seen" id="seen" hidden><h2>끝까지 본 영화</h2><ul id="seen-list"></ul></section>
<section class="why"><h2>제목은 AI가, 끝나는 시각은 여기서</h2><p>GenRank.com은 매주 여러 AI에 “${esc(d.questions[0].text)}” 같은 질문을 합니다. 그 질문에는 지금이 몇 시인지, 언제 자야 하는지가 없습니다. 영화 질문 ${d.questions.length}개의 답에 나온 ${d.films.length}편에 상영 시간을 붙여, 오늘 밤에 맞는 영화로 바꿨습니다. 밤 10시에 틀면 그중 ${d.films.filter((f) => f.min > 120).length}편은 자정을 넘깁니다.</p></section>
</main>
${foot('./', d)}
<script type="application/json" id="data">${JSON.stringify({ films: d.films.map((f) => ({ slug: f.slug, title: f.title, min: f.min, sub: sub(f), known: f.known && f.rating !== 'Adults only', year: f.year, q: f.questions.map((x) => x.slug) })), questions: d.questions.map((q) => [q.slug, q.text]) }).replace(/</g, '\\u003c')}</script>` });
}

const hhmm = (m) => { const h = Math.floor(m / 60) % 24; const w = h === 0 || h >= 21 ? '밤' : h < 6 ? '새벽' : h < 18 ? '오후' : '저녁'; return m % 1440 === 0 ? '자정' : `${w} ${h % 12 || 12}:${String(m % 60).padStart(2, '0')}`; };
export const lastStart = (min) => hhmm(1440 - min);

export function filmPage(f, d, base) {
  const starts = [19, 20, 21, 21.5, 22, 22.5, 23].map((h) => h * 60);
  return layout({ title: `${f.title}, 지금 틀면 몇 시에 끝날까 | ${TITLE}`, desc: `${f.title}(${sub(f)})을 자정 전에 끝내려면 ${lastStart(f.min)}까지 틀어야 합니다. 트는 시각별 끝나는 시각.`, path: `m/${encodeURI(f.slug)}/`, up: '../../', base, script: 'film.js', image: `m/${encodeURI(f.slug)}/og.png`, body: `${top('../../')}
<main id="main" data-min="${f.min}">
<section class="screen"><div class="card"><p class="lead" id="lead">자정에 끝내려면</p><h1><span class="when" id="big">${lastStart(f.min)}</span><span class="end" id="tail">시작</span></h1><p class="film">${esc(f.title)}</p><p class="sub">${esc(sub(f))}</p></div></section>
<section class="sheet"><p class="do"><a class="go" href="../../?m=${encodeURIComponent(f.slug)}">이 영화로 정하기</a><a href="https://search.naver.com/search.naver?query=${encodeURIComponent(`${f.title} 영화 ${f.year ?? ''} 볼 수 있는 곳`)}">볼 수 있는 곳 찾기</a></p>
${f.long ? `<p>${f.long}분짜리 다른 판본도 있습니다. 여기서는 ${f.min}분으로 셈했습니다.</p>` : ''}
<h2>몇 시에 틀면 몇 시에 끝나나</h2>
<table><thead><tr><th scope="col">트는 시각</th><th scope="col">끝나는 시각</th><th scope="col">10분 쉬면</th></tr></thead><tbody>${starts.map((s) => `<tr><td>${hhmm(s)}</td><td><b>${hhmm(s + f.min)}</b></td><td>${hhmm(s + f.min + 10)}</td></tr>`).join('')}</tbody></table>
<h2>이 영화가 나온 질문</h2>
<ul>${f.questions.map((q) => `<li><a href="../../q/${esc(q.slug)}/">${esc(q.text)}</a> <span>AI ${q.of}개 가운데 ${q.answers}개의 답, <a href="${gen('q/' + q.slug)}">GenRank에서 보기</a></span></li>`).join('')}</ul>
<p>답에 나온 횟수이며 영화의 점수가 아닙니다. <a href="${gen(`e/${encodeURI(f.slug)}`)}">GenRank에서 이 영화 보기</a></p>
<p>상영 시간 출처: <a href="https://www.wikidata.org/wiki/${f.qid}">위키데이터 ${f.qid}</a>${f.wiki ? `, 줄거리는 <a href="${esc(f.wiki)}">위키백과</a>` : ''}</p></section>
</main>
${foot('../../', d)}` });
}

const rows = (films, up) => `<ul class="films">${films.map((f) => `<li><a href="${up}m/${encodeURI(f.slug)}/">${esc(f.title)}</a><span>${esc(sub(f))}</span><b>${lastStart(f.min)}까지</b></li>`).join('')}</ul>`;

export function questionPage(q, d, base) {
  const films = d.films.filter((f) => f.questions.some((x) => x.slug === q.slug)).sort((a, b) => a.min - b.min);
  return layout({ title: `${q.text} 자정 전에 끝나는 영화로 | ${TITLE}`, desc: `AI가 말한 영화 ${films.length}편을 짧은 것부터. 자정 전에 끝내려면 늦어도 몇 시에 틀어야 하는지 함께 적었습니다.`, path: `q/${q.slug}/`, up: '../../', base, body: `${top('../../')}
<main id="main"><section class="sheet"><h1>${esc(q.text)}</h1><p class="fact">밤 10시에 틀면 ${films.length}편 가운데 <b>${films.filter((f) => f.min <= 120).length}편</b>${films.filter((f) => f.min <= 120).length * 2 < films.length ? '만' : '이'} 자정까지 끝납니다.</p><p>자정 전에 끝내려면 이 시각까지는 틀어야 합니다. 짧은 영화부터 적었고, 좋은 순서가 아닙니다.</p>
${q.pick ? `<p class="do"><a class="go" href="../../?q=${encodeURIComponent(q.slug)}">지금 틀면 맞는 영화 찾기</a></p>` : ''}
${rows(films, '../../')}
<p>AI ${q.answers}개의 답에 나온 이름 가운데 상영 시간을 확인한 ${films.length}편입니다. <a href="${gen('q/' + q.slug)}">GenRank에서 이 질문의 답 보기</a> (${day(d.week)} 주 측정) <a href="${gen('c/' + q.category)}">GenRank의 ${esc(q.categoryName)} 분야</a></p></section></main>
${foot('../../', d)}` });
}

export function filmsPage(d, base) {
  const bands = [[0, 90, '한 시간 반 안에 끝나는 영화'], [90, 120, '두 시간 안에 끝나는 영화'], [120, 150, '두 시간 반 안에 끝나는 영화'], [150, 999, '두 시간 반을 넘는 영화']];
  return layout({ title: `길이로 보는 영화 ${d.films.length}편 | ${TITLE}`, desc: '자정 전에 끝내려면 늦어도 몇 시에 틀어야 하는지, 영화마다 적었습니다.', path: 'films/', up: '../', base, body: `${top('../')}
<main id="main"><section class="sheet"><h1>자정 전에 끝내려면</h1><p>영화마다 늦어도 틀어야 하는 시각입니다. 짧은 영화부터 적었습니다.</p>
${bands.map(([a, b, t]) => { const l = d.films.filter((f) => f.min > a && f.min <= b).sort((x, y) => x.min - y.min || x.title.localeCompare(y.title, 'ko')); return l.length ? `<details${a === 0 ? ' open' : ''}><summary>${t} <span>${l.length}편</span></summary>${rows(l, '../')}</details>` : ''; }).join('')}
<h2>질문으로 보기</h2><ul>${d.questions.map((q) => `<li><a href="../q/${esc(q.slug)}/">${esc(q.text)}</a></li>`).join('')}</ul></section></main>
${foot('../', d)}` });
}

export function aboutPage(d, base) {
  return layout({ title: `자료 안내 | ${TITLE}`, desc: '영화 이름과 상영 시간을 어디서 가져오고 언제 고치는지, 무엇이 틀릴 수 있는지 적었습니다.', path: 'about/', up: '../', base, body: `${top('../')}
<main id="main"><section class="sheet"><h1>자료 안내</h1>
<h2>영화 이름</h2><p>GenRank.com이 매주 여러 AI에 같은 영화 질문을 하고 답에 나온 이름을 모읍니다. 그중 영화 분야 질문 ${d.questions.length}개의 이름 ${d.asked}개를 썼습니다. ${day(d.week)} 주 측정이며, 월요일마다 새로 읽습니다. AI가 쓴 답의 글은 저장하지 않습니다.</p>
<h2>상영 시간</h2><p>위키데이터(누구나 쓸 수 있는 CC0 자료)에서 ${day(d.checkedAt)}에 확인했습니다. 이름 ${d.asked}개 가운데 ${d.films.length}편의 길이를 찾았습니다. 나머지는 감독이나 방송사 이름, 시리즈, 길이가 없는 영화, 같은 제목이 여럿이라 가리지 못한 영화, 개봉한 지 반년이 안 됐을 수 있는 영화여서 뺐습니다. 갓 개봉한 영화는 적힌 길이가 임시값인 때가 있습니다.</p>
<p>‘아무거나 좋아요’에서는 한 질문에 AI 세 개 이상이 함께 말한 영화만 보여 주고, 청소년 관람불가로 적힌 영화는 뺍니다. 덜 알려진 영화는 질문을 고르면 나옵니다.</p>
<h2>틀릴 수 있는 것</h2><ul><li>상영 시간은 자원봉사자가 적은 값이라 실제와 몇 분 다를 수 있습니다.</li><li>확장판처럼 훨씬 긴 판본이 따로 있으면 짧은 판본으로 셈하고 영화 화면에 적었습니다.</li><li>광고, 끊김, 앞부분 건너뛰기는 셈에 없습니다.</li><li>어느 서비스에서 볼 수 있는지는 모릅니다. ‘볼 수 있는 곳 찾기’는 네이버 검색으로 이어집니다.</li><li>관람 등급은 자료에 있는 영화만 적었습니다. 아이와 볼 때는 따로 확인해 주세요.</li></ul>
<h2>내 정보</h2><p>자는 시각, 보는 중인 영화, 끝까지 본 영화는 이 기기에만 저장합니다. 초대장 주소에는 영화와 트는 시각만 들어갑니다.</p>
<h2>제목이 같은 영화</h2><p>답에 적힌 개봉 연도와 나라로 가리고, 그래도 여럿이면 훨씬 널리 알려진 쪽을 씁니다. 화면에 연도를 함께 적었으니 찾는 영화가 맞는지 확인해 주세요.</p></section></main>
${foot('../', d)}` });
}
