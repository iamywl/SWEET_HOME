# WEB_IMJANG 검토 보고서 — R5 (여의도·선릉 통근·단지·시세검증관)

> **검토 대상:** `/home/ywlee/SWEETHOME/web/engine.js` (`NEIGHBORHOODS`, `POLICY_UNIVERSE_LEDGER` `#87~#103`, `IMJANG_NEIGHBORHOOD_META`, `IMJANG_SAMPLE_PRESETS`, `evaluateImjangProperty`, `compareImjangProperties`, `buildBrowserImjangPrompt`) · `/home/ywlee/SWEETHOME/web/index.html` (탭 7 `#tab-imjang`) · 연동 UI `/home/ywlee/SWEETHOME/web/app.js`  
> **교차 대조 원전:** `/home/ywlee/SWEETHOME/personas/P10_여의도선릉_온라인사전임장_실전동선_단지검증형.md` · `/home/ywlee/SWEETHOME/personas/P6_여의도_선릉_양방향출퇴근_골든입지형.md` · `/home/ywlee/SWEETHOME/research/09_자치구_서울신규지원.md` · 실존 지하철역 출구·자치구 공고·2026 시세 웹 검증  
> **기준일:** 2026-12-20

---

## 1. 검토 페르소나 및 검증 범위

- **검토 페르소나:** **R5 (여의도·선릉 통근·단지·시세검증관)**
- **고정 기준 프로필 (2026-12-19 기준):** 1997년생(만 29세), 미혼 무주택 1인가구, 중소기업 신규 입사, 연봉 4,500만 원(세전 월 375만 / 비과세 식대 20만 제외 시 과세 보수월액 355만, 연 과세총급여 4,260만), 여의도(5·9호선)·선릉(2·수인분당선, 선정릉 9급행) 양방향 출퇴근.
- **중점 검증 항목 4대 축:**
  1. **7대 권역 출구 번호 정합성:** `IMJANG_NEIGHBORHOOD_META`의 `염창 1·2번`, `당산 3~5·11·12번`, `영등포구청 4·6번`, `노량진 1·3·6번`, `왕십리 1·6·9·11번`, `신림 2·3·4번`, `선정릉 1·2번 / 선릉 10번`을 실제 서울 지하철역 지리 및 P10 추천·회피 블록과 대조.
  2. **자치구 혜택(`#87~#103`) 매핑 정확성:** `POLICY_UNIVERSE_LEDGER` L4 17건(`#87~#103`)과 7대 권역 `bonus` 문구·적격 조건(연령·환산보증금·중복 불가) 대조.
  3. **샘플 3종(`IMJANG_SAMPLE_PRESETS`) 시세·조건 현실성 및 엔진 판정 정합성:** A(염창 오피스텔 전세 1.8억), B(영등포구청 신축 반전세 1.2억/35만), C(신림 다가구 위험매물)의 2026 시세 현실성과 앱 기본 프리셋(`seedMoney: 3,000만`) 및 전세독립 프리셋(`seedMoney: 5,000만`) 적용 시 실제 산출 결과 검증.
  4. **탭 4 통근 비중(`ybdWeightPct`)·우선순위(`commutePriority`) 연동 및 순위 변동:** `node` 직접 실행으로 33개 조합(`ybdWeightPct` 0~100% × 3개 우선순위)과 7대 권역 `commuteScore`(0~15점) 민감도·이중반영 여부를 전수 검증.

---

## 2. 실행한 검증 도구/명령어 및 결과 증적

### 2-1. 기존 단위 테스트 및 프리셋별 샘플 A/B/C 실행 (`node`)
```bash
node /home/ywlee/SWEETHOME/web/test_engine.js | tail -n 15
```
- **결과:** `ALL 40 TESTS PASSED!` (단, `test_engine.js` Test 36~37은 `seedMoney: 45,000,000`으로 호출하여 앱 기본값 `seedMoney: 30,000,000`에서의 자가모순 감점 버그를 탐지하지 못함).

### 2-2. 앱 기본 프리셋(`PRESETS.default`, 종잣돈 3,000만) vs `jeonse_independent`(5,000만) 정밀 실행 (`node`)
```bash
node -e '
const E = require("/home/ywlee/SWEETHOME/web/engine.js");
const defProf = { baseYear:2026, age:29, annualSalary:45000000, mealNonTaxMonthly:200000,
  subscriptionAnnual:3000000, joinTiming:"2026_hired_full", companyType:"sme_eligible",
  seedMoney:30000000, emergencyReserve:2000000, netAsset:30000000, cofix:3.02,
  isHouseholder:true, ybdWeightPct:50, commutePriority:"balanced" };
E.compareImjangProperties(E.IMJANG_SAMPLE_PRESETS, defProf).forEach(r => {
  console.log(`#${r.rank} [${r.slotId}] tot=${r.totalImjangScore}(${r.finalGrade}) safety=${r.scores.safetyScore}(${r.safety.verdict}) cost=${r.scores.costScore} phys=${r.scores.physicalScore} comm=${r.scores.commuteScore} | loan=${r.loanTrackName} ${r.estimatedLoan/1e4}만 @${r.loanRatePct}% | feeSpec=${r.safety.loanSpecialFee} | warn=${JSON.stringify(r.safety.warnings)}`);
});
'
```
- **실측 증적 (앱 기본 프리셋 `seedMoney: 3,000만` / `usableSeed: 2,800만`):**
  - `#1 [A] 염창역 1·2번 출구 오피스텔 A`: **`tot=79 (A_GOOD)`**, `safety=24 (CAUTION_PASS)`, `cost=24`, `phys=23(92/PASS)`, `comm=8(wMin=20분)` | `loan=서울시 청년 이자지원 (한도 우위) 16,200만 @2.47%` | **`loanSpecialFee=80,350원`** | `warn=["대출 예정액(16,200만)이 보증금의 80%(14,400만)를 초과합니다..."]`
  - `#2 [B] 영등포구청역 6번 출구 신축 반전세 B`: **`tot=68 (B_HOLD)`**, `safety=24 (CAUTION_PASS)`, `cost=17`, `phys=19(76/HOLD)`, `comm=8(wMin=20분)` | `loan=청년전용 버팀목 (+중기우대) 9,600만 @2.6%` | `warn=["반전세 HUG 안심대출 한도 초과 주의: 임대기간 월세 총액(840만) 차감 기준 안심대출 상한 약 8,928만 원(입력 9,600만 원)."]`
  - `#3 [C] 신림역 다가구 위험매물 비교용 C`: **`tot=47 (CONTRACT_FORBIDDEN)`**, `safety=0 (REJECT)`, `cost=25`, `phys=13(52/DROP)`, `comm=9(wMin=22분)` | `blockers=["다가구 선순위 합계 80% 룰 초과: 123,500만 > 한도 123,200만 원 (80.2%)."]`
- **비교 실측 (`seedMoney: 5,000만` / `usableSeed: 4,700만`):**
  - `#1 [A]`: **`tot=91 (S_RECOMMEND)`**, `safety=35 (SAFE_PASS)`, `cost=25`, `loan=청년전용 버팀목 14,400만 @2.6%`, `warn=[]` (종잣돈 3,000만→5,000만으로 바뀌자 A의 권리안전 점수가 24→35점으로 +11점 급변).
  - `#2 [B]`: 여전히 **`tot=68 (B_HOLD)`**, `safety=24 (CAUTION_PASS)` (반전세 안심대출 상한 8,928만 vs 엔진 배정 9,600만 경고 고정).

### 2-3. 탭 4 통근 비중(`ybdWeightPct` 0~100%) × 우선순위(`commutePriority` 3종) 전수 스윕 (`node`)
```bash
node -e '
const E = require("/home/ywlee/SWEETHOME/web/engine.js");
const base = { baseYear:2026, age:29, annualSalary:45000000, mealNonTaxMonthly:200000, seedMoney:30000000, emergencyReserve:2000000, netAsset:30000000, cofix:3.02 };
for (const prio of ["balanced","no_congestion","low_cost"]) {
  for (const w of [0,20,50,80,100]) {
    const r = E.compareImjangProperties(E.IMJANG_SAMPLE_PRESETS, { ...base, ybdWeightPct:w, commutePriority:prio });
    console.log(`${prio} ybd=${w}% -> ` + r.map(x=>`#${x.rank} ${x.slotId}(tot=${x.totalImjangScore},comm=${x.scores.commuteScore},w=${x.commuteWeightedMin})`).join(" | "));
  }
}
'
```
- **실측 증적:**
  - **기본 샘플 A/B/C 33개 조합(`ybdWeightPct` 0~100% 10% 간격 × 3개 우선순위):** **순위 역전 `0 / 33회`** (`A > B > C` 고정). A↔B 총점 격차는 최소 `7점`(`no_congestion`, `ybd=30%`: A=75 vs B=68) ~ 최대 `13점`(`low_cost`, `ybd=0%`: A=79 vs B=66).
  - **동일 스펙 3권역 비교(A=염창, B=영등포구청, C=왕십리, `seedMoney: 5,000만`):**
    - `balanced` `ybd=0%`: `#1 왕십리(90, comm=10, w12) > #2 염창(86, comm=6, w31) > #3 영등포구청(86, comm=6, w33)`
    - `balanced` `ybd=100%`: `#1 영등포구청(91, comm=11, w7) > #2 염창(90, comm=10, w9) > #3 왕십리(87, comm=7, w26)` → **순위 역전 정상 발생**.
    - `no_congestion` `ybd=50%`: `#1 영등포구청(89, comm=9) ≥ #2 왕십리(89, comm=9) > #3 염창(85, comm=5)` → **9호선 극혼잡 페널티 정상 반영**.
  - **비용 이중 반영(`n.costScore` Double Counting) 실측:** 강남 `삼성동 마에스트로` 공공임대(보증금 8,868만/월세 30.9만/관리비 10만, `ybd=20%`, 가중 통근 **8.6분**) 평가 시, 실제 월 주거비 기반 `costScore=21/25`를 이미 산출했음에도 `commutePriority`를 `balanced`→`low_cost`로 바꾸면 권역 일반 시세(`n.costScore=5.0`)가 통근 점수에 재적용되어 **`commuteScore`가 9점→7점으로 하락**(`total` 76→74). `ybd=50%`, `low_cost`에서는 가중 통근 **12.5분**인 선정릉(`commuteScore=6`)이 가중 통근 **22분**인 신림(`commuteScore=10`)보다 통근 점수가 4점 낮게 산출됨.

### 2-4. L4 자치구 원장(`#87~#103`) 대조 및 실존 출구·시세 웹 검증
- `node`로 `POLICY_UNIVERSE_LEDGER` `#87~#103` 17건과 `IMJANG_NEIGHBORHOOD_META` 7건의 ID·금액·요건을 전수 추출 대조.
- 웹 검색을 통해 노량진역(1·3·4·6번), 신림역(1~8번·순대타운·도림천), 왕십리역(1·6·9·11번·청아진·라봄성동), 염창역(1~4번 행정구역 경계), 당산역(3~5·11·12번), 영등포구청역(4·6번·포레나당산), 선정릉역(1·2번·모아엘가 퍼스트홈)·선릉역(8·10번·삼성동 마에스트로), 강남구 대출이자 버팀목 중복 제외, 영등포구 중개보수 20% 감면(환산 9,500만 미만)을 실측 교차확인.

---

## 3. 원문 인용 대조 및 팩트/수치 검증 내역

### 인용 1 — `sillim` 출구 번호 오류 및 P10 정면 모순 (`web/engine.js:3902-3906`)
> **원문 (`web/engine.js:3904`):**  
> `exits: '신림역 2·3·4번(도림천 평지) · 봉천역 (샛강 9급행 미정차 주의)',`

- **대조 결과 (❌ 팩트 오류 · P10 모순):**
  - 실제 지리 및 `personas/P10_여의도선릉_온라인사전임장_실전동선_단지검증형.md` (`§1-1`, `§2-2 ⑥`, `§3-3`)에서 **신림역 3·4번 출구**는 백순대 골목인 **신림동 순대타운(신림로59길 14, 3번 출구 도보 2~5분)·패션문화의거리·호프/주점 번화가**로, P10은 **`신림역 3~6번 출구 순대타운·유흥가 골목`**을 명시적 **회피 블록**으로 지정하고 **`신림역 1·2·7·8번 출구 안쪽 평지(2층 이상·차수판 완비)`**를 추천 블록으로 제시함.
  - `engine.js`가 회피 대상인 `3·4번 출구`를 `"도림천 평지"` 추천 출구로 기재하여 탭 7 판정 배너(`app.js:874`), 카카오맵 안내(`app.js:972`), `/browser` 가상 임장 프롬프트(`engine.js:4152`)에 그대로 전파됨.

### 인용 2 — `noryangjin` 출구 번호 누락·불일치 (`web/engine.js:3887-3891`)
> **원문 (`web/engine.js:3889`):**  
> `exits: '노량진역 1·3·6번 출구 (1·9급행 · 지상철길/본동 언덕 구분)',`

- **대조 결과 (❌ 핵심 추천 출구 4번 누락 · P10 불일치):**
  - 실존 확인 결과 노량진역 **1번 출구**는 1호선 지상 역사(동인천 급행)·동작경찰서·본동(고구동산 언덕) 방면으로 1호선 지상철길 및 본동 급경사에 가장 가깝고, **3번 출구**는 이데아빌딩·노량진 학원가·컵밥거리 먹자골목 방면임.
  - 반면 P10(`§2-2 ③`, `§3-2 Course B`)이 추천 블록으로 지정한 **노량진역 4번 출구**(장승배기로·`노량진역 더써밋타워` 299세대 바로 앞 초역세권)가 빠지고 `1·3·6번`으로 표기됨(`6번 출구`=`한강더퍼스트타워`·`더클래식 동작`은 정확).

### 인용 3 — 나머지 5대 권역 출구 번호 검증 (`web/engine.js:3876-3910`)
> **원문 (`web/engine.js:3879, 3884, 3894, 3899, 3909`):**  
> - `dangsan`: `'당산역 3~5·11·12번 출구 (2·9급행)'`  
> - `yeongdeungpo_gucheong`: `'영등포구청역 4·6번 출구 (2·5호선 · 포레나당산 6번 출구)'`  
> - `yeomchang`: `'염창역 1·2번 출구 (9급행 · 강서구 염창동 평지; 3·4번은 양천구 목2동)'`  
> - `wangsimni`: `'왕십리역 1·6·9·11번 출구 (양방향 무환승; 행당역은 5호선 단독 1환승)'`  
> - `seonjeongneung`: `'선정릉역 1·2번 · 선릉역 10번 출구 (9급행·수인분당)'`

- **대조 결과 (✅ 5개 권역 모두 실존·정확):**
  - `염창 1·2번`(강서구 염창동) vs `3·4번`(양천구 목동) 행정구역 경계 정확.
  - `당산 3~5·11·12번`(당산동6가 주거지·당산동5가 오피스텔 평지 타운, 1·2·6번 먹자·유흥골목 회피) 정확.
  - `영등포구청 4·6번`(`포레나당산` 당산동2가 45-5, 6번 출구 약 146m) 정확(P10은 3·4·6번 병기).
  - `왕십리 1·6·9·11번`(1번 도선동·`청아진`, 6번 마장동 `라봄성동`·행당동, 9·11번 행당동 광장·상권) 및 `행당역 5호선 단독 1환승` 정확.
  - `선정릉 1·2번`(`모아엘가 퍼스트홈` 1번 출구 약 130m)·`선릉 10번`(`삼성동 마에스트로` 삼성동 140-32 도보 3~5분, 8번 출구 196m와 인접) 정확.

### 인용 4 — 자치구 혜택(`#87~#103`) 매핑 및 영등포구 `#93` 단서 누락 (`web/engine.js:3880, 3885, 3905, 3910`)
> **원문 (`web/engine.js:3880, 3885`):**  
> - `dangsan.bonus`: `'영등포구 만 29세 중개보수 20% 감면(#93, 환산 9,500만↓) · 안심홈세트(#95)'`  
> - `yeongdeungpo_gucheong.bonus`: `'영등포구 만 29세 중개보수 20% 감면(#93) · 안심홈세트(#95)'`

- **대조 결과 (⚠️ 대체로 정확하나 `#93` 조건 단서 누락):**
  - 7대 권역 6개 자치구 적격 혜택 12건(`#87`, `#89`, `#90`, `#91`, `#92`, `#93`, `#95`, `#96`, `#97`, `#98`, `#99`, `#101`)은 `POLICY_UNIVERSE_LEDGER`와 ID·금액·내용이 일치하며, 소거 항목(`#94` 동작 만원주택 소득초과, `#100` 강서구 전세피해 비상전용) 및 7대 권역 외 자치구(`#88`·`#103` 서초, `#102` 마포) 제외 처리도 타당.
  - 단, `yeongdeungpo_gucheong.bonus`에는 `환산 9,500만↓` 핵심 조건이 빠져 있음. 특히 샘플 B(영등포구청역 보증금 1.2억/월세 35만)는 임차거래금액(`1.2억 + 35만×100 = 1.55억`)이 **9,500만 원을 초과해 `#93` 감면 불가**함에도 조건 없이 배너에 표시되어 오해 소지가 큼.

### 인용 5 — `evaluateImjangProperty`의 대출 자동 선택 → HUG 자가모순 감점 및 특약보증료 오부과 (`web/engine.js:4017-4058`, `960-973`, `1049`)
> **원문 (`web/engine.js:4019-4027, 4050`):**  
> ```js
> if (bSelfNeed > usableSeed && sLoan > bLoan) {
>   estimatedLoan = sLoan;
>   loanRatePct = eligibility.seoulInterestRate;
>   loanTrackName = '서울시 청년 이자지원 (한도 우위)';
> } ...
> const safety = analyzePropertySafety({ ..., deposit, loanAmount: estimatedLoan, ... });
> ```

- **대조 결과 (❌ 중대 로직 결함 — 앱 기본 프리셋에서 즉시 발생):**
  - **샘플 A (염창 1.8억 전세):** 앱 기본값(`seedMoney: 3,000만`, `usableSeed: 2,800만`)에서 엔진이 버팀목 대신 **서울시 청년 이자지원(90% = 1.62억)**을 자동 선택한 뒤 이를 `analyzePropertySafety`에 넘김 → `loanAmount > deposit * 0.8` 경고가 발동되어 `verdict`가 `SAFE_PASS`(35점)→`CAUTION_PASS`(24점)로 **`-11점` 강등**(S→A등급). 동시에 서울시 이자지원(HF 보증)인데도 HUG 안심대출 80% 특약보증료 **`80,350원`**(`1.62억×80%×0.031%×2년`)이 잘못 부과됨.
  - **샘플 B (영등포구청 1.2억/35만 반전세):** 엔진이 `beotimmokLimit = 9,600만(80%)`을 그대로 넘겨 `analyzePropertySafety`의 반전세 안심대출 상한(`(1.2억 - 35만×24개월)×80% = 8,928만`) 경고에 걸리며, 부채비율 `59.52%` 초안전 매물임에도 **모든 프리셋에서 `CAUTION_PASS` (`-11점` 감점)** 처리됨.

### 인용 6 — `commuteScore` 내 `n.costScore` 이중 반영 및 탭 4↔탭 7 권역명 불일치 (`web/engine.js:4088-4090`, `1441`, `1510`, `web/index.html:620-628`)
> **원문 (`web/engine.js:4088-4090`):**  
> ```js
> const nbEntry = commute.neighborhoods.find((n) => n.id === neighborhoodId) || commute.neighborhoods[0];
> const commuteScore = Math.max(0, Math.min(15, Math.round((nbEntry ? nbEntry.score : 60) * 0.15)));
> ```

- **대조 결과 (⚠️ 점수 산식 왜곡 및 라벨 불일치):**
  - `nbEntry.score`는 탭 4 권역 추천용으로 권역 평균 시세(`n.costScore`: 신림 1.0 ~ 선정릉 5.0)를 `×4.5`(balanced) / `×7.5`(low_cost) 가중 합산한 점수임. 탭 7은 이미 개별 매물의 실제 임대료·이자·세액환급으로 `costScore(25점)`를 별도 산출하므로, `commuteScore(15점)`에 `n.costScore`가 재차 들어가면 강남 공공임대(저렴+초단거리)의 통근 점수가 부당하게 하락하는 **이중 반영(Double Counting)**이 발생함.
  - 탭 4(`NEIGHBORHOODS`)는 `노량진 · 동작 · 흑석 (동작구)` / `선정릉 · 언주 (강남구)`로, 탭 7(`IMJANG_NEIGHBORHOOD_META` 및 `index.html:623, 626`)은 `노량진 · 상도 · 흑석` / `선정릉 · 역삼 · 선릉`으로 명칭이 불일치함. 또한 `index.html:601, 727, 732`에 마크다운 백틱(`` `RF-01~05` ``, `` `/browser` ``)이 HTML 원문에 그대로 노출됨.

---

## 4. 발견된 문제점 / 보완·재조사 권고사항

1. **[필수 수정 · P1] `IMJANG_NEIGHBORHOOD_META` 2개 권역 출구 번호 정정 (`web/engine.js:3889, 3904`):**
   - `sillim.exits`: `'신림역 2·3·4번(도림천 평지)...'` → **`'신림역 1·2·7·8번(도림천 평지 · 3~6번 순대타운/유흥가 회피) · 봉천역 (샛강 9급행 미정차 주의)'`**로 정정하여 P10 및 실제 지리와 100% 일치시킬 것.
   - `noryangjin.exits`: `'노량진역 1·3·6번 출구...'` → **`'노량진역 4·6번 출구 (1·9급행 · 더써밋/한강더퍼스트 축; 1번 지상철길·본동 언덕/3번 학원가 구분)'`**로 정정하여 핵심 추천 출구 4번을 복원할 것.
2. **[필수 수정 · P1] `evaluateImjangProperty` 대출트랙 ↔ `analyzePropertySafety` 연동 모순 해소 (`web/engine.js:4010-4065, 960-974, 1049`):**
   - 서울시 청년 이자지원(HF 90% 보증) 선택 시 ① `analyzePropertySafety`의 80% 초과 경고(`CAUTION_PASS` -11점)가 오발동하지 않도록 대출 트랙(`isSeoulInterest90` 등)을 전달·구분하고, ② HUG 안심대출 특약보증료(`loanSpecialFee`)를 `0원`으로 처리(또는 HF 보증료 참고 표기)할 것.
   - 반전세 매물(샘플 B 등)에 버팀목·안심대출을 자동 산정할 때 한도를 `Math.min(beotimmokLimit, ansimMaxLoan)`으로 보정하거나, `CAUTION_PASS` 감점이 매물 권리 하자(등록임대/다가구/법인 등)와 대출한도 참고 경고를 구분해 권리안전 점수(`35점`)를 불필요하게 11점 삭감하지 않도록 개선할 것.
3. **[권고 수정 · P2] `commuteScore(15점)`에서 `n.costScore` 이중 반영 제거 (`web/engine.js:4088-4090`):**
   - `evaluateImjangProperty`의 `commuteScore`는 권역 평균 시세(`n.costScore`)를 제외한 **순수 가중 통근시간(`weightedMin`) + 방향별 혼잡도(`weightedCongestion`) + 환승 횟수(`weightedTransfers`)**로 산출해, 강남·왕십리 공공임대/저렴 매물의 통근 점수가 권역 평균 시세 때문에 부당하게 깎이지 않도록 분리할 것.
4. **[권고 수정 · P2] 자치구 혜택 단서·샘플 구성·표기 정합 보완:**
   - `yeongdeungpo_gucheong.bonus`(`engine.js:3885`)에도 `dangsan`과 동일하게 **`(#93, 환산 9,500만↓)`** 조건을 명시할 것.
   - 샘플 3종의 탭 4 통근 비중 연동 체험성을 높이려면, 샘플 B를 **선릉 친화·무환승 권역(예: 왕십리역 1·6번 출구 오피스텔/반전세)**으로 조정하거나 A·B 간 기본 점수 차를 축소해 `ybdWeightPct`·`commutePriority` 변경 시 실제 1·2위 순위 변동을 UI에서 체감할 수 있게 구성하고, 샘플 C 메모를 `"다가구 10가구(타세입자 6가구 7.2억 + 공실 3가구 + 본인 1가구)"`로 명확화할 것.
   - 탭 4(`NEIGHBORHOODS`)와 탭 7(`IMJANG_NEIGHBORHOOD_META`·`index.html`)의 `noryangjin`·`seonjeongneung` 권역명을 통일하고, `web/index.html:601, 727, 732`의 리터럴 백틱을 `<code>` 태그로 치환할 것.

---

## 5. 최종 판정

**VERDICT: MINOR_FIX**

- **판정 사유:** 7대 권역 중 5개 권역 출구, 자치구 원장 `#87~#103` 대부분 매핑, 샘플 3종 시세 수준, 레드플래그·HUG REJECT 최하위 격리 및 `test_engine.js` 40/40 통과 등 기본 구조는 탄탄함. 그러나 ① **신림역 3·4번(유흥가/순대타운) 오추천 및 노량진역 4번 출구 누락**이라는 명백한 지리·P10 모순, ② **앱 기본 프리셋(`seedMoney: 3,000만`)에서 샘플 A·B가 엔진 자체 대출 배정으로 인해 HUG `CAUTION_PASS`(-11점) 강등 및 서울시 HF 대출에 HUG 특약보증료(`80,350원`) 오부과**되는 로직 결함, ③ `commuteScore` 내 `n.costScore` 이중 반영 및 `yeongdeungpo_gucheong` `#93` 단서 누락은 신규 외부 재조사 없이 코드·메타데이터 교정만으로 즉시 수정 가능하므로 `MINOR_FIX`로 판정함.
