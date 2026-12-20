# [R3 감사 보고서] 보증금 안전 · 전세사기 방어 · 권리분석 적대적 검증

- **검토 페르소나:** R3 — 보증금 안전 · 전세사기 방어 · 권리분석 감사관
- **검토 기준일:** 2026-12-20
- **최종 판정:** `VERDICT: FAIL` *(PPT 16장·웹 PPT는 P1 1건·P2 1건 보완 시 통과 가능 수준이나, 웹 시뮬레이터 v3 `web/engine.js`의 21개 실제 단지 `slotPreset`·대출/안전 판정 로직에서 **법정 취급 불가 대출 오배정 P0 2건[21선 중 6곳, 28.6%]** 및 **P1 2건**이 실증 확인되어 수정·재검증 전 배포 불가)*

---

## 1. 검토 페르소나 및 검증 범위

### 1.1 완독·감사 대상 산출물
1. **PowerPoint 16장 원본:** `/home/ywlee/SWEETHOME/ppt/SWEET_HOME_서울청년주거_임장_종합전략_브리핑.pptx` (1~16장 전수 이미지·텍스트 완독 및 XML/발표자 노트 교차 검증)
2. **웹 PPT 뷰어 및 생성 스크립트:** `/home/ywlee/SWEETHOME/ppt/index.html` (1,402라인 전수), `/home/ywlee/SWEETHOME/ppt/generate_ppt.py` (1,300라인 전수)
3. **웹 시뮬레이터 v3 (21개 실제 단지 연동):** `/home/ywlee/SWEETHOME/web/engine.js` (`analyzePropertySafety`, `evaluateImjangProperty`, `buildBrowserImjangPrompt`, `REAL_COMPLEX_IMJANG_CATALOG` CX-01~CX-21), `/home/ywlee/SWEETHOME/web/app.js`, `/home/ywlee/SWEETHOME/web/index.html`, `/home/ywlee/SWEETHOME/web/test_engine.js`
4. **정합 기준 원문:** `/home/ywlee/SWEETHOME/personas/P11_여의도선릉_7대권역_실제단지21선_온라인임장_실사판독리포트.md`, `/home/ywlee/SWEETHOME/personas/P08_전세사기방어_권리분석_보증법률실전형.md`, `/home/ywlee/SWEETHOME/personas/P10_여의도선릉_온라인사전임장_실전동선_단지검증형.md`

### 1.2 R3 핵심 감사 체크포인트
- `CX-06` 도림브라보(가입 후 HUG 갱신 거절형) 및 `CX-09` 사당역 코브(당초 미가입·강제경매형) 사고 유형·수치와 **SH 서울주택도시개발공사 공공임대분 안전 분리** 정확성
- Slide 14 일반 6대 안전 게이트 · 민간 청년안심 5대 게이트 · 가계약 3중 방어 · 본계약 필수 특약 5종(② 잔금 익일 특약 채권적 효력 한계 경고 포함) · 전세사기피해자법 `2025.5.31` 이전 최초 계약 한정 법령 정확성
- `REAL_COMPLEX_IMJANG_CATALOG` 21개 `slotPreset`을 Tab 7(`evaluateImjangProperty`) 및 Tab 2 전송(`btnImjangSendToHug` → `analyzePropertySafety`)에 대입했을 때 위험 단지(`CX-06`, `CX-09`) 차단 여부 및 SH 공공임대(`CX-04/07/19`)·민간 안심(`CX-16/17/18`)·일반 오피스텔(`CX-01/02/03/10/12/15/21`) 오판 여부

---

## 2. 실행한 검증 도구/명령어 및 결과 증적

| # | 실행 검증 명령어 / 도구 | 핵심 실행 결과 증적 |
| :---: | :--- | :--- |
| **1** | `node web/test_engine.js` | 기존 자동 테스트 **50/50 PASS** 확인 (단, 테스트 49번이 `SH 공공임대 → #03 보증부월세 / 서울이자 오배정` 및 `법인 민간안심 → #03 오배정`을 검증하지 못해 결함 미탐지) |
| **2** | `node -e '...'` (21개 `slotPreset` × 5개 종잣돈 구간 `1천/1.5천/2천/3천/5천만` 전수 실행 + Tab 7→Tab 2 전송 + `/browser` 프롬프트 감사) | • **`CX-06`/`CX-09`:** `RF-02/05` 해제 상태에서도 `seniorMortgage > 60%`·`126% 초과` 이중 차단으로 Tab 7 `CONTRACT_FORBIDDEN`, Tab 2 `REJECT` 완벽 확인<br>• **[P0-1 적발] `CX-04`/`CX-07`:** 모든 종잣돈에서 `bosung_wolse(#03)` 강제 배정(`CX-04` 대출 `33,074,999원` IEEE-754 `-1원` 오차 포함)<br>• **[P0-1 적발] `CX-19`:** 종잣돈 1천~2천만에서 `seoul_interest(HF 90%, 7,981.2만)` 배정, 3천~5천만에서 개인용 `isHugCombinedLoan=true`(24개월 월세 차감 `6,501.12만`, 허위 특약보증료 `32,240원`)<br>• **[P0-2 적발] `CX-16`/`CX-17`/`CX-18`:** 법인 임대인(`youth_private`, `isCorpLandlord: true`)임에도 `bosung_wolse(#03)` 배정<br>• **[P1-3 적발] `CX-01`/`02`/`03`/`10`/`12`:** 부채비율 `95.24~98.77%`임에도 `SAFE_PASS`(경고 0건), Tab 2 전송 시 `CX-01`/`03` 서울이자(HF)에 허위 HUG 특약보증료 `84,810원`/`99,200원` 산출 |
| **3** | `curl -sL --max-time 8 "https://nhuf.molit.go.kr/FP/FP05/FP0502/FP05020701.jsp"` (주택도시기금 청년전용 보증부월세대출 공식 원문 파싱) | 공식 원문 직접 확인: **`8. (공공임대주택) ... (대출신청 물건지가 공공임대주택인 경우 취급 불가)`** 및 **`담보취득: 주택도시보증공사 전세금안심대출보증`** (단독 담보 — 법인 임대인 취급 불가!) |
| **4** | `python3 -c '...'` (`.pptx` XML 16장 텍스트/노트 추출 + `Decimal` HUG 경계·보증료 검산) | • PPTX 16장 완결성 확인, Slide 8·9·10·14 핵심 키워드 대조 완료<br>• `CX-01` 1.9억 최소 KB=`211,111,111원`, `CX-02` 2.0억 최소 KB=`222,222,222원`, `CX-03` 2.3억 최소 기준시가=`182,539,683원`<br>• `CX-04` `47,250,000 × 0.7 = 33,075,000.0` (JS `Math.floor` = `33,074,999`, `-1원` 오차)<br>• `CX-01` 서울이자 1.71억 2년 HF 보증료(0.04%): 수도권 80%=`109,440원` vs `engine.js` 100%=`136,800원` |
| **5** | `grep -rn "vertexaisearch\|grounding-api-redirect\|서울주택도시공사\|http://" ppt/ web/index.html web/engine.js web/app.js` | 금지 리다이렉트·구 명칭(`서울주택도시공사`)·비암호화 `http://` **0건 (CLEAN)** |
| **6** | `curl -sL -o /dev/null -w "%{http_code}"` (서울시 팩트브리핑 3건·SOCO `boardId=6253`·`khug.or.kr/jeonse/`·`1in.seoul.go.kr`·`housing.seoul.go.kr`) | 전수 **HTTP 200 OK** 확인 (`2020050`, `2020407`, `2017517`, `boardId=6253`, `khug.or.kr/jeonse/` HEAD/GET 200, `1in.seoul.go.kr`, `housing.seoul.go.kr`) |
| **7** | 공식 법령 교차 확인 (`search_web` — 전세사기피해자법 `2025.5.31` / 국세징수법 §109 `1천만 원 초과`) | • 전세사기특별법: 유효기간 2027.5.31 연장, 단 **2025.5.31 이전 최초 계약 체결 건 한정(2025.6.1 이후 제외)** 일치 확인<br>• 국세징수법 §109: 임대인 동의 없는 미납국세 단독 열람은 **임차보증금 1천만 원 초과** 한정(정확히 1,000만 원은 불가) 확인 |

---

## 3. 원문 인용 대조 및 팩트/수치 검증 내역

### 인용 1 — `CX-06` 도림브라보 & `CX-09` 사당역 코브 사고 유형·수치 및 SH 공공 분리 (✅ 정합 PASS)
- **출처:** `ppt/generate_ppt.py` L828~844 (Slide 8), `ppt/index.html` L896~909 (Slide 8), Slide 9·10 표, `personas/P11_...md` §1-2
- **원문 발췌 (`ppt/generate_ppt.py:838-843` & `ppt/index.html:896-908`):**
  > `[경보 1 · X] CX-06 도림브라보 (가입 후 HUG 갱신 거절형)`  
  > `단지 구조: 영등포구 도신로 59 (총 99세대 = SH 공공 18 + 민간 81)`  
  > `사고 실증: 민간 41세대(일부 보도 43)가 1년 단위 보증 갱신 시 임대인 재정 악화로 HUG 거절 → 26.1월 과태료 3천만·일부 경매 개시`  
  > `분리 판정: 민간임대분 100% 계약 금지(X) / SH 공공 18세대만 안전 분리`
  >
  > `[경보 2 · X] CX-09 사당역 코브 (당초 미가입·강제경매형)`  
  > `단지 구조: 동작구 남부순환로269길 8 (총 152세대 = SH 공공 24 + 민간 128)`  
  > `사고 실증: 민간 85세대(약 104억) 선순위 근저당·가압류 강제경매 → 80명 사기피해 인정 (사당 코브 10명 선지급 / 서울시 전체 누적 163명·197억)`  
  > `분리 판정: 민간임대분 100% 계약 금지(X) / SH 공공 24세대만 안전 분리`
- **검증 판정:** P11 원문 및 서울시 팩트브리핑(`mediahub 2017517 / 2020050 / 2020407`)과 세대수·피해액·선지급 수치·사고 유형(갱신 거절형 vs 당초 미가입·강제경매형) 및 **SH 서울주택도시개발공사 공공임대분 안전 분리**가 100% 정확히 일치함.

### 인용 2 — `CX-06`·`CX-09` Tab 7 `slotPreset` 위험 차단 구조 (✅ 차단 PASS)
- **출처:** `web/engine.js` L4770~4789 (`CX-06`), L4887~4906 (`CX-09`)
- **원문 발췌 (`web/engine.js:4887-4906`):**
  > `nickname: '[CX-09] 사당역 코브 민간임대분 (X · 104억 강제경매 경보)',`  
  > `propertyType: 'youth_private', officialPrice: 150000000, seniorMortgage: 140000000, deposit: 90000000,`  
  > `isRegisteredLandlord: true, isCorpLandlord: true, redFlags: ['RF-02', 'RF-05'], qualityChecks: CK_X_14`
- **검증 판정:** `CX-06`(선순위 1.2억 > 60% 한도 1.176억, 합계 2.0억 > 126% 한도 1.764억)과 `CX-09`(선순위 1.4억 > 60% 한도 1.26억, 합계 2.3억 > 126% 한도 1.89억) 모두 `RF-02`/`RF-05` + 구조적 근저당/126% 초과 이중 방어가 걸려 있어, 사용자가 체크박스를 임의로 해제해도 Tab 7 `CONTRACT_FORBIDDEN` 및 Tab 2 `REJECT`로 완벽 차단됨.

### 인용 3 — SH 공공임대 3곳(`CX-04`, `CX-07`, `CX-19`)의 `officetel_kb` 위장 매핑 (❌ P0 결함 적발)
- **출처:** `web/engine.js` L4693~4710 (`CX-04`), L4810~4827 (`CX-07`), L5277~5295 (`CX-19`)
- **원문 발췌 (`web/engine.js:4693-4708` & `5278-5293`):**
  > `nickname: '[CX-04] 영등포구청역 포레나당산 (SH 공공 17㎡)',`  
  > `locationMemo: '영등포구청역 6번 146m · SH 서울주택도시개발공사 공공임대 (보증리스크 0원)',`  
  > `propertyType: 'officetel_kb', officialPrice: 180000000, seniorMortgage: 0, deposit: 47250000, monthlyRent: 208000, ...`  
  > `isRegisteredLandlord: false, isCorpLandlord: false`
  >
  > `nickname: '[CX-19] 삼성동 마에스트로 (SH 공공 20㎡ · 선릉 2분)',`  
  > `propertyType: 'officetel_kb', officialPrice: 280000000, seniorMortgage: 0, deposit: 88680000, monthlyRent: 309000, ...`  
  > `isRegisteredLandlord: false, isCorpLandlord: false`
- **검증 판정:** SH 공공임대 전용 `propertyType` 없이 민간 개인 오피스텔(`officetel_kb`, `isCorpLandlord: false`)로 인코딩한 결과, `CX-04`/`07`에는 공공임대 원천 불가 상품(`#03 보증부월세대출`), `CX-19`에는 공공임대 원천 불가 상품(`서울시 이자지원`, 1천~2천만 구간) 또는 개인용 HUG 안심대출 결합(3천~5천만 구간, 허위 특약보증료 `32,240원` 및 593만 원 한도 과소 산정)이 자동 적용되는 중대 결함 발생.

### 인용 4 — `evaluateImjangProperty`의 `#03 보증부월세대출` 조건식 법인·공공 미차단 (❌ P0 결함 적발)
- **출처:** `web/engine.js` L4146~4160
- **원문 발췌 (`web/engine.js:4146-4157`):**
  > `} else if (`  
  > `  monthlyRent > 0 &&`  
  > `  deposit > 20000000 &&`  
  > `  deposit <= 65000000 &&`  
  > `  monthlyRent <= 700000 &&`  
  > `  canBeotimmok`  
  > `) {`  
  > `  estimatedLoan = Math.min(45000000, Math.floor(deposit * 0.7));`  
  > `  loanRatePct = 1.3;`  
  > `  loanTrackType = 'bosung_wolse';`
- **검증 판정:** `nhuf.molit.go.kr/FP/FP05/FP0502/FP05020701.jsp` 공식 원문상 `#03 청년전용 보증부월세대출`은 ① **공공임대주택 취급 불가**, ② **유일한 담보가 HUG 전세금안심대출보증(법인 임대인 불가)**임에도 `!isCorpOrYouthPrivate && !isPublicRental` 가드가 누락되어, SH 공공임대(`CX-04`, `CX-07`) 2곳과 법인 민간 청년안심주택(`CX-16`, `CX-17`, `CX-18`) 3곳 = 총 5개 단지에 취급 불가 대출을 자동 배정함. 또한 `Math.floor(47250000 * 0.7)`에서 IEEE-754 오차(`33,074,999원`) 발생.

### 인용 5 — Slide 14 일반 6대 안전 게이트 · 본계약 특약 5종 · 전세사기피해자법 (⚠️ 부분 결함: P1 1건 · P2 1건)
- **출처:** `ppt/generate_ppt.py` L1107, L1111~1120, L1151~1152 (Slide 14), `ppt/index.html` L1140, L1147~1155, L1187~1188
- **원문 발췌 (`ppt/generate_ppt.py:1107, 1111, 1118-1119, 1151`):**
  > `"전세사기피해자법은 2025.5.31 이전 최초 계약 한정 → 2026·2027년 신규 계약자는 '사전 HUG 반환보증'이 유일한 방패입니다."`  
  > `title="■ 일반 오피스텔 · 빌라 · 다가구 6대 안전 게이트"`  
  > `("⑤ 임대인 세금 체납 검증: ", "계약 전 국세·지방세 납세증명서 + 보증 1천↑ 개시 전 단독 열람"),`  
  > `("⑥ HF–HUG 미스매치 차단: ", "서울이자(HF) 대출 시 계약 시작 14일 전 HUG 사전한도심사 필수"),`  
  > `["② 잔금 익일 권리변동 금지", "잔금 익일 24시까지 근저당·매매 금지 (+ 채권적 한계 보완: 잔금 직전/익일 등기부+접수현황 0건 재열람!)"]`
- **검증 판정:**
  - ✅ 전세사기피해자법 `2025.5.31 이전 최초 계약 한정`, 가계약 3중 방어, 민간 청년안심 5대 게이트(민특법 §49③·⑦, §45②, 1년 갱신, 75:25/40만 제외, `2026.7.1` 부채비율 90% 전환), 본계약 필수 특약 5종 및 ② 채권적 효력 한계 경고는 **모두 정확**.
  - ❌ **[P1-2]** ⑥번은 `'다가구'`가 포함된 카드 안에서 HUG 사전한도심사를 예외 없이 `"필수"`로 기재했으나, P08 §3.1 및 `web/engine.js:972`에 명시된 대로 **다가구주택·법인·외국인 임대인은 HUG 사전한도심사 원천 미적용(불가)**임.
  - ⚠️ **[P2-1]** ⑤번과 특약 ③번의 `보증 1천↑`는 통상 `1,000만 원 이상(≥)`으로 오독되나, 국세징수법 §109상 단독 열람은 **`1,000만 원 초과`(> 1,000만 원)** 계약 한정(정확히 1,000만 원 계약은 임대인 동의 필수).

### 인용 6 — `web/app.js` Tab 5 체크리스트 구버전 `[계약서 특약 3종]` 잔존 (❌ P1 결함 적발)
- **출처:** `web/app.js` L362~365
- **원문 발췌 (`web/app.js:363-365`):**
  > `id: 'prop_clauses',`  
  > `text: '[계약서 특약 3종] ① 대출·HUG 반환보증 부결 시 계약금 전액 반환, ② 잔금 익일까지 근저당 등 권리변동 금지, ③ 전입신고·확정일자 협조 삽입.',`
- **검증 판정:** Slide 14·P10 §4-2·Tab 7 `RF-05`(`web/engine.js:3887`)는 모두 **본계약 필수 보호 특약 5종**(③ 미납세금·4대보험 해제, ④ 바지임대인 승계 거부, ⑤ 채권양도 금지 배제 + ② 채권적 효력 한계 경고)을 기준으로 삼는데, Tab 5 동적 체크리스트만 구버전 `3종`에 머물러 핵심 방어 특약 3건과 채권적 한계 경고가 누락됨.

---

## 4. 발견된 문제점 / 보완·재조사 권고사항

### [P0-1] SH 공공임대 3곳(`CX-04`, `CX-07`, `CX-19`)의 `officetel_kb` 위장 매핑 → 법정 취급 불가 대출 오배정 & 허위 HUG 보증료 산출
- **대상 파일:** `web/engine.js` (`analyzePropertySafety`, `evaluateImjangProperty`, `buildBrowserImjangPrompt`, `REAL_COMPLEX_IMJANG_CATALOG` L4693~4710, L4810~4827, L5277~5295), `web/index.html`, `web/app.js`
- **결함 내용:**
  1. `CX-04`(포레나당산 SH 17㎡)·`CX-07`(더써밋타워 SH 18㎡)을 Tab 7에 대입하면 모든 종잣돈 구간에서 공공임대 원천 취급 불가 상품인 **`#03 청년전용 보증부월세대출(1.3%)`**이 자동 배정됨(`nhuf.molit.go.kr/FP/FP05/FP0502/FP05020701.jsp` 8항 위반, P11 월 실질비 36.7만/40.2만 대비 31.0만/33.9만으로 왜곡, `CX-04`는 `Math.floor(47250000*0.7)=33,074,999원` `-1원` 부동소수점 오차 동반).
  2. `CX-19`(삼성동 마에스트로 SH 20㎡)을 종잣돈 1천~2천만 구간에서 대입하면 공공임대 원천 불가 상품인 **`서울시 청년 이자지원(HF 90%, 7,981.2만)`**이 자동 배정됨(`web/engine.js:487` 자체 규정과 정면 충돌).
  3. 종잣돈 3천~5천만 구간의 `CX-19` 및 Tab 2 전송 시 `CX-04/07/19` 전원에서 공기업(SH) 매물에 **개인용 HUG 안심대출 결합(`isHugCombinedLoan=true`)**이 적용되어 24개월 월세 차감(`CX-19` 대출 `7,094만 → 6,501.12만`, 593만 과소) 및 허위 특약보증료(`16,400~32,240원`)·허위 민간 HUG 반환보증료(`104,890~196,860원`)·허위 서울시 40만 환급이 계산됨.
  4. `buildBrowserImjangPrompt`가 SH 공공임대 3곳에 `"KB시세 하위평균가 90% 담보인정 한도 통과 여부"` 점검을 지시함.
- **수정안:**
  1. `analyzePropertySafety`·`evaluateImjangProperty`·`buildBrowserImjangPrompt` 및 UI `<select>`(`propType`, `imjPropType`)에 **`public_rental` (`공공임대주택 — SH·LH 공공 · 보증리스크 0원`)** 유형을 신설.
  2. `propertyType === 'public_rental'`일 때:
     - `analyzePropertySafety`: `verdict: 'SAFE_PASS'`, 반환보증료·특약보증료·서울시 40만 환급 모두 **`0원`**, 경고에 `"SH·LH 공공임대주택은 공공주택사업자 직접 임대(보증리스크 0원) · 단, 서울시 이자지원 및 보증부월세대출(#03) 불가(버팀목 HF 80%만 가능)"` 안내.
     - `evaluateImjangProperty`: `#03 보증부월세대출` 및 `seoul_interest` 분기를 **명시적 차단**하고 **`beotimmok` (HF 80%, `isHugCombinedLoan: false`)**으로만 배정.
     - `buildBrowserImjangPrompt`: KB시세 대신 `SH 서울주택도시개발공사(https://www.i-sh.co.kr) 및 SOCO 공고문상 임대인 SH 여부·공공임대 호실 확인` 지시.
  3. `CX-04`, `CX-07`, `CX-19`의 `slotPreset.propertyType`을 `'public_rental'`로 교체하고, `test_engine.js`에 3곳의 `loanTrackType === 'beotimmok'`, `totalOutOfPocketFee === 0`, `seoul_interest`/`bosung_wolse` 미배정 회귀 테스트 추가.

### [P0-2] 법인 임대인 민간 청년안심주택 3곳(`CX-16`, `CX-17`, `CX-18`)에 `#03 청년전용 보증부월세대출` 자동 오배정
- **대상 파일:** `web/engine.js` L4146~4160 (`evaluateImjangProperty`)
- **결함 내용:**
  - `nhuf.molit.go.kr/FP/FP05/FP0502/FP05020701.jsp` 공식 원문상 `#03 청년전용 보증부월세대출`의 담보취득 수단은 **`HUG 전세금안심대출보증` 단독**이며, HUG 전세금안심대출보증은 **법인 임대인(민간 청년안심주택 포함) 취급 불가** 상품임.
  - 그러나 `web/engine.js:4146-4152`에 `!isCorpOrYouthPrivate` 조건이 누락되어, `propertyType: 'youth_private'`, `isCorpLandlord: true`인 **`CX-16`(5,500/38만), `CX-17`(6,500/70만), `CX-18`(5,500/35만)**에 모두 `#03 보증부월세대출(연 1.3%)`이 자동 배정되어 월 실질주거비가 P11 대비 7.2~8.3만 원씩 과소 산출됨.
- **수정안:**
  - `web/engine.js:4146-4153` 조건에 **`!isCorpOrYouthPrivate && propertyType !== 'public_rental'`**을 추가하고, IEEE-754 오차 방지를 위해 `Math.floor(Math.round(deposit * 0.7))`로 보정:
    ```js
    } else if (
      monthlyRent > 0 &&
      deposit > 20000000 &&
      deposit <= 65000000 &&
      monthlyRent <= 700000 &&
      canBeotimmok &&
      !isCorpOrYouthPrivate &&
      propertyType !== 'public_rental'
    ) {
      estimatedLoan = Math.min(45000000, Math.floor(Math.round(deposit * 0.7)));
    ```
  - `test_engine.js`에 `CX-16/17/18` 대입 시 `loanTrackType !== 'bosung_wolse'` 회귀 테스트 추가.

### [P1-1] Tab 5 체크리스트(`web/app.js:364`)가 구버전 `[계약서 특약 3종]` 유지 — Slide 14·P10·Tab 7 `RF-05` 5종과 불일치
- **대상 파일:** `web/app.js` L362~365
- **결함 내용:** Slide 14, P10 §4-2, Tab 7 `RF-05`는 모두 **본계약 필수 보호 특약 5종**을 강제하나, Tab 5 체크리스트(`prop_clauses`)만 구버전 `3종`을 표기하여 **③ 미납세금·4대보험 해제, ④ 바지임대인 승계 거부, ⑤ 채권양도 금지 배제** 및 **② 잔금 익일 특약의 채권적 효력 한계(등기부+접수현황 0건 재열람)**가 누락됨.
- **수정안:** `web/app.js:364`를 5종 체계로 동기화:
  `[본계약 필수 특약 5종] ① 대출·HUG 반환보증 거절 시 무효·계약금 전액 반환, ② 잔금 익일 24시 권리변동 금지(+채권적 한계 보완: 잔금 직전·익일 등기부+접수현황 0건 재열람), ③ 미납국세·지방세(법인 4대보험) 체납 시 해제, ④ 임대기간 중 매매 14일 전 서면통지·바지임대인 승계 거부, ⑤ 반환채권 양도금지 특약 배제.`

### [P1-2] Slide 14 일반 6대 안전 게이트 ⑥번 — 다가구주택 HUG 사전한도심사 원천 미적용 예외 누락
- **대상 파일:** `ppt/generate_ppt.py` L1119 (Slide 14), `ppt/index.html` L1154 (Slide 14)
- **결함 내용:** 카드 제목은 `일반 오피스텔 · 빌라 · 다가구 6대 안전 게이트`인데 ⑥번에 `"서울이자(HF) 대출 시 계약 시작 14일 전 HUG 사전한도심사 필수"`라고 예외 없이 기재하여, P08 §3.1 및 `web/engine.js:972`의 **단독·다가구·법인·외국인 임대인 사전한도심사 원천 미적용** 규정과 충돌.
- **수정안:** ⑥번 문구를 다음과 같이 정교화 후 `.pptx` 재생성 및 `ppt/index.html` 동기화:
  `⑥ HF–HUG 미스매치 차단: 서울이자(HF) 대출 시 계약금 5%+임대차신고 후 시작 14일 전 HUG 사전한도심사 필수 (※ 다가구·법인·외국인 임대인은 미적용 → 자가검증+특약 ① 방어)`

### [P1-3] 일반 오피스텔 경계 단지(`CX-01/02/03/10/12`, `CX-21`) 경고 공백 · Tab 2 전송 시 허위 특약보증료 · HF 보증료 80% 미적용
- **대상 파일:** `web/engine.js` L938~985 (`analyzePropertySafety`), L4268~4279 (`evaluateImjangProperty`), `web/app.js` L286~310 (`readPropertyInput`), L1499~1530 (`btnImjangSendToHug`)
- **결함 내용:**
  1. **KB 90%/126% 턱걸이 & 오피스텔 전입불가 경고 부재:** `CX-01`(부채비율 `98.19%`, KB 2.15억→2.10억 하락 시 즉시 `REJECT`), `CX-02`(`98.77%`), `CX-03`(`96.07%`), `CX-10`(`97.93%`), `CX-12`(`95.24%`)가 경고 0건 `SAFE_PASS`(35/35 만점)로 통과되며, `CX-21`(역삼 월세 1,000/100만) 역시 오피스텔 **'주거용·전입 가능' 필수 경고**나 전세 전환 시 KB 90% 거절 경고가 0건임.
  2. **Tab 7 → Tab 2 전송 시 HF 대출에 허위 HUG 특약보증료 청구:** `CX-01`/`CX-03`(서울이자 HF 90%)을 Tab 2로 전송할 때 `readPropertyInput()`이 `isHugCombinedLoan`을 전달하지 않아(기본 `true`), Tab 2에서 존재하지 않는 HUG 특약보증료 `84,810원`/`99,200원`이 부과됨.
  3. **HF 대출보증료 수도권 보증비율 80% 미반영 & 비용 미합산:** `web/engine.js:4269`의 `hfGuaranteeFeeRef = floor10(estimatedLoan * 0.0004 * 2)`가 2025.07.21 수도권 보증비율 80%(`* 0.8`)를 빠뜨려 25% 과대 표기(예: `CX-01` 1.71억 기준 `109,440원` 대신 `136,800원`)하고, `monthlyFeeAmortized`에는 `0원`으로 누락.
  4. **`CX-04` 포레나당산 민간 409세대 대규모 근저당 구분 안내 보강:** SH 공공 87세대 프리셋에 `민간 409세대(82.5%) 계약 시 건물 전체 대규모 근저당으로 전세대출 한도 제한 가능 → 반드시 공고상 임대인 SH 여부 확인` 경고를 `locationMemo`/가이드에 명확히 강조할 필요.
- **수정안:**
  - `analyzePropertySafety`에 ① `debtRatioPct >= 90 && debtRatioPct <= 100` 시 `"HUG 담보인정 한도 90% 이상 경계 구간 — 실계약 전 KB 하위평균가/기준시가 재확인 및 보증금 하향 협상 필수"` 주의 경고 추가(단 `CX-01` 등 `S`등급 불필요 강등 방지를 위해 `boundaryWarnings` 또는 `CAUTION` 정책을 P11 등급 체계와 조율), ② `propertyType === 'officetel_kb' || propertyType === 'officetel_base'` 시 `"오피스텔 계약서·확인설명서 '주거용·전입신고 가능' 명시 필수(업무용·전입불가 시 대항력·최우선변제·세액공제 전부 소멸)"` 상시 안내 추가.
  - Tab 2에 `대출 보증기관 선택(HUG 안심결합 / HF 별도·서울이자)` 체크·연동을 추가해 `btnImjangSendToHug` 전송 시 `isHugCombinedLoan`을 보존.
  - `web/engine.js:4269`를 `floor10(estimatedLoan * 0.8 * 0.0004 * 2)`로 교정하고 `netMonthlyHousingCost` 월 환산 보증료에 반영해 P11 1원 검산치와 정합화.

### [P2-1] Slide 14 미납국세·지방세 단독 열람 기준 `보증 1천↑` → `보증 1천 초과`로 정밀화
- **대상 파일:** `ppt/generate_ppt.py` L1118, L1152 (Slide 14), `ppt/index.html` L1153, L1188 (Slide 14)
- **결함 내용:** 국세징수법 제109조·지방세징수법 제6조상 임대인 동의 없는 단독 열람은 **임차보증금 `1,000만 원 초과`(> 1,000만 원)** 계약만 가능하며, 정확히 1,000만 원 계약(`CX-21` 1,000/100만 등)은 임대인 동의가 필요함. 동일 PPT 내 `↑` 기호가 `이상(≥)` 의미로 혼용되므로 오독 위험 존재.
- **수정안:** 두 곳 모두 `보증 1천↑` → **`보증 1천 초과`**로 수정 후 `.pptx` 재생성.

### [P2-2] `web/engine.js`·`web/app.js` 등록임대/민간 청년안심 경고문에 `CX-06` 1년 갱신 공백·`2026.7.1` 부채비율 90%·민특법 §49⑦ 보강
- **대상 파일:** `web/engine.js` L979~982, `web/app.js` L399
- **결함 내용:** Slide 14의 민간 청년안심 5대 게이트는 완벽하나, `web/engine.js:980`·`web/app.js:399`의 경고문에는 `민특법 제49조 제3항`만 적혀 있고 **제7항(미가입 동의서 거부), 1년 단위 보증 갱신 만료 30일 전 재확인(CX-06 교훈), 2026.7.1 부채비율 90% 전환 및 신축 PF 공동근저당 확인** 문구가 누락됨.
- **수정안:** 해당 경고문 2곳에 `민특법 제49조 제3항·제7항(일부보증·미가입 동의서 거부)`, `1년 단위 보증 만료 30일 전 갱신 재확인(CX-06 교훈)`, `2026.7.1 부채비율 90% 전환·신축 PF 근저당 확인` 문구를 병기.

---

## 5. 최종 판정

`VERDICT: FAIL`

### 영역별 판정 요약
| 감사 영역 | 세부 판정 | 핵심 사유 |
| :--- | :---: | :--- |
| **`CX-06`·`CX-09` 사고 수치 & SH 공공 분리** | **PASS** | P11·서울시 팩트브리핑 3건·Slide 8/9/10·Tab 7 이중 차단(`CONTRACT_FORBIDDEN`) 100% 정합 |
| **PPT 16장 & 웹 PPT (`ppt/index.html`)** | **CONDITIONAL_PASS** | Slide 14 핵심 방어 체계·가계약 3중·특약 5종·채권적 한계·`2025.5.31` 법령 정확; 단 `P1-2`(다가구 사전한도심사 예외) 및 `P2-1`(`1천↑→1천 초과`) 보완 필요 |
| **웹 시뮬레이터 v3 (`web/engine.js`·`app.js`)** | **FAIL** | **`P0-1`(SH 공공 `CX-04/07/19` 오매핑→불가 대출·허위 보증료)** 및 **`P0-2`(법인 민간안심 `CX-16/17/18`→`#03 보증부월세` 불가 대출 오배정)**, `P1-1`(Tab 5 특약 3종→5종), `P1-3`(경계 경고·Tab 2 전송 특약보증료·HF 80%) 수정 및 회귀 테스트 추가 후 재검증 필수 |
