# [웹 앱 감사 리포트] R3 보증리스크 · 전세사기 감시관 (Deposit Safety & Risk Auditor)

- **검토 기준일:** 2026-12-19 (2026년 확정 기준 및 2027년 적용 기준 동시 검증)
- **검토 대상 파일:**
  - `/home/ywlee/SWEETHOME/web/engine.js` (1~1,026행 정독, 특히 `CONSTANTS`·`evaluateEligibility`·`analyzePropertySafety`)
  - `/home/ywlee/SWEETHOME/web/index.html` (1~424행 정독, 특히 Tab 2 매물 권리분석 UI 및 Tab 5 체크리스트·포털)
  - `/home/ywlee/SWEETHOME/web/app.js` (1~574행 정독, 특히 `readPropertyInput`·`renderChecklist`·Tab 2 렌더링)
- **교차 대조 기준:** 2026~2027 HUG 공식 업무규정(2025.03.31 개편 보증료율표, 2026.07.01/2027.01.01 전월세전환율 6.5%/6.7%, 수도권 전세대출 보증비율 80%), 「주택임대차보호법」·「민간임대주택법」·「국세징수법」 및 저장소 `personas/P8_전세사기방어_권리분석_보증법률실전형.md`

---

## 1. 검토 페르소나 및 검증 범위

본 검토는 **R3_보증리스크_전세사기감시관 (Deposit Safety & Risk Auditor)** 역할로서, 1997년생(만 29세)·연봉 4,500만 원(식대 비과세 월 20만 제외 보수월액 355만 원, 과세 연환산 4,260만 원)·중소기업 신규 입사 청년이 여의도·선릉 통근권에서 1.5억~2.4억 원대 비아파트·민간 청년안심주택을 계약할 때 본 웹 시뮬레이터가 **단 1건의 보증금 손실 오판(False Pass)이나 허위 안전 조언(False Remediation)**도 유발하지 않는지 법률·보증·수식 관점에서 극도로 엄격히 감사하였다.

**핵심 6대 검증 축:**
1. **주택 유형별 권리분석 로직 정합성:** 다세대·연립(공시가 126%), 주거용 오피스텔(국세청 기준시가 126% vs KB시세 90%), 다가구(60% / 80% / 90% 3중 요건 및 공실·후순위 최우선변제금), 민간 청년안심주택(임대인 75% / 임차인 25%, 일부보증 동의서 서명 금지, 민특법 제45조 제2항 해지권), 아파트 옵션 유무.
2. **임대인·물건 위험 플래그 차단 정확성:** `registeredLandlord`(서울시 40만 원 환급 원천 제외 및 의무보증 분담), `corpLandlord`(HUG 전세금안심대출보증 결합·사전한도심사 불가), `isTrust`/`isIllegal`/`isGeunSaeng` 즉시 차단 및 차단 후 반전세 역산 오안내 여부.
3. **반전세(보증부 월세) 7억 상한 및 대출한도 차감 검증:** 2026년 6.5% · 2027년 6.7% HUG 전월세전환율 적용 환산보증금의 7억 원 초과 판정 여부 및 HUG 안심대출 24개월 월세 차감 경고 유무.
4. **2025.03.31 개편 HUG 보증료율표·할인·할증·환급 수식 정밀 검산:** 12개 구간 기타주택 요율·아파트 요율·선순위 50% 초과 10% 할증·무주택 연소득 5,000만 이하 60% 할인·대출특약보증료(0.031%) 검산.
5. **UI/UX 위험 표시 및 입력 정합성:** 다가구 80% 룰 지표 노출, 소액임차인 최우선변제금 기준시점(최선순위 근저당 설정일) 고지, 과다 대출 입력·0원 falsy 입력 방어, 비할인자 설명 하드코딩 여부.
6. **계약 전·후 법률 방어 및 경매·보증사고 대응 완결성:** 미납국세·지방세 단독 현장 열람 시한(임대차 개시일 전), 임대차신고(30일), 갱신거절(2~6개월 도달주의·공시송달), 보증사고 시 전세대출 만기연장, 임차권등기명령 선기입 전 전출 금지, 배당요구종기 엄수(HUG 면책) 안내 유무.

---

## 2. 실행한 검증 도구/명령어 및 결과 증적

### 2.1 `node -e` 경계값 · 사각지대 스트레스 테스트 (1차: 다가구 80% 경계·반전세 7억·법인·등록임대·신탁/위반/근생·HUG 요율표)

**실행 명령:**
```bash
node -e '
const E = require("/home/ywlee/SWEETHOME/web/engine.js");
// 1A/1B/1C: 다가구 80% 경계(80.00% vs 80.07% vs P8 Case 3-B 86.43%)
// 2A/2B: 반전세 월세 포함 HUG 7억 상한 (2026 6.5% / 2027 6.7%, 보증금 6억 + 월세 60만)
// 3A/3B/3C: 법인 임대인 vs youth_private(법인 미체크 & 선순위 50% 초과 할증)
// 4A: 등록임대사업자(villa, isRegisteredLandlord=true)
// 5A/5B: 신탁+위반+근생 동시 체크 & 선순위 근저당 60% 초과(Case 1-C)
// 6: HUG 2025.03.31 개편 기타주택 요율표 전 구간 검산
...'
```

**핵심 실행 출력 증적 (발췌 원문):**
```text
=== 1A. 다가구 정확히 80% 경계 (공시가 10억->주택가 14억, 근저당 3억+타세입자 8.2억=11.2억, 내보증금 1.4억) ===
verdict: "CAUTION_PASS", maxDagaguCap80: 1120000000, totalSeniorAll: 1120000000, dagaguSeniorRatioPct: 80, debtRatioPct: 100, seniorSurcharge: true, rawFee: 566720, seoulSupportRefund: 226680, netReturnFee: 0, loanSpecialFee: 55550

=== 1B. 다가구 80% 100만원 초과 (근저당 3억+타세입자 8.21억=11.21억 > 11.2억, 내보증금 1.5억) ===
verdict: "REJECT", dagaguSeniorRatioPct: 80.07, maxSafeDeposit: 139000000, excessDeposit: 11000000
blockers: ["다가구 선순위 합계 80% 룰 초과: (근저당+타세입자) 112,100만 > 한도 112,000만 원 (80.1%).", "126%(90%) 담보인정 한도 초과: 총합 127,100만 > 한도 126,000만 원 (1,100만 원 초과)."]

=== 1C. P8 Case 3-B 다가구 (근저당 4.2억+타세입자 6.8억+공실2x5500만=7.9억 -> 합계 12.1억 > 80% 11.2억, 내보증금 1.5억) ===
verdict: "REJECT", dagaguSeniorRatioPct: 86.43, maxSafeDeposit: 50000000, excessDeposit: 100000000  <-- [치명 버그] 80% 초과 원천 불가인데 보증금 5,000만 역산!

>>> 이론 환산보증금(보증금 6억+월세 60만): 2026(6.5%)=710769231원, 2027(6.7%)=707462687원 (모두 7억 초과!)
=== 2A. 반전세 7억 상한 사각지대 (2026, 오피스텔 KB 8억, 보증금 6억 + 월세 60만) ===
verdict: "SAFE_PASS", totalClaim: 600000000, debtRatioPct: 83.33, blockers: [], warnings: []  <-- [치명 오판] 7.11억 초과인데 SAFE_PASS!
=== 2B. 반전세 7억 상한 사각지대 (2027, 오피스텔 KB 8억, 보증금 6억 + 월세 60만) ===
verdict: "SAFE_PASS", totalClaim: 600000000, debtRatioPct: 83.33, blockers: [], warnings: []  <-- [치명 오판] 7.07억 초과인데 SAFE_PASS!

=== 3A. 법인 임대인 체크 (villa, isCorpLandlord=true, loanAmount=1.44억) ===
verdict: "CAUTION_PASS", loanSpecialFee: 0, warnings: ["법인 임대인: HUG 전세금안심대출보증(결합형) 및 HUG 사전한도심사 불가 ..."]

=== 3B. 민간 청년안심주택 선택 (youth_private, isCorpLandlord=false, loanAmount=1.2억) ===
verdict: "CAUTION_PASS", annualRatePct: 0.269, rawFee: 807000, tenantFeeBeforeSupport: 201750, seoulSupportRefund: 0, loanSpecialFee: 59520  <-- [치명 버그] 법인 임대인인데 대출특약보증료 59,520원 산출 & 법인경고 누락!

=== 3C. 민간 청년안심주택 + 선순위 50% 초과 (선순위 1억 > 1.89억*50%=9450만) ===
verdict: "CAUTION_PASS", annualRatePct: 0.269, seniorSurcharge: true, rawFee: 473440, tenantFeeBeforeSupport: 118360  <-- [로직 오류] 법인 의무보증에 개인 반환보증 10% 할증 오적용!

=== 4A. 등록임대사업자 체크 (villa, isRegisteredLandlord=true) ===
verdict: "CAUTION_PASS", rawFee: 662400, tenantFeeBeforeSupport: 264960 (60% 할인), seoulSupportRefund: 0, loanSpecialFee: 71420

=== 5A. 신탁+위반+근생 동시 체크 (보증금 2.1억 > 1.89억) ===
verdict: "REJECT", maxSafeDeposit: 189000000, excessDeposit: 21000000  <-- [치명 버그] 원천 거절인데 UI가 "1.89억으로 낮추면 HUG 가입 가능" 출력!

=== 5B. P8 Case 1-C 선순위 60% 초과 (근저당 1.8억 > 60% 1.68억, 보증금 8,000만) ===
verdict: "REJECT", seniorRatioPct: 64.29, maxSafeDeposit: 72000000, excessDeposit: 8000000  <-- [치명 버그] 근저당 60% 초과인데 "7,200만으로 낮추면 가입 가능" 출력!

=== 6. HUG 2025.03.31 개편 기타주택 보증료율표 오기입 검산 ===
1억 이하 / 부채 <=70% (공식 0.111%) | debt=52.91% | engine=0.107% (2년=214000원) vs 공식=0.111% (2년=222000원) | 오차=-8000원
1억 이하 / 부채 70~80% (공식 0.142%) | debt=75.59% | engine=0.145% (2년=290000원) vs 공식=0.142% (2년=284000원) | 오차=6000원
1억 이하 / 부채 >80% (공식 0.172%) | debt=93.37% | engine=0.175% (2년=350000원) vs 공식=0.172% (2년=344000원) | 오차=6000원
1~2억 / 부채 70~80% [P8 안전빌라 1.8억/공시1.8억] (공식 0.151%) | debt=79.37% | engine=0.155% (2년=558000원) vs 공식=0.151% (2년=543600원) | 오차=14400원
2~5억 / 부채 70~80% (공식 0.161%) | debt=76.19% | engine=0.163% (2년=782400원) vs 공식=0.161% (2년=772800원) | 오차=9600원
```

### 2.2 `node -e` P8 4대 케이스 대조 및 입력 경계·아파트 비교 테스트 (2차)

**실행 출력 증적:**
```text
[MATCH] Case 1-A (등촌 무융자 빌라 1.8억/공시1.5억/대출1.44억)
[MATCH] Case 2-A (당산 KB시세 오피스텔 2.2억/KB2.6억/대출1.5억)
[MATCH] Case 2-B (신길 기준시가 오피스텔 2.2억/기준1.6억 -> 거절)
[MATCH] Case 3-A (신림 다가구 공시10억/근저당3억/타세입자+공실7.05억/보증1.5억)
[MATCH] Case 4-A (민간 청년안심 1.5억/BBB- 0.269%/법인체크)
[OVER_LOAN] deposit=5000만, loanAmount=1.44억 -> verdict=SAFE_PASS, loanSpecialFee=71420원 (경고 없음!)
[FALSY_ZERO] officialPrice=0, deposit=0 -> housePrice=210000000, totalClaim=180000000 (0원 입력이 1.5억/1.8억으로 오작동!)
[NO_APT_OPT] 2.2억 2년 기본료: engine(기타 0.197%)=866800원 vs 아파트(0.154%)=677600원 (과다산출 +189200원)
```

### 2.3 `grep` 경매·보증사고 대응 및 법률 용어 전수 탐지

**실행 명령:**
```bash
grep -En "공시송달|갱신거절|갱신 거절|만기연장|만기 연장|임차권등기|배당요구|경매|보증사고|아파트|미납국세|일부보증|제45조|해제|해지|전세피해|1566-9009|1533-8119|1588-1663|사전한도|임대차신고|등기신청사건|최우선변제" \
  /home/ywlee/SWEETHOME/web/engine.js /home/ywlee/SWEETHOME/web/index.html /home/ywlee/SWEETHOME/web/app.js
```

**실행 결과 (전체 7건뿐 — 핵심 보증사고·경매 대응 전무 입증):**
```text
/home/ywlee/SWEETHOME/web/engine.js:596:  warnings.push('법인 임대인: HUG 전세금안심대출보증(결합형) 및 HUG 사전한도심사 불가 ...');
/home/ywlee/SWEETHOME/web/engine.js:599:  warnings.push('다가구주택: HUG 사전한도심사 미적용 ...');
/home/ywlee/SWEETHOME/web/engine.js:602:  warnings.push('등록임대사업자/민간 청년안심주택: ... 일부보증 동의서(민특법 제49조 제3항) 서명 절대 금지 ...');
/home/ywlee/SWEETHOME/web/engine.js:864:  caution: '... 사당역 코브 민간분 경매 주의.',
/home/ywlee/SWEETHOME/web/index.html:387: ... P8 전세사기·권리분석 실전형 ...
/home/ywlee/SWEETHOME/web/index.html:410: <a ... href="https://www.hometax.go.kr"><strong>국세청 홈택스</strong><span>중기 소득세 감면·미납국세 열람·월세공제</span></a>
/home/ywlee/SWEETHOME/web/app.js:394:     서울 소액임차인 최우선변제금 해당 여부: ...
```
- `공시송달`, `갱신거절`, `만기연장`, `임차권등기`, `배당요구`, `아파트`, `제45조`(민특법 미가입 해지권), `전세피해`, `1566-9009`, `1533-8119`, `1588-1663`, `임대차신고`, `등기신청사건` 키워드가 웹 앱 3개 파일 전체에서 **0건**으로 완전히 누락되어 있음.

---

## 3. 원문 인용 대조 및 팩트/수치 검증 내역

### [검증 1] 반전세(보증부 월세) HUG 7억 원 보증대상 상한 판정 누락 (`engine.js` L547, L591–593)
- **원문 인용 (`web/engine.js:547, 591-593`):**
  ```javascript
  const monthlyRent = Math.max(0, Number(input.monthlyRent || 0));
  ...
  if (deposit > 700000000) {
    blockers.push('수도권 HUG 반환보증 보증금 상한(7억 원) 초과.');
  }
  ```
- **팩트·규정 대조:**
  - `CONSTANTS[2026].hugConversionRate = 0.065`(L34), `CONSTANTS[2027].hugConversionRate = 0.067`(L58)를 정의해 두고도, 정작 HUG 보증대상 상한(수도권 7억 원) 검사에서는 `monthlyRent`를 **전혀 사용하지 않고** 단순 `deposit > 700000000`만 비교한다.
  - HUG 공식 업무규정(`igdr000001.jsp`)상 반전세의 보증대상 상한은 `임차보증금 + (월세 × 12 ÷ HUG 전월세전환율)`로 환산한다. `node -e` 검증(2A·2B)에서 **보증금 6억 원 + 월세 60만 원**을 입력한 결과, 2026년 환산보증금은 **710,769,231원**, 2027년은 **707,462,687원**으로 모두 **7억 원 초과 가입 거절 대상**임에도 엔진이 **`verdict: "SAFE_PASS"`**로 치명적 오판을 반환하였다.
  - 또한 HUG 전세금안심대출보증(결합형)은 반전세 시 **임대차기간 전체 월세 합계액(24개월치)**을 보증금에서 차감한 뒤 80% 한도를 산정하므로, 반전세+대출 시 한도 축소 경고 및 계산이 반드시 필요하다.

### [검증 2] HUG 2025.03.31 개편 기타주택 보증료율표 12개 구간 중 5개 구간 수치 오기입 및 아파트 요율 전무 (`engine.js` L611–623, `index.html` L199–205)
- **원문 인용 (`web/engine.js:611-623`):**
  ```javascript
  // HUG 2025.03.31 개편 보증료율 (기타주택 기준)
  let annualRate = 0.00184;
  if (propertyType === 'youth_private') {
    annualRate = 0.00269; // 법인 BBB- 90%↓ 대표 예시 요율
  } else if (deposit <= 100000000) {
    annualRate = debtRatioPct <= 70 ? 0.00107 : debtRatioPct <= 80 ? 0.00145 : 0.00175;
  } else if (deposit <= 200000000) {
    annualRate = debtRatioPct <= 70 ? 0.00117 : debtRatioPct <= 80 ? 0.00155 : 0.00184;
  } else if (deposit <= 500000000) {
    annualRate = debtRatioPct <= 70 ? 0.00124 : debtRatioPct <= 80 ? 0.00163 : 0.00197;
  } else {
    annualRate = debtRatioPct <= 70 ? 0.00132 : debtRatioPct <= 80 ? 0.00172 : 0.00211;
  }
  ```
- **팩트·수치 대조 (HUG 2025.03.31 개편 기타주택 공식 요율표 vs `engine.js`):**

| 보증금 구간 | 부채비율 구간 | HUG 공식 기타주택 요율 | `engine.js` 기입값 | 판정 / 2년 기본료 오차 |
| :--- | :--- | :---: | :---: | :--- |
| 1억 이하 | ≤ 70% | **0.111%** | `0.107%` (L616) | ❌ **오기입** (1억 기준 -8,000원) |
| 1억 이하 | 70~80% | **0.142%** | `0.145%` (L616) | ❌ **오기입** (1억 기준 +6,000원) |
| 1억 이하 | > 80% | **0.172%** | `0.175%` (L616) | ❌ **오기입** (1억 기준 +6,000원) |
| 1억~2억 | 70~80% | **0.151%** | `0.155%` (L618) | ❌ **오기입** (P8 안전빌라 1.8억 기준 **+14,400원**) |
| 2억~5억 | 70~80% | **0.161%** | `0.163%` (L620) | ❌ **오기입** (2.4억 기준 +9,600원) |

- 아울러 `index.html:199-205`의 `#propType` 선택지에 **아파트(KB시세 90% 룰, 2025.03.31 개편 아파트 전용 요율 0.097%~0.164%)** 옵션이 전무하다. `node -e` 검증(`[NO_APT_OPT]`) 결과, 보증금 2.2억 원(KB 2.6억, 부채비율 94.02%) 아파트를 계산할 때 기타주택 요율(0.197%)이 강제 적용되어 2년 기본료가 677,600원이 아닌 866,800원으로 **+189,200원 과다 산출**된다.

### [검증 3] 원천 거절(60% 초과·다가구 80% 초과·신탁·위반·근생) 매물에 대한 허위 "HUG 보증 가입 가능" 역산 안내 (`engine.js` L605–609, `app.js` L386–395)
- **원문 인용 (`web/engine.js:605-607`, `web/app.js:386-395`):**
  ```javascript
  // engine.js
  const maxSafeDeposit = Math.max(0, maxTotalCap90 - totalSeniorAll);
  const excessDeposit = Math.max(0, deposit - maxSafeDeposit);
  ```
  ```javascript
  // app.js
  $('hugAdviceBox').innerHTML =
    safety.excessDeposit > 0
      ? `<div class="alert alert-warn">
          <strong>반전세 전환 협상 역산 가이드:</strong> 보증금을 <strong>${fmtMan(safety.maxSafeDeposit)}</strong>으로 낮추고 초과분(${fmtMan(safety.excessDeposit)})을 월세로 전환하면 HUG 보증 가입이 가능합니다.<br>...`
      : `<div class="alert alert-pass">
          서울 소액임차인 최우선변제금 해당 여부: <strong>${safety.priorityEligible ? `해당 (보증금 1억 6,500만 이하 → 최우선변제 최대 ${fmtMan(safety.priorityAmount)})` : '...'}</strong>
        </div>`;
  ```
- **팩트·리스크 대조:**
  - `node -e` 검증 1C(P8 Case 3-B 다가구 80% 초과, 선순위 합계 12.1억 > 11.2억), 5A(신탁+위반건축물+근생 동시 체크), 5B(Case 1-C 선순위 근저당 64.3% > 60% 초과)에서 **모두 `verdict: "REJECT"`임에도 `maxSafeDeposit`이 양수(5,000만 / 1.89억 / 7,200만 원)이고 `excessDeposit > 0`**으로 산출된다.
  - 그 결과 UI(`app.js:387-389`)는 **보증금을 1원으로 낮춰도 HUG 가입이 원천 불가한 물건에 대해 "보증금을 ○○만 원으로 낮추고 월세로 전환하면 HUG 보증 가입이 가능합니다"라는 치명적 허위 법률 조언**을 출력한다!
  - 또한 `excessDeposit === 0`인 선순위 60% 초과/위반/근생/신탁 매물(예: Case 1-C 보증금 6,000만 원)에서는 거절 배너 바로 밑에 **녹색 `alert-pass` 박스**로 "최우선변제 최대 5,500만 원 해당"이라고 띄우는데, **소액임차인 최우선변제금 기준은 현재(2026년)가 아니라 '최선순위 근저당 설정일' 당시 시행령 기준**이 적용되며 낙찰가 1/2 한도 내 안분배당 제약이 있으므로 이를 누락하면 치명적 착오를 유발한다.

### [검증 4] 민간 청년안심주택(`youth_private`) 법인 미연동·10% 할증 오적용 및 등록임대사업자 분담 불일치 (`engine.js` L595–603, L625–648)
- **원문 인용 (`web/engine.js:625-648`):**
  ```javascript
  const seniorSurcharge = totalSeniorAll > maxTotalCap90 * 0.5;
  const rawFee = floor10(deposit * annualRate * (days / 365) * (seniorSurcharge ? 1.1 : 1.0));
  const tenantFeeBeforeSupport =
    propertyType === 'youth_private'
      ? floor10(rawFee * 0.25) // 등록임대 임차인 부담 25%
      : youthEligible50M
      ? floor10(rawFee * 0.4) // 무주택·연 5,000만 이하 60% 할인
      : rawFee;
  ...
  const loanSpecialFee =
    !isCorpLandlord && loanAmount > 0
      ? floor10(loanAmount * 0.8 * 0.00031 * (days / 365))
      : 0;
  ```
- **팩트·규정 대조:**
  1. `index.html:204`에서 `<option value="youth_private">청년안심주택 민간임대 (법인 임대보증금보증)</option>`을 선택해도 `isCorpLandlord`가 자동 `true`로 연동되지 않는다. `node -e` 검증 **3B**에서 확인되듯, 사용자가 별도로 "법인 임대인" 체크박스를 누르지 않으면 법인 임대인에 대해 원천 불가한 **HUG 안심대출 특약보증료(`59,520원`)가 버젓이 산출되고, "법인 임대인 결합·사전한도심사 불가" 경고마저 누락**된다.
  2. `node -e` 검증 **3C**에서 확인되듯, `youth_private`(법인 임대보증금보증, `cgsd000001.jsp`)에 개인 전세보증금반환보증(`igdr000001.jsp`) 규정인 **선순위 50% 초과 10% 할증(`seniorSurcharge`)**이 잘못 곱해진다. 또한 75% 임대인 부담액 및 민특법 **제45조 제2항·시행령 제35조 제2항 제5호(임대보증 미가입 시 임차인 계약 해제·해지권 및 구청 과태료 신고)** 안내가 빠져 있다.
  3. 일반 등록임대사업자(`isRegisteredLandlord=true`, `villa`/`officetel`)는 서울시 40만 원 환급 제외(`seoulSupportRefund=0`)는 정상 차단되나(검증 **4A**), 임대사업자 의무보증(임대인 75%·임차인 25%) 산출이 아니라 개인 반환보증 60% 할인(`rawFee * 0.4`)으로 계산되어 경고문구("75% 임대인·25% 임차인")와 수치가 정면 모순된다.

### [검증 5] 다가구주택 공실·후순위 최우선변제금 산입 누락 및 80% 룰 UI 미표시 (`index.html` L218–221, `app.js` L370–374)
- **원문 인용 (`web/index.html:219`, `web/app.js:371-374`):**
  ```html
  <label for="propOtherSenior">다가구 타세입자 보증금 (만 원)</label>
  ```
  ```javascript
  <div class="kpi-label">부채비율 (분모=주택가×90%)</div>
  <div class="kpi-value">${safety.debtRatioPct.toFixed(1)}%</div>
  <div class="kpi-sub">선순위 비율: ${safety.seniorRatioPct.toFixed(1)}% (한도 60%)</div>
  ```
- **팩트·리스크 대조:**
  - 다가구주택 HUG 80% 룰(`igdr000001.jsp`)은 등기부 근저당 + 타 세입자 선순위 보증금에 더해 **공실 및 후순위 세입자 호실당 서울 최우선변제금(5,500만 원)**까지 합산해야 한다(P8 Case 3-B: 공실 2실 1.1억 누락 시 80%/90% 오판). 현재 입력 라벨에는 공실·후순위 최우선변제금 산입 안내나 전용 입력란이 없다.
  - 또한 `engine.js:658`이 `dagaguSeniorRatioPct`를 계산해 반환하고도 `app.js:373`에서는 `seniorRatioPct`(근저당 60% 룰)만 표시하고 **다가구 80% 룰 비율·한도를 KPI 카드에 아예 표시하지 않는다**.

### [검증 6] 법률 실무 오안내(홈택스 미납국세 열람) 및 UI 설명 하드코딩·입력 검증 누락 (`index.html` L410, `app.js` L184·L411·L416, `engine.js` L542·L546)
- **원문 인용 (`web/index.html:410`, `web/app.js:411`):**
  ```html
  <a class="portal-card" href="https://www.hometax.go.kr" ...><strong>국세청 홈택스</strong><span>중기 소득세 감면·미납국세 열람·월세공제</span></a>
  ```
  ```javascript
  <td>${propInput.propertyType === 'youth_private' ? '등록임대 임차인 부담 25% (임대인 75%)' : '무주택·연소득 5,000만 이하 청년 60% 할인 (청약홈 무주택 서류 필수)'}</td>
  ```
- **팩트 대조:**
  1. **홈택스 미납국세 열람 오안내:** 「국세징수법」 제109조 및 「지방세징수법」 제6조에 따른 보증금 1천만 원 초과 임차인의 임대인 동의 없는 단독 미납국세·지방세 열람은 **임대차 개시일(잔금일) 전 전국 세무서·시·군·구청 방문 현장 열람 한정(복사·촬영 불가)**이며, 홈택스 온라인 열람 서비스가 아니다! 개시일이 하루라도 지나면 단독 열람 자체가 불가하므로 Tab 5 체크리스트에 반드시 시한·방문처가 들어가야 한다.
  2. **60% 할인 미적용 시 UI 설명 모순:** `career_raise` 프리셋(연봉 5,200만 원 → `youthEligible50M = false`)에서는 엔진이 60% 할인을 미적용(`rawFee` 전액)하는데도, `app.js:411`은 조건 분기 없이 `"무주택·연소득 5,000만 이하 청년 60% 할인"` 텍스트를 그대로 출력한다. 아울러 `app.js:184`는 HUG 저소득 60% 할인(연령 무관, 무주택·연소득 5천만 이하)과 서울시 청년 40만 원 지원(만 19~39세)을 단일 불리언 `youthEligible50M`으로 묶어 만 40세 이상 입력 시 HUG 할인까지 탈락시킨다.
  3. **과다 대출·0원 falsy 입력 결함:** `node -e` 검증(`[OVER_LOAN]`, `[FALSY_ZERO]`)에서 보듯 `deposit=5,000만, loanAmount=1.44억`(보증금의 288%) 입력 시 경고 없이 특약보증료 71,420원이 산출되며, `engine.js:542, 546`의 `||` 연산자 때문에 `0`을 입력하면 `1.5억`/`1.8억` 기본값으로 치환된다(`??` 사용 필수).

---

## 4. 발견된 문제점 / 보완·재조사 권고사항

### [P0 — 배포 차단급 치명 결함 (즉시 수정 필수)]
1. **반전세(보증부 월세) HUG 7억 원 보증대상 상한 판정 수정 (`engine.js:591-593`):**
   - `const convertedDepositHug = deposit + (monthlyRent > 0 ? Math.round((monthlyRent * 12) / c.hugConversionRate) : 0);` 산식을 도입해 `convertedDepositHug > 700000000`일 때 즉시 `blockers` 차단(`2026년 6.5% / 2027년 6.7% 환산보증금 ○○원 > 7억 원 초과`).
   - 반전세 + 안심대출(`monthlyRent > 0 && loanAmount > 0`) 시 24개월 전체 월세 합계 차감 후 80% 한도(`Math.max(0, deposit - monthlyRent * Math.round(days / 30.4)) * 0.8`) 초과 여부 경고 추가.
2. **원천 거절 매물의 허위 반전세 역산 차단 (`engine.js:605-609`, `app.js:386-395`):**
   - `hasStructuralBlocker = isIllegal || isGeunSaeng || isTrust || seniorMortgage > maxSeniorCap60 || (propertyType === 'dagagu' && totalSeniorAll > maxDagaguCap80)`를 분리 판정.
   - `hasStructuralBlocker`가 `true`이면 `maxSafeDeposit = 0`으로 고정하고, UI(`#hugAdviceBox`)에서 **"보증금을 낮춰도 HUG 가입 불가 — 선순위 말소/감액 없이는 계약 포기 필수"** 경고를 출력(녹색 `alert-pass` 배너 출력 원천 금지).
   - 최우선변제금 안내(`app.js:394`)에 **"※ 선순위 근저당 존재 시 '최선순위 담보물권 설정일' 당시 기준액 적용 및 낙찰가 1/2 한도 안분 주의"** 명시.
3. **HUG 2025.03.31 개편 보증료율표 5개 오기입 수정 및 아파트 유형 추가 (`engine.js:611-623`, `index.html:199-205`):**
   - 기타주택 요율 정정: 1억 이하 `0.00111 / 0.00142 / 0.00172`, 1~2억 `0.00117 / 0.00151 / 0.00184`, 2~5억 `0.00124 / 0.00161 / 0.00197`, 5~7억 `0.00132 / 0.00172 / 0.00211`.
   - `#propType`에 `apt` (`아파트 — KB시세 90% 룰 & 아파트 전용 요율 0.097%~0.164%`) 옵션 추가: 1억 이하 `0.097/0.117/0.137%`, 1~2억 `0.102/0.124/0.146%`, 2~5억 `0.107/0.131/0.154%`, 5~7억 `0.113/0.138/0.164%`.
4. **민간 청년안심주택(`youth_private`)·등록임대사업자(`isRegisteredLandlord`) 법인·보증 분담 정합화 (`engine.js:595-648`, `app.js`):**
   - `const effectiveCorpLandlord = isCorpLandlord || propertyType === 'youth_private';`로 자동 연동해 `youth_private` 선택 시 `loanSpecialFee = 0` 및 법인 임대인 경고(HF 대출 경로) 강제 출력.
   - `youth_private`에는 개인 반환보증 전용 `seniorSurcharge` 10% 할증 제외, 임대인 75% / 임차인 25% 분담 내역 및 **「민간임대주택법」 제45조 제2항·시행령 제35조 제2항 제5호 미가입 시 계약 해제·해지권** 명시.
   - `isRegisteredLandlord === true`일 때 의무 임대보증금보증(75:25) 적용 여부 선택 또는 별도 분담 안내와 Tab 1 `hug_fee_support` 상태 연동.

### [P1 — 핵심 법률·사고 대응 보완 (필수)]
5. **경매·보증사고 대응 프로토콜 패널 신설 (`index.html` Tab 2 또는 Tab 5):**
   - ① **갱신거절 통지:** 만기 **2~6개월 전 도달주의**(만기 4~5개월 전 내용증명 조기 발송, 임대인 잠적 시 법원 **공시송달 4~6주** 소요 → 2개월 전 미도달 시 묵시적 갱신으로 HUG 거절),
   - ② **전세대출 만기연장:** 만기+1개월 보증사고 성립 전·후 **대출 만기일 전 은행에 임차권등기명령 접수증 제출해 연장 필수**(미신청 시 연체·신용불량),
   - ③ **임차권등기명령:** 2023.07.19 선기입 개정 적용, 단 **등기부 기재 완료 확인 전 절대 이사·전출 금지**,
   - ④ **HUG 이행청구 & 배당요구종기 엄수:** 사고 통지 1개월·이행청구 2개월 내, 경매 개시 시 **배당요구종기 내 배당요구 미제출은 HUG 보증 면책 사유**,
   - ⑤ **긴급 상담 창구:** HUG 보증 `1566-9009` / 전세피해지원센터 `1533-8119` / 경·공매지원 `1588-1663` / 서울시 전월세종합지원센터 `02-2133-1200` / 렌트홈 `1670-8004`.
6. **다가구 공실·후순위 최우선변제금 입력·안내 및 80% 룰 KPI 노출 (`index.html:219`, `app.js:373`):**
   - 다가구 선택 시 공실·후순위 호실 수 입력(호실당 5,500만 원 자동 가산) 및 `dagaguSeniorRatioPct` / `maxDagaguCap80` KPI 표시, 타 전세계약체결내역 확인서 미제출 시 최고요율·거절 리스크 경고 추가.
7. **계약 전·잔금 전 실무 오류 정정 및 필수 체크 항목 추가 (`index.html:410`, `app.js:205-246`):**
   - `index.html:410` 홈택스 설명에서 `"미납국세 열람"` 삭제 → `"오피스텔 기준시가·중기 소득세 감면·소득금액증명원"`으로 수정하고, Tab 5 체크리스트에 **① 임대차 개시일(잔금일) 전 전국 세무서·시·군·구청 방문 미납국세·지방세 단독 현장 열람**, **② 주택임대차계약 신고(30일 이내, 미신고 과태료 최대 30만 원)**, **③ 계약금 5%+임대차신고 후 시작일 14일 전 HUG 사전한도심사(개인·구분등기 한정)**, **④ 잔금 직전 '등기신청사건 처리현황' 확인 및 특약 5종(세금체납·근저당 말소·민간임대 보증 의무 + 채권적 효력 한계)**, **⑤ 청약홈(`applyhome.co.kr`)·부동산거래관리시스템(`rtms.molit.go.kr`) 공식 포털 링크** 추가.

### [P2 — 경계 입력 및 UI 정합성 정비]
8. **`engine.js:542, 546` `||` → `??` 교체 및 대출한도 초과 검증:** `0` 입력 falsy fallback 제거 및 `loanAmount > Math.floor(deposit * 0.8)` 시 경고·한도 보정.
9. **`app.js:184, 411, 416` 조건부 설명 분기 수정:** HUG 60% 저소득 할인(연소득 5,000만 이하 무주택)과 서울시 청년 40만 원 지원(만 19~39세) 플래그 분리, 미적용/초과/거절 시 정확한 미적용 사유 표시.

---

## 5. 최종 판정

**`VERDICT: REINVESTIGATE_REQUIRED`**

**판정 사유 요약:**
- P8 핵심 기본 케이스(Case 1-A, 2-A, 2-B, 3-A, 법인 체크된 4-A)의 기초 골격은 구현되어 있으나, 보증리스크·전세사기 감시 관점에서 배포를 차단해야 하는 **치명적 오판·허위 안내·규정 오기입**이 다수 확인되었다.
- 특히 ① **반전세 7억 상한 월세 환산 누락(`SAFE_PASS` 오판)**, ② **다가구 80%·선순위 60%·신탁·위반·근생 원천 거절 물건에 대한 "보증금 감액 시 HUG 가입 가능" 허위 역산 안내**, ③ **HUG 2025.03.31 개편 기타주택 보증료율 12개 구간 중 5개 구간 수치 오기입 및 아파트 요율 누락**, ④ **민간 청년안심주택(`youth_private`) 법인 미연동(불가한 특약보증료 산출) 및 개인 10% 할증 오적용**, ⑤ **경매·보증사고 대응(갱신거절 2~6개월·공시송달·대출 만기연장·임차권등기·배당요구종기) 전면 부재 및 홈택스 미납국세 온라인 열람 오안내**는 실제 청년 임차인의 계약금 몰수 및 전세보증금 손실로 직결될 수 있어 단순 문구 수정(`MINOR_FIX`) 수준을 넘는다.
- 위 P0·P1 항목을 전면 수정한 뒤 `node -e` 전수 경계값 테스트로 재검증할 것을 강력히 권고한다.
