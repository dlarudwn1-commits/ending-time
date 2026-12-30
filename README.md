# 엔딩은 몇 시

지금 틀면 몇 시에 끝나는지로 영화를 고르는 웹앱입니다. AI가 추천한 영화에 상영 시간을 붙여, 자야 할 시각 전에 끝나는 영화와 늦어도 틀어야 하는 시각을 알려 줍니다.

| 고르기 | 보는 중 | 같이 보기 |
|---|---|---|
| ![고르기](docs/home.png) | ![보는 중](docs/watch.png) | ![같이 보기](docs/invite.png) |

## 하는 일
- 몇 시까지 끝나야 하는지 정하면, 그 시각에 가장 가깝게 끝나는 영화를 한 편씩 보여 줍니다.
- 틀고 나서 멈추면 끝나는 시각이 함께 밀립니다. 화면을 닫아도 이어집니다.
- 초대장을 보내면 떨어져 있는 사람과 같은 시각에 끝나게 볼 수 있습니다. 늦게 연 사람에게는 몇 분 자리부터 틀지 알려 줍니다.
- 끝까지 본 영화는 다시 나오지 않습니다.

## 자료
- 영화 이름: [GenRank.com](https://www.genrank.com/ko-kr) API v2의 영화 분야 질문. 매주 월요일에 읽습니다. 답변 원문은 저장하지 않습니다.
- 상영 시간, 개봉 연도, 나라: [위키데이터](https://www.wikidata.org/)(CC0).
- 같은 제목의 영화를 가리지 못하거나, 길이가 없거나, 개봉한 지 반년이 안 됐을 수 있으면 뺍니다.
- 자료를 받지 못한 주에는 마지막으로 받은 자료로 화면을 만듭니다.

## 만들기
```
npm ci
npm test
npm run build            # dist/
GENRANK_API_KEY=… npm run fetch:ai
npm run fetch:runtime
node scripts/check-screens.mjs   # Playwright가 있을 때
```
키는 GitHub Actions의 Secret `GENRANK_API_KEY`에만 두며 화면에는 들어가지 않습니다. 저장소 변수 `PAGES_ON`이 `true`일 때만 GitHub Pages에 올립니다.

글꼴: 송명, 고운돋움 (SIL Open Font License 1.1)
