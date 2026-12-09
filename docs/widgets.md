# 위젯과 테마 넓히기

홈의 위젯과 앱의 테마를 더하는 방법이다. 화면 동작은 [design.md](design.md), 색과 모양의 규칙은 [DESIGN.md](../DESIGN.md)에 있다.

## 위젯

위젯 하나는 `registerWidget({...})` 한 번이다. 기본 위젯(시계, 날씨, 일정, 메모, 기기, 노트, 진행 중인 프로젝트, 정리 전)은 공통 도우미와 함께 `src/web/home.js`에 있고, 새 위젯은 `src/web/widgets/<이름>.js` 파일 하나로 더한다. 파일은 `index.html`에서 `home.js` 다음에 불러오고(`<script src="/widgets/<이름>.js">`), core 가 `/widgets/*.js`를 그대로 내준다. 홈은 모든 스크립트가 돈 뒤(`DOMContentLoaded`) 그려지므로 파일의 위젯도 처음부터 보인다.

```js
registerWidget({
  id: "note",               // 종류. 배치에 저장되는 이름이라 바꾸지 않는다
  name: "핀 노트",           // 위젯 추가와 접근성 이름
  note: "…",                // 위젯 추가에 한 줄
  icon: PIN_PATH,           // 라벨의 아이콘: Material Symbols(Rounded) 이름. src/web/symbols.js 에 있는 것, 없으면 거기에 더한다
  sizes: ["wide", "large", "small"], // 첫 번째가 기본 크기
  needs: ["notes"],         // 여러 위젯이 같이 쓰는 데이터(SOURCES): 한 번만 읽는다
  load: (config) => fetch(…).then((r) => r.json()), // 이 위젯만의 데이터: 놓인 위젯마다 읽어 dash.items[id] 에
  multi: true,              // 홈에 여러 번, 저마다 config 로
  add: { label: "노트 고르기", go: () => showTab("notes") }, // 더하기 전에 고를 것이 있으면 위젯 추가의 버튼
  options: { view: { name: "보기", choices: { body: "본문", outline: "목차" }, sizes: ["wide", "large"] } }, // 아래 '보여 주는 방식'
  render(size, item) { return { key, body, open, cls }; },  // key 가 바뀔 때만 다시 그린다(누르는 중에 다시 그리면 탭을 잃는다)
  settings: () => [h2, group, note],                        // 설정 › 위젯에 들어갈 부분
});
```

- 공유 데이터: `SOURCES`(`home.js`)에 `notes`(`/api/notes`), `weather`, `calendar`가 있다. 위젯이 `needs`로 이름을 대면 홈에 놓인 위젯이 필요로 하는 것만 읽고, 결과는 `dash.notes`처럼 같은 이름으로 둔다. `undefined`는 읽는 중, `null`은 못 읽음이다. `load`가 준 것(`dash.items[id]`)도 같다. 못 읽은 것은 `failed(id)`로 그린다. "불러오지 못했어요"와 다시 시도가 나오고, 누르면 못 읽은 위젯이 잠깐 "불러오는 중…"이었다가 홈을 다시 읽는다. 다시 읽어도 소용없는 경우는 따로 구분한다. 핀 노트는 없어진 노트(404)를 `false`로 두고 다시 시도 없이 알린다.
- 그리기 도우미: `wLabel(id, 글, 아이콘)`, `wText(class, 글)`, `wFill()`, `wList(rows)`, `noteButton(노트, 아랫줄)`. 글자 크기는 `w-big`(큰 숫자), `w-mid`, `w-sub`(muted), 줄 수 제한은 `w-clip`(두 줄), `w-excerpt`(`--lines`). 색은 테마의 토큰(`--surface`, `--bg`, `--muted`…)만 쓴다. 그래야 모든 테마와 리퀴드 글래스에서 맞는다.
- 칸 크기: 격자는 자기 폭에 따라 2, 3, 4, 6칸이 되고, 칸 하나는 어느 화면에서나 가로세로 150~235px쯤다(넓게는 칸 둘과 틈 12px, 크게는 그 제곱). 가장 작은 칸(150px)에서도 글이 반쯤 잘려 보이지 않게 만든다. `wList`는 들어가는 줄만 온전히 보여 주므로(넘치는 줄은 보이지 않는 옆 단으로 넘어간다) 줄을 넛넉히 주어도 된다. 한 줄에 두어야 하는 글은 `white-space: nowrap`과 말줄임표를 준다.
- 서버 데이터가 새로 필요하면 `src/server.ts`에 GET 경로를 두고, 설정이 필요하면 `src/settings.ts`에 키와 검증을 더한다(날씨의 `place`, 일정의 `calendarSource`, `calendarUrl`, `googleCalendars`).
- 배치는 이 기기의 `localStorage`(`kkachi.dash`)에 `{ id, type, size, config }`의 목록으로 남는다. `id`는 놓인 위젯 하나의 이름(핀 노트는 `note:<경로>`), `type`은 위 `id`다. 예전 형식 `[type, size]`도 그대로 읽는다. 모르는 종류는 빠진다.
- 위젯을 넣고 빼는 함수: `addToDash(item)`(맨 앞에), `changeItem(id, (item) => 바뀐 item)`(저장하고 그 자리에 다시 그린다), `removeItem(id)`, `saveDash(list)`, `dashLayout()`.
- 위젯을 길게 누르면 나오는 메뉴(크기, 위젯 편집, 홈 편집, 위젯 제거)와 위젯 편집 시트는 모든 위젯에 저절로 생긴다. 시트에는 `sizes`가 둘 이상이면 크기, 그리고 지금 크기에서 고를 수 있는 `options`가 나온다.

예로 `src/web/widgets/note.js`(핀 노트)가 있다. 노트 화면의 홈에 고정이 `{ id: "note:<경로>", type: "note", size: "wide", config: { path } }`를 맨 앞에 넣고, 위젯은 `/api/note`로 노트를 읽어 제목과 첫 줄들(또는 목차)을 보여 준다.

## 보여 주는 방식 (options)

위젯 편집에서 고르는 것은 그 위젯이 데이터를 어떻게 늘어놓는지다. `options`의 키 하나가 시트의 선택 하나이고, 고른 값은 배치의 `config`에 남는다. `choices`의 처음이 기본이고, `sizes`를 적으면 그 크기에서만 나온다(다른 크기에서는 시트가 "넓게·크게에서 보여 줄 것을 더 고를 수 있어요"라고 알려 준다). 그리는 쪽은 `optionOf(item, "키")`로 읽는다. `config`가 바뀌면 위젯이 다시 그려지므로 `key`에 따로 넣지 않아도 된다.

| 위젯 | 선택 | 크기 |
|---|---|---|
| 시계 | 종류: 아날로그 / 디지털 | 모두 |
| 날씨 | 예보: 시간별 / 며칠(넓게는 닷새를 가로로, 크게는 날마다 최저~최고 막대) | 넓게, 크게 |
| 일정 | 보기: 목록 / 다음 일정(다음 하나를 크게, 그다음을 아래에). 어느 쪽이든 기간과 상관없이 가장 빠른 일정을 칸에 들어가는 만큼(서버는 20개까지) | 넓게, 크게 |
| 노트 | 보기: 최근 노트 / 보관함(보관함마다 개수, 그래프와 같은 색) | 모두 |
| 기기 | 보여 줄 기기: 모두 / 켜진 것만 | 넓게, 크게 |
| 핀 노트 | 보기: 본문 / 목차(제목 아래 ##, ### 제목들. 없으면 본문) | 넓게, 크게 |

## 테마

토큰은 `src/web/tokens.css` 한 곳에 있다. 테마 하나는 Codex 앱의 테마처럼 세 색이다. 바탕(`bg`), 글자(`ink`), 강조(`accent`)를 밝을 때(`--l-*`)와 어두울 때(`--d-*`) 따로 적는다. 나머지는 `:root, [data-look]` 블록이 `color-mix(in oklab, …)`로 섞어 만든다. 카드(`surface`)는 바탕에 글자를 4%(어두울 때 6.5%), 선(`line`)은 11%(16%), 흐린 글자(`muted`)는 글자 66%(70%), 강조 바탕(`accent-soft`)은 강조 9%(16%)를 섞는다. 어느 쪽 색이 보일지는 `color-scheme`이 정한다. 폰 설정을 따르고, 설정 › 외형 › 화면에서 고르면 `data-theme`이 그 기기에서 덮는다. iOS 17.5 미만은 `light-dark()`를 모르므로 지원하지 않는다.

테마는 설정 › 외형 › 테마에서 고른다. 서버 설정(`look`)이라 기기 화면도 같은 테마를 쓰고(`/api/lang`이 알려 준다), 고른 테마는 페이지의 `data-look`이 된다. 카드를 누르면 테마 고르기(`src/web/looks.js`)가 열린다. 아이폰 배경화면을 고르듯 테마를 전체 화면으로 넘겨 보는 화면이고, 페이지마다 이 기기의 위젯이 놓인 홈이 그 테마로 보인다. 적용을 눌러야 바뀐다. 지금 있는 테마는 까치(기본, 홍시), Claude, Codex, Linear, Notion, GitHub, Catppuccin, Dracula, Tokyo Night, Nord, Solarized, Gruvbox다. 원래 색이 글자로 쓰기에 흐린 테마는 강조 색을 밝을 때 조금 어둡게, 어두울 때 조금 밝게 맞췄다.

테마가 더 정할 수 있는 것:

- `--l-mute`, `--d-mute`: 흐린 글자에 섞는 글자 비율. 글자가 연한 테마(Catppuccin, Tokyo Night, Solarized…)는 높여서 4.5:1을 넘긴다.
- `--l-danger`, `--d-danger`: 그 테마 바탕에서 읽히는 빨강.
- `--look-font`: 앱 전체 글꼴(Codex, Linear, Notion, GitHub은 시스템 글꼴).
- `--look-prose`: 제목, 까치의 답, 노트 본문의 글꼴(Claude는 명조). 웹 글꼴이 필요하면 `app.js`의 `LOOK_FONT`에 주소를 적는다. 그 테마를 고를 때만 불러온다.

### 테마를 더하려면

1. `tokens.css`에 `[data-look=<이름>] { --l-bg; --l-ink; --l-accent; --d-bg; --d-ink; --d-accent }` 블록을 넣는다.
2. `src/settings.ts`의 `LOOKS`와 `app.js`의 `LOOK_NAME`에 같은 순서로 이름을 더한다.
3. `services/devices/device.html`에 같은 이름의 블록을 어두울 때 세 색(과 `--d-mute`, `--d-danger`)으로 넣는다. 기기 서비스는 따로 떼어 돌 수 있어 토큰을 직접 들고 있다.
4. `bun test tests/tokens.test.ts`가 통과할 때까지 강조 색과 흐린 글자 비율을 맞춘다.

## 리퀴드 글래스

설정 › 외형의 스위치다. 이 기기에만 남고(`kkachi.glass`), 켜면 페이지에 `data-glass`가 붙는다. 어느 테마에서나 같은 방식이다. 테마 고르기의 미리보기에도 붙어서 같은 규칙으로 그려진다. `tokens.css`의 `[data-glass]`가 바탕(`bg`)과 카드(`surface`)를 반투명한 유리로 바꾸고(밝을 때 흰 유리, 어두울 때 밝은 유리), 페이지는 벽(`--wall`)이 되어 양옆에서 강조 색의 빛(`--glow`)을 받는다. `index.html`은 유리의 윗변에 빛(`--edge`)과 부드러운 그림자를 주고, 폰에서는 탭 막대가 페이지 위에 뜬 유리판이 된다. 유리 위의 글자는 바뀌지 않는다. 그래서 빛은 은은하게만 깐다.

유리다운 느낌은 재질과 움직임에서 온다. 모두 CSS라 아이폰(WebKit)에서도 그대로다.

- 테두리 빛(`--rim`): 윗변이 가장 밝고 둘레는 엷게, 아랫변은 엷은 그늘이라 두께가 보인다.
- 광택(`--sheen`): 유리의 윗부분에 비스듬히 내려오는 빛.
- 뜬 느낌(`--lift`): 붙은 그림자와 넓고 부드러운 그림자.
- 누를 때: 위젯과 탭은 살짝 눌렸다가 놓으면 스프링처럼 되돌아온다(`--spring`).
- 폰의 뜬 탭 막대: 지금 탭은 유리 방울(`.tab-drop`, `app.js`의 `moveDrop`) 위에 있다. 다른 탭을 고르면 방울이 길게 늘어나며 달려가 살짝 출렁이며 멈추고, 그 탭 아이콘이 부풀었다 돌아온다.
- 탭 막대와 홈의 입력창은 그 밑으로 지나가는 것을 흐리게 비춘다.

Chromium(안드로이드, 데스크톱)에서는 뜬 탭 막대와 홈의 입력창이 뒤의 내용을 가장자리에서 실제로 굴절시킨다(`data-refract`, `looks.js`의 `setRefraction`). 크기와 모서리에 맞는 변위 지도를 캔버스로 만들어 SVG `feDisplacementMap`에 넣고, `backdrop-filter: url(#…)`로 쓴다. 크기가 바뀌면 다시 만든다. Safari와 Firefox는 `backdrop-filter` 안의 SVG 필터를 무시하므로(WebKit bug 245510) Chromium에서만 켠다.

리퀴드 글래스 라이브러리는 쓰지 않았다. 검토한 것은 liquidGL, simple-liquid-glass, glass-hq, liquid-glass-react 등이다. 아이폰에서 굴절을 내려면 페이지를 직접 그려 WebGL 스냅샷을 만들어야 한다. 홈에 올려 시험하자 세 가지 문제가 나왔다.

- 까치는 창이 아니라 패널이 스크롤하는데, 라이브러리는 창 스크롤만 따라간다. 그래서 스크롤한 뒤 렌즈가 지난 내용을 보여 주었다.
- 첫 캡처에 2~3초가 걸렸고, 메인 스레드가 최대 0.5~1.9초 멈춘다.
- 내용이 바뀔 때마다 다시 캡처해야 한다.

`tests/tokens.test.ts`가 지킨다: 모든 테마가 밝을 때와 어두울 때 글자 4.5:1(본문, 흐린 글자, 링크, 기억함 칩, 고른 칸, 녹음 중 마이크, 버튼, 오류), 표시 3:1(지금 탭, 고른 라디오)을 넘는지 본다. 유리를 켰을 때 벽, 빛이 가장 센 곳, 그 위에 놓인 유리에서도 글자가 4.5:1을 넘는지 본다. 테마 목록이 `LOOKS`, `LOOK_NAME`과 같은지, 기기 화면이 섞은 어두운 색이 `tokens.css`와 같은지도 본다. 색 계산은 `tests/colors.ts`가 CSS의 `var()`, `light-dark()`, `color-mix()`를 그대로 따라 한다.
