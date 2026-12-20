# [R6] 코드 · DOM · 링크 · GitHub Pages 배포 정합성 감사 보고서

> **감사 대상:** `ppt/` (`SWEET_HOME_서울청년주거_임장_종합전략_브리핑.pptx`, `generate_ppt.py`, `index.html`, `README.md`), 루트 `index.html`, `.nojekyll`, `web/` v3 (`index.html`, `styles.css`, `app.js`, `engine.js`, `test_engine.js`)  
> **감사 일자:** 2026-12-20  
> **검토 페르소나:** R6 — 코드·DOM·링크·GitHub Pages 배포 정합성 감사관  

---

## 1. 검토 페르소나 및 검증 범위

본 감사는 원격 서버 포트 개방 없이 GitHub Pages(`https://iamywl.github.io/SWEET_HOME/`)에서 즉시 실행·다운로드 가능하도록 제작된 신규 PPT·포털 산출물과 `web/` v3(21개 실제 단지 카탈로그 내장)의 **코드 무결성, DOM ID·ARIA 정합성, XSS 방어, 상대/절대 링크 실존, 한글 URL 인코딩, GitHub Pages 호환성, 테스트 커버리지, 금지 패턴 0건 여부**를 전수 검증했습니다.

### 완독 대상 파일 목록 (100% 정독 완료)
1. `/home/ywlee/SWEETHOME/ppt/SWEET_HOME_서울청년주거_임장_종합전략_브리핑.pptx` — 1~8장 및 9~16장 전체 슬라이드 이미지·텍스트·발표자 노트 16장 완독
2. `/home/ywlee/SWEETHOME/ppt/generate_ppt.py` (1,300 lines), `/home/ywlee/SWEETHOME/ppt/index.html` (1,402 lines), `/home/ywlee/SWEETHOME/ppt/README.md` (50 lines)
3. `/home/ywlee/SWEETHOME/index.html` (220 lines), `/home/ywlee/SWEETHOME/.nojekyll` (0 bytes)
4. `/home/ywlee/SWEETHOME/web/index.html` (819 lines), `/home/ywlee/SWEETHOME/web/styles.css` (846 lines), `/home/ywlee/SWEETHOME/web/app.js` (1,643 lines), `/home/ywlee/SWEETHOME/web/engine.js` (5,442 lines — 핵심 연산부·임장 엔진·신규 `REAL_COMPLEX_IMJANG_CATALOG`·exports 전수 대조), `/home/ywlee/SWEETHOME/web/test_engine.js` (1,707 lines)

---

## 2. 실행한 검증 도구/명령어 및 결과 증적

| # | 실행 명령어 / 검증 항목 | 실행 결과 증적 | 판정 |
| :-: | :--- | :--- | :-: |
| 1 | `node /home/ywlee/SWEETHOME/web/test_engine.js` | `PASS [1]` ~ `PASS [50]`, **`ALL 50 TESTS PASSED!`** (종료코드 0). v3 신규 테스트 47~50(`REAL_COMPLEX_IMJANG_CATALOG` 21선·P11 마스터 표 동기화·X등급 `CONTRACT_FORBIDDEN`·25.7.1 무이자 종료) 전원 통과. | PASS |
| 2 | `python3` 파일 실존 및 금지 패턴 전수 스캔 (텍스트 10종 + `.pptx` 내부 XML/notes 전체) | `.nojekyll` 실존(0 bytes). `서울주택도시공사`, `vertexaisearch`, `grounding-api-redirect`, 비암호화 `http://`는 **`test_engine.js` 단언 문자열 외 전 산출물 0건** (`.pptx` 표준 XML 네임스페이스 제외). | PASS |
| 3 | `python3` DOM ID·ARIA·XSS(`innerHTML` / `escapeHtml`) 정적 전수 감사 | `web/index.html` 고유 ID 120개(중복 0), `web/app.js` 참조 ID 110개 중 **누락 0건**, `label[for]`/`aria-controls`/`aria-labelledby` 누락 0건. `ppt/index.html` 고유 ID 9개 중 누락·중복 0건. `innerHTML` 내 모든 동적 문자열이 `escapeHtml()` 적용 확인. | PASS |
| 4 | `python3` + `git -c core.quotepath=false ls-files` 상대/절대 링크 실존 전수 감사 | `index.html`, `ppt/index.html`, `ppt/README.md`, `web/index.html`, `web/engine.js` 내 **58개 `(소스, 대상)` 링크 쌍 100% 디스크 실존** (기존 49건 git tracked, 신규 `ppt/*` 9건 untracked, 누락 0건). | PASS |
| 5 | `python3` `.pptx` XML(16장+노트 16개) vs `ppt/index.html`(16장) 전수 비교 | 16장 제목·부제·출처 바 100% 일치. 단, **`.pptx` 내 클릭 가능 하이퍼링크(`<a:hlinkClick>`) 0건**, Slide 16 포털 카드 1·3 구성/URL 편차, Slide 5·13 일부 세부 텍스트 축약, `ppt/index.html` 발표자 노트 뷰 미제공 확인. | WARN |
| 6 | `node` 21개 실제 단지 `syncImjangFormFromSlot()` 왕복 정밀도·HTML5 `step`·비용 정합성 시뮬레이션 | **21개 단지 중 12개 단지**에서 `Math.round(val / 10000)` 반올림 손실(8곳: `CX-01/04/07/11/12/14/18/19`) 또는 HTML5 `step` 불일치(10곳) 적발. 폼 재저장 시 월 실질비 **`-3,000원 ~ +5,000원` 변동** 실증. 또한 `CX-04/07/16/17/18` 대입 시 `#03 보증부월세(1.3%)` 자동 선택으로 P11 표기 대비 월 5.7~8.3만 원 괴리 확인. | FAIL(P1) |
| 7 | `node` `resolveDocUrl(href)` 및 `ppt/index.html` `.doc-link` GitHub Pages 치환 시뮬레이션 | `iamywl.github.io` 호스트에서 `../...md` 변환 시 **한글 파일명 퍼센트 인코딩 누락** 및 `#anchor` 해시 포함 경로 미변환 확인. | WARN(P1) |
| 8 | `curl -sL --max-time 8` 원격 GitHub Blob·GitHub Pages·`.pptx` 노트 공식 딥링크 실측 | GitHub 원격 `ROADMAP.md`, `COVERAGE_COMPLETENESS_PROOF.md`, `P11_*.md`, `reviews/**/*.md` 8종 전부 **HTTP 200**. `.pptx` 노트 공식 딥링크 9종(`soco`, `housing`, `mediahub` 3종, `nhuf` 2종, `khug`) 전부 **HTTP 200**. 단, `https://iamywl.github.io/SWEET_HOME/{,ppt/,web/}`는 현재 미푸시/Pages 미활성으로 **HTTP 404**. | INFO |

---

## 3. 원문 인용 대조 및 팩트/수치 검증 내역

### 인용 1 — `web/app.js` (L852–858) vs `web/index.html` (L727–736): 21선 대입 시 소수점 반올림 손실 및 HTML5 `step` 불일치
> **원문 (`web/app.js` L856–858):**
> ```js
>     $('imjDeposit').value = String(Math.round(E.safeNum(slot.deposit, 0) / 10000));
>     $('imjMonthlyRent').value = String(Math.round(E.safeNum(slot.monthlyRent, 0) / 10000));
>     $('imjMaintenanceFee').value = String(Math.round(E.safeNum(slot.maintenanceFee, 0) / 10000));
> ```
> **원문 (`web/index.html` L727, L731, L736):**
> ```html
> <input type="number" id="imjDeposit" min="0" max="80000" step="500" />
> <input type="number" id="imjMonthlyRent" min="0" max="200" step="5" />
> <input type="number" id="imjMaintenanceFee" min="0" max="100" step="1" />
> ```
- **검증 대조:** `web/engine.js`의 `REAL_COMPLEX_IMJANG_CATALOG`에는 1만 원 미만 단위가 포함된 실제 공고/실사 금액이 다수 존재합니다(`CX-01` 관리비 `115000`, `CX-04` 보증금 `47250000`/월세 `208000`, `CX-07` 보증금 `52750000`/월세 `233000`, `CX-11` 관리비 `75000`, `CX-12` 관리비 `85000`, `CX-14` 관리비 `95000`, `CX-18` 관리비 `85000`, `CX-19` 보증금 `88680000`/월세 `309000`). Node 시뮬레이션 결과 `loadComplexIntoSlot()` 실행 직후 카드 상단은 `localStorage` 원값(`CX-01` `466,975원`)으로 계산하지만, 좌측 폼에는 `12`(12만 원)로 반올림되어 표시되며, 사용자가 별칭·메모 등 무관한 칸을 수정하는 순간 `readImjangFormIntoActiveSlot()`이 반올림된 폼 값을 저장해 `CX-01` **+5,000원**, `CX-04` **+2,000원**, `CX-07` **-3,000원**, `CX-12` **+5,000원**, `CX-19` **+958원**의 예기치 않은 수치 변조가 발생합니다. 동시에 10개 단지에서 `step="500"` / `step="5"` 불일치로 HTML5 `:invalid` 상태가 유발됩니다.

### 인용 2 — `web/app.js` (L789–826, L1347–1356): `localStorage` 차단 환경에서 상태 저장 무효화
> **원문 (`web/app.js` L821–826 & L1353–1356):**
> ```js
>   function saveImjangSlots(slots) {
>     try {
>       localStorage.setItem(IMJANG_STORAGE_KEY, JSON.stringify(slots));
>     } catch (_) {
>       // ignore storage errors
>     }
>   }
> ...
>     saveImjangSlots(slots);
>     activeImjangSlot = idx;
>     syncImjangFormFromSlot(slots[idx]);
>     renderImjangTab();
> ```
- **검증 대조:** `renderImjangTab()`(L886)은 전달받은 배열을 쓰지 않고 매번 `loadImjangSlots()`로 `localStorage`를 재조회합니다. 따라서 iOS Safari 개인정보 보호 모드·카카오톡/슬랙 인앱 웹뷰·보안 정책이 엄격한 `file://` 환경 등에서 `localStorage.setItem`이 예외를 던지면 메모리 폴백이 전혀 없어 **`[A/B/C 대입]` 클릭, `RF-01~05`/`CK-01~25` 체크박스 조작, 폼 편집 결과가 화면 렌더링 직후 기본 샘플 3종으로 즉시 원복**됩니다.

### 인용 3 — `web/app.js` (L202–215) & `ppt/index.html` (L1343–1350): GitHub Pages `.md` 치환 시 한글 미인코딩 및 `#anchor` 미지원
> **원문 (`web/app.js` L202–215):**
> ```js
>   function resolveDocUrl(href) {
>     if (!href || typeof href !== 'string') return '#';
>     if (
>       typeof window !== 'undefined' &&
>       window.location &&
>       window.location.hostname &&
>       window.location.hostname.endsWith('github.io') &&
>       href.startsWith('../') &&
>       href.endsWith('.md')
>     ) {
>       return 'https://github.com/iamywl/SWEET_HOME/blob/main/' + href.slice(3);
>     }
>     return href;
>   }
> ```
> **원문 (`ppt/index.html` L1343–1350):**
> ```js
>       if (window.location.hostname.endsWith('github.io')) {
>         document.querySelectorAll('a.doc-link').forEach((a) => {
>           const raw = a.getAttribute('href') || '';
>           if (raw.startsWith('../') && raw.endsWith('.md')) {
>             a.setAttribute('href', 'https://github.com/iamywl/SWEET_HOME/blob/main/' + raw.slice(3));
>           }
>         });
>       }
> ```
- **검증 대조:** `ppt/index.html` 내 유일한 `.md` 링크(L478 `P11_...md`)에 `doc-link` 클래스가 정상 부여되어 있고, `web/app.js` L1365 `document.querySelectorAll('a[href]')` 및 4개 동적 렌더링 경로가 `web/index.html`의 25개 정적 `.md` 링크와 `web/engine.js`의 18개 `.md` 경로를 빠짐없이 커버하는 점은 우수합니다. 다만, `index.html` L196(`P11_%EC%97%AC...md`)과 `ppt/README.md` L14(`SWEET_HOME_%EC%84%9C...pptx`)가 RFC 3986 퍼센트 인코딩을 준수한 것과 달리, 위 두 치환 함수는 한글 파일명을 미인코딩 원문 그대로 `href`에 기록하며 `#section` 앵커 포함 시 `endsWith('.md')`가 `false`가 됩니다.

### 인용 4 — `index.html` (L176), `ppt/index.html` (L476·L1302), `web/index.html` (L18): 한글 `.pptx` 다운로드 링크 미인코딩 및 `download` 파일명 미지정
> **원문 (`index.html` L176 & `ppt/index.html` L476):**
> ```html
> <a class="card c-amber" href="./ppt/SWEET_HOME_서울청년주거_임장_종합전략_브리핑.pptx" download>
> <a class="tb-btn tb-btn-primary" href="./SWEET_HOME_서울청년주거_임장_종합전략_브리핑.pptx" download>📥 .pptx 원본 다운로드</a>
> ```
- **검증 대조:** 상대 경로 파일 자체는 디스크에 실존(`133,133 bytes`)하나, 비-ASCII(한글) 파일명을 퍼센트 인코딩 없이 `href`에 넣고 `download` 속성값을 비워두면 일부 모바일 브라우저(iOS Safari 구버전·카카오톡 인앱 웹뷰) 및 정적 프록시에서 다운로드 파일명이 UTF-8 깨짐으로 저장되거나 다운로드 속성이 무시될 수 있습니다.

### 인용 5 — `.pptx` Slide 16 (`ppt/generate_ppt.py` L1268–1279) vs `ppt/index.html` Slide 16 (L1302–1316): 카드 구성·URL 불일치 및 `.pptx` 클릭 가능 하이퍼링크 0건
> **원문 (`.pptx` Slide 16 / `ppt/generate_ppt.py` L1268–1271):**
> ```python
>     portal_cards = [
>         ("[WEB PPT] 16장 브라우저 슬라이드 뷰어", "브라우저에서 16장 바로 열람 · PDF 인쇄", "https://iamywl.github.io/SWEET_HOME/ppt/", RGBColor(59, 130, 246)),
>         ("[SIMULATOR] 7대 탭 웹 시뮬레이터 (21선)", "자격·HUG·실부담·111건·21개 단지 A/B/C 비교", "https://iamywl.github.io/SWEET_HOME/web/", RGBColor(16, 185, 129)),
>         ("[DOWNLOAD] PowerPoint 원본 & 전체 문서", ".pptx 다운로드 · P01~P11 · 111건 증명서", "https://github.com/iamywl/SWEET_HOME", RGBColor(245, 158, 11)),
>     ]
> ```
> **원문 (`ppt/index.html` Slide 16 L1302–1316):**
> ```html
>             <a class="portal-tile" href="./SWEET_HOME_서울청년주거_임장_종합전략_브리핑.pptx" download>
>               <strong>[PPTX DOWNLOAD] 파워포인트 원본</strong>
>               <span>16장 오프라인 편집·발표용 .pptx 파일 즉시 다운로드</span>
>               <code>SWEET_HOME_서울청년주거_임장_종합전략_브리핑.pptx</code>
>             </a>
> ...
>             <a class="portal-tile" style="border-top-color:#f59e0b;" href="https://github.com/iamywl/SWEET_HOME" target="_blank" rel="noopener noreferrer">
>               <strong>[GITHUB] 전체 11개 페르소나 &amp; 감사 원문</strong>
> ```
- **검증 대조:** 웹 PPT 내부에서 Card 1을 `.pptx` 다운로드로 전환한 설계 의도는 실용적이나, `.pptx` 원본 쪽에서는 ① Card 3 제목이 `[DOWNLOAD] PowerPoint 원본`임에도 URL이 직접 다운로드 주소가 아닌 레포 루트(`https://github.com/iamywl/SWEET_HOME`)를 가리키며, ② `add_textbox()`가 텍스트 런에 `r.hyperlink.address`를 설정하지 않아 **16장 전체 `.pptx` XML 내 `<a:hlinkClick>`가 0건**입니다(PowerPoint·Keynote·PDF 변환본에서 Slide 1·13·16의 어떤 URL도 클릭 불가).

### 인용 6 — `.pptx` Slide 5 vs `ppt/index.html` Slide 5 (L724–731): 세부 보정치 축약 편차
> **원문 (`.pptx` Slide 5 표 1~4행):** `161,679원 (반올림 161,677)` / `월세 60만(연 134.6만) 미환급 소멸액` / `소멸 0원 (17% 100% 수령)`  
> **원문 (`ppt/index.html` Slide 5 L726–730):** `161,679원` / `월세 60만 소멸액` / `소멸 0원 (100%)`
- **검증 대조:** 핵심 수치(`161,679원`, `283,109원`, `437,228원`, `2,062,352원`, `월 13,473원`) 자체는 일치하나, 웹 PPT 표에서는 `(반올림 161,677)`·`(연 134.6만)`·`17%` 근거 표기와 Slide 13 `RF-03`의 `도림천·안양천` 침수 지명이 축약되었고, `.pptx` 16장에 수록된 발표자 노트(공식 출처 URL 포함)가 `ppt/index.html`에서는 열람할 수 없습니다.

---

## 4. 발견된 문제점 / 보완·재조사 권고사항

### P0 (배포 차단 치명 결함) — **0건**
- 단위테스트 50/50 통과, DOM ID 불일치 0건, XSS 취약점 0건, 금지 패턴 0건, `.nojekyll` 실존, 디스크 상대 링크 깨짐 0건 확인.

### P1 (출시 전·직후 반드시 수정 권고) — **4건**

1. **[P1-1] `web/app.js` `syncImjangFormFromSlot()` 1만 원 미만 반올림 손실 및 `web/index.html` `step` 불일치 (12/21개 단지 영향)**
   - **증상:** `CX-01`, `04`, `07`, `11`, `12`, `14`, `18`, `19` 대입 시 관리비·월세 소수점(예: 11.5만→12만, 20.8만→21만, 23.3만→23만)이 폼에 반올림 표시되며, 다른 입력칸 수정 시 `readImjangFormIntoActiveSlot()`이 반올림 값을 덮어써 월 실질주거비가 `-3,000원 ~ +5,000원` 변조됨. 또한 `step="500"`/`step="5"`로 인해 10개 단지에서 HTML5 `:invalid` 상태 발생.
   - **수정안:**
     - `web/app.js` L852–858: `Math.round(E.safeNum(slot.X, 0) / 10000)` → `String(Number((E.safeNum(slot.X, 0) / 10000).toFixed(2)))`로 변경.
     - `web/index.html` L707, L711, L717, L727, L731, L736: 금액 `<input type="number">`의 `step`을 `step="any"`(또는 `step="0.1"`)로 변경.

2. **[P1-2] `web/app.js` `localStorage` 차단 환경 메모리 폴백 부재로 인한 임장 탭/체크리스트 상태 유실**
   - **증상:** `localStorage` 예외 발생 시 `saveImjangSlots()`가 침묵 실패한 뒤 `renderImjangTab()`이 `loadImjangSlots()`로 기본 샘플을 다시 읽어 `loadComplexIntoSlot()`·체크박스·폼 수정이 즉시 무효화됨.
   - **수정안:** `web/app.js` 상단에 `let imjangSlotsCache = null;` 및 `let checklistCache = null;`을 도입해 `save*()` 시 메모리 캐시를 우선 갱신하고, `load*()` 시 `localStorage` 접근 실패 또는 미지원 환경에서 메모리 캐시를 반환하도록 보완.

3. **[P1-3] 한글 파일명 URL 퍼센트 인코딩 누락 (`resolveDocUrl`, `ppt/index.html` `.doc-link`, `.pptx` 다운로드 링크 4곳)**
   - **증상:** `web/app.js` L212 및 `ppt/index.html` L1347이 한글 `.md` 경로를 미인코딩 그대로 GitHub Blob URL로 조합하며 `#anchor` 포함 경로를 놓침. `index.html` L176, `ppt/index.html` L476·L1302, `web/index.html` L18의 `.pptx` 링크도 미인코딩 한글 + 빈 `download` 속성 사용.
   - **수정안:**
     - `resolveDocUrl(href)` 및 `ppt/index.html` `.doc-link` 치환 로직에 경로 세그먼트별 `encodeURIComponent` + `#hash` 분리 처리 적용:
       ```js
       const [pathPart, hashPart] = href.split('#');
       if (isGithubPages && pathPart.startsWith('../') && pathPart.endsWith('.md')) {
         const encoded = pathPart.slice(3).split('/').map(encodeURIComponent).join('/');
         return 'https://github.com/iamywl/SWEET_HOME/blob/main/' + encoded + (hashPart ? '#' + encodeURIComponent(hashPart) : '');
       }
       ```
     - `.pptx` 다운로드 `<a>` 4곳 모두 `href`를 퍼센트 인코딩(`SWEET_HOME_%EC%84%9C%EC%9A%B8...pptx`)하고 `download="SWEET_HOME_서울청년주거_임장_종합전략_브리핑.pptx"` 명시.

4. **[P1-4] `.pptx` 클릭 가능 하이퍼링크 0건 및 Slide 16 카드 구성·Slide 5/13 세부 내용 불일치**
   - **증상:** `.pptx` 16장 전체에 `<a:hlinkClick>`가 0건이어서 PowerPoint/PDF에서 Slide 1·13·16 URL 클릭 불가. Slide 16 Card 3이 `[DOWNLOAD] PowerPoint 원본`이면서 레포 루트 URL을 표기해 `ppt/index.html`과 불일치. Slide 5 `(반올림 161,677)`·`(연 134.6만)` 및 Slide 13 `도림천·안양천` 누락.
   - **수정안:** `ppt/generate_ppt.py` `add_textbox`에 선택적 `hyperlink_url` 파라미터를 추가해 Slide 1·13·16 URL에 `r.hyperlink.address`를 부여하고, Slide 16 Card 3 라벨을 `[GITHUB] 전체 문서 & .pptx 원본`으로 통일(또는 raw 다운로드 URL 병기). `ppt/index.html` Slide 5·13 누락 문구 보강 및 선택적 발표자 노트 토글 추가.

### P2 (품질 고도화 권고) — **3건**

1. **[P2-1] 탭 7 21선 카탈로그 P11 월 실질비 vs 스코어카드 자동 산출값 괴리 안내 보강 (`CX-04/07/16/17/18/19`)**
   - `CX-04`(P11 `367,435원` vs 스코어카드 `310,238원`), `CX-07`(`402,085원` vs `339,409원`), `CX-16`(`562,817원` vs `491,197원`), `CX-18`(`527,817원` vs `456,197원`)에서 보증금 2,000만~6,500만 구간에 `#03 보증부월세대출(1.3%)`이 자동 적용되어 표와 하단 카드 간 월 5.7~8.3만 원 차이가 발생함. 카탈로그 안내문에 "P11 표는 공고 대표 트랙(버팀목/서울이자) 기준, 하단 스코어카드는 현재 탭 1 스펙 기반 `#03 보증부월세(1.3%)` 등 최적 대출 자동 재산정" 안내를 명시할 것.
2. **[P2-2] `web/app.js` DOM 동기화 및 URL 변환 자동 테스트 추가**
   - `web/test_engine.js`는 엔진 50개 테스트를 완비했으나 `web/app.js`의 `resolveDocUrl`, `loadComplexIntoSlot`, `syncImjangFormFromSlot` 왕복 무손실 검증이 부재함. `resolveDocUrl`을 `engine.js`에 export하거나 `web/test_app_sync.js`를 신설해 회귀 방어할 것.
3. **[P2-3] `web/engine.js` L3 헤더 기준일(`2026-12-19` → `2026-12-20`) 동기화 및 배포 후 GitHub Pages 활성화 확인**
   - 현재 `https://iamywl.github.io/SWEET_HOME/{,ppt/,web/}`는 미푸시 상태로 HTTP 404이므로, 수정·푸시 후 GitHub 저장소 `Settings → Pages → main / (root)` 활성화 및 3개 경로 + `.pptx` 다운로드 HTTP 200 최종 확인 필수.

---

## 5. 최종 판정

**`VERDICT: CONDITIONAL_PASS`**

- **판정 근거:** 핵심 엔진 단위테스트 **50/50 PASS**, DOM ID·ARIA **100% 일치**, XSS **0건**, 금지 패턴 **0건**, `.nojekyll` 및 58개 링크 파일 **100% 실존**, 원격 GitHub·공식 딥링크 **HTTP 200**으로 배포 차단급(`P0`) 결함은 없습니다. 다만 `web/app.js`의 21선 폼 반올림 손실·`step` 불일치(**P1-1**), `localStorage` 차단 시 상태 유실(**P1-2**), 한글 URL 퍼센트 인코딩 및 `.pptx` 모바일 `download` 호환성(**P1-3**), `.pptx` 하이퍼링크 0건 및 Slide 16 정합성(**P1-4**) 4건을 보완한 뒤 GitHub Push 및 Pages 활성화를 진행할 것을 조건부로 승인합니다.
