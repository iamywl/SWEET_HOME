# R6 링크 무결성 · 구조 검증 리포트 (`web/` 정적 시뮬레이터)

- **검토일시**: 2026-12-20 (대상 시뮬레이터 기준일: 2026-12-19)
- **검토 대상**: `/home/ywlee/SWEETHOME/web/` 전체 (`index.html`, `styles.css`, `engine.js`, `app.js`, `test_engine.js`)
- **검토 결과 요약**: 깨진 상대 링크 0건, 누락 DOM ID 0건, 리다이렉트 URL 0건, JS 구문/테스트 오류 0건, SH 공식 사명(`서울주택도시개발공사`) 일치 및 XSS 무결성 양호. 다만 `engine.js`의 `0` 입력 Falsy 폴백 버그(`||`) 및 `NaN` 전파, 내부 `.md` 링크의 동일 탭 이탈·3중 경로 중복, ARIA 탭 속성 미완결 등 경미한 구조·완결성 보완 사항이 확인되어 `MINOR_FIX` 판정.

---

## 1. 검토 페르소나 및 검증 범위

- **검토 페르소나**: **R6_링크무결성_구조검증관 (URL Integrity & Completeness Verifier)**
- **정독 완료 파일 (총 5개, 전체 라인 열람)**:
  - `/home/ywlee/SWEETHOME/web/index.html` (424 lines)
  - `/home/ywlee/SWEETHOME/web/styles.css` (423 lines)
  - `/home/ywlee/SWEETHOME/web/engine.js` (1,026 lines)
  - `/home/ywlee/SWEETHOME/web/app.js` (574 lines)
  - `/home/ywlee/SWEETHOME/web/test_engine.js` (252 lines)
- **핵심 검증 범위**:
  1. 검색 리다이렉트 URL(`vertexaisearch`, `grounding-api-redirect`) 혼입 여부 전수 스캔
  2. `index.html` 상대 경로(`href`/`src`), `app.js` `PERSONA_FILES`·폴백 경로, `engine.js` `personaRecs` 파일 경로의 실존 디스크 파일 매핑 전수 검증
  3. `index.html`의 모든 `id`·`for`·`data-tab`·`data-preset`과 `app.js`의 `$('...')`·`PRESETS` 간 1:1 매칭, HTML 태그 중첩 무결성, CSS 클래스 커버리지, Node 구문 검사 및 단위 테스트 실행
  4. `index.html` 외부 `https://` 공식 포털 18개 링크 전수 `curl` 응답(HEAD + 브라우저 UA GET + HTTP/1.1 + 실제 `<title>` 확인 + DNS 확인)
  5. 임시 로컬 HTTP 서버(`python3 -m http.server`) 기동 → 정적 자산 및 상대 문서 HTTP 200 서빙 확인 후 즉시 종료
  6. XSS/HTML 안전성(`innerHTML` 싱크, `target="_blank"` `rel="noopener noreferrer"`, 비정상 입력·DOM 모의 렌더링 테스트) 및 SH 공식 사명(`서울주택도시개발공사`) 표기 대조

---

## 2. 실행한 검증 도구/명령어 및 결과 증적

### 2.1 리다이렉트 URL 탐지 · JS 구문 검사 · 단위 테스트 · SH 사명 확인

```bash
grep -rnE "vertexaisearch|grounding-api-redirect" /home/ywlee/SWEETHOME/web/ ; echo "EXIT_CODE=$?"
node --check /home/ywlee/SWEETHOME/web/engine.js && node --check /home/ywlee/SWEETHOME/web/app.js && node --check /home/ywlee/SWEETHOME/web/test_engine.js
node /home/ywlee/SWEETHOME/web/test_engine.js
grep -rnE "서울주택도시개발공사|서울주택도시공사|SH공사" /home/ywlee/SWEETHOME/web/
```

- **실행 결과 증적**:
  - `vertexaisearch|grounding-api-redirect`: **0건** (`EXIT_CODE=1`)
  - `node --check`: `engine.js OK`, `app.js OK`, `test_engine.js OK`
  - `node /home/ywlee/SWEETHOME/web/test_engine.js`: **`ALL 12 TESTS PASSED!`** (4대보험 10원 절사·과세보수월액 355만, 2027 요율·월세 1,400만 한도, 중기 감면 제외 시 소멸 0원, 10대 자격, 재직 1개월 미만 WARN, HUG 126%/60%/80%/등록임대/위반건축물/법인사택/왕십리 1위 등 12건 전수 통과)
  - SH 사명 grep 결과: `index.html:404` 1건 `SH 서울주택도시개발공사` 정확 표기, 구사명(`서울주택도시공사`, `SH공사`) **0건**.

### 2.2 Python 전수 무결성 검증 (HTML 태그·상대 경로·DOM ID·CSS·XSS 싱크)

`python3` 스크립트(`html.parser.HTMLParser` + 정규식 전수 대조) 실행 결과:
- **HTML 구조**: Unclosed tags `[]`, Tag errors `[]`, Total HTML IDs `62`, Duplicate IDs `[]`.
- **상대 경로 실존 확인 (총 34개 참조 전수 `OK`, `MISSING: 0`)**:
  - `index.html`: **15/15 OK** (`styles.css`, `engine.js`, `app.js`, `../ROADMAP.md`, `../personas/README.md`, `../personas/P1~P9_*.md`, `../personas/reviews/PERSONA_FRAMEWORK_REVIEW.md`)
  - `app.js`: **10/10 OK** (`PERSONA_FILES` P1~P9 9건 + `../personas/README.md` 폴백 1건)
  - `engine.js`: **9/9 OK** (`recommendNeighborhoodsAndPersonas` 내 `../personas/P*.md` 9건)
- **DOM ID 1:1 매칭**:
  - `app.js` `$('...')` 고유 호출 **56개** vs `index.html` ID: **누락 0건 (`[]`)**
  - 나머지 6개 HTML ID 중 5개(`tab-eligibility`, `tab-hug`, `tab-compare`, `tab-commute`, `tab-checklist`)는 `data-tab`과 1:1 매칭되어 `$(btn.dataset.tab)`로 동적 참조됨.
  - 단 1개 `presetBar` (`index.html:15`)만 `app.js`·`styles.css` 미참조 ID.
  - `PRESETS` 5종 키(`default`, `low_seed_prehire`, `jeonse_independent`, `seoul_safe_new`, `career_raise`)와 `data-preset` 버튼 100% 일치, 내부 18개 필드 키도 모두 `index.html` ID와 일치.
  - `label[for]` 누락 0건.
- **외부 링크 보안 속성**:
  - 총 18개 외부 링크 전원 `https://` 사용 (비-HTTPS 0건), 전원 `target="_blank" rel="noopener noreferrer"` 부여 (미부여 0건).
  - `app.js`, `engine.js`, `styles.css` 내 하드코딩 외부 URL 0건.
- **CSS 클래스**: HTML/JS 사용 클래스 중 `styles.css` 미정의 **0건** (`alert-fail`은 `app.js:349` 동적 바인딩 `bannerClass`로 사용됨).

### 2.3 외부 `https://` 공식 포털 18개 전수 `curl` 검증

`curl -sIL --max-time 6` → 비-200 응답 시 브라우저 UA `GET` (`curl -sSL --max-time 8 -A "Mozilla/5.0 ..."`) + `--http1.1` + DNS/실제 `<title>` 검증 결과:

| # | URL (`index.html`) | `HEAD` 결과 | `GET (브라우저 UA / HTTP1.1)` & 최종 `<title>` | 판정 |
|---|---|---|---|---|
| 01 | `https://nhuf.molit.go.kr` | 405 (HEAD 차단) | **200** `주택도시기금` | 정상 |
| 02 | `https://enhuf.molit.go.kr` | timeout (HEAD 차단) | **200** `enhuf.molit.go.kr:443/landing.html` | 정상 |
| 03 | `https://www.khug.or.kr/jeonse/` | **200** | **200** (`/jeonse/index.jsp` → `HUG 안심전세포털`) | 정상 |
| 04 | `https://www.hf.go.kr` | 405 (301→`bank.hf.go.kr`) | **200** `HF 한국주택금융공사 금융서비스` | 정상 |
| 05 | `https://www.realtyprice.kr` | **200** | **200** `부동산공시가격 알리미` | 정상 |
| 06 | `https://www.iros.go.kr` | timeout (HTTP/2 지연) | **200** (`--http1.1`, `인터넷등기소` index forward) | 정상 |
| 07 | `https://www.eais.go.kr` | 307 루프(쿠키 미저장) | **307** (`116.67.75.30`, F5 `TMOSHCooKie` 발급) | 서버 생존·공식 도메인 확인 |
| 08 | `https://www.renthome.go.kr` | timeout (rc=28) | DNS `58.233.31.61` (LH 운영 대역, 해외/DC IP TCP 차단) | 공식 도메인·`README.md` 일치 |
| 09 | `https://housing.seoul.go.kr` | 404 (HEAD→error) | **200** `서울주거포털` | 정상 |
| 10 | `https://soco.seoul.go.kr/youth/main/main.do` | **200** | **200** `청년안심주택 공식홈페이지` | 정상 |
| 11 | `https://www.i-sh.co.kr` | 400 (HEAD 차단) | **200** `SH 서울주택도시개발공사` (사명 실측 일치) | 정상 |
| 12 | `https://apply.lh.or.kr` | timeout (rc=28) | DNS `58.233.31.81` (LH 운영 대역, 해외/DC IP TCP 차단) | 공식 도메인·`README.md` 일치 |
| 13 | `https://1in.seoul.go.kr` | **200** | **200** `씽글벙글 서울(서울 1인가구 포털)` | 정상 |
| 14 | `https://youth.seoul.go.kr` | 404 (HEAD→error) | **200** (`/index.do` → `청년몽땅정보통`) | 정상 |
| 15 | `https://www.smes.go.kr/sanhakin` | 405 (HEAD 차단) | **200** `중소기업인력지원사업 종합관리시스템` | 정상 |
| 16 | `https://www.sbcplan.or.kr` | timeout (rc=28) | DNS `117.52.164.229` (중진공 대역, 해외/DC IP TCP 차단) | 공식 도메인·`README.md` 일치 |
| 17 | `https://www.hometax.go.kr` | **200** | **200** `국세청 홈택스` | 정상 |
| 18 | `https://www.nhis.or.kr` | **200** | **200** `국민건강보험` | 정상 |

- **요약**: 18개 전수 공식 정부·공공기관 도메인 검증 완료. **14/18 직접 HTTP 200 OK 및 공식 타이틀 실측 확인**, **1/18(`eais.go.kr`) HTTP 307 세션 쿠키 응답으로 라이브 서버 확인**, **3/18(`renthome.go.kr`, `apply.lh.or.kr`, `sbcplan.or.kr`) 정상 공식 IP DNS 해석 및 `personas/README.md` 일치 확인(한국 공공기관 해외/데이터센터 IP 방화벽 정책에 따른 TCP 타임아웃)**. 깨진 404/NXDOMAIN URL **0건**.

### 2.4 임시 로컬 HTTP 서버 서빙 무결성 검증

```bash
cd /home/ywlee/SWEETHOME && python3 -m http.server 18765 --bind 127.0.0.1 &
# curl -sI 확인 및 Python HEAD 검증 후 trap으로 즉시 종료
```

- **실행 결과 증적**:
  - `/web/index.html` → `200 text/html`
  - `/web/styles.css` → `200 text/css`
  - `/web/engine.js` → `200 text/javascript`
  - `/web/app.js` → `200 text/javascript`
  - `/ROADMAP.md`, `/personas/README.md`, `/personas/reviews/PERSONA_FRAMEWORK_REVIEW.md` 및 UTF-8 퍼센트 인코딩된 `P1~P9` 한글 파일명 9건 전부 → **`200`** (15/15 전수 서빙 성공, 종료 시 서버 프로세스 즉시 정리 완료).

### 2.5 Node 모의 DOM 렌더링 · XSS 및 경계값(`0` / `NaN`) 테스트

- **모의 DOM 테스트 (`vm` 샌드박스)**: 초기 로드, 5대 프리셋 클릭, 5개 탭 전환, 빈 입력(`""`) 전 구간에서 예외 0건, `NaN`/`undefined` 출력 0건.
- **변조 입력 XSS 테스트**: `annualSalary`에 `<img src=x onerror=alert(1)>` 주입 시 `Number()` 변환으로 HTML 미삽입 확인.
- **경계값(`0` 및 `NaN`) 엔진 단위 검증**:
  - `seedMoney: 0, emergencyReserve: 0, targetDeposit: 0` 투입 시 `evaluateEligibility.beotimmokLimit = 144000000`, `compareHousingTracks.seedMoney = 30000000`, `usableSeed = 28000000`으로 `0`이 무시되는 Falsy 폴백 결함 실측 확인.
  - `cofix: NaN`, `mealNonTaxMonthly: NaN`, `ybdWeightPct: NaN` 투입 시 `NaN`이 계산 결과 및 UI 문자열(`추정 연 NaN%`)로 전파됨을 실측 확인.

---

## 3. 원문 인용 대조 및 팩트/수치 검증 내역

1. **SH 공식 사명 및 외부 포털 보안 속성 (`web/index.html:404`)**
   > `<a class="portal-card" href="https://www.i-sh.co.kr" target="_blank" rel="noopener noreferrer"><strong>SH 서울주택도시개발공사</strong><span>행복주택·매입/전세임대·미리내집</span></a>`
   - **검증**: 2025년 7월 사명 변경을 반영한 `서울주택도시개발공사` 정확 표기. 실제 `https://www.i-sh.co.kr` 응답 `<title>` 역시 `'SH 서울주택도시개발공사'`로 100% 일치하며, `target="_blank" rel="noopener noreferrer"`로 탭내빙(Reverse Tabnabbing) 방지 완료.

2. **2026 기준 사실값·상수 정합성 (`web/engine.js:22-31, 294-301, 326`)**
   > `median100: 2564238, median150: 3846357, median60: 1538543, ... urban100: 3813363, urban120: 4576036, ... assetGeneral: 345000000, assetCar: 45420000`
   > `if (effectiveAnnualIncome <= 20000000) bBaseRate = 2.2; else if (effectiveAnnualIncome <= 40000000) bBaseRate = 2.5; else if (effectiveAnnualIncome <= 60000000) bBaseRate = 2.9; ... const bSmeDiscount = bIsSme && joinTiming !== 'pre_hire' ? 0.3 : 0;`
   > `cutoffText: '미혼 연 5,000만 이하 (2026.06 완화) · 보증금 3억/월세 90만 이하'`
   - **검증**: 2026-12-19 기준 사실값(1인가구 중위소득 100%/150%/60%, 도시근로자 100%/120%, 순자산 3.45억, 자동차 4,542만, 청년전용 버팀목 1.5억/80%·4,000~5,000만 구간 2.9%-0.3%p=2.6%, 2026.6월 서울시 이자지원 미혼 5,000만 완화 및 버팀목 중복 불가, 중기 90% 감면 연 200만 한도로 인한 월세 세액공제 17% 잔여 결정세액 캡핑)과 1원·0.01%p 단위까지 완전 일치.

3. **`0` 입력이 Falsy `||`로 인해 기본값으로 덮어쓰이는 결함 (`web/index.html:116-143` vs `web/engine.js:276, 528, 532, 685-689, 952`)**
   > `web/index.html:118`: `<input type="number" id="seedMoney" value="3000" min="0" max="30000" step="100" />`
   > `web/index.html:140`: `<input type="number" id="targetDeposit" value="18000" min="0" max="50000" step="500" />`
   > `web/engine.js:685-688`: `const seedMoney = Math.max(0, Number(input.seedMoney || 30000000));` / `const emergencyReserve = Math.max(0, Number(input.emergencyReserve || 2000000));` / `const deposit = Math.max(0, Number(input.targetDeposit || 180000000));`
   - **검증**: UI에서 `min="0"`으로 0원 입력(예: 종잣돈 0원, 비상금 유보 0원, 무보증 사택/고시원 `targetDeposit=0`)을 허용하지만, `engine.js`가 `??` 대신 `||`를 사용해 `0`을 Falsy로 판정하고 `3,000만 원` / `200만 원` / `1억 8,000만 원`으로 강제 치환함. 실제 Node 실행에서 `seedMoney=0, emergencyReserve=0` 투입 시 `usableSeed=28,000,000원`으로 왜곡됨을 입증.

4. **상대 경로 3중 중복 및 `.md` 링크 동일 탭 이탈 (`web/index.html:378-389`, `web/app.js:103-113`, `web/engine.js:970-1011`)**
   > `web/index.html:378`: `<a class="portal-card" href="../ROADMAP.md"><strong>ROADMAP.md</strong>...</a>`
   > `web/app.js:103-113`: `const PERSONA_FILES = { P1: '../personas/P1_최저주거비_공공임대_중기전용주택형.md', ... };`
   > `web/engine.js:970`: `file: '../personas/P7_입사초기공백기_단기브릿지_사택코리빙형.md',`
   - **검증**: 현재 34건 모두 디스크 파일과 일치하나, 동일한 `../personas/P*.md` 문자열이 3개 파일에 분산 하드코딩되어 있음. 또한 저장소 내부 `.md` 링크에는 `target="_blank"`가 없어 시뮬레이터 조작 중 클릭하면 현재 페이지에서 이탈해 입력값이 초기화되며, `python3 -m http.server`를 `/web/` 하위에서 실행할 경우 상위 경로(`../`) 접근이 404로 실패함(반드시 저장소 루트에서 실행 필요).

5. **`innerHTML` 렌더링 안전성 및 프리셋 부분 동기화 (`web/app.js:250, 329-510, 522-526`)**
   > `web/app.js:250-266`: 체크리스트는 `document.createElement` + `span.textContent = item.text`로 DOM 안전 생성.
   > `web/app.js:329-510`: 11개 영역은 템플릿 리터럴 기반 `innerHTML` 사용. 현재 모든 `<input>`이 `number`/`range`/`checkbox`이고 `<select>`는 고정 옵션 비교 전용이라 자유 문자열 주입 경로가 없어 현시점 XSS 취약점은 없음.
   > `web/app.js:522-526`: `$('propDeposit').value = String(p.targetDeposit); $('propLoanAmount').value = String(Math.min(15000, Math.floor(p.targetDeposit * 0.8)));`
   - **검증**: `seoul_safe_new` 프리셋(`targetDeposit: 24000`, 서울시 이자지원 최대 2억 트랙) 선택 시 `propLoanAmount`가 버팀목 기준 `15000`(1.5억)으로 고정되고 `propOfficialPrice`는 `15000`(126%=1.89억) 그대로 남아 Tab 2에서 즉시 HUG 거절 배너가 표시되는 UX 불일치 존재.

6. **HTML 접근성 및 미사용 ID (`web/index.html:15, 51-57`)**
   > `web/index.html:15`: `<div class="preset-bar" id="presetBar">`
   > `web/index.html:51-57`: `<nav class="tabs" role="tablist"><button type="button" class="tab-btn active" data-tab="tab-eligibility">...</button>...`
   - **검증**: `#presetBar`는 CSS/JS 어디에서도 참조되지 않는 미사용 ID이며, `role="tablist"` 내부 버튼에 `role="tab"`·`aria-selected`·`aria-controls` 및 패널 `<section>`에 `role="tabpanel"`이 누락되어 WAI-ARIA 탭 패턴이 반쪽만 적용됨.

---

## 4. 발견된 문제점 / 보완·재조사 권고사항

1. **[중요 · 로직/완결성] `engine.js`의 `||` Falsy 폴백 및 `NaN` 방어 보완 (`engine.js:81, 276, 278, 528, 532, 685-689, 948, 952`)**
   - 숫자 입력 파싱 시 공통 헬퍼(예: `function safeNum(v, fallback) { const n = Number(v); return v === '' || v === null || v === undefined || !Number.isFinite(n) ? fallback : n; }`)를 도입해 `0` 입력은 정상 `0`으로 유지하고 `NaN` 전파(`추정 연 NaN%`)를 차단할 것을 권고합니다.
2. **[경미 · 링크 UX/운영] 내부 `.md` 링크 `target="_blank" rel="noopener noreferrer"` 추가 및 경로 단일화**
   - `index.html:378-389` 및 `app.js:339, 493, 508`의 내부 문서 링크에 `target="_blank" rel="noopener noreferrer"`를 부여해 사용자가 입력값을 잃지 않고 문서를 열람하도록 개선하세요.
   - `engine.js`의 하드코딩 `file: '../personas/...'`를 제거하고 `app.js`의 `PERSONA_FILES[p.id]` 단일 소스를 참조하도록 통일하세요.
   - 로컬 실행 시 반드시 저장소 루트(`/home/ywlee/SWEETHOME`)에서 `python3 -m http.server`를 실행해야 `../` 상대 링크가 200 OK로 서빙됨을 `footer` 또는 README에 명시할 것을 권장합니다.
3. **[경미 · 방어적 보안/접근성] `escapeHtml()` 도입 · ARIA 탭 속성 완결 · 프리셋 동기화 개선**
   - 향후 텍스트 입력 추가 시 XSS를 원천 차단할 수 있도록 `app.js`의 11개 `innerHTML` 보간에 `escapeHtml()` 헬퍼를 적용하거나 DOM API(`textContent`)로 점진 전환하는 것이 바람직합니다.
   - `index.html:51-57`의 탭 버튼에 `role="tab"`/`aria-selected`/`aria-controls`, 패널에 `role="tabpanel"`을 보완하고 `app.js:538-546`에서 `aria-selected` 상태를 갱신하세요. 미사용 `id="presetBar"`는 제거하거나 이벤트 위임에 활용하세요.
   - `applyPreset`에서 `seoul_safe_new` 프리셋 선택 시 `propOfficialPrice`(예: `20000`) 및 `propLoanAmount`(서울시 이자지원 최대 `20000`)도 일관되게 동기화하는 방안을 검토하세요.

---

## 5. 최종 판정

- 핵심 무결성 요건(깨진 상대 링크 0건, 누락 DOM ID 0건, 리다이렉트 URL 0건, JS 구문/단위테스트 오류 0건, 외부 공식 포털 18개 정상·공식 도메인 확인, 로컬 HTTP 서빙 200 OK, XSS 무결성 및 `서울주택도시개발공사` 공식 사명 준수)은 **모두 통과**하였습니다.
- 다만 `engine.js`의 `0` 입력 Falsy 덮어쓰기(`||`) 및 `NaN` 전파, 내부 `.md` 링크의 동일 탭 이탈·3중 경로 중복, WAI-ARIA 탭 속성 미완결 등 실사용 시 체감될 수 있는 경미한 보완 항목이 확인되었습니다.

**VERDICT: MINOR_FIX**
