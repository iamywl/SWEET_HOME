# [R1 검토 보고서] SWEET_HOME 웹 시뮬레이터 정책·법령·자격 판정 검증

## 1. 검토 페르소나 및 검증 범위

- **검토 페르소나:** R1_정책법령_자격심사관 (Policy & Eligibility Verifier)
- **검토 기준일:** 2026-12-19 (2026년 확정 기준 및 2027년 적용·예정 기준 대조)
- **검토 대상 파일:**
  - `/home/ywlee/SWEETHOME/web/engine.js` (1~1,026행 전수 정독)
  - `/home/ywlee/SWEETHOME/web/index.html` (1~424행 전수 정독)
  - *(입력 바인딩 및 프리셋 연동 교차확인 참고: `/home/ywlee/SWEETHOME/web/app.js`)*
- **핵심 검증 범위:**
  1. `CONSTANTS[2026]` 및 `CONSTANTS[2027]` 정책 상수(소득 100%·120%, 기준 중위소득 60%·100%·150%, 자산 2.51억·3.45억·차량 4,542만, 4대보험 요율, 월세 세액공제 한도, HUG·법정 전월세전환율, 최우선변제금) 정합성
  2. `evaluateEligibility` 내 10대 주거지원 프로그램(청년전용 버팀목, 서울시 이자지원, 공공임대 120%·100%, 서울시 월세지원, 서울시 이사비, 국토부 월세지원, HUG 보증료 지원, 청년주택드림, 중소기업 전용 패키지)의 연령·소득·자산·세대주·회사유형·주택요건·예외규정 코딩 정확성
  3. `calculatePayrollAndTax`·`analyzePropertySafety`·`compareHousingTracks` 및 `index.html` 입력 옵션과 법령 기준 간 일치 여부
  4. 경계값 케이스(연봉 5,000만 초과, 만 24세, 순자산 2.8억, 자동차 5,000만, 비과세 식대 0원, 만 42세, 세대원 합가, 2027년 기준 등) 실행 판정 결과 검증

---

## 2. 실행한 검증 도구/명령어 및 결과 증적

### 2-1. 정책 상수 및 자격 분기 라인 추출 (`grep -n`, `nl -ba`)
```bash
grep -n "CONSTANTS\|median\|urban\|asset\|rentTaxCreditCap\|hugConversionRate\|legalConversionRate\|seoulMonthlyHealthCap\|bMaxCap\|bBaseRate\|bSmeDiscount\|bLoanLimit\|sRate\|sLoanLimit\|rentConvertedMonthly\|txAmount\|molitRentOk\|hugFeeOk\|dreamOk\|smePkgOk\|smeTaxCutActive\|rentCreditRate\|seniorSurcharge\|annualRate =" /home/ywlee/SWEETHOME/web/engine.js
```
- **핵심 확인 증적:**
  - `24~36행` (`2026`): `median100: 2564238`, `median150: 3846357`, `median60: 1538543`, `seoulMonthlyHealthCap: 138780`, `urban100: 3813363`, `urban120: 4576036`, `assetYouthPublic: 251000000`, `assetGeneral: 345000000`, `assetCar: 45420000`, `rentTaxCreditCap: 10000000`, `hugConversionRate: 0.065`, `legalConversionRate: 0.0525`
  - `48~59행` (`2027`): `median100: 2736042`, `median150: 4104063`, `median60: 1641625`, `seoulMonthlyHealthCap: 147540`, `rentTaxCreditCap: 14000000`, `hugConversionRate: 0.067`
  - `285~294행` (버팀목), `326~330행` (서울시 이자지원), `346~377행` (공공임대 120%·100%), `398~435행` (서울시 월세·이사비), `448행` (국토부 월세), `465~493행` (HUG 환급·드림·중기 패키지), `616~625행` (HUG 보증료율표 및 선순위 할증) 라인별 확인 완료.

### 2-2. 경계값 15개 + HUG 보증료 2개 케이스 실행 검증 (`node -e`)
```bash
node -e '
const E = require("/home/ywlee/SWEETHOME/web/engine.js");
// C1(기본 4,500만/식대20만), C2(연봉5,300만/과세5,060만), C3(만24세), C4A/B(순자산2.8억 중소 vs 대기업),
// C5(자동차5,000만), C6(식대0원), C7(만42세), C8(세대원합가 false), C9(입사전+만42세+순자산3억+보증2억),
// C10(2027년+연봉6,000만+만30세+2027입사), C11(연봉7,500만), C12/C13(서울시월세 8천/61만 vs 8천/60만),
// C14(이사비 1.8억/30만=2.1억), H1/H2(HUG 보증료율 및 선순위 50% 할증)
'
```
- **실행 결과 증적 요약:**

| 테스트 케이스 | 주요 입력값 | `engine.js` 실제 출력 증적 | 정책·법령 적정성 판정 |
| :--- | :--- | :--- | :---: |
| **C1 (기본)** | 2026, 만 29세, 4,500만, 식대 20만, 보증 1.8억/월 60만 | 과세 4,260만(월 355만), 건보 127,620원, 버팀목 `PASS`(2.6%, 1.44억), 서울시 이자지원 `PASS`(2.47%, 1.62억), 공공120 `PASS`(+1,026,036원), 공공100 `WARN`(+263,363원), 국토부 월세 `FAIL` | 핵심 기본 판정 정상 *(단, 기본 보증 1.8억/월 60만 설정으로 `seoul_moving`은 2.4억 초과 `FAIL`)* |
| **C2 (연봉 5,000만 초과)** | 연봉 5,300만(과세 5,060만), 보증 2.2억 | `beotimmok: FAIL` (`소득 여유 +-60만 원`), `seoul_interest: FAIL`, **그러나 `beotimmokLimit=150,000,000`, `seoulIntLimit=198,000,000`, `Track1 loan=150,000,000`, `Track2 loan=198,000,000` 출력** | **오류** (`FAIL`인데 대출한도·트랙비교 대출금 정상 계상 + `+-` 이중부호) |
| **C3 (만 24세)** | 만 24세, 단독세대주, 4,500만, 보증 1.8억 | `beotimmokLimit=120,000,000`(1.2억 적용), **그러나 `beotimmokRate=2.6%` (`2.90% - 0.3%p`) 출력** | **오류** (만 25세 미만 단독세대주 추가우대 `-0.3%p` 누락 → 실제 `2.30%`) |
| **C4A / C4B (순자산 2.8억)** | 순자산 2.8억, 보증 3,000만/월 50만 (중소 vs `large`) | **C4B(대기업)**: `public_120: WARN` (`일자리연계형(3.45억)만 가능`), **C4A·C4B 공통**: `seoul_rent: WARN` (`소득·주택 요건 모두 충족`) | **오류** (대기업에 일자리연계형 `WARN` 오판 + 서울시 월세 일반재산 1.3억 초과 미검증) |
| **C5 (자동차 5,000만)** | 차량 5,000만, 보증 3,000만/월 50만 | `public_120: FAIL`, `public_100: FAIL`, **그러나 `seoul_rent: WARN` (`소득·주택 요건 모두 충족`)** | **오류** (서울시 청년월세지원 차량 시가표준액 2,500만 미만 기준 미검증) |
| **C6 (식대 비과세 0원)** | 식대 0원, 4,500만, 보증 3,000만/월 50만 | 과세 4,500만(월 375만), 건보 134,810원, `public_100: WARN`(+63,363원), `seoul_rent: WARN`(소득 +96,357원 / 건보 +3,970원) | 정상 작동 *(단, 보수 건보료 상한 138,277원 미병기)* |
| **C7 (만 42세)** | 만 42세, 4,500만, 보증 3,000만/월 50만 | `public_120: PASS`, `public_100: WARN`, `seoul_moving: WARN` (`자격 충족`), `sme_package: PASS` (`소득세 감면 연 0만 원`), `seoul_rent: FAIL`이나 **detail에 `소득·주택 요건 모두 충족`** 출력 | **중대 오류** (5개 프로그램 연령 상한 미검증/모순 문구) |
| **C8 (세대원 합가)** | `isHouseholder: false`, 보증 3,000만/월 50만 | `beotimmok: PASS`, `seoul_interest: PASS`, `seoul_rent: WARN`, `seoul_moving: WARN`, `hug_fee_support: PASS` | **중대 오류** (`evaluateEligibility`가 `isHouseholder`를 전혀 미검사) |
| **C9 (입사 전+만 42세+순자산 3억)** | `pre_hire`, 만 42세, 순자산 3억, 보증 2억/월 50만 | `molit_rent: WARN` (`입사 전 무소득 기준 해당 가능`), `sme_package: PASS`, `beotimmokRate=2.2%`, `beotimmokLimit=150,000,000` | **오류** (국토부 월세 연령·재산·보증금 미검사, `pre_hire` 중기 패키지 `PASS`) |
| **C10 (2027년+연봉 6,000만)** | 2027, 만 30세, 과세 5,760만, `2027_hired` | `rentCap=14,000,000`, **그러나 `rentRate=0.15`**, `smeCut=2,000,000`(토글 불가), `molit_rent`는 여전히 2027 `median60(1,641,625)` 비교 | **오류/누락** (2027 청년 월세공제 17% 특례 및 2027 국토부 월세 예산안 중위 100% 미반영) |
| **C11 (연봉 7,500만)** | 과세 7,260만 | `dream_housing: FAIL` (`소득 여유 +-260만 원`), `beotimmok: FAIL` (`소득 여유 +-2,260만 원`) | `PASS/FAIL` 판정은 정상이나 `+-` 이중부호 버그 및 `beotimmokLimit=144,000,000` 유지 |
| **C12 / C13 (서울시 월세 환산)** | 보증 8,000만 / 월세 61만 vs 60만 | C12(61만): 환산 `910,000원` → 주택 미충족(`WARN`) / C13(60만): 환산 `900,000원` → 주택 충족(`WARN`, 건보여유 <1.5만) | 4.5% 환산·90만 경계식 자체는 정확 |
| **C14 (이사비 2억 경계)** | 보증 1.8억 / 월세 30만 | `txAmount = 21,000만 원 > 2억` → `FAIL` | 2억 경계 판정 정확 |
| **H1 (HUG 요율 검산)** | 공시 1.8억(주택가 2.52억), 보증 1.8억, 선순위 0 | `debtRatio=79.37%`, **`rate=0.155%`**, **`rawFee=558,000원`** | **오류** (2025.03.31 HUG 기타주택 1~2억·70~80% 공식요율은 **0.151%**, 기본료 **543,600원** → +14,400원 과다) |

---

## 3. 원문 인용 대조 및 팩트/수치 검증 내역

### 3-1. 기준 상수 정합성 (`web/engine.js` L15~66)
- **원문 인용 (`web/engine.js` L24~36, L48~59):**
  > `median100: 2564238`, `median150: 3846357`, `median60: 1538543`, `seoulMonthlyHealthCap: 138780`, `urban100: 3813363`, `urban120: 4576036`, `assetYouthPublic: 251000000`, `assetGeneral: 345000000`, `assetCar: 45420000`, `rentTaxCreditCap: 10000000` (2027: `14000000`), `hugConversionRate: 0.065` (2027: `0.067`), `legalConversionRate: 0.0525`, `defaultCofix: 3.02`
- **대조 결과:**
  - 2026년 1인가구 도시근로자 월평균소득 100%(3,813,363원)·120%(4,576,036원), 기준 중위소득 100%(2,564,238원)·150%(3,846,357원)·60%(1,538,543원), 공공임대/기금 자산(2.51억·3.45억·자동차 4,542만), 2027년 1인가구 기준 중위소득(2,736,042원 / 150% 4,104,063원), 2026·2027 4대보험 요율(국민연금 4.75%→5.0%, 건보 3.595%, 장기요양 13.14%→13.90%, 고용 0.9%), HUG 전월세전환율(6.5%→6.7%)·법정 전환율(5.25%, 2026.11 기준금리 3.25%+2.0%p)·신잔액 COFIX(3.02%) 모두 2026-12-19 기준 사실값과 일치함.
  - **유의사항 1:** `seoulMonthlyHealthCap: 138780`(L27)은 공식 판정표 원문이 미확인된 값이며 `3,846,357 × 3.595% = 138,277원`이 보수적 단순 계산값임(`P4` §3-1 참조). 주석·UI에 보수 기준선(138,277원) 병기가 누락됨.
  - **유의사항 2:** `2027.median60: 1641625`(L50)는 단순 60% 환산이나, 국토부 청년월세 지원 2027년 예산안은 소득 기준을 **중위 100%(월 2,736,042원)**로 확대 추진 중(`P4` §3-5)이므로 2027년 모드에서 일괄 `median60` 적용 시 안내 불일치 발생.

### 3-2. 청년전용 버팀목 한도·금리·우대 대상 (`web/engine.js` L280~323, L696 & `web/index.html` L115~117)
- **원문 인용 (`web/engine.js` L285~294, L696):**
  > `const bIsSme = companyType === 'sme_eligible' || companyType === 'sme_excluded';`  
  > `const bSmeDiscount = bIsSme && joinTiming !== 'pre_hire' ? 0.3 : 0;`  
  > `const bFinalRate = Number(Math.max(1.0, bBaseRate - bSmeDiscount).toFixed(2));`  
  > `const bMaxCap = age < 25 ? 120000000 : 150000000;`  
  > `const bLoanLimit = bDepositOk ? Math.min(bMaxCap, Math.floor(targetDeposit * 0.8)) : 0;`  
  > `const bLoan = Math.min(eligibility.beotimmokLimit || 150000000, Math.floor(deposit * 0.8));`
- **원문 인용 (`web/index.html` L115~117):**
  > `<option value="large">중견 · 대기업 (중소기업 혜택 비해당)</option>`
- **법령·기준 대조 결과:**
  1. **만 25세 미만 단독세대주 추가우대금리 `-0.3%p` 누락:** 2025.06.28 시행 한도 축소(`1.5억→1.2억`)는 `L293`에 반영했으나, 주택도시기금 청년전용 버팀목 추가우대금리인 **만 25세 미만 단독세대주 `-0.3%p`(중소기업 우대 `-0.3%p`와 중복 가능, 최종 하한 1.0%)**가 `L291~292`에서 누락됨. C3(`age=24`) 실행 시 `2.30%`가 아닌 `2.60%`가 산출됨. 또한 `age < 25`의 1.2억 제한은 '만 25세 미만 **단독세대주**' 요건이나 `isHouseholder`와 연동되지 않음.
  2. **중견기업 재직자 버팀목 우대금리 배제 오류:** 주택도시기금 청년전용 버팀목 '중소기업 취업(창업) 청년 우대금리(-0.3%p, 최대 4년)' 대상은 **중소·중견기업 재직자**(대기업·사행성 업종·공기업·공무원 제외)임(`P2` §3.1). 그러나 `index.html` L117이 **중견기업을 대기업과 동일 옵션(`large`)으로 묶고**, `engine.js` L285가 `sme_eligible || sme_excluded`만 인정해 중견기업 재직자의 `-0.3%p` 우대가 탈락됨.
  3. **`FAIL` 판정 시 한도 0원 미초기화 및 falsy 폴백 버그:** `L294`는 `bDepositOk`만 검사하고 `bAgeOk && bIncomeOk && bAssetOk`를 누락해, 연봉 5,000만 초과·순자산 3.45억 초과·연령 초과로 `FAIL`이 나와도 `beotimmokLimit = 150,000,000`을 반환함(C2·C7·C11 증적). 나아가 `compareHousingTracks` L696이 `eligibility.beotimmokLimit || 150000000`으로 작성되어, 한도를 `0`으로 고치더라도 `0 || 150000000`이 `150,000,000`으로 복원되는 논리 결함이 존재함.
  4. **이중 부호 출력(`+-`):** `L320` ``소득 여유 +${((50000000 - effectiveAnnualIncome) / 10000).toLocaleString()}만 원``에서 소득 초과 시 `소득 여유 +-60만 원` 출력(C2 증적). 동일 오류가 `dream_housing`(L486, `+-260만 원`)에도 존재.

### 3-3. 서울시 청년 임차보증금 이자지원 (`web/engine.js` L325~343, L716)
- **원문 인용 (`web/engine.js` L326~330, L716):**
  > `const sAgeOk = age >= 19 && age <= 39;`  
  > `const sIncomeOk = effectiveAnnualIncome <= 50000000;`  
  > `const sHousingOk = targetDeposit <= 300000000 && targetRent <= 900000;`  
  > `const sRate = Number(Math.max(1.0, cofix + 1.45 - 2.0).toFixed(2));`  
  > `const sLoanLimit = sHousingOk ? Math.min(200000000, Math.floor(targetDeposit * 0.9)) : 0;`  
  > `const sLoan = Math.min(200000000, Math.floor(deposit * 0.9));`
- **법령·기준 대조 결과:**
  1. 2026.06.05 개편 미혼 연소득 5,000만 원 이하 완화, 보증금 3억/월세 90만 이하, 최대 2억·90%, 신잔액 COFIX+1.45%-2.0%(하한 1.0%), 버팀목·공공임대 중복 불가는 정확히 반영됨.
  2. **보완 필요:** ① 취약계층(한부모·자립준비청년 등) 추가 1.0%p 포함 **최대 연 3.0% 이자지원** 규정 및 하나은행 소득구간별 개인 한도 차등 사전상담 필수가 `cutoffText`/`detail`에서 누락됨. ② `sAgeOk && sIncomeOk` 실패(`FAIL`) 시에도 `sLoanLimit`이 `198,000,000`으로 산출되고 `L716` 비교 트랙에도 그대로 대출금 1.98억이 반영됨(C2 증적). ③ 무주택 세대주(예정자) 요건(`isHouseholder`) 미검사(C8 증적).

### 3-4. 세대주(`isHouseholder`)·연령·재산·차량·회사유형 자격 판정 누락 (`web/engine.js` L345~522, `web/index.html` L77, L164~168)
- **원문 인용 (`web/engine.js` L346~372, L398~462, L493~518):**
  > `public_120` (L356): `p120IncomeOk && p120CarOk && (p120AssetYouthOk || p120AssetJobOk)` → `age`, `companyType` 미검사  
  > `public_100` (L377): `p100Margin >= 0 && netAsset <= c.assetYouthPublic && carValue <= c.assetCar` → `age` 미검사  
  > `seoul_rent` (L408, L418~424): `if (!seoulRentIncomeOk || age < 19 || age > 39) seoulRentStatus = 'FAIL';` → `netAsset(≤1.3억)`, `carValue(<2,500만)`, `isHouseholder` 미검사; `detail` 분기에 연령 초과 조건 누락  
  > `seoul_moving` (L435): `status: seoulRentIncomeOk && movingTxOk ? 'WARN' : 'FAIL'` → `age(19~39세)`, `isHouseholder` 미검사  
  > `molit_rent` (L448): `const molitRentOk = effectiveMonthlyIncome <= c.median60;` → `age(19~34세)`, `netAsset(≤1.22억)`, 보증금·월세 상한(5천만/70만), `isHouseholder` 미검사  
  > `sme_package` (L499~505): `companyType === 'sme_eligible' ? (joinTiming === '2027_hired' ? 'WARN' : 'PASS') : ...` → `age <= 34`, `joinTiming !== 'pre_hire'` 미검사
- **대조 결과:**
  - `web/index.html` L77은 만 나이 `min="19" max="45"`를 허용하고, L164~168은 `무주택 단독세대주 여부 (아니오: 부모 세대원 합가)` 선택지를 제공하나, `evaluateEligibility`는 `input.isHouseholder`를 **단 한 번도 참조하지 않음**(C8 증적: 세대원 합가 상태에서도 버팀목·서울시 이자지원·월세지원·이사비·HUG 환급 통과 판정).
  - 만 42세(C7) 입력 시 `public_120`·`public_100`·`seoul_moving`·`sme_package`가 통과/조건부로 오판되고, `seoul_rent`는 `FAIL` 배지 옆에 `"소득·주택 요건 모두 충족… 2027년 공고 신청"`이라는 모순 문구를 출력함.
  - 순자산 2.8억(C4A/B)·차량 5,000만(C5) 입력 시 `seoul_rent`가 서울시 청년월세지원 공식 기준(일반재산 1억 3,000만 원 이하, 차량 시가표준액 2,500만 원 미만 — `P4` §3-3)을 검사하지 않아 통과 오판.
  - 대기업 + 순자산 2.8억(C4B) 입력 시 `public_120`이 `"청년 자산(2.51억) 초과로 행복·안심공공은 불가, 일자리연계형(3.45억)만 가능"`이라고 오판(일자리연계형은 중소기업 재직자 대상).

### 3-5. 중기 소득세 90% 감면 2027 연장 주의 & 2027 월세 세액공제 청년 특례 (`web/engine.js` L167~207)
- **원문 인용 (`web/engine.js` L167~171, L196~198):**
  > `const smeTaxCutActive = companyType === 'sme_eligible' && age <= 34 && joinTiming !== 'pre_hire' && input.assume2027Extension !== false;`  
  > `const rentCreditRate = taxableAnnual <= 55000000 ? 0.17 : 0.15;`  
  > `const rentCreditCap = c.rentTaxCreditCap;`
- **법령 대조 결과:**
  1. **조특법 제30조(90% 감면, 연 200만 한도) & 소득세법 제59조의4 제9항(표준세액공제 13만 중복 불가) & 조특법 시행령 제27조 제9항(근로소득세액공제 안분 축소) & 결정세액 한도 월세공제 소멸액 산식** 자체는 법령에 부합하게 정밀 구현됨.
  2. **2027년 입사자 감면 미연장 시뮬레이션 UI 누락:** `engine.js` L171에 `input.assume2027Extension !== false` 훅이 있으나 `index.html`/`app.js`에 이를 제어할 체크박스가 없어, 2027년 입사자(`2027_hired`) 선택 시 경고 문구만 표시되고 세후 월 실수령액·세액표는 무조건 감면 적용(`-200만 원`)으로 고정 계산됨. (2026-12-19 기준 2026.12.31 이전 취업분만 현행법 확실, 2027년 이후 취업분은 관보 공포 조문 미확인 상태.)
  3. **2027년 월세 세액공제 청년 17% 특례 누락:** `CONSTANTS[2027].rentTaxCreditCap = 14000000`(2027.1.1 시행 개정안)을 반영했으면서도, 함께 통과된 **청년(15~34세) 총급여 5,500만 원 초과~8,000만 원 이하 구간 17% 특례**(2029년 말까지, `P5` §2·`P9` §3.1)가 `L197`에 미반영되어 C10(2027년·만 30세·과세 5,760만)에서 `15%`로 과소 산출됨.

### 3-6. HUG 2025.03.31 개편 보증료율표 불일치 (`web/engine.js` L615~623)
- **원문 인용 (`web/engine.js` L615~623):**
  > `else if (deposit <= 100000000) { annualRate = debtRatioPct <= 70 ? 0.00107 : debtRatioPct <= 80 ? 0.00145 : 0.00175; }`  
  > `else if (deposit <= 200000000) { annualRate = debtRatioPct <= 70 ? 0.00117 : debtRatioPct <= 80 ? 0.00155 : 0.00184; }`  
  > `else if (deposit <= 500000000) { annualRate = debtRatioPct <= 70 ? 0.00124 : debtRatioPct <= 80 ? 0.00163 : 0.00197; }`
- **공식 요율표 대조 결과 (`P2` §3.3, `P8` §3.1(1) HUG 2025.03.31 개편 기타주택 확정요율):**
  - 1억 이하: 공식 **0.111% / 0.142% / 0.172%** ↔ 코드 `0.107% / 0.145% / 0.175%` (**3개 전부 불일치**)
  - 1억 초과~2억 이하(70% 초과~80% 이하): 공식 **0.151%** ↔ 코드 `0.155%` (**불일치**, H1 기준 2년 기본료 543,600원 vs 558,000원)
  - 2억 초과~5억 이하(70% 초과~80% 이하): 공식 **0.161%** ↔ 코드 `0.163%` (**불일치**)
  - *(5억 초과~7억 이하 `0.132% / 0.172% / 0.211%`는 일치)*

---

## 4. 발견된 문제점 / 보완·재조사 권고사항

### [필수 수정 — 법령·자격 오판 직접 유발]
1. **`evaluateEligibility`에 `isHouseholder`(세대주) 및 누락된 연령·재산·차량·회사유형 조건 추가 (`engine.js` L280~522)**
   - `isHouseholder === false`일 때 세대주(예정자) 필수 제도(`beotimmok`, `seoul_interest`, `seoul_rent`, `seoul_moving`, `hug_fee_support`)를 `FAIL` 또는 `WARN`(독립 전입 전제)으로 명확히 차단하고 사유를 명시할 것.
   - 연령 상한 검증 추가: `public_120`(청년 계층 만 19~39세, 일자리연계형은 중기 재직 조건과 분리), `public_100`(만 19~39세), `seoul_moving`(만 19~39세), `molit_rent`(2026 만 19~34세 / 2027 예산안 만 18~37세), `sme_package`(소득세 감면은 만 34세 이하 & `joinTiming !== 'pre_hire'`, 초과 시 `WARN`으로 우대저축·특공만 안내).
   - `seoul_rent`: 일반재산 총액 `netAsset <= 130000000`, 차량 시가표준액 `carValue < 25000000` 조건 추가 및 `age < 19 || age > 39`일 때 `detail`에 연령 초과 사유 출력(모순 문구 제거).
   - `public_120`: `p120AssetJobOk`는 `companyType !== 'large'`(중소기업 재직)일 때만 허용하도록 수정.
   - `molit_rent`: 무소득(`pre_hire`)이라도 연령(19~34세)·청년가구 재산(1.22억 이하)·보증금/월세(5,000만/70만 이하) 검증 추가, `baseYear === 2027` 시 2027년 예산안(중위 100%, 월 2,736,042원, 확정 공고 확인 필요) 기준 안내 병기.
2. **청년전용 버팀목 만 25세 미만 단독세대주 우대금리(-0.3%p) 및 중견기업 옵션 분리 (`engine.js` L285~294, `index.html` L115~117)**
   - `index.html` L117을 `중견기업 (소득세 감면 제외 · 버팀목 중기 우대 -0.3%p 가능)`과 `대기업 · 공기업 · 공무원 (중기 혜택 비해당)`으로 분리하고, `engine.js` L285 `bIsSme`에 중견기업을 포함할 것.
   - `age < 25 && isHouseholder` 조건 시 `bMaxCap = 120000000`과 함께 추가우대금리 `-0.3%p`(중기 우대 `-0.3%p`와 중복 가능, 최저 연 1.0%)를 `bFinalRate` 및 `bNote`에 반영할 것.
3. **자격 `FAIL` 시 대출한도 0원 초기화 및 트랙 비교·이중부호(`+-`) 버그 수정 (`engine.js` L294, L320, L330, L486, L696, L716)**
   - `bLoanLimit`은 `bAgeOk && bIncomeOk && bAssetOk && bDepositOk` 모두 충족 시에만 산출(미충족 시 `0`), `sLoanLimit`도 `sAgeOk && sIncomeOk && sHousingOk` 모두 충족 시에만 산출.
   - `compareHousingTracks` L696의 `eligibility.beotimmokLimit || 150000000`을 `eligibility.beotimmokLimit`으로 교체(0원 시 '자격 미충족' 표기)하고, L716 `sLoan`도 `eligibility.seoulInterestLimit`과 연동할 것.
   - `beotimmok`(L320)과 `dream_housing`(L486)의 `marginText`에서 초과 시 `+-`가 아닌 `초과` 문구로 분기할 것.
4. **HUG 2025.03.31 개편 기타주택 보증료율 5개 구간 정정 (`engine.js` L616~620)**
   - 1억 이하 `0.00111 / 0.00142 / 0.00172`, 1~2억 70~80% `0.00151`, 2~5억 70~80% `0.00161`로 수정.

### [권장 보완 — 정책 투명성 및 2027 정밀도 제고]
5. **서울시 이자지원 최대 3.0% 우대·개인 한도 차등 명시 (`engine.js` L329~341):** `cutoffText`/`detail`에 기본 2.0%·취약계층 최대 3.0% 이자지원(본인부담 하한 1.0%) 및 하나은행 소득구간별 대출한도 차등 사전상담 필수를 명기.
6. **2027년 세제 보완 (`engine.js` L171, L197, `index.html` L108):** ① `2027_hired` 선택 시 `assume2027Extension`(관보 공포 전 보수적 미적용 시뮬레이션) 체크박스 노출, ② `baseYear === 2027 && age <= 34 && taxableAnnual <= 80000000` 조건에서 월세 세액공제 17% 청년 특례(공포 조문 확인 단서 병기) 반영.
7. **서울시 건보료 상한 보수 기준선 병기 (`engine.js` L27, L416):** `138,780원` 옆에 단순 계산 보수 상한 `138,277원`(3,846,357 × 3.595%)을 병기하고, `dream_housing`(L479)에서 `joinTiming === 'pre_hire'`(직전년도 무소득) 시 가입 제한 주의(`WARN`) 안내 추가.

---

## 5. 최종 판정

**VERDICT: MINOR_FIX**

- **판정 사유:** `CONSTANTS[2026]`·`CONSTANTS[2027]`의 핵심 정책 기준값(도시근로자 100%/120%, 중위소득 60%/100%/150%, 자산 2.51억/3.45억/차량 4,542만, 4대보험 요율, 전환율, 2026.06 서울시 이자지원 완화, 드림통장 7,000만, 중기 90% 감면 및 월세공제 결정세액 소멸 구조)은 2026-12-19 기준 사실값과 정합하게 구축되어 외부 정책 재조사(`REINVESTIGATE_REQUIRED`)는 불필요함. 다만 경계값 실행 검증 결과, **`isHouseholder`·연령·재산·차량·회사유형 미검증으로 인한 자격 오판(False PASS/WARN)**, **만 25세 미만 단독세대주 버팀목 `-0.3%p` 및 중견기업 우대 누락**, **`FAIL` 시 대출한도 미초기화(`|| 150000000`) 및 `+-` 이중부호**, **HUG 2025.03.31 보증료율 5개 수치 오기**가 확인되었으므로 배포 전 코드·HTML 수정이 필수임.
