# WEB 시뮬레이터 R4 신규입사 실무현실 검증 보고서

## 1. 검토 페르소나 및 검증 범위

- **검토 페르소나**: **R4_신규입사_실무현실검증관 (New-Hire Practicality Reviewer)**
- **검토 기준일**: 2026-12-19
- **검토 대상 파일**:
  - `/home/ywlee/SWEETHOME/web/index.html` (424행 전체 정독)
  - `/home/ywlee/SWEETHOME/web/app.js` (574행 전체 정독)
  - `/home/ywlee/SWEETHOME/web/engine.js` (1,026행 전체 정독)
  - (보조 참조: `/home/ywlee/SWEETHOME/web/styles.css` 인쇄 미디어쿼리 확인)
- **핵심 검증 관점**:
  1. **5개 프리셋(`default`, `low_seed_prehire`, `jeonse_independent`, `seoul_safe_new`, `career_raise`)의 실무 현실성 및 탭 간 정합성** — 특히 `targetDeposit`과 `targetRent` 동시 입력·미입력 시 Tab 1(자격)·Tab 2(HUG 권리분석)·Tab 3(트랙 비교)·Tab 4(페르소나 추천)·Tab 5(체크리스트) 간 모순 여부
  2. **입사 시점(`pre_hire`, `2026_under_1m`, `2026_hired_full`, `2027_hired`, `over_1y`) 및 세대주 여부(`isHouseholder`) 전환 시 상태 연동 일관성** — 경고 배너·KPI·세금/월세공제·체크리스트·추천 페르소나(`P7`, `P9` 등) 연동 검증
  3. **Tab 5 체크리스트의 사회초년생 실전 유용성** 및 누락된 필수 계약 전/후 UX 요소 점검
  4. **기준 사실값(2026-12-19 기준) 대조**: 1인가구 도시근로자 월평균소득(100%=3,813,363원 / 120%=4,576,036원), 기준 중위소득(100%=2,564,238원 / 150%=3,846,357원 / 60%=1,538,543원), 순자산 3.45억·자동차 4,542만, 청년전용 버팀목(5,000만·1.5억·연 2.6%), 서울시 이자지원(2026.06 5,000만 완화·최대 2억), 중기 소득세 90% 감면(연 200만)과 월세 세액공제(17%) 결정세액 상한 소멸

---

## 2. 실행한 검증 도구/명령어 및 결과 증적

### 검증 1. 5개 프리셋 전체 `engine.js` 통과 및 탭 간 출력 대조 (`node -e`)

- **실행 명령**: `node -e`로 `web/app.js`의 5개 프리셋(`default`, `low_seed_prehire`, `jeonse_independent`, `seoul_safe_new`, `career_raise`)을 `require("./web/engine.js")`의 5대 함수(`calculatePayrollAndTax`, `evaluateEligibility`, `analyzePropertySafety`, `compareHousingTracks`, `recommendNeighborhoodsAndPersonas`)에 순차 투입하여 전 출력값 검증.
- **핵심 실행 증적 요약**:

| 프리셋 | 과세월액 / 건보료 / 세후월급 | 주요 자격 판정 (Tab 1) | Tab 2 HUG 판정 (`propOfficialPrice=1.5억` 잔존) | Tab 3 트랙 비교 핵심 수치 | Tab 4 추천 페르소나 |
|---|---|---|---|---|---|
| `default` | 355만 / 127,620원 / 3,381,458원 | `seoul_rent`: **WARN**(환산 127.5만 미충족), `seoul_moving`: **FAIL**(거래금액 2.4억 > 2억) | `SAFE_PASS` (단, 초기 `propMonthlyRent=0` → 클릭 시 `60` 변이) | ①버팀목(월세 60만 무시, 부족 900만) / ③월세(실환급 2.4만, 소멸 106.3만) | P3, P1, P8, P9 |
| `low_seed_prehire` | 355만 / 127,620원 / **3,249,686원** (`smeTaxCutActive=false`) | `beotimmok`: **WARN**(2.20%, 800만), `seoul_interest`: **WARN**(사유 미표기), `sme_package`: **PASS**(감면 **연 0만 원**) | `SAFE_PASS` (보증금 1,000만 / 대출 800만) | **①버팀목 2년 375만(월 11.5만, 충족)** vs ③월세 2년 1,325만(실환급 **월 10.3만**, 소멸 0원) | **P7**, P4, P1, P8, P9 |
| `jeonse_independent` | 355만 / 127,620원 / 3,381,458원 | `beotimmok`: **PASS**(2.60%, 1.44억), `seoul_moving`: **WARN**(1.8억) | `SAFE_PASS` (최대 1.89억) | ①버팀목 2년 1,088.8만(충족) / **③월세 세액공제 0.0만 원 고정**(2년 1,692만) | P2, P5, P8, P9 |
| `seoul_safe_new` | 355만 / 127,620원 / 3,381,458원 | `seoul_interest`: **PASS**(2억, 2.47%), `seoul_moving`: **FAIL**(2.4억) | **`REJECT`** (2.4억 > 1.89억, **5,100만 초과**) | **②서울시 이자지원 초기 4,100만 → `-100만 부족(FAIL)`** / ③월세 공제 0.0만 고정 | P3, P1, P8, P9 |
| `career_raise` | 430만 / 154,580원 / 3,962,594원 | `beotimmok`: **FAIL**(`소득 여유 +-160만 원`), `seoul_interest`: **FAIL**, `public_100`: **FAIL**, `hug_fee_support`: **FAIL** | **`REJECT`** (2.2억 > 1.89억, **3,100만 초과**) | **①버팀목 1.5억(충족)·②이자지원 1.98억(충족)·④안심무이자 4천만 모두 탈락 무시 표시** | **1순위 `P2`(탈락 상품!)**, P5, P8, **4순위 `P9`** |

### 검증 2. `joinTiming` 5단계 전환 · `baseYear` 불일치 · 엣지케이스 검증 (`node -e`)

- **실행 결과 증적**:
  1. `joinTiming` 전환 (`default` 스펙 기준):
     - `pre_hire`: `smeTaxCutActive=false` → 결정세액 `1,864,370원`, `actualRentTotalRefund=1,346,400원(wasted=0)`로 역전, `WARN_WASTED_RENT_CREDIT` 배너 소멸, `sme_package: PASS (연 0만 원)`, `seoul_interest: WARN`(세부 사유 문구 미분기), `P7` 최우선 추천.
     - `2026_under_1m`: `beotimmok: WARN` + `WARN_EARLY_BRIDGE_P7` + `P7` 최우선 추천은 작동하나, `seoul_interest`는 즉시 `PASS`로 전환됨.
     - `2027_hired` + `baseYear=2026` 유지 시: 국민연금 `168,620원`(4.75%)·월세공제 한도 `1,000만 원` 적용 (2027년 기준 `177,500원`(5.0%)·`1,400만 원`과 자동 연동되지 않음).
  2. `targetRent=0` 월세 세액공제 누락 (대기업/감면제외 업종 `companyType="large"` 대조):
     - `targetRent=0`일 때 Tab 3 Track ③ `normal_wolse`: `twoYearCost = 16,920,000원 (실환급 월 0.0만)`
     - `targetRent=60만`일 때 Tab 3 Track ③ `normal_wolse`: `twoYearCost = 14,227,200원 (실환급 월 11.2만)` → **2년 비용 269.3만 원 왜곡**.
  3. `isHouseholder=false` (부모 세대원 합가) 테스트:
     - `calculatePayrollAndTax`: `subscriptionDeduction=0`, `rentCreditEligible=false` 정상 차단.
     - `evaluateEligibility`: `beotimmok: PASS`, `seoul_interest: PASS`, `seoul_rent: WARN`, `hug_fee_support: PASS` — **세대주/독립거주 요건 완전 미검증**.
  4. `targetDeposit=3.5억` (버팀목 3억 상한 초과) falsy fallback 버그 검증:
     - `evaluateEligibility`: `beotimmok.status = FAIL`, `beotimmokLimit = 0`.
     - `compareHousingTracks`: `eligibility.beotimmokLimit || 150000000`로 인해 `0`이 falsy 처리되어 Track ①이 **`대출 15,000만 원(연 2.60%)`**으로 부활!
  5. 다가구 + 등록임대 + 법인임대인(`CAUTION_PASS`, 경고 3건) → Tab 5 체크리스트 `prop_registry` 출력: **`HUG 기준 통과`**로 축약 표시.
  6. 저연봉(`annualSalary=2,400만`) 입력 시 하드코딩 문구 잔존: `seoul_moving`·`molit_rent` 해설에 **`연봉 4,500만 원`** 문구가 그대로 노출됨.

### 검증 3. 내부 문서 링크 및 인쇄 스타일 존재 검증 (`node -e` & `grep`)

- `web/index.html`의 저장소 상대경로 링크 12개(`../ROADMAP.md`, `../personas/README.md`, `P1`~`P9`, `PERSONA_FRAMEWORK_REVIEW.md`) 전수 `fs.existsSync` **OK** 확인.
- `web/styles.css` L414–423 `@media print` 확인: `.tab-panel { display: block !important; }`로 설정되어 Tab 5의 `체크리스트 인쇄 / PDF 저장` 클릭 시 5개 탭 전체가 인쇄됨.

---

## 3. 원문 인용 대조 및 팩트/수치 검증 내역

### 3-1. 기준 사실값(2026-12-19) 부합 여부 확인
`web/engine.js` L16–64의 정책 상수(2026 1인가구 도시근로자 100%=3,813,363원 / 120%=4,576,036원, 기준 중위소득 100%=2,564,238원 / 150%=3,846,357원 / 60%=1,538,543원, 순자산 3.45억, 차량 4,542만, 청년버팀목 5,000만·1.5억·연 2.6%, 서울시 이자지원 2026.06 5,000만 완화·최대 2억, 중기 90% 감면 연 200만 및 월세공제 17% 결정세액 상한 소멸)는 **기준 사실값과 정확히 일치**한다. 반면, 아래 8곳의 원문 코드에서 신입사원 실무 UX·로직 모순이 확인되었다.

### 3-2. 원문 인용 및 실무 모순 대조 (9곳 인용)

1. **`default` 프리셋의 1.8억/월 60만 반전세 혼동 및 탭별 이중 해석**
   - **원문 인용**:
     - `web/index.html` L145–150:
       `targetDeposit` `value="18000"` / `<label for="targetRent">목표 월세 (만 원, 전세는 0)</label>` `value="60"`
     - `web/app.js` L21–22:
       `targetDeposit: 18000, targetRent: 60`
     - `web/app.js` L525–527 (`applyPreset`):
       `$('propDeposit').value = String(p.targetDeposit);` / `$('propMonthlyRent').value = String(p.targetRent);` (반면 `web/index.html` L242 초기값은 `value="0"`)
   - **검증 결과**: 라벨이 직접 `"전세는 0"`이라 안내함에도 기본값이 `1.8억 + 월세 60만`(전세 환산 약 3.4억급 반전세)으로 설정되어, 첫 화면에서 곧바로 `seoul_rent`가 주택요건 미충족(`환산합산 1,275,000원`, `WARN`), `seoul_moving`이 `임차거래금액 24,000만 원 > 2억`으로 **`FAIL(불가·제외)`**로 오판된다. 동시에 Tab 3 Track ①·②(`engine.js` L696–733)는 `targetRent=60만`을 무시하고 순수 전세로, Track ③(`engine.js` L736–737)은 `targetDeposit=1.8억`을 무시하고 보증금 1,000만 월세로 계산하여 탭 간 계약 전제가 충돌한다.

2. **`low_seed_prehire` 프리셋의 세금·월세공제 역전 및 1,000만 원 전세대출 착시**
   - **원문 인용**:
     - `web/engine.js` L167–171:
       `const smeTaxCutActive = companyType === 'sme_eligible' && age <= 34 && joinTiming !== 'pre_hire' && input.assume2027Extension !== false;`
     - `web/engine.js` L498–509:
       `status: companyType === 'sme_eligible' ? (joinTiming === '2027_hired' ? 'WARN' : 'PASS') : ...` / `marginText: '소득세 감면 연 ${(payroll.smeTaxReduction / 10000).toFixed(0)}만 원 + 우대저축 기업 20%'`
     - `web/engine.js` L696–708 (`compareHousingTracks`):
       `const bLoan = Math.min(eligibility.beotimmokLimit || 150000000, Math.floor(deposit * 0.8));`
   - **검증 결과**: `joinTiming='pre_hire'`일 때 `smeTaxCutActive`만 `false`로 꺼지고 `taxableAnnual=4,260만`은 그대로 전액 과세되어, 입사 예정자에게 `세후월급 3,249,686원(감면 미적용)`과 `월세 세액공제 연 123.4만 원 전액 환급(소멸 0원)`이라는 정반대 수치가 노출된다. 또한 `targetDeposit=1,000만`을 전세 보증금으로 취급해 Track ①(`청년버팀목 전세`)이 `대출 800만·월 11.5만·2년 375만`이라는 비현실적 최저가 트랙으로 출력된다.

3. **`career_raise` 프리셋의 자격 탈락 미연동 5중 모순 & `+-160만 원` 출력 버그**
   - **원문 인용**:
     - `web/engine.js` L294, L320:
       `const bLoanLimit = bDepositOk ? Math.min(bMaxCap, Math.floor(targetDeposit * 0.8)) : 0;`
       `marginText: \`소득 여유 +${((50000000 - effectiveAnnualIncome) / 10000).toLocaleString()}만 원\``
     - `web/app.js` L310:
       `$('kpiLoanHighlight').textContent = \`버팀목 예상 연 ${eligibility.beotimmokRate.toFixed(2)}% (최대 ${fmtMan(eligibility.beotimmokLimit)})\`;`
     - `web/engine.js` L988–993 (`recommendNeighborhoodsAndPersonas`):
       `else { personaRecs.push({ id: 'P2', badge: '종잣돈 4,500만 이상', reason: '청년전용 버팀목(1.5억·연 2.6%)으로 ... + HUG 보증료 40만 환급.' ... }); }`
   - **검증 결과**: 과세소득 5,160만 원으로 청년버팀목·서울시 이자지원·공공 100%·HUG 40만 환급이 모두 `FAIL`인데도, ① `marginText`가 `소득 여유 +-160만 원`으로 출력되고, ② KPI와 Tab 5 `bank_prescreen`은 `버팀목 연 2.60% (최대 15,000만 원)`을 안내하며, ③ Tab 3 Track ①·②·④가 탈락 표시 없이 `충족`으로 비교되고, ④ Tab 4는 탈락 상품인 `P2`를 1순위 추천하고 해당 프리셋의 주인공인 `P9`를 4순위로 밀어낸다.

4. **`seoul_safe_new` 프리셋의 자금 100만 원 부족 및 `applyPreset` Tab 2 미동기화**
   - **원문 인용**:
     - `web/app.js` L77–82:
       `seedMoney: 4200, emergencyReserve: 200, ... targetDeposit: 24000, targetRent: 0`
     - `web/app.js` L525–527 (`applyPreset`):
       `$('propDeposit').value = String(p.targetDeposit);`
       `$('propLoanAmount').value = String(Math.min(15000, Math.floor(p.targetDeposit * 0.8)));`
       `$('propMonthlyRent').value = String(p.targetRent);`
     - `web/index.html` L210:
       `<input type="number" id="propOfficialPrice" value="15000" ... />`
   - **검증 결과**: `seoul_safe_new`는 가용 종잣돈 4,000만 원으로 2.4억 서울시 이자지원(자기자본 4,000만 + 부대비용 100만 = 4,100만) 시 자기 프리셋 대표 트랙에서 `-100만 부족(FAIL)`이 발생한다. 게다가 `applyPreset`이 `propOfficialPrice(15000)`·`propType`·위험 체크박스를 갱신하지 않고 `propDeposit=24000`, `propLoanAmount=15000`(이자지원 2억 대신 버팀목 1.5억 기준)만 덮어써, `seoul_safe_new`·`career_raise` 클릭 직후 Tab 2가 자동으로 `REJECT`(126% 초과)를 띄운다.

5. **Tab 3 Track ① falsy fallback 버그 및 Track ③ `targetRent=0` 세액공제 누락**
   - **원문 인용**:
     - `web/engine.js` L696:
       `const bLoan = Math.min(eligibility.beotimmokLimit || 150000000, Math.floor(deposit * 0.8));`
     - `web/engine.js` L737–739:
       `const wRent = rent > 0 ? rent : 600000;` / `const wMonthlyTaxRefund = Math.round(payroll.actualRentTotalRefund / 12);`
   - **검증 결과**: L696은 `beotimmokLimit === 0`일 때 JavaScript falsy fallback으로 1.5억 대출을 부활시킨다. L737–739는 전세 프리셋(`targetRent=0`)에서 비교용 월세를 60만 원으로 대체하면서도 세액공제 환급액은 `monthlyRent=0`으로 계산된 `payroll.actualRentTotalRefund(=0)`를 그대로 사용해 월세 실부담을 과대계상한다.

6. **`pre_hire` / `2026_under_1m` / `2027_hired` 및 `isHouseholder=false` 연동 누락**
   - **원문 인용**:
     - `web/engine.js` L335–341 (`seoul_interest`):
       `status: sAgeOk && sIncomeOk && sHousingOk ? (joinTiming === 'pre_hire' ? 'WARN' : 'PASS') : 'FAIL'`
       `detail: sAgeOk && sIncomeOk && sHousingOk ? '버팀목 한도(1.5억) 초과 보증금 구간에 유리...' : ...`
     - `web/engine.js` L270–530 (`evaluateEligibility`): `input.isHouseholder` 참조 0회.
   - **검증 결과**: `pre_hire`에서 `seoul_interest`가 `WARN` 배지를 띄우면서 이유를 전혀 설명하지 않고, `2026_under_1m`에서는 만근 전임에도 즉시 `PASS` 처리된다. `2027_hired` 선택 시 `baseYear`가 `2026`에 고정되어 2026년 4대보험·월세공제 한도로 계산된다. 또한 `isHouseholder=false`(부모 세대원 합가) 선택 시 Tab 1의 10대 주거지원 자격이 전혀 차단·경고되지 않는다.

7. **Tab 5 체크리스트의 정적 구조·`CAUTION_PASS` 누락 및 하드코딩 문구**
   - **원문 인용**:
     - `web/app.js` L219–229:
       `bank_prescreen`: `청년버팀목(예상 연 ${eligibility.beotimmokRate.toFixed(2)}%, 최대 ${fmtMan(eligibility.beotimmokLimit)})`
       `prop_registry`: `${safety.verdict === 'REJECT' ? '거절/위험 (보증금 조정 또는 매물 변경 필수)' : 'HUG 기준 통과'}`
     - `web/engine.js` L440, L460:
       `'연봉 4,500만 원 구간은 경쟁 탈락 가능성 존재'` / `'연봉 4,500만 원은 기준 중위소득 60%의 2.3배 이상으로 소득 초과 제외'`
   - **검증 결과**: 다가구·법인임대인·등록임대사업자 매물(`CAUTION_PASS`)도 체크리스트에서 무조건 `'HUG 기준 통과'`로 표시되며, `joinTiming`이나 자격 탈락 여부에 따라 체크리스트 항목이 조건부 분기되지 않는다. 또한 소득을 2,400만 원 등으로 변경해도 해설 문구에 `연봉 4,500만 원`이 고정 출력된다.

---

## 4. 발견된 문제점 / 보완·재조사 권고사항

### [Critical / High — 출시 전 필수 수정]

1. **Tab 1 입력 모델 분리 및 5개 프리셋 현실화 (`index.html`, `app.js`, `engine.js`)**
   - **문제**: `targetDeposit`·`targetRent` 2개 필드가 ① 현재 거주/희망 계약의 자격 판정(Tab 1), ② 전세 비교 보증금(Tab 3 ①·②), ③ 월세 비교 월세(Tab 3 ③), ④ 매물 권리분석(Tab 2)에 중복 사용되어 `default`(1.8억/60만 반전세 오판)·`low_seed_prehire`(1,000만 전세대출 착시)·`jeonse_independent`(월세공제 0원 누락) 모순을 동시 유발.
   - **권고**:
     - `default` 프리셋을 현실적 단일 계약(예: 순수 전세 `targetDeposit=18000, targetRent=0` 또는 월세 `1000/60`)으로 정리하거나, UI를 **「전세 비교 보증금(기본 1.8억)」과 「월세 비교 조건(보증금 1,000만 / 월세 60만)」+ 「현재 우선 검토 계약 형태(전세/월세/반전세)」**로 분리.
     - `seoul_safe_new` 프리셋의 `seedMoney`를 `4300~4500`만 원으로 상향해 대표 트랙(2.4억 서울시 이자지원)이 자금 충족되도록 조정.
     - `applyPreset` 실행 시 Tab 2의 `propType`, `propOfficialPrice`(예: `seoul_safe_new`는 공시가/KB 시세 2.7억 이상 또는 `officetel_kb` 2.8억), `propLoanAmount`(서울시 이자지원 시 최대 2억 반영), 위험 체크박스까지 프리셋별로 일관되게 동기화하거나 프리셋별 Tab 2 샘플 매물을 명시적으로 지정.

2. **자격 탈락(`FAIL`)의 전 탭 연동 차단 및 `bLoanLimit` / falsy 버그 수정 (`engine.js`, `app.js`)**
   - **문제**: `career_raise`·고보증금(3.5억) 등에서 버팀목·이자지원·공공 100%가 `FAIL`인데도 KPI·Tab 3·Tab 4(`P2` 1순위)·Tab 5가 통과 상태처럼 표시.
   - **권고**:
     - `engine.js` L294: `bLoanLimit`을 `bAgeOk && bIncomeOk && bAssetOk && bDepositOk` 모두 충족 시에만 계산하고, L330 `sLoanLimit`도 `sAgeOk && sIncomeOk && sHousingOk` 전체 검증 후 반환.
     - `engine.js` L696: `eligibility.beotimmokLimit || 150000000`의 falsy fallback 제거 → 자격 탈락 트랙은 Tab 3 표에 **`자격 초과·이용 불가` 배지 + 비활성 스타일**로 명확히 표시 (Track ①, ②, ④ 모두 `eligibility` 판정 결과 연동).
     - `engine.js` L320: 음수 시 `+-160만 원` 대신 `소득 160만 원 초과`로 조건부 포매팅 (`dream_housing` L486도 동일 정비).
     - `engine.js` `recommendNeighborhoodsAndPersonas`에 `eligibility` / `effectiveAnnualIncome`를 전달하여, 연 과세소득 > 5,000만 원(또는 버팀목·이자지원 탈락) 시 **`P9`를 최우선(1순위)으로 승격**하고 `P2` 추천을 제외.
     - `app.js` L310 KPI 및 L220 체크리스트 `bank_prescreen`도 `beotimmok` 탈락 시 "청년버팀목 소득/요건 초과 → 일반 전세대출·P9 전략 전환 필요"로 분기.

3. **`pre_hire` 세금/월세공제 왜곡 수정 및 Tab 3 비교용 월세 세액공제 별도 연산 (`engine.js`)**
   - **권고**:
     - `pre_hire` 상태에서는 "입사 예정 연봉 기준(입사 후 중기 90% 감면 반영 예상치)"과 "현재 무소득(입사 전 자격심사 기준 0원)"을 명확히 구분해, `smeTaxCutActive`를 꺼서 세금을 186만 원으로 부풀리고 월세공제 123만 원이 환급되는 것처럼 오도하는 현상을 제거할 것 (`sme_package`도 `pre_hire` 시 `WARN` + "입사 취득 후 적용 예정" 표기).
     - `compareHousingTracks` Track ③(`normal_wolse`)는 `targetRent=0`일 때도 비교 가정 월세(`wRent`)로 월세 세액공제 실환급액·소멸액을 별도 산출해 전세 vs 월세 공정 비교를 보장할 것.

### [Major — 실무 함정 방어 보완]

4. **`joinTiming` · `baseYear` · `isHouseholder` 연동 강화 (`engine.js`, `app.js`)**
   - `joinTiming === '2027_hired'` 선택 시 `baseYear`를 `2027`로 자동 전환하거나 "2027년 입사자는 적용 기준 연도를 2027년으로 전환하세요" 경고 배너 추가.
   - `seoul_interest`에서 `pre_hire`(취업준비생/무소득 트랙 보증금 1억·대출 9천 제한 및 소득증빙 유의) 및 `2026_under_1m`(재직 1개월 미만 은행 서류 가심사 필요) 사유를 `detail`에 구체적으로 분기 표기.
   - `isHouseholder === false`(부모 세대원 합가) 선택 시 `beotimmok`·`seoul_rent`·`seoul_interest`·`seoul_moving`에 세대 분리(예비세대주·전입 예정) 조건 `WARN` 또는 `FAIL` 경고 반영.

5. **Tab 5 체크리스트 동적화 및 누락 실전 항목 보강 (`app.js`, `index.html`, `styles.css`)**
   - **현재 유용성 평가**: 인사팀 3종(업종·식대·취득일), 수탁은행 가심사, 공고문 원문, 매물 장부, 특약 3종, 무료 전문가 동행, 잔금 당일·익일 절차, 생애 1회 보존까지 사회초년생 필수 골격이 매우 실전적이며 `localStorage` 저장 및 공식 포털 18개 링크 구성이 우수함.
   - **필수 보완 항목**:
     1. `prop_registry` 3단계 분기: `SAFE_PASS` / `CAUTION_PASS`(다가구·등록임대·법인임대인 주의사항 명시) / `REJECT` 구분.
     2. 조건부 항목 동적 추가: `pre_hire`/`2026_under_1m` 시 **[P7 브릿지] 원룸텔 전입신고 가능 여부·단기 해지 위약금·법인사택 문의**, `dagagu`/`chkRegLandlord` 시 **전입세대열람원(도로명+지번)·확정일자 부여현황·렌트홈 의무보증서 조회 및 일부보증 동의서 서명 금지**.
     3. **누락된 계약 전/후 필수 항목 추가**:
        - ① 임대인 **미납국세·지방세 열람**(홈택스·위택스) 및 **계약금 송금 계좌의 등기부상 소유자 본인 명의 일치 + 공인중개사 등록·공제증서 확인**
        - ② 입주 후 **주택임대차계약신고(30일 이내 의무, 확정일자 자동 부여)** · **HUG 반환보증 가입 및 서울시 보증료 40만 환급 신청** · **중소기업 소득세 감면 신청서 인사팀 제출**
     4. 체크리스트 **완료 진행률 바(`X / N 완료`) 및 타임라인 단계별(입사 전 → 매물 검증 → 가계약·계약 → 잔금·입주 후) 그룹핑** 추가.

### [Minor — 사용성 마감 개선]

6. **기타 UX 세부 마감**:
   - `engine.js` L440, L460의 하드코딩 문구(`"연봉 4,500만 원"`)를 사용자 실제 입력 소득(`grossAnnual`) 동적 치환으로 수정.
   - 사용자 입력 폼 값도 `localStorage` 저장(및 초기화 버튼 제공)하여 새로고침 시 재입력 번거로움 해소.
   - `btnPrint`(`체크리스트 인쇄 / PDF 저장`)가 현재 `@media print`에서 5개 탭 전체를 출력하므로 버튼명을 `"전체 분석·체크리스트 인쇄 / PDF 저장"`으로 일치시키거나 체크리스트 전용 인쇄 옵션 분리.
   - 저장소 내부 `.md` 링크(12개)는 일반 브라우저 로컬 실행 시 원문 텍스트로 열릴 수 있으므로 간단한 안내 툴팁/배지 추가.

---

## 5. 최종 판정

**VERDICT: MINOR_FIX**

- **판정 근거**: 2026·2027년 소득·자산·세제·HUG 권리분석 정책 데이터와 핵심 연산 수식은 기준 사실값(2026-12-19)과 정확히 부합하여 **정책 재조사(`REINVESTIGATE_REQUIRED`)는 불필요**하다. 다만, 사회초년생 중소기업 신입사원이 실제로 5개 프리셋과 입사 시점 옵션을 조작할 때 **`default` 반전세 오판(`seoul_moving` FAIL), `low_seed_prehire` 세금/전세 왜곡, `seoul_safe_new` 자금부족·HUG 자동 REJECT, `career_raise` 자격 탈락 미연동(KPI·Tab 3·Tab 4 `P2` 추천·Tab 5), `isHouseholder=false` 자격 미반영, Tab 5 `CAUTION_PASS` 누락 및 미납국세·입주 후 절차 부재** 등 실무 오판을 유발하는 코드·UX 결함이 명확히 검증되었으므로, 위 보완사항을 반영한 후 배포하는 것이 필수적이다.
