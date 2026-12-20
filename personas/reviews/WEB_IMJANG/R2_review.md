# WEB_IMJANG 검토 보고서 — R2 (금융세무·수치검산관)

## 1. 검토 페르소나 및 검증 범위
- **검토 페르소나**: R2 (금융세무·수치검산관)
- **검토 기준일**: 2026-12-19 (2026년 확정 기준 및 2027년 적용 기준 병행 대조)
- **검토 대상 파일** (`read_file` 전문 정독 완료):
  - `/home/ywlee/SWEETHOME/web/engine.js` (전체 4,318행 중 `calculatePayrollAndTax`, `evaluateEligibility`, `analyzePropertySafety`, `compareHousingTracks`, `recommendNeighborhoodsAndPersonas`, 그리고 임장 엔진부 `IMJANG_*` · `evaluateImjangProperty` · `compareImjangProperties` L3877~4318 중점 검증)
  - `/home/ywlee/SWEETHOME/web/app.js` (전체 1,386행 중 `PRESETS`, `renderAll`, 탭 7 임장 UI 바인딩·렌더링·탭 2 전송부 L780~988, L1266~1348 중점 검증)
  - `/home/ywlee/SWEETHOME/web/test_engine.js` (전체 1,238행, 특히 임장 단위 테스트 35~40번 L1098~1238 검증)
  - `/home/ywlee/SWEETHOME/web/index.html` (탭 7 HTML 입력 필드·단위·안내 문구 대조)
- **핵심 검증 항목**:
  1. `evaluateImjangProperty` 대출 트랙 선택·한도·금리·월 이자 산출
  2. 월세 세액공제(중소기업 취업자 90% 감면 결정세액 상한 연동 · 조특법 시행령 §27⑨ 안분 축소 · 지방소득세 차분 · 2026/2027 한도 및 청년 17% 특례)
  3. HUG 반환보증료(60% 할인·등록임대 25% 분담·서울시 40만 환급) 및 대출특약보증료(0.031%×80%) 24개월 환산(`monthlyFeeAmortized`)
  4. 초기 필요 현금(`requiredInitCash`) 및 초기 자금 과부족(`cashShortfall`)
  5. 100점 종합 스코어(`35 + 25 + 25 + 15`) 및 4점 배수 물리 품질 점수(`0~100`, `PASS 80+ / HOLD 68~76 / DROP ≤64`)·최종 등급·비교표 정렬
  6. 엣지케이스(`0원`, `NaN`/`Infinity`/음수, 고연봉 5,200만·5,400만·6,500만·8,000만 초과, 보증금 3억/7억 초과, 비세대주, 만 24세/36세, 입사 전 `pre_hire`, 대기업 등)

---

## 2. 실행한 검증 도구/명령어 및 결과 증적

### 2-1. 기존 단위 테스트 실행 (`node web/test_engine.js`)
```bash
node web/test_engine.js
```
- **실행 결과**: 종료코드 `0`, `ALL 40 TESTS PASSED!` (1~34번 기존 엔진 테스트 + 35~40번 임장 테스트 전원 통과).
- 단, 후속 교차검증에서 **Test 36~37이 웹 기본 프리셋(`seedMoney: 30,000,000`)이 아닌 `seedMoney: 45,000,000`으로 실행**되어 기본 프리셋의 핵심 결함(아래 4-1)을 탐지하지 못했음을 확인.

### 2-2. Python `Decimal` 독립 재구현 × Node.js `engine.js` 20대 시나리오 전수 대조
- Python `decimal.Decimal` (`ROUND_FLOOR`, `ROUND_CEILING`, JS `Math.round` 동등 반올림)으로 세법·4대보험·HUG 24셀 보증료율·대출한도·이자·세액공제·보증료 24개월 환산·초기 현금·스코어 공식을 독립 재구현하여 Node.js `evaluateImjangProperty` 출력과 17개 필드를 전수 대조함.
- **실행 결과 요약**:
  - `Total cases: 20, Arithmetic/Decimal mismatches: 0` (부동소수점·10원 절사·세액공제 환급·이자 계산의 **수식 구현 자체는 0원 오차로 정확 일치**).
  - HUG 보증료 스트레스 테스트(보증금 1억~3.5억 8구간): `rawFee`, `tenantFeeBeforeSupport`, `seoulSupportRefund`, `loanSpecialFee` 전 구간 `Decimal` 100% 일치(`match=True`).

### 2-3. 경계값·엣지케이스·기본 프리셋(A/B/C) 전수 스윕 실행 증적
| 검증 구분 | 검증 입력/조건 | 실측 출력 증적 | 판정 |
|---|---|---|---|
| 기본 프리셋 × 예시 A (`PRESETS.default`: 종잣돈 3,000만, 비상금 200만) | 보증금 1.8억, `officetel_kb` 2.2억 | `track=서울시 청년 이자지원 (한도 우위)`, `loan=162,000,000(90%)`, `rate=2.47%`, `verdict=CAUTION_PASS` (**warnings: 보증금 80% 초과**), `specFee=80,350`, `fee24=3,348`, `sc=24+24+23+8=79 (A_GOOD)` | **버그 발견** (자가 -11점 + HUG 특약료 오부과) |
| 종잣돈 4,500만 × 예시 A (`seedMoney=4,500만`) | 보증금 1.8억, `officetel_kb` 2.2억 | `track=청년전용 버팀목 (+중기우대)`, `loan=144,000,000(80%)`, `rate=2.60%`, `int=312,000`, `specFee=71,420`, `fee24=2,976`, `netM=414,976`, `init=36,671,420`, `sc=35+25+23+8=91 (S_RECOMMEND)` | 정상 일치 |
| 기본 프리셋 × 예시 B (반전세 1.2억/35만) | `officetel_base` 1.6억, 청약 300만 | `loan=96,000,000`, `int=208,000`, `refund=23,593` (연 283,110÷12), `verdict=CAUTION_PASS` (**warnings: 반전세 HUG 안심대출 상한 8,928만 초과**), `sc=24+17+19+8=68 (B_HOLD)` | **자가 감점 확인** |
| 기본 프리셋 × 예시 C (다가구 11억·선순위 80.2% + `RF-02`) | `dagagu`, 공실 3호실(+1.65억) | `blockers`: 123,500만 > 123,200만(80.2%), `verdict=REJECT`, `refund=0`, `oop=241,910`, `fee24=10,080`, `finalGrade=CONTRACT_FORBIDDEN` (#3 격리) | 정상 차단 |
| 고연봉 5,200만 (식대 20만 비과세 vs 식대 0) | `annualSalary=5,200만` | 식대 20만 시 과세 4,960만≤5,000만 → 버팀목 `2.60%`/`1.44억` 유지; 식대 0 시 과세 5,200만>5,000만 → 시중은행 폴백 `4.12%`/`1.44억`, `oop=733,820(fee24=30,576)`, `netM=624,976` | 기준선 정확(단, HF 특약료/UI 괴리 이슈 존재) |
| 보증금 3억 경계 (`3.0억` vs `3.5억` vs `7.5억`) | 3.0억(아파트 4억) / 3.5억(4.5억) / 7.5억(10억) | 3.0억: 서울시 이자지원 2억(`2.47%`), 환급 적용; 3.5억: 버팀목·서울시 FAIL → 시중은행 2억(`4.12%`), 환급 0, `short=123,130,400`, `B_HOLD(67점)`; 7.5억: HUG 7억 초과 `REJECT` → `CONTRACT_FORBIDDEN` | 3억/7억 경계 정상(단, 1.23억 부족에 `B_HOLD` 과대평가) |
| 월세 세액공제 × 중기 90% 감면 (`4,500만`, 월세 60만) | 청약 0 / 청약 300만 / 대기업 | 청약 0: 결정세액 `437,228원` → 실환급 `437,228`(월 `36,436`), 소멸 `909,172`; 청약 300만: 결정세액 `283,110` → 실환급 `283,110`(월 `23,593`), 소멸 `1,063,290`; 대기업: 전액 환급 `1,346,400`(월 `112,200`), 소멸 `0` | **Decimal 0원 일치** |
| 2027 월세 한도 1,400만 & 청년 17% 특례 | 2027, 34세, 연봉 6,500만(과세 6,260만), 월세 120만 | 한도 `1,400만`, 17% 특례 적용 → 명목·실환급 `2,618,000원`(월 `218,167`), 소멸 `0` | **Decimal 0원 일치** |
| 4점 배수 전수 (`k = 0..25`) | `qualityChecks` 0~25개 | `k=0..16`(0~64점) `DROP`→`C_WEAK`, `k=17..19`(68/72/76점) `HOLD`→최대 `A_GOOD`, `k=20..25`(80~100점) `PASS`→85점+ 시 `S_RECOMMEND` | **경계 100% 정확** |
| `shortfallPenalty` 경계 (`0, 1, 500만, 500만+1, ..., 5,000만`) | `req=51,354,200` 기준 `seedMoney` 가변 | `0→0`, `1~500만→-2`, `500만+1~1,000만→-4`, `1,000만+1~1,500만→-6`, `1,500만+1~5,000만→-8` (상한 8점) | 수식 일치(상한 8점 한계 존재) |
| `0원` / `NaN` / `Infinity` / 음수 / 중복코드 | `EDGE_NAN`, `S18_zero_all` | `NaN` 전파 0건, 모든 출력 유한 정수, 중복 `['RF-01','RF-01','BAD']`→1건, `['CK-01','CK-01','CK-99',null]`→1건(`4점`), `officialPrice=0` → `REJECT`/`CONTRACT_FORBIDDEN` | **방어 로직 우수** |
| 보증금 3,000만 1원 절벽 (고연봉 6,000만, 월세 40만, 종잣돈 4,000만) | `29,999,999원` vs `30,000,000원` | `29,999,999원`: 대출 0원, `SAFE_PASS(35)`, `88점(S_RECOMMEND)` → `30,000,000원`: 강제 시중대출 2,400만(`4.12%`)→안심한도 1,632만 초과→`CAUTION_PASS(24)`→`75점(A_GOOD)` (**1원 차이에 -13점 급락**) | **불연속 결함 발견** |

---

## 3. 원문 인용 대조 및 팩트/수치 검증 내역

### 인용 1 — `web/engine.js` L4073~4133 (자동 대출 트랙 산정과 `analyzePropertySafety` 연동부)
> ```js
> // web/engine.js L4083~4108
>     } else if (canBeotimmok && canSeoul) {
>       const bLoan = eligibility.beotimmokLimit;
>       const sLoan = eligibility.seoulInterestLimit;
>       const bSelfNeed = Math.max(0, deposit - bLoan);
>       if (bSelfNeed > usableSeed && sLoan > bLoan) {
>         estimatedLoan = sLoan;
>         loanRatePct = eligibility.seoulInterestRate;
>         loanTrackName = '서울시 청년 이자지원 (한도 우위)';
>       } else {
>         estimatedLoan = bLoan;
>         loanRatePct = eligibility.beotimmokRate;
>         loanTrackName = '청년전용 버팀목 (+중기우대)';
>       }
>     } else if (canBeotimmok) {
>       estimatedLoan = eligibility.beotimmokLimit;
>       loanRatePct = eligibility.beotimmokRate;
>       loanTrackName = '청년전용 버팀목 (+중기우대)';
>     } else if (canSeoul) {
>       ...
>     } else if (deposit >= 30000000 && prof.isHouseholder !== false) {
>       estimatedLoan = Math.min(200000000, Math.floor(deposit * 0.8));
>       loanRatePct = Number((cofix + 1.1).toFixed(2));
>       loanTrackName = '시중은행 일반/HF 특례 전세대출 (추정)';
>     }
> // web/engine.js L4115~4125
>     const safety = analyzePropertySafety({
>       ...
>       deposit,
>       loanAmount: estimatedLoan,
>       days: 730,
>       monthlyRent,
>       ...
>     });
> ```
- **대조 결과**:
  1. 기준 사실값(청년전용 버팀목 연 5,000만·한도 1.5억/80%·중기우대 2.6%, 서울시 청년 임차보증금 이자지원 2026.06 미혼 5,000만 완화·최대 2억/90%·추정 2.47%) 자체는 `evaluateEligibility`(L520~612)에서 정확히 구현됨.
  2. 그러나 `evaluateImjangProperty`가 `서울시 청년 이자지원`(90% 대출)을 자동 선택한 뒤 `loanAmount: estimatedLoan`을 `analyzePropertySafety`(L1106~1109: `loanAmount > Math.floor(deposit * 0.8)` 시 경고 추가)에 그대로 넘기면서 **자가 경고(`CAUTION_PASS`) → `safetyScore` 35→24(-11점) 강등**이 발생함. 또한 서울시 이자지원은 **HF(한국주택금융공사) 보증 기반(하나은행)**으로 HUG 전세금안심대출보증(결합형) 대상이 아님에도 `analyzePropertySafety` L1207에서 HUG 대출특약보증료(`162,000,000 × 0.8 × 0.00031 × 2 = 80,350원`)를 오부과함.
  3. L4094·L4099에서 `loanTrackName = '청년전용 버팀목 (+중기우대)'`가 하드코딩되어 있어 `companyType === 'large'`(대기업, 실제 2.90%·우대 미적용) 및 `joinTiming === 'pre_hire'`(입사 전, 실제 2.20%·우대 미적용)에서도 `(+중기우대)`가 잘못 출력됨.
  4. `bSelfNeed = Math.max(0, deposit - bLoan)`(L4086)은 부대비용(`totalOutOfPocketFee + 600,000`)을 제외하므로 `usableSeed = 36,000,000`(보증금 1.8억) 경계에서 버팀목을 선택하면서도 `cashShortfall = 671,420원`(-2점)이 발생함(실측 `bSelfBoundary` 증적 확인).

### 인용 2 — `web/engine.js` L243~281 및 L4150~4157 (월세 세액공제 결정세액 상한 연동 · 보증료 24개월 환산 · 초기 현금)
> ```js
> // web/engine.js L263~272
>     const nominalRentNationalCredit = rentCreditEligible
>       ? Math.floor(Math.min(annualRent, rentCreditCap) * rentCreditRate)
>       : 0;
>     const actualRentNationalRefund = Math.min(nationalTaxBeforeRent, nominalRentNationalCredit);
>     const nationalTaxAfterRent = Math.max(0, nationalTaxBeforeRent - actualRentNationalRefund);
>     const localTaxAfterRent = floor10(nationalTaxAfterRent * 0.1);
>     const actualRentLocalRefund = Math.max(0, localTaxBeforeRent - localTaxAfterRent);
>     const actualRentTotalRefund = actualRentNationalRefund + actualRentLocalRefund;
> // web/engine.js L4150~4157
>     const monthlyInterest = Math.round((estimatedLoan * (loanRatePct / 100)) / 12);
>     const monthlyTaxRefund = Math.round(payroll.actualRentTotalRefund / 12);
>     const monthlyFeeAmortized = Math.round(safety.totalOutOfPocketFee / 24);
>     const grossMonthlyCashOut = monthlyInterest + monthlyRent + maintenanceFee;
>     const netMonthlyHousingCost = Math.max(
>       0,
>       grossMonthlyCashOut + monthlyFeeAmortized - monthlyTaxRefund
>     );
>     const requiredInitCash = Math.max(0, deposit - estimatedLoan) + safety.totalOutOfPocketFee + 600000;
>     const cashShortfall = Math.max(0, requiredInitCash - usableSeed);
> ```
- **대조 결과**:
  1. **월세 세액공제 × 중기 90% 감면 연동은 완벽함**: 2026년 기본 프로필(연봉 4,500만, 비과세 식대 월 20만 → 과세 4,260만/보수월액 355만)에서 4대보험 월 `344,950원`(연 `4,139,400원`), 청약 0 기준 산출세액 `2,538,090원`, 중기 90% 감면 `2,000,000원`, 조특법 시행령 §27⑨ 근로소득세액공제 안분 축소 `663,200 → 140,602원`, 표준세액공제 `0원`(소득세법 §59의4⑨)으로 월세공제 전 결정세액 `437,228원`(국세 `397,488` + 지방세 `39,740`). 월세 60만(연 720만, 명목 17%+지방세 = `1,346,400원`) 시 실환급 `437,228원`(월 `36,436원`)·소멸 `909,172원`이 Python `Decimal`과 1원 오차 없이 일치함. 청약 연 300만(소득공제 120만) 병행 시 결정세액 `283,110원` → 월 환급 `23,593원`·소멸 `1,063,290원`도 정확 일치.
  2. **보증료 24개월 환산(`monthlyFeeAmortized`) 정합성**: `analyzePropertySafety`에 `days: 730`(2년=24개월)을 전달하고 `Math.round(safety.totalOutOfPocketFee / 24)`로 환산하는 내부 기간 기준은 일관됨. 단, `safety.totalOutOfPocketFee`가 HF 보증 트랙에도 HUG 특약보증료를 합산하는 점(인용 1)과 UI 미표기(인용 4)가 보완 필요.
  3. **`requiredInitCash`의 선납 현금 및 부대비용 괴리**: ① 서울시 보증료 지원(최대 40만)은 입주 후 사후 환급이므로 계약·잔금일 필요 현금은 `netReturnFee`가 아닌 `tenantFeeBeforeSupport` 기준이어야 함(최대 40만 과소계상). ② 고정 `+ 600,000`은 전세 1.8억~3억의 법정 중개보수(0.3% = 54만~90만+VAT)와 인지세(7.5만)를 누락하며, 같은 엔진 내 탭 3 `compareHousingTracks`(L1257, L1282)의 전세 버퍼 `1,000,000원`과도 불일치함.

### 인용 3 — `web/engine.js` L4143~4189 (4점 배수·100점 스코어·최종 등급 분기)
> ```js
> // web/engine.js L4143~4189
>     const physicalScore100 = physicalCheckedCount * 4; // 0..100 (4의 배수 엄격 일치)
>     let physicalGrade = 'HOLD';
>     if (redFlagCount > 0 || physicalScore100 <= 64) physicalGrade = 'DROP';
>     else if (physicalScore100 >= 80) physicalGrade = 'PASS';
>     ...
>     const safetyScore =
>       safety.verdict === 'SAFE_PASS' ? 35 : safety.verdict === 'CAUTION_PASS' ? 24 : 0;
>     const rawCostScore = Math.max(
>       0,
>       Math.min(25, Math.round((25 * (1200000 - netMonthlyHousingCost)) / 800000))
>     );
>     const shortfallPenalty =
>       cashShortfall > 0 ? Math.min(8, Math.ceil(cashShortfall / 5000000) * 2) : 0;
>     const costScore = Math.max(0, rawCostScore - shortfallPenalty);
>     const physicalScore = Math.round(physicalScore100 * 0.25);
>     const commuteScore = Math.max(0, Math.min(15, Math.round((nbEntry ? nbEntry.score : 60) * 0.15)));
>     const totalImjangScore = safetyScore + costScore + physicalScore + commuteScore;
> ```
- **대조 결과**:
  1. `physicalScore100`은 25개 항목(`CK-01~25`, 각 4점) 중복 제거 후 `0, 4, 8, ..., 100`의 엄격한 4의 배수이며 `PASS(80~100)` / `HOLD(68~76)` / `DROP(≤64 또는 RF≥1)` 경계가 정확함. `physicalScore = Math.round(physicalScore100 * 0.25)`도 정확히 체크 개수(`0~25`)와 일치.
  2. `totalImjangScore` 배점 합계 `35 + 25 + 25 + 15 = 100` 구조와 `isDisqualified = safety.verdict === 'REJECT' || redFlagCount > 0` 시 `CONTRACT_FORBIDDEN` 및 `compareImjangProperties`(L4247~4260) 최하위 격리·동점 타이브레이킹(`totalImjangScore` ↓ → `netMonthlyHousingCost` ↑ → `cashShortfall` ↑ → `origIndex` ↑)은 정확히 동작함.
  3. **그러나 2가지 구조적 왜곡 확인**:
     - `shortfallPenalty` 상한이 **8점**에 묶여 있고 자기자본 기회비용이 미반영되어, **비세대주(`isHouseholder: false`) 보증금 1.8억(대출 0원, 초기 현금 `1억 3,326만 원 부족`)** 매물이 이자 0원 덕분에 `costScore = 25 - 8 = 17/25`, 총점 **83점 → `A_GOOD(유력 후보)`**으로 판정됨.
     - 7대 권역 × 9대 통근 조합 전수 스윕 결과 `commuteScore`의 실효 범위는 **3~11점/15점**(최대 11점)으로, 15점 만점 구간 중 4점이 실질 도달 불가 데드존임.

### 인용 4 — `web/app.js` L870~889 및 L1327~1345 (탭 7 KPI/브레이크다운 표시 및 탭 2 전송)
> ```js
> // web/app.js L870~889
>       <div class="kpi-card">
>         <div class="kpi-label">월 실질 총 주거비 (이자·월세·관리비−세액환급)</div>
>         <div class="kpi-value">${escapeHtml(fmtWon(activeEval.netMonthlyHousingCost))}</div>
>         ...
>       <div class="kpi-card">
>         <div class="kpi-label">초기 필요 현금 (자기자본+보증료+이사 60만)</div>
>         ...
>         <span class="badge badge-tier">월 현금지출 ${escapeHtml(fmtWon(activeEval.grossMonthlyCashOut))} · 월세환급 -${escapeHtml(fmtWon(activeEval.monthlyTaxRefund))}</span>
> ```
> ```js
> // web/app.js L1327~1345
>     $('btnImjangSendToHug').addEventListener('click', () => {
>       ...
>       $('propType').value = cur.propertyType;
>       ...
>       $('chkRegLandlord').checked = Boolean(cur.isRegisteredLandlord);
>       $('chkCorpLandlord').checked = Boolean(cur.isCorpLandlord);
>       renderAll();
> ```
- **대조 결과**:
  1. KPI 라벨(L871)과 브레이크다운 배지(L888) 모두 `monthlyFeeAmortized`(보증료 24개월 환산)를 누락하여, 화면의 `월 현금지출 - 월세환급`과 `월 실질 총 주거비`가 불일치함(예: 고연봉 5,200만 식대 미분리 시 `594,400 - 0` vs `624,976` → **월 30,576원 설명 없는 괴리**, `career_raise` 프리셋 2.2억 시 **월 39,754원 괴리**).
  2. `btnImjangSendToHug`(L1327~1345)는 탭 2의 `propDays`, `chkTrust`, `chkIllegal`, `chkGeunSaeng`을 초기화하지 않으므로, 사용자가 앞서 탭 2에서 위반건축물/신탁 등을 체크하거나 `propDays=731`로 바꾼 상태에서 탭 7 매물을 전송하면 탭 7(`SAFE_PASS`)과 탭 2(`REJECT`)의 판정이 어긋남.

---

## 4. 발견된 문제점 / 보완·재조사 권고사항

1. **[P1 · 필수 수정] 서울시 청년 이자지원(90%) · HF 특례 · 반전세/소액월세 자동 대출의 HUG 자가 페널티(-11점) 및 특약보증료 오부과 해소**
   - **문제**: 기본 프리셋(`PRESETS.default`, 종잣돈 3,000만)에서 예시 A를 열면 엔진이 서울시 이자지원 90%(1.62억)를 자동 선택하고도 `analyzePropertySafety`의 `>80%` 경고에 스스로 걸려 `CAUTION_PASS(-11점)`로 강등되며, HF 보증 기반 대출에 HUG 대출특약보증료(`80,350원`)가 오부과됨. 반전세·소액월세(1,000만/60만 등)도 자기자본 여력(`usableSeed`)과 무관하게 보증금 80% 전세대출을 강제 산정해 HUG 안심대출 월세 차감 상한 초과 경고(-11점)를 유발하며, 고연봉·월세 구간에서 보증금 `29,999,999원 → 30,000,000원` 1원 차이에 13점 수직 낙하 절벽 발생.
   - **권고**:
     - `analyzePropertySafety`에 대출 보증기관 구분 옵션(예: `loanGuaranteeType: 'hug_ansim' | 'hf' | 'none'`)을 추가해, 서울시 이자지원(하나은행 HF) 및 HF 특례 트랙에서는 HUG 안심대출 80% 경고·반전세 안심한도 경고·HUG `loanSpecialFee`를 적용하지 않도록 분리(HF 보증료 연 0.02~0.04% 별도 반영 또는 0원 명시).
     - 보증금이 `usableSeed` 이내(예: 소액 월세 1,000만/60만 등)이거나 반전세 안심한도가 0 이하인 경우 불필요한 전세대출 강제 산정을 방지하고, `deposit >= 30,000,000` 일괄 폴백 대신 자기자본 부족분(`deposit - usableSeed > 0`) 기준으로 대출 필요 여부를 판정해 1원 절벽 제거.
     - `bSelfNeed` 비교(L4086)에 부대비용 버퍼를 포함해 `usableSeed = 3,600만` 경계에서의 불필요한 부족금 발생 방지.

2. **[P1 · 필수 수정] `loanTrackName`의 `(+중기우대)` 하드코딩 수정 및 `pre_hire`·`2026_under_1m` 만근 경고 연동**
   - **문제**: 대기업(`companyType: 'large'`, 2.90%)·입사 전(`pre_hire`, 2.20%)에도 `청년전용 버팀목 (+중기우대)`로 오표기되며, 입사 전/1개월 미만 재직자의 `WARN`(만근 급여명세서 전 접수 불가) 경고가 탭 7 판정 배너(`reasonParts`)에 전혀 노출되지 않음.
   - **권고**: `bSmeDiscount > 0` 여부(중소/중견 구분)에 따라 트랙명을 동적 생성하고, 선택된 대출 트랙의 `eligibility` 상태가 `'WARN'`이면 `evaluateImjangProperty` 반환값에 경고를 포함해 탭 7 배너에 즉시 고지(예: "1개월 만근 급여명세서 확보 전 접수 제한 — P7 브릿지 선행 필요").

3. **[P2 · 권장 수정] 초기 자금 대량 부족(`cashShortfall`) 과대평가 방지 및 초기 필요 현금 현실화**
   - **문제**: `shortfallPenalty` 상한 8점 및 기회비용 미반영으로 `1억 3,326만 원 부족`(비세대주 1.8억) 매물이 `A_GOOD(83점)`을 받는 왜곡이 발생하며, `requiredInitCash`가 사후 환급 보증료(최대 40만)를 선차감하고 전세 중개보수·인지세를 누락해 탭 3(`100만` 버퍼)과 불일치함.
   - **권고**:
     - `cashShortfall > 20,000,000`(또는 `requiredInitCash` 대비 과도한 부족)일 때 `finalGrade` 상한을 `B_HOLD` 또는 `C_WEAK`로 제한하고 배너에 자금 부족 경고를 표시.
     - `requiredInitCash`는 입주 전 실제 선납 현금(`tenantFeeBeforeSupport + loanSpecialFee`) 기준으로 계산(사후 환급액은 별도 참고 표시)하고, 중개보수·이사·인지세 버퍼를 탭 3과 정합(전세 100만 / 소액월세 60만 또는 법정 중개보수 요율 0.3% 연동)되게 통일.

4. **[P2 · 권장 수정] 탭 7 UI 브레이크다운에 `monthlyFeeAmortized` 명시 및 탭 2 전송 초기화 보강**
   - **문제**: `app.js` L871·L888에서 보증료 24개월 환산액이 표시되지 않아 `월 현금지출 - 월세환급`과 `월 실질 총 주거비` 간 최대 월 3.9만 원의 설명 없는 괴리가 발생하며, `btnImjangSendToHug`(L1327~1345)가 `propDays`·`chkTrust`·`chkIllegal`·`chkGeunSaeng`을 초기화하지 않음.
   - **권고**: KPI 라벨을 `월 실질 총 주거비 (이자·월세·관리비+보증료/24−세액환급)`으로 보정하고 브레이크다운 배지에 `보증료/24 +${fmtWon(activeEval.monthlyFeeAmortized)}`를 병기. `btnImjangSendToHug`에서 `propDays='730'` 및 위험 체크박스 3종(`false`)을 명시적으로 초기화.

5. **[P3 · 테스트 보강] `web/test_engine.js` 회귀 테스트 추가**
   - `PRESETS.default`(종잣돈 3,000만) 기준 A/B/C 비교, 대기업/입사 전 `loanTrackName`, 보증금 3억 초과·고연봉 5,200만(식대 유무)·비세대주 자금부족 등급·`NaN`/`0원` 엣지케이스를 `web/test_engine.js`에 정식 회귀 테스트로 추가할 것.

---

## 5. 최종 판정

핵심 세무·4대보험·HUG 24셀 보증료·중기 90% 감면 결정세액 상한 연동·4점 배수(`0~100`, `PASS 80+/HOLD 68~76/DROP ≤64`)·`NaN`/0원 방어 연산은 Python `Decimal` 독립 검산 결과 **20개 시나리오 전 항목 0원 오차**로 법령·산술 정합성이 매우 높다. 다만 기본 프리셋(`seedMoney=3,000만`)에서 자동 선택되는 서울시 이자지원 90% 대출 및 반전세·소액월세의 HUG 자가 페널티(-11점)와 특약보증료 오부과, `(+중기우대)` 라벨 하드코딩, 대량 자금 부족 매물의 `A_GOOD` 판정, 탭 7 UI의 보증료 환산액 미표기 등 실사용 수치·등급 왜곡을 유발하는 코드 레벨 결함이 확인되어 수정 후 재검증이 필요하다.

**VERDICT: MINOR_FIX**
