# WEB 시뮬레이터 금융·세무 수치 교차검산 검토 보고서 (R2)

## 1. 검토 페르소나 및 검증 범위
- **검토 페르소나:** `R2_금융세무_수치검산관` (Financial & Tax Math Verifier)
- **검토 대상 파일:**
  - `/home/ywlee/SWEETHOME/web/engine.js` (1,026 lines)
  - `/home/ywlee/SWEETHOME/web/test_engine.js` (252 lines)
  - `/home/ywlee/SWEETHOME/web/app.js` (574 lines — 프리셋 입력·반올림·표시 정합성 연동 검증)
  - 교차 대조 기준 문서: `personas/P2`, `P4`, `P5`, `P7`, `P8`, `research/06`, `research/08` 및 2026-12-19 기준 세법·4대보험·HUG 규정
- **검증 범위:**
  1. 2026·2027 4대보험(10원 절사), 근로소득공제, 과세표준, 산출세액, 중소기업 취업자 90% 감면(연 200만 원 캡), `조특법 시행령 제27조 제9항` 근로소득세액공제 안분 축소, `소득세법 제59조의4 제9항` 표준세액공제 0원 배제, 월세 세액공제 실환급액/소멸액(지방세 포함)
  2. HUG 2025.03.31 개편 보증료율표 전 12개 셀(보증금 4구간 × 부채비율 3구간), 선순위 50% 초과 10% 할증, 60% 할인, 서울시 40만 원 환급, 대출특약보증료(`×0.8×0.00031`), 반전세 전환율(법정 5.25% / HUG 2026 6.5% / HUG 2027 6.7%)
  3. `evaluateEligibility` 및 `compareHousingTracks`의 버팀목·서울시 이자지원·일반월세·법인사택(`corp_housing`) Win-Win 절감액 산식, 월 현금흐름·2년 순비용, `app.js`의 5대 프리셋 및 반올림 표시(`fmtWon`, `fmtMan`, `.toFixed(1)`)

---

## 2. 실행한 검증 도구/명령어 및 결과 증적

1. **단위 테스트 실행 (`node /home/ywlee/SWEETHOME/web/test_engine.js`)**
   - 결과: `ALL 12 TESTS PASSED!` (exit code `0`)
   - 한계 확인: 기존 12개 테스트는 HUG 보증료율표 중 부채비율 80% 초과 단일 셀(`0.184%`)만 검증하며, `targetDeposit > 3억`·`targetRent = 0`·연봉 5,000만 초과·감면 미캡 구간(연봉 3,700만)·연봉 1.2억 초과·법인사택 산재/국민연금 상한 경계를 전혀 커버하지 않음.

2. **독립 `python3` (`decimal.Decimal`) 급여·세무 교차검산 (7개 대표 시나리오 + 연봉 2,000만~1.5억 261개 스윕 + 월세 101개 스윕)**
   - 핵심 결과:
     - `2026_default_no_sub`(연봉 4,500만, 식대 20만, 청약 0): 4대보험 월 `344,950원`(연금 `168,620` + 건보 `127,620` + 요양 `16,760` + 고용 `31,950`), 과세표준 `25,320,600원`, 산출세액 `2,538,090원`, 중기감면 `2,000,000원`, 조정 근로소득세액공제 `140,602원`, 표준세액공제 `0원`, 잔여국세 `397,488원`, 지방세 `39,740원`, 합계 `437,228원`, 월세 60만 실환급 `437,228원` / 소멸 `909,172원` → **Python `Decimal` 1원 단위 완전 일치.**
     - `2026_default_app_preset`(청약 300만 → 소득공제 120만): 과세표준 `24,120,600원`, 산출세액 `2,358,090원`, 조정 근로소득세액공제 `100,710원`, 잔여총세액 `283,110원`(국세 `257,380` + 지방세 `25,730`), 소멸 `1,063,290원` → **완전 일치.**
     - `2027_sme_eligible`(2027 국민연금 5.0% `177,500원`, 장기요양 13.90% `17,730원`, 4대보험 월 `354,800원`, 월세 한도 `1,400만 원`): 과세표준 `24,002,400원`, 산출세액 `2,340,360원`, 잔여총세액 `268,301원` → **완전 일치.**
     - **불일치 적발 ① (IEEE-754 1원 버그):** 연봉 2,000만~1.5억 261개 스윕 중 **4건**(2,000만·2,950만·3,700만·3,850만 원)에서 `adjustedEarnedCredit`가 `-1원` 오차 발생 (`37,000,000원` 시 Decimal `72,720원` vs `engine.js` `72,719원` → 결정국세 `+1원` 과다).
     - **불일치 적발 ② (소득세법 제59조 1.2억 초과 구간 누락):** 과세총급여 1.2억 초과 56개 구간 전부 불일치 (`연봉 1.3억` 시 `normalEarnedCredit` 법정 `200,000원` vs `engine.js` `500,000원` → 총세액 `-330,000원` 과소 산출).
     - **불일치 적발 ③ (부분 월세 환급 지방소득세 10원 오차):** 감면 제외 업종 + 월세 `504,900원` 입력 시 실제 지방세 절감 `103,000원`(`187,480 - 84,480`) vs `engine.js` `102,990원`(`-10원`).

3. **독립 `python3` (`Decimal`) HUG 전 12개 셀·엣지케이스·5대 프리셋 및 `app.js` 표시 시뮬레이션**
   - 핵심 결과:
     - **HUG 보증료율표 12개 셀 중 5개 셀 오기 적발** (`≤1억` 3개 셀 전부, `1~2억 70~80%`, `2~5억 70~80%`).
     - 반전세 전환율(`excessDeposit = 21,000,000원`): 법정 5.25% `91,875원`, HUG 2026 6.5% `113,750원`, HUG 2027 6.7% `117,250원` → **1원 단위 완전 일치.**
     - 대출특약보증료(`144,000,000 × 0.8 × 0.00031 × 730/365 = 71,424` → 10원 절사 `71,420원`) → **완전 일치.**
     - 윤년 `days = 731` 41개 스윕 중 **4건**에서 이중 `floor10`으로 `-10원` 오차 적발 (`1억`·`1.05억`·`1.15억`·`2.55억`).
     - `compareHousingTracks` 및 `app.js` 5대 프리셋 교차 실행으로 `0 || 150000000` Falsy 버그, `career_raise` 탈락 후 허위 대출한도, `targetRent = 0` Track ③ 세액공제 0원 버그, `low_seed_prehire` 1,000만 전세 왜곡 및 하이브리드 세액, `corp_housing` 산재보험 누락(`-46,800원`)·한계 10원 절사 비선형(`-120원`)·국민연금 상한 미반영(`+342,000원`) 적발.

---

## 3. 원문 인용 대조 및 팩트/수치 검증 내역

### 인용 ① HUG 2025.03.31 개편 보증료율표 5/12 셀 오기 (`web/engine.js:615-623`)
> ```js
> } else if (deposit <= 100000000) {
>   annualRate = debtRatioPct <= 70 ? 0.00107 : debtRatioPct <= 80 ? 0.00145 : 0.00175;
> } else if (deposit <= 200000000) {
>   annualRate = debtRatioPct <= 70 ? 0.00117 : debtRatioPct <= 80 ? 0.00155 : 0.00184;
> } else if (deposit <= 500000000) {
>   annualRate = debtRatioPct <= 70 ? 0.00124 : debtRatioPct <= 80 ? 0.00163 : 0.00197;
> } else {
>   annualRate = debtRatioPct <= 70 ? 0.00132 : debtRatioPct <= 80 ? 0.00172 : 0.00211;
> }
> ```
- **대조 검증 (`P8_전세사기방어_권리분석_보증법률실전형.md:80-83`, `P2:112-113`, `research/06:448` 공식 HUG 요율표):**

| 보증금 구간 (기타주택) | 부채비율 | 공식 HUG 요율 | `engine.js` 코드 | 판정 | 2년 기본료 오차 (60% 할인 후 오차) |
| :--- | :---: | :---: | :---: | :---: | :--- |
| 1억 원 이하 | ≤ 70% | **0.111%** | `0.107%` | **오기** | 보증금 1억 기준 `-8,000원` (`-3,200원`) |
| 1억 원 이하 | 70~80% | **0.142%** | `0.145%` | **오기** | 보증금 1억 기준 `+6,000원` (`+2,400원`) |
| 1억 원 이하 | > 80% | **0.172%** | `0.175%` | **오기** | 보증금 1억 기준 `+6,000원` (`+2,400원`) |
| 1억 초과~2억 이하 | 70~80% | **0.151%** | `0.155%` | **오기** | P8 1.8억 사례 `+14,400원` (`+5,760원`) |
| 2억 초과~5억 이하 | 70~80% | **0.161%** | `0.163%` | **오기** | 보증금 3억 기준 `+12,000원` (`+4,800원`) |
| 나머지 7개 셀 | — | 일치 | 일치 | 통과 | `0원` |

- 또한 `engine.js:625-626`에서 `const seniorSurcharge = totalSeniorAll > maxTotalCap90 * 0.5;`를 `propertyType === 'youth_private'`(법인 임대보증금보증)에도 그대로 적용하여, 건물 근저당이 큰 민간 청년안심주택 입력 시 존재하지 않는 10% 할증이 붙는 오차가 발생함(`rawFee` `807,000원` → `887,700원`, 임차인 25% `201,750원` → `221,920원`).

---

### 인용 ② 근로소득세액공제 안분 축소 IEEE-754 1원 오차 & 1.2억 구간 누락 (`web/engine.js:155-181`)
> ```js
> if (taxableAnnual > 70000000) {
>   earnedCreditCap = Math.max(500000, 660000 - (taxableAnnual - 70000000) * 0.5);
> } else if (taxableAnnual > 33000000) {
>   earnedCreditCap = Math.max(660000, 740000 - (taxableAnnual - 33000000) * 0.008);
> }
> ...
> const adjustedEarnedCredit =
>   calculatedTax > 0 && smeTaxReduction > 0
>     ? Math.floor(normalEarnedCredit * (1 - smeTaxReduction / calculatedTax))
>     : normalEarnedCredit;
> ```
- **1원 오차 검증 (line 180):** 연봉 `37,000,000원`(과세 `34,600,000원`, 청약 0) 기준 `calculatedTax = 1,634,730원`, `smeTaxReduction = 1,471,257원`(정확히 `0.9`), `normalEarnedCredit = 727,200원`.
  - 수학적 정밀값(`Decimal`): `727,200 × (1,634,730 − 1,471,257) / 1,634,730 = 72,720.0` → **`72,720원`**
  - `engine.js:180`: `1 - (1471257 / 1634730) === 1 - 0.9 === 0.09999999999999998` → `Math.floor(72719.99999999999)` = **`72,719원` (`-1원` 오차 → 국세 `+1원` 과다)**.
- **법정 한도 구간 누락 (lines 156-160):** `소득세법 제59조 제2항`상 총급여 1억 2,000만 원 초과 구간(`max(200,000, 500,000 - (총급여 - 1.2억) × 0.5)`)이 누락됨. UI 입력 상한이 연봉 1.5억+상여 0.5억이므로 `연봉 1.3억`(과세 1.276억) 입력 시 세액공제 한도가 `20만 원`이 아닌 `50만 원`으로 적용되어 총결정세액이 **`-330,000원`** 과소 계산됨.
- **표준세액공제 0원 (line 184) & 월세 세액공제 지방세 (line 203):** `standardCredit = specialInsuranceAnnual > 0 ? 0 : 130000`은 `소득세법 제59조의4 제9항`과 완벽히 부합. 단 line 203 `floor10(actualRentNationalRefund * 0.1)`은 부분 환급 시(예: 감면 제외 업종 + 월세 `504,900원`, `natBefore = 1,874,890`, `actNat = 1,029,996`, `natAfter = 844,894`) 실제 지방세 절감액 `187,480 - 84,480 = 103,000원` 대신 `102,990원`을 산출하여 **`-10원` 오차** 발생.

---

### 인용 ③ `compareHousingTracks` 대출한도 Falsy 버그 및 `targetRent = 0` 세액공제 0원 버그 (`web/engine.js:294, 330, 686-754`)
> ```js
> // engine.js:294 (evaluateEligibility)
> const bLoanLimit = bDepositOk ? Math.min(bMaxCap, Math.floor(targetDeposit * 0.8)) : 0;
> // engine.js:686-696 (compareHousingTracks)
> const seedMoney = Math.max(0, Number(input.seedMoney || 30000000));
> const deposit = Math.max(0, Number(input.targetDeposit || 180000000));
> const rent = Math.max(0, Number(input.targetRent || 600000));
> const bLoan = Math.min(eligibility.beotimmokLimit || 150000000, Math.floor(deposit * 0.8));
> // engine.js:716
> const sLoan = Math.min(200000000, Math.floor(deposit * 0.9));
> // engine.js:737-739
> const wRent = rent > 0 ? rent : 600000;
> const wMonthlyTaxRefund = Math.round(payroll.actualRentTotalRefund / 12);
> ```
- **버그 3-A (`0 || 150000000` Falsy 폴백 & 자격 미충족 무시):**
  - `targetDeposit = 350,000,000원`(3억 초과)이면 `evaluateEligibility`는 `beotimmok: FAIL`, `beotimmokLimit = 0`을 반환하나, `engine.js:696`의 `0 || 150000000`이 `150,000,000`으로 평가되어 Track ①에 **1.5억 원 버팀목 대출**이 강제 산출됨.
  - `app.js` 프리셋 `career_raise`(과세 5,160만 > 5,000만, `beotimmok: FAIL` & `seoul_interest: FAIL`)에서도 `bLoanLimit`(line 294)과 `sLoanLimit`(line 330)이 `bIncomeOk`/`sIncomeOk`를 검사하지 않아, 상단 KPI(`app.js:310`)가 **"버팀목 예상 연 2.60% (최대 15,000만 원)"**, Track ①이 `15,000만`, Track ②가 `19,800만` 대출을 정상 통과처럼 계산함. 또한 `engine.js:320`은 `소득 여유 +-160만 원`으로 이중 부호(`+-`)를 출력.
  - `engine.js:686-690`의 `||` 기본값은 사용자가 명시적으로 `0`을 입력(예: `seedMoney = 0`, `emergencyReserve = 0`, `targetDeposit = 0`)할 때 각각 `3,000만`·`200만`·`1.8억`으로 조용히 되돌림(`??` 사용 필요).
- **버그 3-B (`targetRent = 0` 시 Track ③ 월세 세액공제 0원 오산):**
  - `app.js:159-160`이 `monthlyRent = targetRent`로 전달하므로, 5개 프리셋 중 3개(`jeonse_independent`, `seoul_safe_new`, `career_raise`, 모두 `targetRent = 0`)에서 `payroll.actualRentTotalRefund === 0`. 그런데 Track ③(`engine.js:737-753`)은 `wRent = 600,000원`을 가정하면서도 `payroll.actualRentTotalRefund`(0원)를 그대로 차감하여 **"월세 60만+관리 8만 − 세액공제 실환급 월 0.0만 (명목 대비 연 0.0만 소멸)"**으로 오표시함(실제 `jeonse_independent`는 월 `23,593원` 실환급·연 `106.3만` 소멸, `career_raise`는 연 100만 원+ 실환급).
- **버그 3-C (`low_seed_prehire` 프리셋 월세 보증금 1,000만 → 1,000만 전세 왜곡 & 하이브리드 세액):**
  - `low_seed_prehire`(`targetDeposit = 1,000만, targetRent = 55만, joinTiming = 'pre_hire'`)에서 Track ①·②가 월세 `55만 원`을 탈락시키고 `1,000만 원` 전세(대출 800만/900만, 월 현금 `114,667원` / `138,525원`, 2년 비용 `375.2만` / `432.5만`)로 계산함. 동시에 `calculatePayrollAndTax`(`engine.js:170`)는 `pre_hire`에서 연봉 4,500만 소득은 유지한 채 중기 감면만 꺼버려 **비감면 풀세액 + 월세 세액공제 월 10.3만(0원 소멸)**이라는 존재하지 않는 하이브리드 수치를 생성함.

---

### 인용 ④ 법인사택(`corp_housing`) 절감액 산식 & `app.js` 반올림 표시 (`web/engine.js:795-826`, `web/app.js:372, 428-448`)
> ```js
> // engine.js:804-817
> const employer4InsSavedMonthly =
>   floor10(corpSupportMonthly * c.pensionRate) +
>   floor10(corpSupportMonthly * c.healthRate) +
>   floor10(floor10(corpSupportMonthly * c.healthRate) * c.careRateOfHealth) +
>   floor10(corpSupportMonthly * 0.0115); // 사업주 고용(0.9%+0.25% 안고·직능)
> const employerSavedAnnual = employer4InsSavedMonthly * 12 + corpSupportMonthly;
> ...
> initCash: 100000,
> cashShortfall: 0,
> note: `... 근로자 세금·4대보험 연 ${(employeeTaxInsSavedAnnual / 10000).toFixed(1)}만 + 회사 4대보험·퇴직금 연 ${(employerSavedAnnual / 10000).toFixed(1)}만 절감`,
> ```
- **근로자 절감액 검산 (`annualSalary = 4,500만, subscriptionAnnual = 0` 기준):**
  - `engine.js` `employeeTaxInsSavedAnnual = 1,526,106원` (4대보험 증분 `699,720원` + 세액 증분 `826,386원` = `1,263,614 - 437,228`).
  - `P7` 문서 표(`1,526,110원`)와의 `4원` 차이는 `P7`이 결정국세를 10원 절사(`397,480`·`1,148,740`)한 반면 `engine.js`가 원 단위 결정세액(`397,488`·`1,148,744`)을 유지한 차이로, 원 단위 연말정산 기준 자체는 타당함.
- **사업주 절감액 3중 결함:**
  1. **산재보험 누락:** `P7` 기준(사무·IT 평균 예시 0.65% = 월 `3,900원`, 연 `46,800원` 포함 → 사업주 4대보험 `764,520원`, 퇴직금 포함 `1,364,520원`)과 달리 산재보험을 아예 제외하여 **`1,317,600원`(`-46,920원`)**으로 산출.
  2. **한계(Marginal) 10원 절사 비선형 오차:** `floor10(600,000 × rate)` 독립 계산으로 장기요양보험이 월 `2,830원`이 되나, 실제 보수월액 `355만 → 415만` 증분은 `19,600 − 16,760 = 2,840원`으로 **월 `10원`(연 `120원`) 과소 산출**.
  3. **국민연금 상한(`6,370,000원`) 미반영:** 연봉 `8,000만 원`(월 과세 `6,466,667원`) 입력 시 근로자 연금 증분은 `0원`인데 사업주 절감액에는 연 **`342,000원`**의 유령 연금 절감액이 포함됨.
- **`cashShortfall: 0` 하드코딩 (`engine.js:817`) 및 비교가능성:** `usableSeed < 100,000`일 때도 `0원`을 반환하며, 월 현금흐름(`80,000원`)은 기존 연봉 외 **추가 복지** 전제임을 테이블 행에 명시하지 않아 자력 부담 트랙 ①~⑤와 직접 비교 시 착시 유발.
- **`app.js` / `engine.js` 반올림·표시 괴리:**
  1. **`app.js:429-430` vs `engine.js:821`:** `default` 프리셋에서 상단 배너는 `1,505,766원 + 1,317,600원 = 2,823,366원`(`282.3만`)으로 정확히 표시하나, 테이블 비고(`engine.js:821`)는 `.toFixed(1)` 개별 반올림으로 `150.6만 + 131.8만`(= 합 `282.4만`)을 출력해 `0.1만 원` 합산 불일치.
  2. **`app.js:372` 부채비율 이중 반올림:** `engine.js:658`에서 소수 2자리 반올림 후 `app.js:372`에서 `.toFixed(1)` 재반올림 → `debtRatioPct = 80.04%` 매물이 화면에 **`80.0%`**로 표시되면서 실제로는 `80% 초과` 요율(`0.184%`)이 적용됨.
  3. **`compareHousingTracks` `twoYearCost` 반올림 드리프트 및 기준 불일치:**
     - `Math.round(월액) × 24` 방식으로 인해 `default` Track ③ `twoYearCost = 16,353,768원` vs 정밀값 `16,353,780원`(`-12원`), `seoul_safe_new` Track ② `13,760,008원` vs `13,760,000원`(`+8원`).
     - `monthlyNetWithOpp`는 자기자본 기회비용(3%)을 포함하나 `twoYearCost`는 제외하여, `default` 프리셋에서 Track ①(월 실질 `502,000원` > Track ② `498,450원`)과 `twoYearCost`(Track ① `1,088.8만` < Track ② `1,188.3만`) 간 **순위 역전** 발생.

---

## 4. 발견된 문제점 / 보완·재조사 권고사항

### 재현 코드 (Node.js 1-line 실행 확인 완료)
```js
const E = require('./web/engine.js');
// [P0-1] HUG 보증료율표 오기 (1~2억 70~80%: 공식 0.151% vs 엔진 0.155%)
console.log(E.analyzePropertySafety({ propertyType:'villa', officialPrice:180000000, deposit:180000000 }).annualRatePct); // 0.155 (기대 0.151)
// [P0-2] 버팀목 한도 0 || 150000000 Falsy 버그 (보증금 3.5억)
const p0 = E.calculatePayrollAndTax({ annualSalary:45000000, targetDeposit:350000000 });
const e0 = E.evaluateEligibility({ annualSalary:45000000, targetDeposit:350000000 }, p0);
console.log(e0.beotimmokLimit, E.compareHousingTracks({ targetDeposit:350000000 }, p0, e0).tracks[0].loan); // 0, 150000000
// [P0-3] targetRent=0 시 Track 3 월세 세액공제 0원 버그
const p1 = E.calculatePayrollAndTax({ annualSalary:45000000, monthlyRent:0 });
const e1 = E.evaluateEligibility({ annualSalary:45000000, targetDeposit:180000000, targetRent:0 }, p1);
console.log(E.compareHousingTracks({ targetDeposit:180000000, targetRent:0 }, p1, e1).tracks[2].note); // 실환급 월 0.0만
// [P1-1] 조특법 시행령 제27조 제9항 IEEE-754 1원 버그
console.log(E.calculatePayrollAndTax({ annualSalary:37000000, subscriptionAnnual:0 }).adjustedEarnedCredit); // 72719 (기대 72720)
```

### 우선순위별 수정 권고 목록
| 우선순위 | 위치 | 결함 요약 | 구체적 수정 방안 |
| :---: | :--- | :--- | :--- |
| **P0** | `engine.js:615-621` | HUG 보증료율표 **5/12 셀 오기** (`≤1억` 전부, `1~2억`·`2~5억` 70~80%) | `≤1억`: `0.00111 / 0.00142 / 0.00172`, `1~2억`: `0.00117 / 0.00151 / 0.00184`, `2~5억`: `0.00124 / 0.00161 / 0.00197`로 교정 |
| **P0** | `engine.js:294, 330, 696, 716` + `app.js:310` | `FAIL` 시에도 대출한도 산출 및 `0 \|\| 150000000` Falsy 버그, `+-` 이중 부호(`320`) | `bLoanLimit`·`sLoanLimit`에 전체 자격(`bAgeOk && bIncomeOk && bAssetOk && bDepositOk` 등) 조건 반영, `compareHousingTracks`에서 `??` 및 `eligibility.seoulInterestLimit` 직접 사용, `FAIL` 시 KPI·트랙에 "자격 미충족" 명시 |
| **P0** | `engine.js:737-753` | `targetRent === 0` 시 Track ③이 월세 60만 원 가정하면서 세액공제 0원 적용 | Track ③ 전용으로 `calculatePayrollAndTax({ ...input, monthlyRent: wRent })`를 별도 호출해 실환급·소멸액 산출 (단, `low_seed_prehire`의 `targetDeposit < 5000만 && targetRent > 0` 시 Track ①·②에 반전세 월세 반영 또는 예시 전세 보증금 분리) |
| **P1** | `engine.js:180` | `adjustedEarnedCredit` IEEE-754 `-1원` 오차 | `Math.floor((normalEarnedCredit * (calculatedTax - smeTaxReduction)) / calculatedTax)`로 정수 분자 선곱셈 적용 |
| **P1** | `engine.js:804-817` | `corp_housing` 산재보험 누락(`-46,800원`), 한계 `floor10` 오차(`-120원`), 연금 상한 637만 미반영, `cashShortfall: 0` 하드코딩 | `corpTaxableSim`과 동일하게 보수월액 `base → base + 600,000` 차분(`Math.min(pensionMaxBase, ...)` 포함) 및 선택적 산재보험(0.65% 명시) 반영, `cashShortfall: Math.max(0, 100000 - usableSeed)` 수정 |
| **P1** | `engine.js:156-160, 203` | 소득세법 제59조 총급여 1.2억 초과 구간(`20만` 한도) 누락, 부분 월세 환급 지방세 `-10원` 오차 | `taxableAnnual > 120000000` 분기 추가; `actualRentLocalRefund = localTaxBeforeRent - floor10((nationalTaxBeforeRent - actualRentNationalRefund) * 0.1)`로 수정 |
| **P2** | `engine.js:625-632, 686-690, 711, 731, 752` + `app.js:372` | `youth_private` 10% 할증 오적용, 윤년 이중 `floor10`(`-10원`), `\|\|`의 `0` 입력 무력화, `debtRatioPct.toFixed(1)` 이중 반올림, `twoYearCost` `±8~12원` 드리프트 및 기회비용 기준 불일치 | `seniorSurcharge`에서 `propertyType !== 'youth_private'` 조건 추가, 할인율 적용 후 단일 `floor10`, 입력 기본값 `??` 전환, 부채비율 소수 2자리(`.toFixed(2)`) 표기, `twoYearCost`를 연간 정밀액×2 기준 및 기회비용 포함/미포함 일관화 |
| **P2** | `test_engine.js` | 테스트 커버리지 사각지대 | HUG 12개 셀 전수 테스트, `37,000,000원` 1원 회귀 테스트, `targetDeposit = 3.5억`·`career_raise`·`targetRent = 0`·`corp_housing` 연금 상한/산재 테스트 추가 |

---

## 5. 최종 판정

핵심 2026·2027 4대보험 10원 절사·기본 연봉 4,500만 원 세액·`조특법 시행령 제27조 제9항`·`소득세법 제59조의4 제9항`·HUG 대출특약보증료·반전세 전환율(5.25%/6.5%/6.7%)은 독립 `Decimal` 검산과 정확히 일치하여 **외부 재조사는 불필요**하다. 다만 **HUG 보증료율표 5/12 셀 오기**, **`compareHousingTracks`의 `0 || 150000000` Falsy 버그 및 `targetRent = 0` 세액공제 0원 버그**, **IEEE-754 1원 오차(`engine.js:180`)**, **`corp_housing` 사업주 절감액 산식 결함** 등 사용자에게 오수치를 노출하는 명확한 코드 버그가 다수 확인되어 수정 및 회귀 테스트 보강이 필요하다.

VERDICT: MINOR_FIX
