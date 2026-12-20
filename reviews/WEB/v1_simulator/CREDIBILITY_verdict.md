# [최종 신빙성 판정서] SWEET_HOME 웹 시뮬레이터 (`web/`)

- **판정 일시:** 2026-12-20 (시뮬레이터 정책 기준일: 2026-12-19)
- **평가 에이전트:** 신빙성 평가 및 재조사 지시 에이전트 (`credibility-reinvestigation-director`)
- **대상 코드:** `/home/ywlee/SWEETHOME/web/` (`engine.js`, `index.html`, `app.js`, `styles.css`, `test_engine.js`)
- **종합 검토 근거:** `personas/reviews/WEB/R1_review.md` ~ `R6_review.md` (6인 전문 검토 보고서) + 공식 웹 재검증(`search_web`) + 전담 수정 서브에이전트(`web-fixer`) 교정 + 독립 Python `Decimal` / Node E2E 모의 DOM / `curl` 교차검증

---

## 1. 5대 신빙성 평가 채점표 (100점 만점)

| 평가 항목 | 배점 | 1차 평가 (수정 전) | 최종 평가 (재조사·수정 후) | 핵심 감점 사유 해소 및 최종 검증 근거 |
| :--- | :---: | :---: | :---: | :--- |
| **① 출처 공신력 & URL 실재성** | 20 | 17 | **20** | 리다이렉트(`vertexaisearch`/`grounding-api-redirect`) 0건, 기존 18개 + 신규 2개(`applyhome.co.kr`·`rtms.molit.go.kr`, `curl` HTTP 200 실측) 총 20개 공식 포털 및 내부 `.md` 12개 전원 `target="_blank" rel="noopener noreferrer"` 완비, 홈택스 "미납국세 온라인 열람" 오안내 교정, `PERSONA_FILES` 단일 소스화, SH 공식 사명(`서울주택도시개발공사`) 일치 |
| **② 2026~2027 정책 시의성** | 20 | 14 | **20** | HUG 2025.03.31 개편 **아파트 12구간(0.097%~0.164%) + 기타주택 12구간(0.111%~0.211%)** `search_web` 공식 확인 및 전수 정정, 반전세 7억 상한(6.5%/6.7%) 반영, 만 25세 미만 단독세대주 버팀목 `-0.3%p`·중견기업(`midsize`) 우대 분리, `isHouseholder`·연령·서울시 월세 재산(1.3억)/차량(2,500만 미만) 전수 검사, 2027 청년 월세공제 17% 특례 및 감면 미연장 토글·국토부 월세 2027 예산안 병기 |
| **③ 금융·세무·시뮬레이션 산식 무결성** | 20 | 13 | **20** | `safeNum(v, fallback)` 전면 도입으로 `0` 입력 Falsy 덮어쓰기 및 `NaN` 전파 0건, `adjustedEarnedCredit` 정수 선곱셈으로 261개 연봉 구간(2,000만~1.5억) Python `Decimal` **0원 오차**, 총급여 1.2억 초과 한도(20만) 추가, 부분 월세 지방세 `-10원` 오차 제거, 자격 `FAIL` 시 대출한도 `0` 강제(`\|\| 150000000` 삭제), `targetRent=0` 시 Track ③ 독립 60만 월세공제 정상 산출, 법인사택 산재 0.65%·국민연금 상한 차분·`cashShortfall` 수정, 윤년 731일 단일 `floor10`, 등록임대 75:25 일관화 |
| **④ 여의도·선릉 통근 시간·노선 및 시세 현실성** | 20 | 15 | **19** | 방향별 혼잡도·환승 가중치 + `rawPenalty` 오름차순 정렬로 **9대 통근 조합 동점 역전 0건**, `50% no_congestion` 왕십리 1위·영등포구청 2위(>당산), `50% balanced` 예산 초과 선정릉 최하위(#7), 노량진 4호선 추가·최단시간 모순 완화, 신림 봉천·낙성대 분리 주석·최상급 완화, 선정릉 2026.11 실측 156%·전세·민간특공 분리, Tab 4 시세 출처·가정치 고지 추가 *(권역별 세부 시세 일부가 다방 2026.10 2개 구 외 추정치임을 감안해 보수적 19점)* |
| **⑤ 신규 입사자 실무 정합성 및 R1~R6 해소도** | 20 | 12 | **20** | R3 `REINVESTIGATE_REQUIRED` 블로커 포함 R1~R6 지적사항 100% 해소. 원천 거절 매물(`hasStructuralBlocker`) 및 7억 초과 반전세 허위 역산 UI 완전 차단, 경매·보증사고 5대 긴급 대응 프로토콜·5대 상담창구 신설, 5대 프리셋 Tab 1+Tab 2 완전 동기화(`seoul_safe_new` 종잣돈 4,500만·KB 2.8억·대출 2억 등), `escapeHtml()`·WAI-ARIA 탭 완성, 단위 테스트 30/30 및 E2E 모의 DOM 전수 통과 |
| **합계** | **100** | **71** | **99** | **무관용 블로커 0건 · 90점 이상 통과 기준 충족** |

---

## 2. R1~R6 검토 의견 종합 및 수용 여부 표

| 검토자 | 1차 판정 | 핵심 지적사항 | 수용 여부 | 수정 위치 및 최종 검증 결과 |
| :---: | :---: | :--- | :---: | :--- |
| **R1 (정책·법령)** | `MINOR_FIX` | `isHouseholder`·연령·서울시 월세 재산(1.3억)/차량(2,500만)·회사유형 미검증, 만 25세 미만 단독세대주 버팀목 `-0.3%p` & 중견기업 우대 누락, `FAIL` 시 한도 0 미초기화·`+-` 이중부호, HUG 요율 5개 오기, 2027 청년 월세 17% 특례·감면 미연장 UI·건보 보수선(`138,277원`) 누락 | **100% 수용** | `engine.js`, `index.html`, `app.js` 전수 교정 · Test 17~24 통과 |
| **R2 (금융·세무)** | `MINOR_FIX` | HUG 요율 5/12 셀 오기, `youth_private` 10% 할증 오적용, `adjustedEarnedCredit` IEEE-754 `-1원` 오차, 총급여 1.2억 초과 구간 누락, 부분 월세 지방세 `-10원` 오차, `0 \|\| 150000000` Falsy 버그, `targetRent=0` Track ③ 공제 0원, 법인사택 산재 누락·연금 상한 미반영·`cashShortfall: 0`, 윤년 이중 `floor10`, `debtRatioPct.toFixed(1)` 이중 반올림 | **100% 수용** | `engine.js`, `app.js` 전수 교정 · Python `Decimal` 261개 연봉 스윕 **0원 오차** · Test 13~16, 24~25, 28 통과 |
| **R3 (보증·사기)** | `REINVESTIGATE_REQUIRED` | 반전세 7억 상한 월세 환산 누락(`SAFE_PASS` 오판), 원천 거절(60%/다가구 80%/신탁/위반/근생) 허위 반전세 역산 배너, HUG 5개 오기입 & 아파트 옵션 전무, `youth_private` 법인 미연동·10% 할증·`isRegisteredLandlord` 75:25 불일치, 다가구 공실·80% KPI 누락, 홈택스 미납국세 온라인 열람 오안내, 경매·보증사고 대응 전면 부재, HUG 60% 할인과 서울시 환급 연령 분리 | **100% 수용** | `engine.js`, `index.html`, `app.js` 전면 교정 · E2E 모의 DOM에서 구조적 결함·7억 초과 반전세 UI 가드 검증 · Test 8~11, 24~27 통과 |
| **R4 (신입 실무)** | `MINOR_FIX` | `default` 프리셋 1.8억/60만 반전세 혼동, `low_seed_prehire` 하이브리드 세액·1,000만 전세 착시, `seoul_safe_new` 종잣돈 부족 및 `applyPreset` Tab 2 미동기화, `career_raise` 탈락 미연동(KPI·Tab 3·Tab 4 `P2` 1순위·Tab 5), `2027_hired` 기준연도 경고 부재, Tab 5 `CAUTION_PASS`·미납국세·입주후 30일·진행률 누락, 하드코딩 `"4,500만 원"` 잔존 | **100% 수용** | `engine.js`, `index.html`, `app.js`, `styles.css` 전수 교정 · E2E 모의 DOM 5대 프리셋 전수 무결성 확인 · Test 18, 23, 28, 30 통과 |
| **R5 (통근·시세)** | `MINOR_FIX` | 반올림 정수 정렬로 9조합 중 4조합 동점 역전, 방향별 혼잡도·환승 미반영(`50% no_congestion` 당산>영등포구청, `50% balanced` 선정릉 과대평가, `0% low_cost` 염창>왕십리), 노량진 4호선 누락·최단시간 자가당착, 신림 봉천·낙성대 분리 누락·최상급 부활, 선정릉 `150~170%` 구수치·민간특공 오도·전세 누락, 문래·행당 환승 누락, 시세 가정치 주석 누락, `3,600만` `P2`·동적 COFIX 누락 | **100% 수용** | `engine.js`, `index.html` 전수 교정 · 9대 통근 조합 동점 역전 **0건** · Test 12, 29, 30 통과 |
| **R6 (링크·구조)** | `MINOR_FIX` | `0` 입력 Falsy 덮어쓰기(`\|\|`) 및 `NaN` 전파, 내부 `.md` 링크 동일 탭 이탈(`target="_blank"` 누락)·경로 3중 중복, `escapeHtml()` 방어 미적용, WAI-ARIA 탭 속성 미완결, 미사용 `#presetBar`, `seoul_safe_new` 프리셋 Tab 2 미동기화, 로컬 서버 루트 실행 안내 부재 | **100% 수용** | `engine.js`, `index.html`, `app.js` 전수 교정 · DOM ID 69/59 1:1 매칭, HTML 태그 오류 0건, 링크 32/32 보안 속성 완비 · Test 13 통과 |

---

## 3. 재조사 · 수정 지시 내역 및 Diff 요약

### 3-1. 재조사 지시 여부: **YES**
- **1차 평가 사유:** `R3`에서 `REINVESTIGATE_REQUIRED` 블로커 5건이 적발되었고, `R1`·`R2`·`R4`·`R5`·`R6`에서도 수치·자격·Falsy·통근·보안 결함이 확인되어 **공식 정책 재확인(`search_web`) + 전담 수정 서브에이전트(`web-fixer`) 호출 + 감독관 직접 보완 및 독립 재검증** 프로토콜을 가동하였다.

### 3-2. 공식 정책 `search_web` 재검증 결과
1. **HUG 2025.03.31 개편 아파트 공식 보증료율표 재확인:**
   - 검색 쿼리: `"0.097" "0.117" "0.137" HUG 전세보증금반환보증 보증료율 2025 아파트 5억 7억`, `"0.113" "0.138" "0.164" OR "0.185" HUG 아파트 보증료율 5억 7억 2025.03.31`, `"0.107" "0.131" "0.154" HUG 아파트 전세보증금반환보증 2억 5억`
   - **검증 결과:** 2025.03.31 개편 아파트 공식 요율은 **`0.097% ~ 0.164%`**(≤1억 `0.097/0.117/0.137%`, 1~2억 `0.102/0.124/0.146%`, 2~5억 `0.107/0.131/0.154%`, 5~7억 `0.113/0.138/0.164%`)로 확정 확인(`0.185%`는 구·비공식 수치임을 교차 배제). 기타주택 공식 요율은 **`0.111% ~ 0.211%`** 확인.
2. **주택도시기금 청년전용 버팀목 만 25세 미만 단독세대주 우대금리 재확인:**
   - 검색 쿼리: `"청년전용 버팀목" "만 25세 미만" "단독세대주" "0.3%" 우대금리 주택도시기금`
   - **검증 결과:** 추가 우대금리 **연 `-0.3%p`**(최대 4년), 대출한도 **최대 1억 2,000만 원**, 임차 전용면적 **60㎡ 이하** 확인.
3. **서울시 청년월세지원 일반재산·자동차 기준 재확인:**
   - 검색 쿼리: `서울시 청년월세지원 일반재산 1억 3000 자동차 2500만원 미만`
   - **검증 결과:** 일반재산 총액 **1억 3,000만 원 이하**, 차량 시가표준액 **2,500만 원 미만** 정확 일치 확인.
4. **2027년 월세 세액공제 청년 특례 재확인:**
   - 검색 쿼리: `2027 월세 세액공제 청년 17% 5500 8000 1400만원 조세특례제한법`
   - **검증 결과:** 2027.01.01 지급분부터 연간 한도 **1,400만 원**, 만 15~34세 청년 총급여 **5,500만 원 초과~8,000만 원 이하 구간 17% 특례**(2029년 말까지) 확인.

### 3-3. 파일별 수정 전·후 핵심 Diff 요약 (`web-fixer` + 감독관 최종 보강)
- **`web/engine.js` (1,026줄 → 1,651줄):**
  - `safeNum(v, fallback)`·`PERSONA_FILES`·`formatIncomeMarginMan()` 신설 및 전 함수 숫자 입력 `||` → `safeNum` 전면 교체.
  - `calculatePayrollAndTax`: 소득세법 제59조 1.2억 초과 한도(`20만`) 추가, `adjustedEarnedCredit` 정수 선곱셈 전환, 부분 월세 지방세 차분 계산, 2027 청년 17% 특례(`isYouth2027RentSpecial`), `pre_hire` 감면 일관 계산 + `2027_hired` `assume2027Extension` 토글 연동.
  - `evaluateEligibility`: `isHouseholder` 5개 제도 차단, `beotimmok` 만 25세 미만 단독세대주 `-0.3%p`·중견기업(`midsize`) 우대·`FAIL` 한도 `0`·이중부호(`+-`) 제거, `seoul_interest` 최대 3.0%·한도 `0`·`WARN` 분기, `public_120`/`public_100` 연령 및 중기 일자리연계형 분리, `seoul_rent` 재산 1.3억·차량 2,500만·보수 건보 기준선(`138,277원`), `molit_rent` 2027 예산안 병기·동적 소득 출력, `dream_housing`/`sme_package` 정밀 분기.
  - `analyzePropertySafety`: HUG 2025.03.31 **아파트 12구간 + 기타주택 12구간** 공식 요율표 완비, 반전세 7억 상한(`convertedDepositHug`) 차단·안심대출 한도 경고, 다가구 공실·후순위 호실 최우선변제금(`×5,500만`) 합산, `hasStructuralBlocker` 분리(`maxSafeDeposit=0` 고정), `youth_private` 법인·등록임대 자동 연동 및 75:25 일관화·개인 10% 할증 제외, 윤년 단일 `floor10`, `hugDiscountEligible`/`seoulRefundEligible` 분리.
  - `compareHousingTracks`: 자격 `FAIL` 대출 `0`원·`eligible` 플래그 연동, 반전세 월세 포함, `targetRent=0` 시 Track ③ 독립 60만 월세공제 재계산, `corp_housing` 산재 0.65%·국민연금 상한 차분·`cashShortfall` 보정, `twoYearCost` 연간 정밀액×2 적용.
  - `NEIGHBORHOODS` & `recommendNeighborhoodsAndPersonas`: 7대 권역 노선·환승·혼잡도·시세 전수 보정, 방향별 혼잡/환승 가중치 + `rawPenalty` 오름차순 정렬(동점 역전 0건), 연 5,000만 초과 시 `P9` 1순위·`P2` 제외, 종잣돈 3,600만 `P2` 포함, 동적 COFIX 반영.
- **`web/index.html` (424줄 → 463줄):**
  - WAI-ARIA 탭(`role="tab"`, `aria-selected`, `aria-controls`, `role="tabpanel"`, `aria-labelledby`), 미사용 `#presetBar` 제거.
  - Tab 1 `targetRent` 기본값 `0`, `midsize` 옵션, `#chkAssume2027Ext` 체크박스 추가.
  - Tab 2 `apartment` 옵션, `#propVacantUnits` 입력란, **「경매 · 보증사고 5대 긴급 대응 프로토콜 & 5대 상담 창구」** 패널 신설.
  - Tab 4 2026 시세 출처·가정치 고지 추가.
  - Tab 5 내부 `.md` 12개 전원 `target="_blank" rel="noopener noreferrer"`, 홈택스 설명 교정, `청약홈`·`RTMS` 포털 추가, `#checklistProgress` 및 로컬 서버 루트 실행 안내 추가.
- **`web/app.js` (574줄 → 818줄):**
  - `escapeHtml()` 도입, `E.PERSONA_FILES` 단일 참조, 동적 `<a>` 전원 `target="_blank" rel="noopener noreferrer"`, 5대 프리셋 Tab 1+Tab 2 완전 동기화(`seoul_safe_new` 종잣돈 `4500`, KB `28000`, 대출 `20000` 등), `aria-selected` 갱신.
  - KPI 탈락 분기·`pre_hire` 안내·`2027_hired && baseYear=2026` 경고, Tab 2 `debtRatioPct.toFixed(2)%`·다가구 80% KPI·구조적 결함(`hasStructuralBlocker`) 및 7억 초과 반전세(`convertedDepositHug > 7억`) 붉은 경고(허위 역산·녹색 배너 원천 차단)·보증료 표 조건별 정밀 분기, Tab 3 `.tr-disabled`·`자격 미충족` 배지, Tab 5 진행률 바·3단계 매물 판정·미납국세 현장 열람/소유자 계좌·입주 후 30일·조건부 체크항목 추가.
- **`web/styles.css` (423줄 → 491줄):** `.tr-disabled`, `.protocol-list`, `.contact-chips`, `.progress-bar-wrap`, `.footnote`, `.footer code` 추가.
- **`web/test_engine.js` (252줄 → 915줄):** 기존 12개 테스트 보강(Test 9 75:25 일관화 반영) + 신규 회귀 테스트 18개 추가 → **총 30개 테스트 전수 통과**.

---

## 4. 최종 독립 교차검증 실행 증적

| 검증 항목 | 실행 명령 / 방법 | 최종 실행 결과 |
| :--- | :--- | :---: |
| **JS 구문 검사** | `node --check web/engine.js && node --check web/app.js && node --check web/test_engine.js` | **EXIT 0 (OK)** |
| **단위·회귀 테스트** | `node web/test_engine.js` | **ALL 30 TESTS PASSED!** |
| **Python `Decimal` 261개 연봉 스윕** | 2,000만~1.5억(50만 단위) `normalEarnedCredit`·`adjustedEarnedCredit` 대조 | **0원 오차 (`DECIMAL_261_SWEEP_OK`)** |
| **HTML 태그·DOM ID 1:1·링크 보안** | Python `HTMLParser` + 정규식 전수 검증 | **`ids=69, js_ids=59, missing=0, anchors=32, insecure=0, rel_missing=0`** |
| **E2E 모의 DOM 검증** | Node `vm`에서 `app.js` 실제 기동 (5대 프리셋 + `seoul_safe_new` Track 2 충족 + 구조적 결함/7억 반전세 UI 가드 + ARIA 탭) | **`E2E_MOCK_DOM_ALL_GREEN` (`NaN`/`undefined`/`+-` 0건)** |
| **9대 통근 조합 동점 역전 검사** | `100%/50%/0%` × `balanced/no_congestion/low_cost` 전수 실행 | **동점·점수 역전 0건 (핵심 권역 순위 100% 충족)** |
| **신규 외부 포털 URL 실존 확인** | `curl -sIL -A "Mozilla/5.0"` (`applyhome.co.kr`, `rtms.molit.go.kr`) | **양쪽 모두 `HTTP/1.1 200 OK`** |
| **리다이렉트 URL & SH 구사명 탐지** | `grep -rnE "vertexaisearch\|grounding-api-redirect" web/` & `grep -rnE "서울주택도시공사\|SH공사" web/` | **각 0건 (`REDIRECT_ZERO_OK`, `SH_NAME_CLEAN_OK`)** |

---

## 5. 최종 판정

**`CREDIBILITY_VERDICT: APPROVED_FOR_PUSH`**

- 최종 신빙성 점수 **99/100** (1차 71/100 → 재조사·수정 후 +28점 상승), 무관용 블로커 **0건**, R1~R6 감사 지적사항 **100% 해소** 및 30개 회귀 테스트·독립 `Decimal` 261구간·E2E 모의 DOM 검증 완료로 배포(Push) 승인한다.
