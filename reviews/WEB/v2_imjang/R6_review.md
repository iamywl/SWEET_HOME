# WEB_IMJANG 독립 검토 보고서 — R6 (링크무결성·보안·구조검증관)

- **검토 대상**: `/home/ywlee/SWEETHOME/web/` 5개 파일 전수 (`index.html`, `styles.css`, `engine.js`, `app.js`, `test_engine.js`)
- **검토 기준일**: 2026-12-20 (대상 앱 정책 기준일: 2026-12-19)
- **검토 페르소나**: R6 — 링크무결성·보안·구조검증관

---

## 1. 검토 페르소나 및 검증 범위

본 검토는 SWEET_HOME 정적 웹 시뮬레이터에 신규 편입된 **탭 7(현장 임장 스코어카드 · 매물 A/B/C 비교 · `/browser` 가상임장)** 및 기존 탭 1~6 전체의 **코드 구문·단위 테스트·DOM ID 1:1 정합성·XSS/앵커 보안·금지 패턴 부재·내외부 링크 무결성**을 대상으로 5개 파일 전 문단을 완독하고 자동화 스크립트 및 실측 네트워크 명령어로 교차 검증하였다.

| 검증 영역 | 대상 파일 | 핵심 검증 항목 |
|---|---|---|
| ① 구문 및 회귀 테스트 | `engine.js`, `app.js`, `test_engine.js` | Node.js 구문 검사(`--check`) 및 40종 단위 테스트 실행 |
| ② DOM·CSS·HTML 구조 무결성 | `index.html`, `styles.css`, `app.js` | HTML/JS DOM ID 1:1 전수 일치, 중복 ID, `for`/`aria-*`, 태그 밸런스, CSS 클래스 정의·사용 일치, 탭 7→탭 2 상태 이관 정합성 |
| ③ 클라이언트 보안(XSS·외부 링크) | `index.html`, `app.js`, `engine.js` | `innerHTML` 31건 전수 `escapeHtml` 적용 여부, 사용자 입력·`localStorage` 역직렬화 방어, 위험 싱크(`eval` 등) 부재, `rel="noopener noreferrer"` 전수 검사 |
| ④ 금지 패턴·사명·프로토콜 위생 | `web/*` 전체 | `vertexaisearch`, `grounding-api-redirect`, `서울주택도시공사`, 평문 `http://` 전수 `grep` |
| ⑤ 외부 공식 URL & 내부 상대경로 | `index.html`, `app.js`, `engine.js` | 탭 7 외부 공식 포털 8종(+프롬프트 SOCO 1종) `curl` 실측, 저장소 내부 상대경로 138건 실존 여부 |

---

## 2. 실행한 검증 도구/명령어 및 결과 증적

### ① 구문 검사 및 단위 테스트 40종 실행
```bash
node --check web/engine.js && node --check web/app.js && node web/test_engine.js
```
- **실행 결과**: `Command exited with code 0` — **`ALL 40 TESTS PASSED!`**
- 탭 7 관련 신규 회귀 테스트 `PASS [35]` ~ `PASS [40]`(30대 체크리스트 스키마, 4점 배수 PASS/HOLD/DROP 경계, 레드플래그·HUG REJECT 즉시 격리, 중기 90% 감면 월세공제 연동, `/browser` 프롬프트, 금지 패턴 및 P10 파일 실존) 전수 통과 확인.

### ② HTML/JS DOM ID 1:1 전수 일치 · ARIA · HTML 밸런스 · CSS 클래스 검증
```bash
python3 -c "... # index.html vs app.js ID 전수 대조 및 HTMLParser 태그 밸런스·styles.css 대조"
```
- **HTML `id` 총계**: 109개 (고유 109개, 중복 ID **0건**).
- **JS 참조 고유 ID**: 103개(`$()` 96개, `PRESETS` 33개, 탭 7 입력 배열 13개, 탭 6 필터 배열 4개, `#id` 셀렉터 3개, `data-tab` 7개 합집합).
- **불일치 현황**:
  - JS 참조 ID 중 HTML 누락: **`[]` (0건)**
  - HTML ID 중 JS 미참조 6개(`tab-btn-eligibility`, `tab-btn-commute`, `tab-btn-compare`, `tab-btn-checklist`, `tab-btn-coverage`, `tab-btn-imjang`): 6건 모두 `<section role="tabpanel" aria-labelledby="...">`와 1:1 연결됨 (`tab-btn-hug`는 JS `btnImjangSendToHug`에서도 참조). JS와 ARIA/label 어디에도 참조되지 않는 고아 ID: **`[]` (0건)**.
  - `<label for="...">`, `aria-controls`, `aria-labelledby` 누락: **각 0건**.
  - 탭 7 전용 ID 26개(`tab-imjang`, `imj*`, `imjang*`, `btnImjang*`, `btnCopyBrowserPrompt`): JS 참조 누락 **0건**.
  - HTML 태그 밸런스 오류/미닫힘 태그: **`[]` (0건)**.
  - CSS 클래스: `styles.css` 정의 69개 전수 사용 확인(미정의 클래스 사용 **0건**).

### ③ XSS(`escapeHtml`) · 위험 싱크 · `rel="noopener noreferrer"` 전수 검사 및 페이로드 실증
```bash
python3 -c "... # <a> 태그 rel 검사, 위험 싱크 탐색, app.js innerHTML 31건 내 모든 ${...} 전수 추출"
node -e "... # escapeHtml(<img src=x onerror=alert(1)> 등 4종) 및 evaluateImjangProperty 화이트리스트 필터 실증"
```
- **앵커 보안 (`rel="noopener noreferrer"`)**:
  - `web/index.html` `<a ...>` 총 40개 중 `target="_blank"` 40개, `rel="noopener noreferrer"` 누락 **0건**.
  - `web/app.js` 동적 `<a ...>` 총 6개 중 `target="_blank"` 6개, `rel="noopener noreferrer"` 누락 **0건**.
- **위험 싱크 검사**: `outerHTML`, `insertAdjacentHTML`, `document.write`, `eval(`, `new Function`, `window.open`, `javascript:`, HTML 인라인 `on*=` 이벤트 핸들러 **전무(0건)**. (`document.execCommand('copy')` 2곳은 `navigator.clipboard` 미지원 환경용 구형 클립보드 복사 폴백.)
- **XSS 페이로드 실증**:
  - `<img src=x onerror=alert(1)>` → `&lt;img src=x onerror=alert(1)&gt;`
  - `'><script>alert(1)</script>` → `&#39;&gt;&lt;script&gt;alert(1)&lt;/script&gt;`
  - `evaluateImjangProperty`에 악성 `neighborhoodId: "INVALID_XSS<svg>"`, `redFlags: ["RF-01", "<script>alert(1)</script>"]`, `qualityChecks: ["CK-01", "<img src=x>"]` 투입 시 각각 `'dangsan'`, `['RF-01']`, `['CK-01']`로 화이트리스트 정규화 확인.

### ④ 금지 패턴 및 프로토콜 위생 `grep`
```bash
grep -rnE "vertexaisearch|grounding-api-redirect|서울주택도시공사" web/ ; echo "EXIT_CODE=$?"
```
- **실행 결과**:
  - 프로덕션 파일 4종(`index.html`, `styles.css`, `engine.js`, `app.js`): **매치 0건 (완전 청정)**.
  - `web/test_engine.js` L1014, L1019, L1232 3곳에만 금지 문자열이 포함되지 않음을 단언하는 테스트 코드 리터럴로 존재(정상).
- **평문 `http://` 검사**: `index.html` L738의 로컬 서버 실행 안내 텍스트(`<code>http://localhost:8000/web/</code>`) 1건 외 외부 링크 전수 `https://` 강제 확인.

### ⑤ 탭 7 외부 공식 URL 8종(+SOCO 1종) `curl` 실측 및 내부 상대경로 138건 실존 검증
```bash
# 1) 내부 상대경로 138건(index.html 23 + app.js 1 + engine.js 114) 실존 검사
python3 -c "... # Total checked: 138, Unique resolved files: 28, Missing files: 0"

# 2) 외부 공식 URL 실측
curl -sIL --max-time 6 -A "Mozilla/5.0" ...
curl -sL  --max-time 6 -A "Mozilla/5.0" ...
# eais.go.kr 쿠키 유지 재실측 & iros.go.kr DNS/12초 진단
curl -sL -c /tmp/eais_c.txt -b /tmp/eais_c.txt --max-time 10 ... https://www.eais.go.kr
dig +short www.iros.go.kr  # -> www.g.iros.go.kr. / 203.240.80.50
```

| # | 대상 서비스 (탭 7 `portals` / 프롬프트) | URL | HEAD (`--max-time 6`) | GET (`--max-time 6` / 보정) | 판정 및 비고 |
|---|---|---|---|---|---|
| 1 | 카카오맵 | `https://map.kakao.com` | `200` (0.08s) | `200` (0.09s) | 정상 |
| 2 | 네이버지도 | `https://map.naver.com` | `200` → `/p/` (0.11s) | `200` → `/p/` (0.11s) | 정상 |
| 3 | 국토부 실거래가 공개시스템 | `https://rt.molit.go.kr` | `200` (0.14s) | `200` (0.16s) | 정상 |
| 4 | 부동산공시가격 알리미 | `https://www.realtyprice.kr` | `200` → `/notice/main/main.do` (0.14s) | `200` (0.15s) | 정상 |
| 5 | 세움터 건축물대장 | `https://www.eais.go.kr` | `307` (무쿠키 루프, 4.89s) | 쿠키 jar(`-c/-b`) **`200`** (0.22s) | 정상 (F5 `TMOSHCooKie` 세션 쿠키 요구) |
| 6 | 대법원 인터넷등기소 | `https://www.iros.go.kr` | `000` (6s 타임아웃) | `000` (12s 타임아웃) | **도메인 공식 일치** (CNAME `www.g.iros.go.kr.` → `203.240.80.50`, CLI/비국내·일요일 방화벽 TCP 차단 추정) |
| 7 | 서울시 1인가구 안심계약 | `https://1in.seoul.go.kr` | `200` → `/front/user/main.do` (0.23s) | `200` (0.14s) | 정상 |
| 8 | 서울주거포털 전세가격 상담 | `https://housing.seoul.go.kr` | `404` (`/error.html`, HEAD 미지원) | **`200`** (0.24s) | 정상 (GET 정상 응답) |
| (추가) | 청년안심주택 SOCO (`engine.js` L4290) | `https://soco.seoul.go.kr/youth/main/main.do` | `200` (0.10s) | `200` (0.10s) | 정상 |

- **내부 상대경로 138건 실존 검증**: `styles.css`, `engine.js`, `app.js`, `../ROADMAP.md`, `../personas/README.md`, `../personas/P1~P10_*.md`, `../personas/COVERAGE_COMPLETENESS_PROOF.md`, `../personas/reviews/PERSONA_FRAMEWORK_REVIEW.md`, `../personas/reviews/{PROOF,WEB}/{AUDIT_review_compliance,CREDIBILITY_verdict}.md`, `../research/01~08_*.md` 등 고유 파일 28종 **전부 디스크 실존(누락 0건)**.

---

## 3. 원문 인용 대조 및 팩트/수치 검증 내역

1. **탭 7 → 탭 2 이관 시 위험 체크박스 미초기화 상태 오염 확인 (`web/app.js` L1294–1312)**
   - 원문 인용:
     ```js
     $('btnImjangSendToHug').addEventListener('click', () => {
       ...
       $('propType').value = cur.propertyType;
       ...
       $('propMonthlyRent').value = String(Math.round(cur.monthlyRent / 10000));
       $('chkRegLandlord').checked = Boolean(cur.isRegisteredLandlord);
       $('chkCorpLandlord').checked = Boolean(cur.isCorpLandlord);
       renderAll();
       const hugTabBtn = $('tab-btn-hug');
       if (hugTabBtn) hugTabBtn.click();
     });
     ```
   - 대조 검증: 탭 2(`web/index.html` L224–230)에는 `chkTrust`(신탁등기), `chkIllegal`(위반건축물), `chkGeunSaeng`(근린생활시설), `propDays`(보증 기간) 입력 필드가 추가로 존재한다. 사용자가 탭 2에서 다른 위험 매물을 점검하며 `chkTrust` 또는 `chkIllegal`을 체크한 뒤, 탭 7에서 정상 매물 A(염창역 오피스텔)의 `이 매물 탭 2(정밀 권리분석)로 불러오기` 버튼을 누르면 위 3개 체크박스가 해제되지 않아 정상 매물이 탭 2에서 즉시 `REJECT`(위반건축물·신탁 거절)로 오판된다.

2. **`localStorage` 복원 시 슬롯 원소 타입 검증 부재 (`web/app.js` L770–780, L790–795)**
   - 원문 인용:
     ```js
     function loadImjangSlots() {
       try {
         const raw = JSON.parse(localStorage.getItem(IMJANG_STORAGE_KEY) || 'null');
         if (Array.isArray(raw) && raw.length === 3) {
           return raw;
         }
       } catch (_) {
         // ignore storage errors
       }
       return cloneSampleImjangSlots();
     }
     ```
   - 대조 검증: `raw`가 길이 3의 배열이기만 하면 그대로 반환하므로, `localStorage`에 `[null, {}, {}]` 등 손상된 배열이 들어가면 `init()` 실행 중 `syncImjangFormFromSlot(initialSlots[activeImjangSlot])`(L791 `slot.nickname`)에서 처리되지 않은 `TypeError`가 발생해 탭 이벤트 바인딩 전체가 중단된다.

3. **HTML 내 raw 마크다운 백틱 잔존 및 P1~P9 구버전 문구 불일치 (`web/index.html` L413, L417, L588, L720, L725)**
   - 원문 인용:
     - `index.html` L588: `<strong>레드플래그(\`RF-01~05\`) 1건 이상</strong>`
     - `index.html` L720: `<h2>AI 브라우저 (\`/browser\`) 가상 임장 프롬프트 자동 생성 &amp; 공식 조회 바로가기</h2>`
     - `index.html` L725: `<label for="imjangBrowserPrompt">현재 매물 맞춤 \`/browser\` 가상 임장 명령어</label>`
     - `index.html` L413: `<h2>저장소 심층 문서 (P1~P9 · ROADMAP) &amp; 공식 검증 포털 바로가기</h2>`
     - `index.html` L417: `<a class="portal-card" href="../personas/README.md" target="_blank" rel="noopener noreferrer"><strong>personas/README.md</strong><span>9대 페르소나 마스터 인덱스 · 공식 링크 총람</span></a>`
   - 대조 검증: 같은 파일 L738에서는 `<code>python3 -m http.server 8000</code>`으로 정상 마크업한 반면, 탭 7 L588·L720·L725는 마크다운 백틱이 브라우저 화면에 그대로 노출된다. 또한 탭 4 버튼(L56 `P1~P10 매칭`), 내부 문서 카드(L427 `P10_여의도선릉_온라인사전임장_실전동선_단지검증형.md`), `engine.js` `PERSONA_FILES`(10개 키) 모두 P10까지 확장되었으나, L413·L417(및 L356 주석)은 여전히 `P1~P9` / `9대 페르소나`로 남아 있다. (단, 탭 6 L527 및 `app.js` L1059·L1114의 `P1~P9`는 1차 커버리지 증명서 당시 기준선 수치이므로 유지가 타당함.)

4. **XSS 이스케이프 전수 적용 및 방어적 코딩 스타일 대조 (`web/app.js` L871–898, L996–1025)**
   - 원문 인용:
     - `app.js` L873: `<strong>${vIcon} [${escapeHtml(activeEval.slotId)}] ${escapeHtml(activeEval.nickname)} — ${escapeHtml(activeEval.finalGradeLabel)} (종합 ${activeEval.totalImjangScore}점 / 100점)</strong>`
     - `app.js` L892: `<div class="kpi-sub">${activeEval.cashShortfall > 0 ? \`가용 종잣돈 대비 ${fmtMan(activeEval.cashShortfall)} 부족\` : \`가용 종잣돈(${fmtMan(activeEval.usableSeed)}) 이내 충족\`}</div>`
     - `app.js` L896: `<div class="kpi-value">${activeEval.physicalScore100}점 (${activeEval.physicalGrade})</div>`
     - `app.js` L1023: `<a class="portal-card" href="${escapeHtml(p.url)}" target="_blank" rel="noopener noreferrer"><strong>${escapeHtml(p.title)} ↗</strong><span>${escapeHtml(p.sub)}</span></a>`
   - 대조 검증: 사용자 입력 필드(`nickname`, `locationMemo`) 및 외부 문자열은 `escapeHtml` 또는 `.value` 프로퍼티로 안전하게 격리되어 실제 XSS 취약점은 발견되지 않았다. 다만 L892·L896은 인접한 L882·L887·L891·L1005와 달리 `escapeHtml(...)` 래핑이 생략되어 있어(숫자·열거형 리터럴이라 악용 불가) 방어적 일관성 차원의 미세 보완 여지가 있다.

5. **기준 사실값(2026-12-19) 및 핵심 정합성 대조 (`web/engine.js` L16–43, L375–389, L418–432)**
   - `CONSTANTS[2026]`: `urban100: 3813363`, `urban120: 4576036`, `median100: 2564238`, `median150: 3846357`, `median60: 1538543`, `assetGeneral: 345000000`, `assetCar: 45420000` — 기준 사실값과 1원 단위 정확 일치.
   - 청년전용 버팀목(연 5,000만 이하, 최대 1.5억/80%, 4,000~5,000만 구간 2.9% − 중기 우대 0.3%p = 2.6%), 서울시 청년 임차보증금 이자지원(미혼 5,000만 이하 완화·최대 2억·중복 불가), 중기 90% 감면 시 월세 세액공제 결정세액 상한 제한(`test_engine.js` #1, #4, #38) 모두 정합.

---

## 4. 발견된 문제점 / 보완·재조사 권고사항

1. **[중경미 · 기능 버그 — 수정 권고] 탭 7 → 탭 2 매물 이관 시 위험 체크박스 상태 오염 (`web/app.js` L1294–1312)**
   - `btnImjangSendToHug` 클릭 핸들러에서 `$('chkTrust').checked = false; $('chkIllegal').checked = false; $('chkGeunSaeng').checked = false; $('propDays').value = '730';`을 명시적으로 초기화(또는 RF-01/RF-02 선택 시 탭 2 안내 배너 표시)하여 이전 매물의 체크 상태가 신규 이관 매물로 전파되지 않도록 수정할 것.
2. **[경미 · 런타임 안정성 — 수정 권고] `loadImjangSlots()` 원소 유효성 검증 강화 (`web/app.js` L770–780)**
   - `Array.isArray(raw) && raw.length === 3 && raw.every((s) => s && typeof s === 'object')`로 방어 조건을 강화하고, 기본 샘플 슬롯과 병합해 손상된 `localStorage`에도 초기화가 중단되지 않도록 보완할 것.
3. **[경미 · 마크업/문구 정리 — 수정 권고] HTML 생백틱 치환 및 P10 반영 표기 통일 (`web/index.html`)**
   - L588 `` `RF-01~05` `` → `<code>RF-01~05</code>`, L720·L725 `` `/browser` `` → `<code>/browser</code>`로 변경.
   - L413 `(P1~P9 · ROADMAP)` → `(P1~P10 · ROADMAP)`, L417 `9대 페르소나` → `10대 페르소나`, L356 주석 `P1~P9` → `P1~P10`으로 통일.
4. **[경미 · 코딩 일관성 — 선택 보완] `imjangKpiStrip` 일괄 `escapeHtml` 래핑 (`web/app.js` L892, L896)**
   - `fmtMan(activeEval.cashShortfall)`, `fmtMan(activeEval.usableSeed)`, `activeEval.physicalGrade`도 인접 KPI 카드와 동일하게 `escapeHtml(...)`로 감싸 정적 보안 감사 일관성 확보.
5. **[참고 · 외부 포털 접속 안내] `https://www.iros.go.kr` CLI 타임아웃**
   - 도메인 자체는 대법원 인터넷등기소 공식 주소가 맞으나(DNS CNAME `www.g.iros.go.kr.` → `203.240.80.50`), 비국내/자동화 CLI 환경에서는 TCP 연결이 타임아웃(`HTTP 000`)되므로, 향후 자동 링크 체커나 `/browser` 활용 시 국내 일반 브라우저 접속을 전제로 안내 유지.

---

## 5. 최종 판정

핵심 검증 게이트인 구문·단위테스트(40/40 PASS), HTML/JS DOM ID 1:1 전수 일치(109/109, 누락 0건), XSS 방어 및 `rel="noopener noreferrer"`(46/46, 100%), 금지 패턴 청정성(프로덕션 4파일 0건), 내부 상대경로 138건 실존 및 탭 7 외부 공식 URL 정합성은 모두 높은 수준으로 확보되었다. 다만 **탭 7 → 탭 2 이관 시 위험 체크박스(`chkTrust`/`chkIllegal`/`chkGeunSaeng`) 미초기화로 인한 상태 오염 버그**, `localStorage` 배열 원소 null 방어 누락, 그리고 `index.html` 내 raw 마크다운 백틱 3곳 및 `P1~P9`/`9대` 구표기 잔존 등 명확한 소규모 결함이 존재하므로 아래와 같이 판정한다.

`VERDICT: MINOR_FIX`
