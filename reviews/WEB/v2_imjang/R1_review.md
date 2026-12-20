# WEB_IMJANG 검토 보고서 — R1 (정책법령·자격심사관)

## 1. 검토 페르소나 및 검증 범위

- **검토 페르소나:** `WEB_IMJANG` 검토 페르소나 **R1 (정책법령·자격심사관)**
- **기준일 및 기준 프로필:** 2026-12-19~20 기준 · 1997년생(만 29세), 미혼 무주택 1인가구, 중소기업 신규 입사, 연봉 4,500만 원(세전 월 375만 / 식대 비과세 월 20만 제외 시 보수월액 355만·연 과세총급여 4,260만), 서울 여의도(5·9호선)·선릉(2호선·수인분당선, 선정릉 9급행) 출퇴근
- **완독·전수 검토 대상 파일:**
  1. [`web/engine.js`](file:///home/ywlee/SWEETHOME/web/engine.js) (전체 4,318행 완독 — 특히 `evaluateEligibility` L286–842, `analyzePropertySafety` L847–1021, `compareHousingTracks` L1026–1176, `POLICY_UNIVERSE_LEDGER` `#87~#103` L3280–3493, `IMJANG_*`·`evaluateImjangProperty`·`compareImjangProperties`·`buildBrowserImjangPrompt` L3853–4318)
  2. [`web/index.html`](file:///home/ywlee/SWEETHOME/web/index.html) (전체 745행 완독 — 특히 탭 7 L59, L584–740)
  3. [`web/app.js`](file:///home/ywlee/SWEETHOME/web/app.js) (전체 1,386행 완독 — 특히 기본 프리셋 L10–46, 탭 7 렌더링·저장·탭 2 이관 L765–1028, L1237–1331)
  4. [`web/test_engine.js`](file:///home/ywlee/SWEETHOME/web/test_engine.js) (전체 1,238행 완독 — 특히 Tests `#35~#40` L1080–1238)
  5. [`personas/P10_여의도선릉_온라인사전임장_실전동선_단지검증형.md`](file:///home/ywlee/SWEETHOME/personas/P10_여의도선릉_온라인사전임장_실전동선_단지검증형.md) (전체 414행 완독 — 특히 §1-0 Step 0 Gate 1~4 L28–37, 제2장 자치구 보너스 L118–190, §4-3~§4-4 30대 체크리스트 L281–330)
- **6대 정책·법령 심사 축:** ① 청년전용 버팀목(연 5,000만·보증금 3억·1.5억/80%·중기우대), ② 서울시 청년 임차보증금 이자지원(2026.06 연 5,000만 완화·보증금 3억·월세 90만·2억/90%·중복불가), ③ 보증부월세(반전세·`#03` 보증부월세대출) 및 시중은행/HF 특례 분기, ④ 재직 1개월 미만(`pre_hire`·`2026_under_1m`) / 1년 미만(`2026_hired_full`·`2027_hired`) 제약, ⑤ 자치구 혜택(`#87~#103`) 매핑·동적 자격 정합성, ⑥ `P10` 30대 체크리스트(`RF-01~05`, `CK-01~25`) 권리·탈락·가상임장 연동 정합성.

---

## 2. 실행한 검증 도구/명령어 및 결과 증적

### 2-1. 기존 단위 테스트 40건 전수 실행 (`node`)
```bash
node /home/ywlee/SWEETHOME/web/test_engine.js
```
- **결과 증적:** `PASS [1]` ~ `PASS [40]` — `ALL 40 TESTS PASSED!` (단, Tests `#35~#40`은 기본 웹 프리셋 종잣돈 3,000만 원, `pre_hire`/`2026_under_1m`, `companyType='large'`, Sample B HUG 안심대출 한도 초과 경고, `physicalGrade='DROP'` 순위 역전, 오피스텔 프롬프트 URL 오류를 전혀 검증하지 않아 결함을 놓침).

### 2-2. 탭 7 정책·자격 경계값 및 엣지케이스 실측 프로브 (`node -e`)
```bash
node -e 'const E = require("/home/ywlee/SWEETHOME/web/engine.js"); ...'
```
- **핵심 실측 증적:**
  1. **기본 웹 프리셋(`seedMoney: 3,000만`, `usableSeed: 2,800만`) Sample A·B·C 평가:**
     - **Sample A (염창 오피스텔 1.8억):** `loanTrack: '서울시 청년 이자지원 (한도 우위)'`, `loan: 162,000,000`, `rate: 2.47`, **`safetyVerdict: 'CAUTION_PASS'`, `safetyScore: 24`(-11점 감점), `grade: 'A_GOOD' (79점)`, `loanSpecialFee: 80,350`**, 경고: `"대출 예정액(16,200만)이 보증금의 80%(14,400만)를 초과합니다..."`.
     - **Sample B (영등포구청 반전세 1.2억/35만):** `loanTrack: '청년전용 버팀목 (+중기우대)'`, `loan: 96,000,000`, **`safetyVerdict: 'CAUTION_PASS'`, `safetyScore: 24`(-11점 감점), `grade: 'B_HOLD' (68점)`**, 경고: `"반전세 HUG 안심대출 한도 초과 주의: 임대기간 월세 총액(840만) 차감 기준 안심대출 상한 약 8,928만 원(입력 9,600만 원)."`
  2. **재직 1개월 미만 (`pre_hire`, `2026_under_1m`) Sample A 평가:**
     - `pre_hire`: **`grade: 'S_RECOMMEND' (91점)`, `loanTrack: '청년전용 버팀목 (+중기우대)'`, `loan: 144,000,000`, `rate: 2.2`, `warnings: []`** (중기우대 0%p인데 라벨 오표기 + 무소득·미재직 상태에 경고 없이 1.44억 S등급 부여).
     - `2026_under_1m`: **`grade: 'S_RECOMMEND' (91점)`, `loanTrack: '청년전용 버팀목 (+중기우대)'`, `loan: 144,000,000`, `rate: 2.6`, `warnings: []`**.
  3. **`companyType: 'large'` (대기업) Sample A 평가:**
     - `{ loanTrack: '청년전용 버팀목 (+중기우대)', rate: 2.9, loan: 144000000 }` — 금리는 2.9%이나 트랙명이 `(+중기우대)`로 하드코딩 오표기.
  4. **관악 소액 보증부월세 1,000만/60만 (Test `#38` 매물) 기본 프로필 평가:**
     - `{ loanTrack: '청년전용 버팀목 (+중기우대)', loan: 8000000, rate: 2.6, safetyVerdict: 'CAUTION_PASS', safetyScore: 24, warnings: ['반전세 HUG 안심대출 한도 초과 주의: 임대기간 월세 총액(1,440만) 차감 기준 안심대출 상한 약 0만 원(입력 800만 원).'], grade: 'B_HOLD', score: 69 }`.
  5. **시중은행 / HF 특례 분기 (`deposit: 3.5억`):**
     - `age: 42, annualSalary: 9,000만, large`: `{ loanTrack: '시중은행 일반/HF 특례 전세대출 (추정)', loan: 200000000, rate: 4.12, loanSpecialFee: 99200 }` (HF 특례 만 39세·연 7,000만 요건 미충족자에게 HF 특례 표기 + HUG 특약보증료 오부과).
     - `joinTiming: 'pre_hire', deposit: 3.5억`: `{ loanTrack: '시중은행 일반/HF 특례 전세대출 (추정)', loan: 200000000, rate: 4.12 }` (무소득자에게 시중은행 2억 원 승인).
  6. **세대주 미충족 (`isHouseholder: false`) Sample A 평가:**
     - `{ loanTrack: '자기자본 충당 (대출 미사용)', loan: 0, cashShortfall: 153262400, grade: 'A_GOOD', score: 83 }` (자금 1억 5,326만 원 부족·전 대출 불가 매물이 `A등급 · 유력 후보`).
  7. **레드플래그 `RF-01` 체크 및 `physicalGrade === 'DROP'` 순위 역전:**
     - `RF-01` 체크 시: `{ grade: 'CONTRACT_FORBIDDEN', isDisqualified: true, totalImjangScore: 91, safetyVerdict: 'SAFE_PASS', safetyScore: 35, maxSafeDeposit: 198000000 }`.
     - `propDropHigh` (`physicalScore100: 64`, `physicalGrade: 'DROP'`, `finalGrade: 'C_WEAK'`, `totalImjangScore: 84`) vs `propPassMid` (`physicalScore100: 80`, `physicalGrade: 'PASS'`, `finalGrade: 'B_HOLD'`, `totalImjangScore: 63`): **`DROP / C_WEAK`가 `rank: 1`로 `PASS` 매물(`rank: 2`)을 역전**.
  8. **경계값 통과/차단 정상 작동 확인 항목:**
     - 버팀목·서울시 보증금 `3억` PASS vs `3억 1원` FAIL 전환 일치; 서울시 월세 `90만` PASS vs `95만` FAIL 전환 일치; 연 과세소득 `5,000만` PASS vs `5,000만 1원` FAIL 전환 일치; 순자산 `3.45억` 초과 시 버팀목 FAIL·서울시 PASS 분리 일치; 만 `35세` 버팀목 FAIL·서울시 PASS 분리 일치.

### 2-3. Python `Decimal` 정밀 검산 및 L4(`#87~#103`)·P10 스키마 대조 (`python3`)
```bash
python3 - << 'EOF' ... EOF
```
- **결과 증적:**
  - `L4 #87~#103 count in ledger: 17`
  - `L4 referenced in IMJANG_NEIGHBORHOOD_META (12건): ['#87', '#89', '#90', '#91', '#92', '#93', '#95', '#96', '#97', '#98', '#99', '#101']`
  - `L4 NOT referenced in IMJANG_NEIGHBORHOOD_META (5건): ['#88', '#94', '#100', '#102', '#103']` (이 중 `#94`·`#100`은 `[E]` 소거 대상이나 **`#88` 서초구 대출이자 100만, `#102` 마포구 안심장비, `#103` 서초구 서리풀 보디가드 3건은 적격 `[Δ-신규]`임에도 탭 7 권역 메타에 미매핑**).
  - `P10 RF: ['RF-01', 'RF-02', 'RF-03', 'RF-04', 'RF-05'] == Engine RF (Match: True)`, `P10 CK count: 25 == Engine CK count: 25 (Match: True)`.
  - `Sample B HUG ansimMaxLoan = 89,280,000원 vs engine estimatedLoan 96,000,000원 (초과 6,720,000원)`.
  - `Sample B 환산보증금(중개보수) = 155,000,000원 (> 95,000,000원 -> #93 영등포 중개보수 감면 원천 불가)`.
  - `Sample A(오피스텔 1.8억) 중개보수 상한: 0.4%=720,000원(VAT포함 792,000원), 주택 0.3%=540,000원(VAT포함 594,000원) vs Tab 7 고정 이사·부대비 600,000원`.
  - `Sample A(기본프리셋 서울시 이자지원 1.62억): 실제 HF 대출보증료 2년 129,600~324,000원 vs 엔진 오부과 HUG 특약보증료 80,350원`.

### 2-4. 금지 패턴·원시 백틱 탐지 (`grep`) 및 탭 7 공식 포털 HTTP 응답 확인 (`curl`)
```bash
grep -rnE "vertexaisearch|grounding-api-redirect|서울주택도시공사|http://" web/engine.js web/app.js web/index.html web/test_engine.js
grep -n '`' web/index.html
curl -sL -o /dev/null -w "%{http_code}" --max-time 6 <9개 탭 7 내장 포털 URL>
```
- **결과 증적:**
  - 금지 패턴(`vertexaisearch`, `grounding-api-redirect`, `서울주택도시공사`, 비-localhost `http://`) **0건** 확인 (`web/index.html:738` 로컬 실행 안내 `http://localhost:8000/web/` 및 `test_engine.js` 검증 문자열만 존재).
  - **`web/index.html` 탭 7 원시 마크다운 백틱 3곳 발견:** `L588` (``레드플래그(`RF-01~05`)``), `L720` (``AI 브라우저 (`/browser`)``), `L725` (``현재 매물 맞춤 `/browser` 가상 임장 명령어``).
  - **탭 7 내장 포털 9개 URL 응답:** `map.kakao.com`(200), `map.naver.com`(200), `rt.molit.go.kr`(200, rc=18), `www.realtyprice.kr`(200), `www.eais.go.kr`(307, rc=47 무쿠키 세션 리다이렉트), `www.iros.go.kr`(200), `1in.seoul.go.kr`(200), `housing.seoul.go.kr`(200), `soco.seoul.go.kr/youth/main/main.do`(200).

---

## 3. 원문 인용 대조 및 팩트/수치 검증 내역

### [인용 1] `web/engine.js:4078-4136` — 서울시 이자지원 90% 자가모순 감점 · HUG 특약보증료 오부과 · 버팀목 중기우대 하드코딩
> ```js
> 4078:     const canBeotimmok =
> 4079:       eligibility.beotimmokStatus !== 'FAIL' && eligibility.beotimmokLimit > 0;
> 4080:     const canSeoul =
> 4081:       eligibility.seoulInterestStatus !== 'FAIL' && eligibility.seoulInterestLimit > 0;
> ...
> 4089:       if (bSelfNeed > usableSeed && sLoan > bLoan) {
> 4090:         estimatedLoan = sLoan;
> 4091:         loanRatePct = eligibility.seoulInterestRate;
> 4092:         loanTrackName = '서울시 청년 이자지원 (한도 우위)';
> 4093:       } else {
> 4094:         estimatedLoan = bLoan;
> 4095:         loanRatePct = eligibility.beotimmokRate;
> 4096:         loanTrackName = '청년전용 버팀목 (+중기우대)';
> 4097:       }
> ...
> 4117:     const safety = analyzePropertySafety({
> ...
> 4125:       loanAmount: estimatedLoan,
> 4126:       days: 730,
> 4127:       monthlyRent,
> 4128:       isTrust: false,
> 4129:       isIllegal: false,
> 4130:       isGeunSaeng: false,
> ```
- **팩트·법령 대조:**
  1. **서울시 청년 임차보증금 이자지원**은 2026.06.05 완화 기준 미혼 연소득 5,000만 이하·보증금 3억·월세 90만 이하·**임차보증금 90% 이내 최대 2억 원**이며, **하나은행 취급 + 한국주택금융공사(HF) 보증** 구조다([`P10` 표 1-1](file:///home/ywlee/SWEETHOME/personas/P10_여의도선릉_온라인사전임장_실전동선_단지검증형.md#L79)). 그럼에도 L4125에서 `loanAmount: 162,000,000`(90%)을 HUG 결합형 검사(`analyzePropertySafety`, L940 `loanAmount > Math.floor(deposit * 0.8)`)에 그대로 투입하여 **기본 웹 프리셋(`seedMoney: 3,000만`)에서 대표 우량 매물인 Sample A가 스스로 `CAUTION_PASS`(안전점수 35→24점, -11점)로 강등**되고, 존재하지 않는 HUG 전세대출특약보증료 `80,350원`을 부과(실제 HF 대출보증료 연 0.04~0.10%, 2년 `129,600~324,000원` 비환급은 누락)한다.
  2. **중복 불가 원칙 고지 누락:** `if / else if`로 버팀목과 서울시 이자지원 중 1개만 선택하므로 연산상 중복은 차단되나, 서울시 이자지원 핵심 법령 제약(**버팀목·공공임대·청년안심 무이자·자치구 이자지원과 중복 불가, 생애 1회·증액 불가, 6개월 신잔액 COFIX 변동금리, 하나은행 개인별 소득배수 한도 차등**)이 탭 7 UI 어디에도 표시되지 않는다.
  3. **버팀목 트랙명 하드코딩 오표기:** L4096 및 L4101이 `'청년전용 버팀목 (+중기우대)'`로 고정되어 대기업(`large`, 2.9%)·중견기업(`midsize`, 중견우대)·입사 전(`pre_hire`, 2.2%·중기우대 0%p)에도 동일하게 `(+중기우대)`로 오표시한다.
  4. **전용면적 85㎡(만 25세 미만 단독 60㎡) 요건 누락:** 버팀목 법정 주택 요건인 전용면적 85㎡ 이하(만 25세 미만 단독 60㎡ 이하) 및 자치구 `#87~#89` 60㎡ 이하 요건이 탭 7 입력·안내에 모두 부재하다.

### [인용 2] `web/engine.js:4078-4081, 4106-4110` vs `personas/P10_...md:34-35` — 재직 1개월 미만 / 1년 미만 제약 미반영 및 시중은행·보증부월세 분기 오류
> `web/engine.js:4106-4110`
> ```js
> 4106:     } else if (deposit >= 30000000 && prof.isHouseholder !== false) {
> 4107:       estimatedLoan = Math.min(200000000, Math.floor(deposit * 0.8));
> 4108:       loanRatePct = Number((cofix + 1.1).toFixed(2));
> 4109:       loanTrackName = '시중은행 일반/HF 특례 전세대출 (추정)';
> 4110:     }
> ```
> `personas/P10_여의도선릉_온라인사전임장_실전동선_단지검증형.md:34-35`
> > **Gate 1 (재직·소득):** 온전한 1개월 만근 급여명세서·급여이체내역 및 건강보험자격득실확인서(직장가입자 1개월 이상) 확보 *(서울시 이자지원은 직장가입자 1개월 이상 필수)* … 확보 전에는 시세 답사 또는 P7 단기 브릿지·소액 월세 Course C만 실행  
> > **Gate 2 (가심사·한도):** 주택도시기금 원문상 "1년 미만 재직자는 대출한도가 2,000만 원 이하로 제한될 수 있음" 단서 돌파 확인
- **팩트·법령 대조:**
  1. **재직 1개월 미만(`pre_hire`, `2026_under_1m`) 제약 무력화:** `evaluateEligibility`는 `pre_hire`·`2026_under_1m`에 `WARN`을 부여하지만 `beotimmokLimit > 0`·`seoulInterestLimit > 0`을 유지한다. `evaluateImjangProperty`는 L4079·4081에서 `!== 'FAIL'`만 검사하고 **`joinTiming` 경고를 전혀 전달·표시하지 않아**, 입사 전 무소득자나 재직 1개월 미만 신입사원이 Sample A를 조회하면 **경고 0건으로 1.44억 대출 + `S등급 · 강력 추천(91점)`**을 받게 된다.
  2. **재직 1년 미만(`2026_hired_full`, `2027_hired`) 2,000만 원 제한 미고지:** 기본 프로필(`2026_hired_full`)이 재직 1년 미만임에도 주택도시기금 원문의 반환채권양도 단독 2,000만 원 제한(HUG/HF 가심사 필수) 및 계약금 5% 선납(Gate 3)·잔금 4~6주 리드타임(Gate 4) 경고가 탭 7에 부재하다.
  3. **반전세(보증부월세) 한도 및 `#03 청년전용 보증부월세대출` 분기 누락:** Sample B(1.2억/35만)는 HUG 안심대출 시 24개월 월세(`840만`) 차감 상한이 `8,928만 원`인데 엔진이 `9,600만 원`을 배정해 스스로 `CAUTION_PASS`(-11점)를 유발하며, 소액 보증부월세(보증금 6,500만↓·월세 70만↓·전용 60㎡↓) 구간에 존재하는 기금 공식 상품 **`#03 청년전용 보증부월세대출`**(보증금 4,500만 연 1.3% LTV 70% + 월세 1,200만 연 0~1.0%) 분기가 전혀 없다. 소액 월세(1,000만/60만)에서도 버팀목 800만 원을 억지 배정해 안심대출 상한 0원 초과 경고를 자가 촉발한다.
  4. **시중은행 / HF 특례 분기 오판:** L4106–4110은 소득·재직·연령·보증금 상한을 확인하지 않아 ① `pre_hire`(무소득) + 보증금 3.5억 입력 시 시중은행 2억 원 승인, ② 만 42세·연봉 9,000만(HF 무주택 청년 특례 `#50` 기준 만 39세·연 7,000만 초과)에도 `HF 특례` 명칭 표기, ③ HF 보증인데 HUG 특약보증료 `99,200원` 오부과가 발생한다.

### [인용 3] `web/engine.js:4128-4130, 4185, 4259-4265` & `web/app.js:859-875, 1294-1312` — `P10` 30대 체크리스트 권리·탈락 연동 결함 및 탭 2 이관 누락
> `web/engine.js:4185-4198`
> ```js
> 4185:     const isDisqualified = safety.verdict === 'REJECT' || redFlagCount > 0;
> 4186:     let finalGrade = 'C_WEAK';
> ...
> 4196:     } else if (totalImjangScore >= 55 && physicalGrade !== 'DROP') {
> 4197:       finalGrade = 'B_HOLD';
> ```
> `web/app.js:859-861, 1306-1309`
> ```js
>  859:     if (activeEval.safety.verdict === 'REJECT') {
>  860:       reasonParts.push(`HUG 보증 거절(${activeEval.safety.blockers.join(' / ')})`);
>  861:     }
> ...
> 1306:       $('propMonthlyRent').value = String(Math.round(cur.monthlyRent / 10000));
> 1307:       $('chkRegLandlord').checked = Boolean(cur.isRegisteredLandlord);
> 1308:       $('chkCorpLandlord').checked = Boolean(cur.isCorpLandlord);
> 1309:       renderAll();
> ```
- **팩트·정합성 대조:**
  1. **`RF-01~05` / `CK-01~25` 스키마 자체는 1:1 정합:** 5개 레드플래그 + 10대 영역 25개 항목(각 4점=100점) 및 80(PASS)/68~76(HOLD)/64 이하(DROP) 경계는 `P10` §4-3과 일치한다. (단 `RF-02` 문구에서 HUG 2025.02.03 다가구 필수서류인 `5개년 확정일자·1층 상가임대차 현황서` 및 `경매 이력` 표현이 축약됨).
  2. **`RF-01`·`RF-02` 체크와 HUG 권리분석 단절:** `web/engine.js:4128-4130`이 `isTrust: false, isIllegal: false, isGeunSaeng: false`로 하드코딩되어 있어, 사용자가 `RF-01`(근생·위반건축물) 또는 `RF-02`(신탁·압류)를 체크해도 `safety.verdict`는 `SAFE_PASS`(`HUG 통과` 배지·권리 35/35·종합 91점)로 출력되는 모순이 생긴다.
  3. **탭 2 이관(`btnImjangSendToHug`) 상태 오염:** `web/app.js:1294-1312`는 `chkTrust`, `chkIllegal`, `chkGeunSaeng`을 초기화하거나 매핑하지 않아, 기존 탭 2 체크 상태가 남아 우량 매물을 오판하거나 `RF-01`/`RF-02` 체크 매물이 탭 2에서 `SAFE_PASS`로 둔갑한다.
  4. **`safety.warnings` 은폐:** `web/app.js:859-868`은 `REJECT` 시 `blockers`만 노출하고 `CAUTION_PASS`의 `warnings`를 전혀 렌더링하지 않아, 사용자가 왜 `-11점` 감점 및 `HUG 조건부` 판정을 받았는지 알 수 없다.
  5. **`physicalGrade === 'DROP'`(64점 이하) 순위 역전:** `P10` §4-4(L328)는 `RF ≥ 1건 OR 64점 이하`를 동일하게 `DROP / FAIL (즉시 탈락)`으로 규정했으나, `web/engine.js:4185`는 `physicalGrade === 'DROP'`을 `isDisqualified`에서 제외했다. 그 결과 `compareImjangProperties`(L4259–4265)에서 `DROP / C_WEAK(84점)` 매물이 `PASS / B_HOLD(63점)`(또는 `A_GOOD 82점`) 매물보다 `#1`로 상위에 오르는 순위 역전이 발생한다.

### [인용 4] `web/engine.js:3909-3952, 4165, 4293` — 자치구 혜택(`#87~#103`) 정적 오표시·3개 혜택 누락 · 가상임장 오피스텔 URL 오안내
> `web/engine.js:3914, 3920, 3950, 4293`
> ```js
> 3914:       bonus: '영등포구 만 29세 중개보수 20% 감면(#93, 환산 9,500만↓) · 안심홈세트(#95)',
> 3920:       bonus: '영등포구 만 29세 중개보수 20% 감면(#93) · 안심홈세트(#95)',
> 3950:       bonus: '강남구 대출이자 연 180만(#87, 시중/HF) · 강남 직장인 STAY.G 무료(#96)',
> ...
> 4293:     ... ③ 부동산공시가격 알리미(https://www.realtyprice.kr) 기준 공시가격 126% 통과 여부를 점검해줘.${extraPortal} ...
> ```
- **팩트·법령 대조:**
  1. **자치구 혜택(`#87~#103`) 정적 노출 오류 & 3건 누락:**
     - `#93 영등포구 중개보수 감면`은 **만 19~29세 한정 · 환산보증금 9,500만 원 미만** 요건인데, `yeongdeungpo_gucheong`의 Sample B(환산보증금 `1억 5,500만 원`) 및 만 30세+ 프로필에서도 감면 혜택으로 고정 노출된다(L3920에는 `환산 9,500만↓` 조건 자체도 누락).
     - `#87 강남구 대출이자 지원`은 연소득 4,000만↓ `연 200만` / 4,000~6,000만↓ `연 180만` / 6,000만 초과 `불가` 및 **기금·서울시 이자지원 중복 불가**인데, 연봉·대출 트랙과 무관하게 `연 180만`으로 정적 표시된다. `#90 성동형`·`#91 관악형` 청년월세도 전세 매물·중위 150% 초과자에게 그대로 노출된다.
     - 111건 원장(`L4` `#87~#103`)의 8대 통근권 자치구 중 적격 `[Δ-신규]` 3건(**`#88` 서초구 대출이자 100만, `#102` 마포구 안심장비, `#103` 서초구 서리풀 보디가드**)이 7대 권역 메타에서 누락되어 마포(5호선 여의도 2정거장)·서초(9호선·2호선) 매물 평가 시 매핑할 수 없다.
  2. **오피스텔 가상임장 프롬프트 공시가 조회처 오안내:** `web/engine.js:4293`은 `propertyType` 구분 없이 모든 매물에 `부동산공시가격 알리미(realtyprice.kr) 공시가격 126%`를 지시한다. 그러나 **오피스텔(`officetel_kb`, `officetel_base` — Sample A·B 모두 오피스텔!)은 `realtyprice.kr`에 공시가격이 등재되지 않으며**, KB부동산 시세 하위평균가(90%) 또는 **국세청 홈택스(`https://www.hometax.go.kr`) 오피스텔 기준시가(126%)**로 조회해야 한다([`P10` §1-3](file:///home/ywlee/SWEETHOME/personas/P10_여의도선릉_온라인사전임장_실전동선_단지검증형.md#L64)). 또한 `youth_private`에는 `국토부 렌트홈(https://www.renthome.go.kr)` 조회 안내가, `dagagu`에는 `세움터(eais.go.kr) 가구수·80% 룰` 안내가 빠져 있다.
  3. **초기 부대비용 과소계상 및 탭 3↔탭 7 불일치:** `web/engine.js:4165`는 초기 부대비용을 `600,000원`으로 고정했으나, 탭 3(`compareHousingTracks`, L1042·1069)은 전세 부대비 버퍼를 `1,000,000원`으로 산정한다. Sample A(주거용 오피스텔 전세 1.8억)의 법정 중개보수 상한만 `0.4% = 720,000원(VAT 포함 792,000원)`(주택 0.3% 기준 540,000원, VAT 포함 594,000원)이므로 `60만 원`은 이사비·인지세를 포함할 수 없는 과소치다.

---

## 4. 발견된 문제점 / 보완·재조사 권고사항

### [Critical — 즉시 수정 필수]
1. **서울시 이자지원(HF 보증 90%)·시중은행(HF 보증)과 HUG 안심대출(80%) 결합 분리 (`web/engine.js:4085-4136`):**
   - `loanTrackType`(`beotimmok` / `seoul_interest` / `bosung_wolse` / `bank_hf` / `bank_general` / `none`)을 명시적으로 구분하라.
   - `seoul_interest`(하나은행+HF 보증) 또는 `bank_hf`/`bank_general` 선택 시 `analyzePropertySafety`에 HUG 안심대출 결합 `loanAmount`를 `0`으로 전달(또는 `isHugCombinedLoan: false` 플래그 도입)하여 **보증금 80% 초과 오탐 경고(-11점 감점)와 허위 HUG 특약보증료 오부과를 제거**하고, 대신 서울시 이자지원·HF 특례 시 **HF 대출보증료(연 0.04~0.10% 또는 특례 0.02%) 참고치**를 분리 안내하라.
2. **재직 1개월 미만(`pre_hire`, `2026_under_1m`) 및 1년 미만(`2026_hired_full`, `2027_hired`) 자격 제약 반영 (`web/engine.js:4078-4110`, `web/app.js:858-876`):**
   - `pre_hire`·`2026_under_1m`에서는 버팀목·서울시 이자지원·시중은행 전세대출을 즉시 확정 가능한 `S등급` 대출로 처리하지 말고, ① **P10 Gate 1 경고 배너("1개월 만근 급여명세서·직장가입자 1개월 이상 미충족 → 대출 접수 불가, P7 브릿지 선행 필수")**를 필수 출력하고, ② `pre_hire`에서 시중은행 2억 원이 자동 승인되는 L4106 버그를 차단하라(`joinTiming !== 'pre_hire'` 및 소득 유무 조건 추가).
   - `2026_hired_full`·`2027_hired`(재직 1년 미만) 선택 시 **Gate 2 경고("재직 1년 미만 반환채권양도 단독 시 2,000만 원 제한 가능 → HUG 안심대출/HF 보증 가심사 필수")**와 **계약금 5% 선납·잔금 4~6주 리드타임** 안내를 탭 7에 노출하라.
3. **보증부월세(반전세) 한도 정합화 및 `#03 청년전용 보증부월세대출`·시중은행/HF 특례 분기 정교화 (`web/engine.js:4083-4110`):**
   - 반전세(`monthlyRent > 0`)에서 버팀목(HUG 안심대출 결합) 선택 시 **24개월 월세 합계 차감 상한(`Math.floor(Math.max(0, deposit - monthlyRent * 24) * 0.8)`)**을 대출 추정액 상한에 반영하거나 HF 보증 경로로 분기해 Sample B·소액 월세의 자가모순 `-11점` 감점을 해소하라.
   - 보증금 `≤ 6,500만` · 월세 `≤ 70만` · 청년 버팀목 자격 충족 구간(가용 종잣돈 부족 시)에는 **`#03 청년전용 보증부월세대출`(보증금 최대 4,500만 연 1.3% LTV 70% + 월세 1,200만 연 0~1.0%, 전용 60㎡↓)** 분기를 추가하고, 보증금 소액(`deposit <= usableSeed`, 예: 1,000만/60만)일 때 불필요한 전세대출을 강제하지 않도록 분기하라.
   - 버팀목 트랙명은 `companyType`·`joinTiming`·`age < 25`에 따라 동적 생성(`청년전용 버팀목 (+중기우대)` / `(+중견우대)` / `(+만25세미만 우대)` / `(일반)`)하라.
   - 시중은행 분기는 **만 39세 이하·연소득 7,000만 이하·보증금 7억 이하·재직 중**일 때만 `#50 HF 청년 특례전세자금보증`을 표기하고, 그 외 구간은 `시중은행 일반 전세대출 (추정)`으로 명확히 분리하라.

### [High — 조기 보완 권고]
4. **`RF-01~05` / `DROP(64점 이하)` 권리·순위 연동 및 탭 2 이관 버그 수정 (`web/engine.js:4128-4130, 4185, 4259`, `web/app.js:859-875, 1294-1312`):**
   - `physicalGrade === 'DROP'`(64점 이하) 매물이 `PASS`/`HOLD` 매물보다 상위 랭크되지 않도록 `compareImjangProperties`에 등급/DROP 격리 정렬 키를 추가하거나 `P10` §4-4에 맞춰 `isDisqualified`에 포함하라.
   - `RF-01`·`RF-02` 체크 시 `HUG 통과` 배지가 병기되는 모순을 해소(경고/강등 처리 또는 레드플래그 사유 명시)하고, `renderImjangTab`에 `safety.warnings`를 반드시 표시하라.
   - `btnImjangSendToHug`에서 `chkTrust`, `chkIllegal`, `chkGeunSaeng`을 명시적으로 초기화/연동하여 탭 2 상태 오염을 방지하라.
   - `isHouseholder === false` 등 대출 전면 불가 + 대규모 `cashShortfall`(예: 1.5억 부족) 시 `A_GOOD` 등급이 나오지 않도록 자금 실현가능성 캡(예: `cashShortfall >= 3,000만` 시 최대 `B_HOLD` 또는 `C_WEAK`)을 도입하라.
5. **`buildBrowserImjangPrompt` 유형별 공시가/기준시가/KB시세 분기 (`web/engine.js:4278-4295`):**
   - `officetel_kb` → KB부동산 시세 하위평균가 90%, `officetel_base` → **국세청 홈택스(`https://www.hometax.go.kr`) 오피스텔 기준시가 126%**, `villa`/`dagagu` → `realtyprice.kr` 공시가격 126%(다가구는 `eais.go.kr` 가구수·80% 룰 추가), `youth_private` → SOCO + **렌트홈(`https://www.renthome.go.kr`)**으로 분기하라.
6. **자치구 혜택(`#87~#103`) 동적 자격 필터링 및 마포(`#102`)·서초(`#88`, `#103`) 연계 (`web/engine.js:3909-3952`):**
   - 최소한 `#93`(만 29세 이하 & 환산보증금 9,500만 미만), `#87`(연소득 4,000만/6,000만 구간 & 버팀목·서울시 이자지원 중복 불가), `#90`·`#91`(월세>0 & 중위 150%↓) 조건을 매물·프로필과 동적으로 대조해 비적격 혜택을 숨기거나 `(조건 미충족)`으로 분리 표기하라.
   - 8대 통근권 자치구 완결성을 위해 마포·서초 권역 또는 자치구 참고 안내에 `#88`, `#102`, `#103`을 연계하라.

### [Minor — 정합성 개선]
7. **초기 부대비용 통일(`web/engine.js:4165`) 및 HTML UI 정리(`web/index.html:588, 635, 720, 725`):**
   - 전세 부대비용 버퍼를 탭 3(`100만 원`)과 통일(또는 법정 중개보수 상한 0.3~0.4% 동적 계산)하고, `web/index.html` 탭 7의 원시 백틱 3곳을 `<code>` 태그로 교체하며, `imjOfficialPrice` 라벨을 `imjPropType`에 따라 동적 갱신(기준시가/KB시세/공시가격 구분)하라.
   - `web/test_engine.js`에 신규 회귀 테스트(기본 프리셋 `seedMoney 3,000만` Sample A·B, `pre_hire`/`2026_under_1m`, `companyType='large'`, `DROP` 순위 격리, `officetel_kb` 프롬프트 분기)를 추가하라.

---

## 5. 최종 판정

**VERDICT: REINVESTIGATE_REQUIRED**

> **판정 사유 요약:** `P10` 30대 체크리스트 스키마(`RF-01~05`, `CK-01~25`) 및 기존 `evaluateEligibility`의 기본 소득·보증금 경계값은 정합하나, 신규 탭 7 핵심 연산(`evaluateImjangProperty`, `compareImjangProperties`, `buildBrowserImjangPrompt`)과 UI(`app.js`)에서 ① **기본 웹 프리셋(`3,000만`) Sample A(서울시 이자지원 90%) 및 Sample B(반전세) 자가모순 `-11점` 감점·허위 HUG 특약보증료 오부과**, ② **재직 1개월 미만(`pre_hire`·`2026_under_1m`) `S등급` 오판 및 무소득자 시중은행 2억 원 승인**, ③ **`#03` 보증부월세대출·HF 특례 요건·버팀목 중기우대 라벨 오기**, ④ **`RF-01/02` HUG 통과 모순·탭 2 이관 누락·`DROP(64점)` 순위 역전**, ⑤ **오피스텔 `realtyprice.kr` 오안내 및 자치구 혜택(`#87~#103`) 정적 오표시** 등 정책·법령·자격심사 핵심 결함이 다수 확인되어 로직 수정 및 회귀 테스트 보강 후 재검증이 필수적입니다.
