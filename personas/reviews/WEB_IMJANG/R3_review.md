# [WEB_IMJANG 감사 리포트] R3 보증리스크 · 전세사기 감시관 (Deposit Safety & Risk Auditor)

- **검토 기준일:** 2026-12-20 *(2026-12-19 확정 기준 및 2027년 적용 기준 동시 검증)*
- **검토 대상 파일 (전수 정독 완료):**
  - `/home/ywlee/SWEETHOME/web/engine.js` (임장 엔진부 `IMJANG_RED_FLAGS`, `IMJANG_QUALITY_CHECKS`, `IMJANG_SAMPLE_PRESETS`, `evaluateImjangProperty`, `compareImjangProperties`, `buildBrowserImjangPrompt` 및 `analyzePropertySafety` 정독)
  - `/home/ywlee/SWEETHOME/web/index.html` (탭 2 권리분석 및 탭 7 `#tab-imjang` 전문 정독)
  - `/home/ywlee/SWEETHOME/web/app.js` (탭 2 `readPropertyInput`, 탭 7 `syncImjangFormFromSlot` · `readImjangFormIntoActiveSlot` · `renderImjangTab` · `btnImjangSendToHug` 전문 정독)
- **교차 대조 기준:** 2026~2027 HUG 반환보증·안심대출·임대보증금보증 규정(공시가 126% / KB 90% / 선순위 60% / 다가구 80% + 공실 최우선변제금 5,500만 원 / 2025.02.03 다가구 상가임대차 현황서 / 2025.03.31 보증료율표), 「민간임대주택법」 제45조·제49조, `personas/P10_여의도선릉_온라인사전임장_실전동선_단지검증형.md` §1·§4-3·§4-4 및 `web/test_engine.js`

---

## 1. 검토 페르소나 및 검증 범위

본 검토는 **WEB_IMJANG 검토 페르소나 R3 (보증리스크·전세사기감시관)**으로서, 고정 대상 프로필(1997년생 만 29세, 미혼 무주택 1인가구, 중소기업 신규 입사, 연봉 4,500만 원 / 비과세 식대 월 20만 제외 과세 보수월액 355만 원 · 연 과세총급여 4,260만 원, 여의도·선릉 양방향 출퇴근)이 **웹 시뮬레이터 탭 7(현장 임장 스코어카드 · 매물 A/B/C 비교)**과 **탭 2(정밀 권리분석)**를 오가며 매물을 검증할 때 단 1건의 **보증금 손실 오판(False Pass)**·**상태 오염(State Leakage)**·**경고 누락**도 발생하지 않는지 코드·수식·UI 레벨에서 전수 감사하였다.

**핵심 6대 감사 축:**
1. **`RF-01~05` 5대 레드플래그 및 `isTrust`/`isIllegal`/`isGeunSaeng` 연동 완결성:** 탭 7 입력 폼 → `evaluateImjangProperty` → `analyzePropertySafety` → 탭 2 전송(`btnImjangSendToHug`) 전 구간에서 신탁등기·위반건축물·근린생활시설(근생) 3대 원천 결격 플래그가 누락·하드코딩·오염 없이 일관 차단되는지 검증.
2. **`analyzePropertySafety` 연동 및 `CONTRACT_FORBIDDEN`·최하위 격리:** HUG `REJECT`(RF 미체크 포함) 또는 `RF-01~05` 1건 이상 체크 시 `isDisqualified = true` · `CONTRACT_FORBIDDEN` 강제 및 `compareImjangProperties` 최하위 격리, 그리고 물리 `DROP(64점 이하)`과의 정렬 정합성 검증.
3. **`youth_private`(청년안심주택 민간임대) · 등록임대 · 법인 임대인 연동:** `effectiveCorpLandlord`/`effectiveRegisteredLandlord` 자동 연동, 임대인 75%/임차인 25% 보증료 분담, 서울시 40만 원 보증료 환급 원천 제외, 법인 `loanSpecialFee = 0` 계산 및 **탭 7 UI 경고 노출 여부** 검증.
4. **다가구주택 60%/80%/90% 3중 룰 및 공실·후순위 5,500만 원 합산:** 검증 예시 C(`신림역 다가구`) 및 공실 2 vs 3호실 경계값 1원 단위 검산.
5. **대출 트랙 자동 배정(버팀목 / 서울시 이자지원 90% / 반전세)과 HUG 권리·보증료 정합성:** 자동 배정 대출액이 HUG 안심대출 80%·월세 차감 상한과 충돌하거나 HF 보증 상품(서울시 이자지원)에 HUG 대출특약보증료를 오부과하지 않는지 검증.
6. **매물 유형별 가격 입력 라벨·`/browser` 프롬프트·포털 링크·금지 패턴(리다이렉트 URL, 구 SH 사명) 정합성** 검증.

---

## 2. 실행한 검증 도구/명령어 및 결과 증적

### 2.1 기존 단위 테스트 실행 (`node web/test_engine.js`)
- **실행 명령:** `node /home/ywlee/SWEETHOME/web/test_engine.js`
- **결과:** `ALL 40 TESTS PASSED!` (기존 40개 테스트는 통과하나, `isTrust`/`isIllegal`/`isGeunSaeng` 전달 테스트·`RF-01/02`의 `safety.verdict` 일치 테스트·`youth_private` 경고 노출 테스트·`btnImjangSendToHug` 전송 정합성 테스트가 전부 빠져 있어 아래 적대적 결함을 탐지하지 못함).

### 2.2 적대적 `node -e` 전수 경계·결함 실증 스크립트
- **실행 명령:** `evaluateImjangProperty` 및 `compareImjangProperties`에 7대 적대적 시나리오 주입 (`isTrust`/`isIllegal`/`isGeunSaeng`, `RF-01~05`, `youth_private` 50:50 및 여의도 100%, 샘플 A/B/C & 다가구 공실 2 vs 3, 서울시 이자지원 90% & 월세 1,000/60, 물리 `DROP 64점` vs `PASS 80점`, 무RF HUG `REJECT`).
- **핵심 실행 출력 증적 (원문 발췌):**
```text
=== [TEST 1] isTrust / isIllegal / isGeunSaeng passed to evaluateImjangProperty ===
isTrust     { verdict: 'SAFE_PASS', blockers: 0, maxSafeDeposit: 225000000, safetyScore: 35, totalScore: 93, isDisqualified: false, finalGrade: 'S_RECOMMEND' }
isIllegal   { verdict: 'SAFE_PASS', blockers: 0, maxSafeDeposit: 225000000, safetyScore: 35, totalScore: 93, isDisqualified: false, finalGrade: 'S_RECOMMEND' }
isGeunSaeng { verdict: 'SAFE_PASS', blockers: 0, maxSafeDeposit: 225000000, safetyScore: 35, totalScore: 93, isDisqualified: false, finalGrade: 'S_RECOMMEND' }

=== [TEST 2] RF-01 / RF-02 checked on clean-number property ===
RF-01 { safetyVerdict: 'SAFE_PASS', maxSafeDeposit: 225000000, safetyScore: 35, totalScore: 93, isDisqualified: true, finalGrade: 'CONTRACT_FORBIDDEN' }
RF-02 { safetyVerdict: 'SAFE_PASS', maxSafeDeposit: 225000000, safetyScore: 35, totalScore: 93, isDisqualified: true, finalGrade: 'CONTRACT_FORBIDDEN' }

=== [TEST 3] youth_private (ybd=50% / ybd=100%) ===
youth_private(50%):  { verdict: 'CAUTION_PASS', effectiveCorp: true, effectiveReg: true, rawFee: 538000, tenantFee: 134500, landlordFee: 403500, seoulRefund: 0, loanSpecialFee: 0, warningsCount: 2, safetyScore: 24, totalScore: 82, finalGrade: 'A_GOOD' }
youth_private(100%): { verdict: 'CAUTION_PASS', scores: { safetyScore: 24, costScore: 25, physicalScore: 25, commuteScore: 11, totalImjangScore: 85 }, finalGrade: 'S_RECOMMEND', finalGradeLabel: 'S등급 · 강력 추천', warningsCount: 2 }

=== [TEST 4] Sample A, B, C & dagagu vacant 2 vs 3 ===
A 염창역 오피스텔 A: rank=1, verdict='SAFE_PASS', maxSafeDeposit=198000000, safetyScore=35, totalScore=91, finalGrade='S_RECOMMEND'
B 영등포구청 반전세 B: rank=2, verdict='CAUTION_PASS', estimatedLoan=96000000, safetyScore=24, totalScore=68, finalGrade='B_HOLD', warnings=['반전세 HUG 안심대출 한도 초과 주의: 임대기간 월세 총액(840만) 차감 기준 안심대출 상한 약 8,928만 원(입력 9,600만 원).']
C 신림역 다가구 C: rank=3, verdict='REJECT', hasStructBlocker=true, dagaguSeniorRatioPct=80.19, vacantReserve=165000000, totalSeniorAll=1235000000, maxDagaguCap80=1232000000, maxSafeDeposit=0, isDisqualified=true, finalGrade='CONTRACT_FORBIDDEN'
SampleC_vac2_noRF: verdict='CAUTION_PASS', dagaguSeniorRatioPct=76.62, totalSeniorAll=1180000000, isDisqualified=false, finalGrade='C_WEAK'

=== [TEST 5] Seoul Interest 90% & Wolse 1000/60 ===
Seoul90%:    { loanTrack: '서울시 청년 이자지원 (한도 우위)', estimatedLoan: 198000000, verdict: 'CAUTION_PASS', loanSpecialFee: 98200, safetyScore: 24, warnings: ['대출 예정액(19,800만)이 보증금의 80%(17,600만)를 초과합니다(...)'] }
Wolse1000/60:{ loanTrack: '청년전용 버팀목 (+중기우대)', estimatedLoan: 8000000, verdict: 'CAUTION_PASS', safetyScore: 24, warnings: ['반전세 HUG 안심대출 한도 초과 주의: ... 안심대출 상한 약 0만 원(입력 800만 원).'] }

=== [TEST 6] C_WEAK (physical DROP 64점) vs B_HOLD (physical PASS 80점) ranking inversion ===
1 D 물리64점 DROP매물 { physicalScore100: 64, physicalGrade: 'DROP', totalScore: 84, finalGrade: 'C_WEAK' }
2 P 물리80점 PASS매물 { physicalScore100: 80, physicalGrade: 'PASS', totalScore: 66, finalGrade: 'B_HOLD' }

=== [TEST 7] HUG REJECT without any RF ===
HUG_REJECT_NO_RF: { verdict: 'REJECT', isDisqualified: true, finalGrade: 'CONTRACT_FORBIDDEN', safetyScore: 0, blockers: ['공시가 126%(90%) 담보인정 한도 초과: 총합 20,000만 > 한도 18,900만 원 (1,100만 원 초과).'] }
```

### 2.3 독립 `python3` Decimal 1원 단위 수식 검산
- **실행 명령:** `python3 -c "from decimal import Decimal, ROUND_FLOOR; ..."` (샘플 A/B/C, `youth_private` 25:75, 서울시 이자지원 90% 특약보증료 검산).
- **실행 출력 증적:**
```text
Sample A: cap90=198,000,000, debtRatio=90.91%, raw=662,400, 60%disc=264,960, specFee=71,420
Sample B: housePrice=224,000,000, cap90=201,600,000, estLoan=96,000,000, ansimMaxLoan=89,280,000, excess=6,720,000
Sample C: hp=1,540,000,000, cap60=924,000,000, cap80=1,232,000,000, cap90=1,386,000,000
  vac=3: senior=1,235,000,000 (80.19%, diff=+3,000,000)
  vac=2: senior=1,180,000,000 (76.62%, diff=-52,000,000)
youth_private: raw=538,000, tenant25%=134,500, landlord75%=403,500
Seoul90% erroneous HUG loanSpecialFee=98,200 (should be 0 for HF-backed Seoul Interest)
```

### 2.4 정적 코드 연동 `grep` 전수 감사 (플래그·경고·금지 패턴)
- **실행 명령:**
  1. `grep -nE "isTrust|isIllegal|isGeunSaeng|chkTrust|chkIllegal|chkGeunSaeng|safety\.warnings|btnImjangSendToHug" web/engine.js web/index.html web/app.js`
  2. `grep -nE "vertexaisearch|grounding-api-redirect|서울주택도시공사" web/engine.js web/index.html web/app.js`
- **실행 출력 증적:**
  - `engine.js:4128-4130`: `isTrust: false`, `isIllegal: false`, `isGeunSaeng: false` 하드코딩 확인.
  - `index.html:265-267`: `chkTrust`/`chkIllegal`/`chkGeunSaeng`은 **탭 2에만 존재**하고 탭 7(`600~710행`)에는 **0건**.
  - `app.js:528`: `safety.warnings` 렌더링은 **탭 2 단 1곳에만 존재**하고 탭 7(`renderImjangTab`, `832~1025행`)에는 **0건**.
  - 금지 패턴(`vertexaisearch`, `grounding-api-redirect`, 구 SH 사명 `서울주택도시공사`): **`BANNED_PATTERNS_COUNT=0`** (이상 없음).

---

## 3. 원문 인용 대조 및 팩트/수치 검증 내역

### [인용 1] `web/engine.js` 4117~4136행 — `isTrust`/`isIllegal`/`isGeunSaeng` 하드코딩 `false` (치명적 연동 누락)
> **원문 인용 (`web/engine.js:4117-4136`):**
> ```javascript
>     const safety = analyzePropertySafety({
>       baseYear: prof.baseYear,
>       propertyType,
>       ...
>       isTrust: false,
>       isIllegal: false,
>       isGeunSaeng: false,
>       isRegisteredLandlord: Boolean(propInput.isRegisteredLandlord),
>       isCorpLandlord: Boolean(propInput.isCorpLandlord),
>       ...
>     });
> ```
- **팩트·로직 대조:**
  1. `evaluateImjangProperty()`가 `propInput.isTrust`, `propInput.isIllegal`, `propInput.isGeunSaeng`를 아예 읽지 않고 모두 `false`로 하드코딩했다. `TEST 1` 실측에서 신탁등기(`isTrust: true`)·위반건축물(`isIllegal: true`)·근린생활시설(`isGeunSaeng: true`)을 직접 전달해도 `safety.verdict = 'SAFE_PASS'`, `maxSafeDeposit = 2억 2,500만 원`, `safetyScore = 35/35`, `totalImjangScore = 93점`, **`finalGrade = 'S_RECOMMEND'`**로 오판한다.
  2. 탭 7에서 사용자가 `RF-01`(근생·위반건축물) 또는 `RF-02`(신탁·압류·임차권등기)를 체크해도 `analyzePropertySafety`는 여전히 `SAFE_PASS`를 반환한다(`TEST 2`). 그 결과 `app.js:881` KPI 카드에는 **`통과 · 22,500만 원`**, `app.js:902`에는 **`권리안전 35/35`**, `app.js:999-1000` 비교표에는 **`계약 금지 · 93점 / 100` 옆에 `HUG 통과` 배지**가 동시에 노출되는 심각한 자기모순이 발생한다.

### [인용 2] `web/index.html` 667~673행 & `web/app.js` 1294~1312행 — 탭 7 입력 누락 및 `btnImjangSendToHug` 탭 2 전송 단절·상태 오염
> **원문 인용 (`web/index.html:667-673`):**
> ```html
>           <div class="checkbox-grid">
>             <label class="checkbox-item"><input type="checkbox" id="imjChkRegLandlord" /> 등록임대사업자 매물</label>
>             <label class="checkbox-item"><input type="checkbox" id="imjChkCorpLandlord" /> 법인 임대인</label>
>           </div>
>           <div class="btn-row" style="margin-top:12px;">
>             <button type="button" class="btn btn-primary" id="btnImjangSendToHug">이 매물 탭 2(정밀 권리분석)로 불러오기</button>
>           </div>
> ```
> **원문 인용 (`web/app.js:1294-1312`):**
> ```javascript
>     $('btnImjangSendToHug').addEventListener('click', () => {
>       ...
>       $('propDeposit').value = String(Math.round(cur.deposit / 10000));
>       $('propLoanAmount').value = String(Math.round(evalRes.estimatedLoan / 10000));
>       $('propMonthlyRent').value = String(Math.round(cur.monthlyRent / 10000));
>       $('chkRegLandlord').checked = Boolean(cur.isRegisteredLandlord);
>       $('chkCorpLandlord').checked = Boolean(cur.isCorpLandlord);
>       renderAll();
>       const hugTabBtn = $('tab-btn-hug');
>       if (hugTabBtn) hugTabBtn.click();
>     });
> ```
- **팩트·로직 대조:**
  1. **전세사기 원천 결격 3종 미전송 (False Safe in Tab 2):** 탭 7에는 `신탁등기`/`위반건축물`/`근린생활시설` 체크박스 자체가 없으며, `btnImjangSendToHug` 핸들러도 `$('chkTrust')`, `$('chkIllegal')`, `$('chkGeunSaeng')`를 전혀 설정하지 않는다. 따라서 탭 7에서 신탁·위반·근생 매물(`RF-01`/`RF-02` 체크)을 탭 2로 불러오면, 공시가·보증금 숫자만 통과할 경우 탭 2가 **`✅ HUG 반환보증 · 권리분석 통과 (SAFE_PASS)`**로 뒤집혀 출력된다.
  2. **이전 입력 잔존에 의한 상태 오염 (Stale State Pollution):** 반대로 사용자가 탭 2에서 먼저 신탁/위반/근생 체크박스를 켜둔 상태에서 탭 7의 안전 매물(예: 예시 A 염창역 오피스텔)을 `btnImjangSendToHug`로 전송하면, `$('chkTrust')`/`$('chkIllegal')`/`$('chkGeunSaeng')`가 `false`로 초기화되지 않아 정상 매물이 거짓 `REJECT` 판정을 받는다.
  3. **보증기간(`propDays`) 미동기화:** 탭 7은 `days: 730` 고정(`engine.js:4126`)이지만 `btnImjangSendToHug`는 `$('propDays')`를 갱신하지 않아 탭 2에서 윤년 `731` 등을 설정해 둔 경우 탭 7↔탭 2 보증료 수치가 어긋난다.

### [인용 3] `web/app.js` 858~876행 & `web/engine.js` 4185~4195행 — 탭 7 `safety.warnings` 전면 미노출 및 `youth_private` 무경고 S/A등급 노출
> **원문 인용 (`web/app.js:858-876`):**
> ```javascript
>     const reasonParts = [];
>     if (activeEval.safety.verdict === 'REJECT') {
>       reasonParts.push(`HUG 보증 거절(${activeEval.safety.blockers.join(' / ')})`);
>     }
>     if (activeEval.redFlagCount > 0) {
>       reasonParts.push(`즉시 탈락 레드플래그 ${activeEval.redFlagCount}건(${activeEval.redFlags.join(', ')})`);
>     }
>     if (activeEval.wastedRentCreditAnnual > 0 && activeEval.monthlyRent > 0) {
>       reasonParts.push(...);
>     }
>     $('imjangVerdictBanner').innerHTML = `
>       <div class="alert ${vClass}">...`;
> ```
- **팩트·로직 대조:**
  1. `analyzePropertySafety` 자체는 `youth_private`(청년안심주택 민간임대)에 대해 `effectiveCorpLandlord = true`, `effectiveRegisteredLandlord = true`, 임차인 25%(`134,500원`) / 임대인 75%(`403,500원`), 서울시 40만 환급 `0원`, `loanSpecialFee = 0원`, 그리고 2건의 핵심 법정 경고(법인 안심대출 불가·등록임대 의무보증 확인·민특법 제45조 해지권·제49조 일부보증 동의서 서명 금지)를 정확히 생성한다(`TEST 3` 및 Python Decimal 일치).
  2. **그러나 탭 7 UI(`renderImjangTab`)는 `activeEval.safety.warnings`를 단 한 줄도 출력하지 않는다.** 도림브라보(41세대 보증 미갱신)·사당역 코브(85세대 경매)와 같은 민간 청년안심주택 유형을 입력해도 초록색 `alert-pass` 배너로 **`A등급 · 유력 후보(82점)`** 또는 여의도 100% 비중 시 **`🏆 S등급 · 강력 추천(85점)`**이 뜨며 의무보증·일부보증 금지·40만 환급 제외 경고가 완전히 은폐된다.
  3. 기본 검증 예시 B(`영등포구청역 6번 출구 신축 반전세 B`) 역시 `TEST 4`에서 확인되듯 `estimatedLoan 9,600만 > ansimMaxLoan 8,928만` 경고로 `CAUTION_PASS`(`권리안전 24/35`, -11점)가 발동되는데, 탭 7 화면에는 이유 설명 없이 `조건부`만 표시된다.

### [인용 4] `web/engine.js` 4073~4095행 — 대출 자동 배정과 `analyzePropertySafety` 간 상호모순 (서울시 이자지원 HF vs HUG 특약보증료 & 반전세 상한)
> **원문 인용 (`web/engine.js:4073-4086`):**
> ```javascript
>     } else if (canBeotimmok && canSeoul) {
>       const bLoan = eligibility.beotimmokLimit;
>       const sLoan = eligibility.seoulInterestLimit;
>       const bSelfNeed = Math.max(0, deposit - bLoan);
>       if (bSelfNeed > usableSeed && sLoan > bLoan) {
>         estimatedLoan = sLoan;
>         loanRatePct = eligibility.seoulInterestRate;
>         loanTrackName = '서울시 청년 이자지원 (한도 우위)';
>       } else { ... }
> ```
- **팩트·수치 대조:**
  1. **서울시 이자지원(HF 보증) 오과금 및 허위 감점 (`TEST 5`):** 보증금 2.2억·종잣돈 3,000만 입력 시 엔진이 `서울시 청년 이자지원(90% = 1.98억)`을 자동 선택한다. 이 `1.98억`을 그대로 `analyzePropertySafety`의 `loanAmount`에 넘기면서 ① `80% 초과` 경고가 자동 발동해 정상 매물이 `CAUTION_PASS`(-11점)로 깎이고, ② 하나은행·**HF 보증** 상품인데도 **HUG 안심대출 특약보증료 `98,200원`**(`1.98억 × 80% × 0.031% × 2년`)이 임차인 실부담에 가산된다(P10 표 1-1 예시 B-1 기준 서울시 이자지원은 HUG 특약이 아닌 HF 대출보증료 연 0.04~0.10% 체계).
  2. **반전세·월세 자동 대출 상한 충돌 (`TEST 4`, `TEST 5`):** 예시 B(1.2억/35만)에서 버팀목 한도를 80%(`9,600만`)로 그대로 배정해 24개월 월세 차감 한도(`(1.2억 − 840만) × 0.8 = 8,928만`)를 672만 원 초과시킨다. 월세 `1,000만/60만` 매물(`Wolse1000/60`)에도 버팀목 `800만 원`을 배정해 `안심대출 상한 약 0만 원(입력 800만 원)` 자가 충돌 경고를 일으킨다.

### [인용 5] `web/engine.js` 4259~4273행 — `compareImjangProperties` 물리 `DROP(64점 이하)` vs `PASS(80점+)` 순위 역전
> **원문 인용 (`web/engine.js:4259-4265`):**
> ```javascript
>     evaluated.sort((a, b) => {
>       if (a.evalRes.isDisqualified !== b.evalRes.isDisqualified) {
>         return a.evalRes.isDisqualified ? 1 : -1;
>       }
>       if (b.evalRes.totalImjangScore !== a.evalRes.totalImjangScore) {
>         return b.evalRes.totalImjangScore - a.evalRes.totalImjangScore;
>       }
> ```
- **팩트·수치 대조:**
  - `HUG REJECT` 및 `RF ≥ 1건`에 대한 최하위 격리는 정상 작동한다(`TEST 4`, `TEST 7`).
  - 그러나 P10 §4-4가 **"64점 이하(16개 이하 충족) = DROP/FAIL(즉시 탈락)"**으로 규정하고 `engine.js:4153, 4194-4198`도 이를 `physicalGrade = 'DROP'` · `finalGrade = 'C_WEAK'(재검토·비추천)`으로 강등했음에도, `compareImjangProperties`는 `DROP` 여부를 정렬 키에 반영하지 않았다. `TEST 6`에서 **현장품질 64점 `DROP` (`C_WEAK`, 84점)** 매물이 **현장품질 80점 `PASS` (`B_HOLD`, 66점)** 매물보다 **1위(#1)**로 랭크되는 역전이 실증되었다.

### [인용 6] `web/engine.js` 3981~3999행 & `web/index.html` 635, 645행 — 다가구 공실 5,500만 원 검증(통과) 및 가격·상가 라벨 미비
> **원문 인용 (`web/engine.js:3986-3991`, `web/index.html:635, 645`):**
> ```javascript
>       propertyType: 'dagagu',
>       officialPrice: 1100000000, seniorMortgage: 350000000,
>       otherSeniorDeposits: 720000000, vacantOrJuniorUnits: 3, deposit: 120000000,
> ```
> ```html
> <label for="imjOfficialPrice">공시가 / KB시세 (만 원)</label>
> <label for="imjOtherSenior">다가구 타세입자 합계 (만 원)</label>
> ```
- **팩트·수치 대조:**
  - **정상 확인:** 다가구 공실 3호실 × 5,500만 원(`1.65억`) 자동 합산으로 선순위 총액 `12.35억(80.19%) > 80% 상한 12.32억`(+300만 초과)이 정확히 포착되어 `REJECT` · `hasStructuralBlocker = true` · `maxSafeDeposit = 0` · `CONTRACT_FORBIDDEN` · `#3` 격리가 1원 단위까지 일치한다(`Python3 Decimal` 검산 일치).
  - **보완 필요:** ① 탭 7의 `imjOfficialPrice` 라벨이 탭 2(`app.js:552-560`)와 달리 동적 갱신되지 않아 `officetel_base`(기준시가×126%) 선택 시 사용자가 KB시세를 입력해 HUG 담보한도를 1.4배 부풀릴 위험이 있다. ② `imjOtherSenior` 라벨에 HUG 2025.02.03 심사 강화 기준인 **1층 근생 상가 보증금(홈택스 상가임대차 현황서) 합산** 안내가 누락되었다.

### [인용 7] `web/engine.js` 4289행 & `web/app.js` 1010~1019행 — `/browser` 프롬프트 오피스텔 기준시가 오안내 및 핵심 전세사기 포털 링크 누락
> **원문 인용 (`web/engine.js:4289`):**
> ```javascript
> ③ 부동산공시가격 알리미(https://www.realtyprice.kr) 기준 공시가격 126% 통과 여부를 점검해줘.
> ```
- **팩트 대조:**
  - `부동산공시가격 알리미(realtyprice.kr)`는 아파트·다세대·연립·단독(다가구) 공시가격만 제공하며 **오피스텔 기준시가(국세청 홈택스 `hometax.go.kr`)·KB시세 하위평균가**를 제공하지 않는다. 기본 예시 A(`officetel_kb`)와 예시 B(`officetel_base`) 모두 오피스텔임에도 잘못된 조회 포털과 126% 룰을 프롬프트로 생성한다.
  - 탭 7 포털 카드(`app.js:1010-1019`) 8종에 전세사기 방어 핵심 포털인 **HUG 안심전세포털(`https://www.khug.or.kr/jeonse/`, 악성임대인 조회)**과 **국토부 렌트홈(`https://www.renthome.go.kr`, 등록임대·의무보증 조회)**이 빠져 있다.

---

## 4. 발견된 문제점 / 보완·재조사 권고사항

### [P0 — 배포 차단급 치명 결함 (즉시 수정 및 재검증 필수)]
1. **`isTrust`/`isIllegal`/`isGeunSaeng` 전 구간 연동 + `RF-01`/`RF-02` 정합화 + `btnImjangSendToHug` 완전 동기화:**
   - **`web/index.html` 탭 7:** `imjChkTrust`(신탁등기), `imjChkIllegal`(위반건축물), `imjChkGeunSaeng`(근린생활시설) 3개 체크박스를 `imjChkRegLandlord`·`imjChkCorpLandlord` 옆에 추가하고 슬롯 저장 스키마(`syncImjangFormFromSlot` · `readImjangFormIntoActiveSlot` · `btnImjangResetSlot` · `IMJANG_SAMPLE_PRESETS`)에 반영한다.
   - **`web/engine.js:4128-4130`:** 하드코딩 `false`를 제거하고 `isTrust: Boolean(propInput.isTrust)`, `isIllegal: Boolean(propInput.isIllegal)`, `isGeunSaeng: Boolean(propInput.isGeunSaeng)`를 `analyzePropertySafety`에 직접 전달한다.
   - **`RF-01`/`RF-02` ↔ 권리안전 점수·배지 모순 해소:** `RF-01`(근생·위반·호수·전입불가) 또는 `RF-02`(압류·가압류·임차권등기·신탁·대지권 불일치·타세대 전입·악성임대인)가 체크된 경우 `safetyScore`를 `0`으로 강제하고(권리 결격 매물에 `권리안전 35/35`·`HUG 통과` 표기 금지), 탭 7 UI에서 `isTrust`/`isIllegal`/`isGeunSaeng` 체크 시 `RF-01`/`RF-02` 연동 안내 또는 자동 경고 배지를 표시한다.
   - **`web/app.js:1294-1312` (`btnImjangSendToHug`):** `$('chkTrust').checked = Boolean(cur.isTrust)`, `$('chkIllegal').checked = Boolean(cur.isIllegal)`, `$('chkGeunSaeng').checked = Boolean(cur.isGeunSaeng)` 및 `$('propDays').value = '730'`을 **반드시 매번 명시적으로 덮어쓰기(초기화 포함)**하여 False Safe와 Stale State Leakage를 동시에 원천 차단한다. (또한 `RF-01`·`RF-02`가 체크되었으나 개별 체크박스 미체크 상태로 탭 2 전송 시 탭 2 상단 경고 또는 확인 안내를 연계한다.)
2. **탭 7 `safety.warnings` 전면 렌더링 및 `CAUTION_PASS` 등급 상한 제어 (`web/app.js:858-876`, `web/engine.js:4191`):**
   - `renderImjangTab` 배너(또는 직하단 전용 경고 박스)에 `activeEval.safety.warnings` 목록을 전부 출력해 **`youth_private`(민간 청년안심주택 75:25 의무보증·민특법 제45조 해지권·제49조 일부보증 동의서 금지·40만 환급 제외), 법인 임대인(안심대출 불가·HF 경로), 등록임대사업자, 다가구 3종 장부, 반전세 안심대출 한도** 경고가 절대 누락되지 않도록 한다.
   - `safety.verdict === 'CAUTION_PASS'` 매물(특히 `youth_private`·등록임대·다가구)은 보증서·장부 실물 검증 전까지 **`S_RECOMMEND`(초록 `🏆 강력 추천`) 부여를 제한(최대 `A_GOOD` 또는 조건부 경고 배지 병기)**한다.

### [P1 — 핵심 수식·정렬·현장 오안내 보완 (필수)]
3. **대출 자동 배정 ↔ HUG 안심대출/HF 보증료 정합화 (`web/engine.js:4065-4136`):**
   - `loanTrackName`이 **서울시 청년 이자지원(HF 보증)**일 때는 HUG 안심대출 결합이 아니므로 `analyzePropertySafety`에 HUG 특약보증료(`loanSpecialFee`)를 부과하지 않도록 분리(`isHugAnsimLoan` 플래그 등)하고 `80% 초과` 허위 `CAUTION_PASS` 감점을 제거한다. (대신 HF 대출보증료 연 0.04~0.10% 별도 안내를 유지한다.)
   - 반전세(`monthlyRent > 0`)에서 청년버팀목 자동 배정 시 보증금이 소액(예: 1,000만/60만)이거나 HUG 안심대출 상한(`(deposit - monthlyRent × 24) × 0.8`)을 초과하는 경우 과다 대출 배정 및 자기모순 `CAUTION_PASS`를 방지(HF 경로 안내 또는 상한 클램핑)한다.
4. **`compareImjangProperties`에서 `physicalGrade === 'DROP'`(`64점 이하`) 격리 (`web/engine.js:4259-4273`):**
   - 정렬 우선순위를 `1) isDisqualified(계약 금지) 최하위 → 2) physicalGrade === 'DROP'(C_WEAK) 하위 격리 → 3) totalImjangScore 내림차순 → 4) netMonthlyHousingCost 오름차순`으로 보강해 `64점 DROP` 매물이 `80점 PASS` 매물보다 상위 랭크되는 역전을 제거한다.
5. **탭 7 유형별 가격 라벨 동적 갱신 · 다가구 상가보증금 안내 · `/browser` 프롬프트 분기 · 포털 2종 추가:**
   - `imjPropType` 변경 시 탭 2와 동일하게 `imjOfficialPrice` 라벨을 동적 갱신(`KB시세 하위평균가 90%` vs `국세청 기준시가 126%` vs `공시가격 126%`)하고, `imjOtherSenior` 라벨에 `(1층 상가 보증금 포함)`을 병기한다.
   - `buildBrowserImjangPrompt`의 ③ 항목을 `officetel_kb`(KB시세 하위평균가 90%) / `officetel_base`(국세청 홈택스 기준시가 126%) / `villa·dagagu`(부동산공시가격 알리미 126%)로 유형별 분기한다.
   - 탭 7 포털 카드(`app.js:1010-1019`)에 **HUG 안심전세포털(`https://www.khug.or.kr/jeonse/`)** 및 **국토부 렌트홈(`https://www.renthome.go.kr`)**을 추가한다.
6. **`web/test_engine.js` 회귀 테스트 추가 (41~45번):**
   - `isTrust`/`isIllegal`/`isGeunSaeng` 전달 시 `REJECT` + `CONTRACT_FORBIDDEN` + `safetyScore = 0` 검증, `RF-01`/`RF-02` 시 `safetyScore = 0` 검증, `youth_private` S등급 차단 및 `warnings.length >= 2` 검증, `서울시 이자지원 90%` 시 `loanSpecialFee = 0` 검증, `physicalGrade === 'DROP'` 하위 정렬 검증을 단위 테스트에 영구 편입한다.

---

## 5. 최종 판정

**`VERDICT: REINVESTIGATE_REQUIRED`**

**판정 사유 요약:**
- `RF-01~05` 기본 스키마, HUG `REJECT`/RF 1건 시 `CONTRACT_FORBIDDEN`·최하위 격리, 다가구 공실 호실당 5,500만 원 자동 합산(예시 C `80.19%` 차단) 및 `analyzePropertySafety` 내부 `youth_private` 25:75 계산 자체는 정합하게 구현되어 있다.
- 그러나 전세사기 방어선의 핵심인 **① `evaluateImjangProperty`의 `isTrust`/`isIllegal`/`isGeunSaeng: false` 하드코딩 및 탭 7 UI 누락(`isTrust=true` 물건이 `SAFE_PASS · 93점 · S등급` 통과)**, **② `btnImjangSendToHug`의 신탁·위반·근생 3종 미전송·미초기화(`RF-01/02` 위험 매물이 탭 2에서 녹색 `SAFE_PASS`로 전환 + 기존 탭 2 체크 잔존에 의한 정상 매물 오차단)**, **③ 탭 7 `safety.warnings` 전면 미노출(민간 청년안심주택 `youth_private`가 도림브라보·사당역 코브형 의무보증/일부보증 금지 경고 0건으로 `S등급 · 강력 추천` 노출)**, **④ 서울시 이자지원(HF)에 HUG 특약보증료 `98,200원` 오부과·허위 `CAUTION_PASS` 감점 및 물리 `DROP(64점)` vs `PASS(80점)` 순위 역전**은 실제 임차인의 전세사기 피해·잘못된 의사결정으로 직결되는 **P0~P1급 기능 결함**이므로 단순 문구 보완(`MINOR_FIX`)이 아닌 코드 수정 및 전수 재검증(`REINVESTIGATE_REQUIRED`)을 판정한다.
