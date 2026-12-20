# WEB_IMJANG 검토 보고서 — R4 (신규입사·실무현실검증관)

- **검토 기준일:** 2026-12-20 (대상 시뮬레이터 기준일: 2026-12-19)
- **검토 대상:** `web/index.html` (탭 7 및 탭 2·5 연동부), `web/styles.css` (탭 7·반응형·`@media print`), `web/app.js` (탭 7 상태·저장·전송·복사 로직), `web/engine.js` (`IMJANG_SAMPLE_PRESETS` 3종·`evaluateImjangProperty`·`compareImjangProperties`·`buildBrowserImjangPrompt`)
- **검증 관점:** 1997년생(만 29세)·연봉 4,500만 원(식대 월 20만 비과세 시 보수월액 355만 원)·중소기업 신규 입사자가 **입사 직전(`pre_hire`)~재직 1개월 미만(`2026_under_1m`)** 및 **스마트폰 야외 현장 임장·인쇄·PC 가상임장** 실전에서 겪는 오판·데이터 유실·UX 파손 여부 전수 검증

---

## 1. 검토 페르소나 및 검증 범위

- **페르소나:** **R4 — 신규입사·실무현실검증관**
- **핵심 검증 항목 (6대 실전 축):**
  1. **재직 1개월 미만(`pre_hire` / `2026_under_1m`) 대출 제한 반영 여부:** `evaluateImjangProperty()` 및 탭 7 판정 배너·KPI에 1개월 만근 급여명세서(직인) 미확보로 인한 청년전용 버팀목·서울시 이자지원 실행 불가/제한 경고가 반영되는지, 예시 3종(염창·영등포구청·신림) 산출이 신규입사자 현실과 정합한지 검증.
  2. **탭 2 정밀 권리분석 전송 시 상태 초기화 무결성:** `btnImjangSendToHug` 클릭 시 탭 2의 5개 위험 체크박스(`chkTrust`, `chkIllegal`, `chkGeunSaeng`, `chkRegLandlord`, `chkCorpLandlord`)가 오염 없이 초기화·동기화되는지 검증.
  3. **스마트폰 현장 터치 UX:** 360~390px 모바일 뷰포트에서 터치 타겟(44px 이상), iOS Safari 16px 미만 자동확대 방지, 오터치로 인한 데이터 삭제 방지(`confirm`), 체크 시 DOM 재생성으로 인한 포커스·스크롤 튐, 야외 접속 안내의 현실성 검증.
  4. **`localStorage` 저장 안정성:** `sweet_home_imjang_v1` 스키마 방어, 사생활 보호/인앱 브라우저 무음 실패, 탭 1 스펙 미저장에 따른 새로고침 후 점수 변동, PC↔스마트폰 데이터 이동성(Export/Import) 검증.
  5. **인쇄(`@media print`) 실용성:** 탭 7 현장 임장지 PDF/종이 출력 시 111건 정책 원장 포함 전체 탭 출력 폭탄 여부, 탭 7 내 인쇄 버튼 유무, A/B/C 3매물 일괄 출력 가능성 및 페이지 분할(`break-inside`) 검증.
  6. **`/browser` 가상임장 프롬프트 복사 실용성:** `buildBrowserImjangPrompt()`의 문법·매물유형별 포털 정합성(공시가격 알리미 vs 홈택스 기준시가 vs KB부동산), HTTP LAN IP 환경의 클립보드 복사 실패 처리, 도로명 주소/실제 단지명 특정 가능성 검증.

---

## 2. 실행한 검증 도구/명령어 및 결과 증적

| 순번 | 실행 명령어 요약 | 목적 | 실제 실행 결과 증적 |
| :---: | :--- | :--- | :--- |
| 1 | `node /home/ywlee/SWEETHOME/web/test_engine.js` | 기존 40개 단위 테스트 통과 여부 및 테스트 공백 확인 | `ALL 40 TESTS PASSED!` (단, Test 36은 `seedMoney: 45000000` 고정으로 기본 프리셋 3,000만·`pre_hire`·`2026_under_1m` 검증 전무) |
| 2 | `node -e "... compareImjangProperties(IMJANG_SAMPLE_PRESETS, prof)"` (6개 프로필: `default_2026_full`, `under_1m_3000`, `under_1m_5000`, `pre_hire_1000`, `pre_hire_5000`, `large_5000`) | 재직 1개월 미만·입사 직전·대기업·기본 종잣돈(3,000만) 시 점수·대출·경고 실측 | **`under_1m_5000` Sample A = `S_RECOMMEND 91점` (`2.6%`, 경고 0건, `hasLoanWarningField: false`)**, **`pre_hire_5000` Sample A = `S_RECOMMEND 91점` (`2.2%`, `월 366,976원`으로 만근 재직자보다 월 48,000원 저렴하게 표시 + `청년전용 버팀목 (+중기우대)` 오라벨)**, **`large_5000` Sample A = `2.9%`인데 `+중기우대` 오라벨**, **`default_2026_full` Sample A = `서울시 이자지원 1.62억` 자동전환 → `CAUTION_PASS` 24/35점(-11점)인데 UI에 경고 미노출** |
| 3 | `node -e "... btnImjangSendToHug / analyzePropertySafety / DOM counts"` | 탭 2 전송 체크박스 초기화 누락·오염 판정 시뮬레이션·인쇄 대상 요소 수·`confirm()` 유무 계측 | `chkTrust/chkIllegal/chkGeunSaeng handled? false`, 잔존 `chkTrust=true` 시 Sample A가 `SAFE_PASS(19,800만)` → **`REJECT(0만)` 오판정**; 인쇄 시 강제 노출 탭 **7개 전체(탭 6 원장 111행 + 포털 카드 39+8개)**; `#tab-imjang` 내 인쇄 버튼 `false`; `confirm()` 호출 **0건**; `loadImjangSlots` 요소 타입 검증 `false` |
| 4 | `node -e "... buildBrowserImjangPrompt(...)"` (샘플 A/B/C + `youth_private` + `apartment`) | `/browser` 프롬프트 실제 생성 문자열 전수 검사 | `youth_private`에서 **`...확인하고, (※ ...)` 문장 미종결 버그** 확인; `officetel_kb`·`officetel_base`·`apartment` 전부에 **`부동산공시가격 알리미(realtyprice.kr) 기준 공시가격 126%` 오지정** 확인 |
| 5 | `python3 -c "... Decimal ..."` | 기준 스펙(4,500만·식대 20만) 및 샘플 A·B·C 수치 정밀 검산 | 과세 보수월액 `3,550,000원`, Sample A `cap90=198,000,000원(부채비율 90.91%)`, 버팀목 2.6% 월이자 `312,000원` vs `pre_hire` 2.2% `264,000원`(차액 `48,000원`), Sample B 안심대출 한도 `89,280,000원` < 엔진 추정 `96,000,000원`(초과 `6,720,000원`), Sample C 다가구 선순위 `12.35억 / 15.4억 = 80.19%`(한도 12.32억 대비 `300만` 초과) 일치 확인 |
| 6 | `python3 -c "..."` (`styles.css` `@media`·폰트·패딩 추출) + `grep -nE "vertexaisearch\|grounding-api-redirect\|서울주택도시공사\|http://"` | 모바일 CSS 브레이크포인트·터치 타겟·금지 URL 패턴 스캔 | `@media`는 `900px`·`720px`·`print` 3종뿐(≤600px 전무), 입력창 `0.92rem`(<16px), `.btn` `8px 14px`, `.quality-item` `7px 10px`; 금지 패턴 0건(`http://localhost:8000/web/` 안내 1건만 정상 존재) |
| 7 | `curl -sIL` / `curl -sL --max-time 6` (탭 7 포털 9개 URL) | 탭 7 바로가기·프롬프트 공식 URL 응답 점검 | `map.kakao.com`·`map.naver.com`·`rt.molit.go.kr`·`realtyprice.kr`·`1in.seoul.go.kr`·`soco.seoul.go.kr`·`housing.seoul.go.kr`(GET) `200 OK`; `eais.go.kr`(307)·`iros.go.kr`(000)는 관공서 봇·TLS 차단 환경 응답(URL 자체 오타 없음) |

---

## 3. 원문 인용 대조 및 팩트/수치 검증 내역

### 3-1. 재직 1개월 미만(`pre_hire` / `2026_under_1m`) 대출 제한 미반영 및 오라벨링 (`web/engine.js`, `web/app.js`)

- **원문 인용 (`web/engine.js` L4078~4106):**
  ```js
  const canBeotimmok =
    eligibility.beotimmokStatus !== 'FAIL' && eligibility.beotimmokLimit > 0;
  const canSeoul =
    eligibility.seoulInterestStatus !== 'FAIL' && eligibility.seoulInterestLimit > 0;
  ...
  loanTrackName = '청년전용 버팀목 (+중기우대)'; // L4096, L4101
  ```
- **원문 인용 (`web/app.js` L858~876):**
  ```js
  const reasonParts = [];
  if (activeEval.safety.verdict === 'REJECT') {
    reasonParts.push(`HUG 보증 거절(${activeEval.safety.blockers.join(' / ')})`);
  }
  if (activeEval.redFlagCount > 0) {
    reasonParts.push(`즉시 탈락 레드플래그 ${activeEval.redFlagCount}건(${activeEval.redFlags.join(', ')})`);
  }
  if (activeEval.wastedRentCreditAnnual > 0 && activeEval.monthlyRent > 0) {
    reasonParts.push(
      `중기 90% 감면으로 월세 세액공제 연 ${fmtWon(activeEval.wastedRentCreditAnnual)} 소멸 반영`
    );
  }
  ```
- **대조 및 실측 검증:**
  1. `evaluateEligibility()` (`web/engine.js` L470~476, L496~501)는 `pre_hire`와 `2026_under_1m`에 대해 청년버팀목·서울시 이자지원을 `'WARN'`으로 판정하고 "온전한 1개월 만근 급여명세서(직인) 확보 전에는 접수 불가 → P7 브릿지(2~3개월) 선행" 경고를 생성한다. 그러나 `evaluateImjangProperty()`는 `!== 'FAIL'`만 체크해 `'WARN'`을 `'PASS'`와 완전히 동일하게 처리하며, 반환 객체(L4215~4245)에 대출 시기 경고 필드가 아예 없다.
  2. 결과적으로 **재직 1개월 미만(`2026_under_1m`, 종잣돈 5,000만)** 사용자가 염창역 오피스텔 A를 평가하면 만근 완료자(`2026_hired_full`)와 1원 단위까지 동일한 **`S등급 · 강력 추천 (91점)` / `청년전용 버팀목 (+중기우대) 2.60% · 14,400만 원` / 경고 0건**이 표시된다.
  3. **입사 직전(`pre_hire`, 종잣돈 5,000만)** 사용자는 무소득(0원) 구간 기본금리 연 `2.20%`가 적용되어 오히려 만근 재직자(`2.60%`, 월 414,976원)보다 월 48,000원 저렴한 **`366,976원` + `S등급 (91점)`**이 표시되고, 중기우대(-0.3%p)를 적용받지 않았음에도 `청년전용 버팀목 (+중기우대)`로 잘못 표기된다. 대기업(`companyType: 'large'`, 연 `2.90%`)에서도 동일하게 `(+중기우대)`가 하드코딩 출력된다.
  4. **기본 프리셋(`default`, 종잣돈 3,000만 → 가용 2,800만)**으로 앱을 처음 열었을 때의 연쇄 왜곡도 발견되었다. Sample A(1.8억)의 버팀목 자기자본(3,600만)이 가용 종잣돈(2,800만)을 초과하므로 자동으로 `서울시 청년 이자지원 (한도 우위) 16,200만 (90%)`이 선택되는데, 이 1.62억을 그대로 `analyzePropertySafety()`(L4117~4136)에 넘기면서 `대출 예정액(16,200만)이 보증금의 80%(14,400만)를 초과합니다` 경고가 발동해 **안전한 매물의 `safety.verdict`가 `CAUTION_PASS`(권리안전 24/35점, -11점 감점)**로 하락한다. Sample B(영등포구청 반전세 1.2억/35만) 역시 엔진이 반전세 HUG 안심대출 한도(`(1.2억-840만)×80% = 8,928만`)를 무시하고 `9,600만`을 입력해 스스로 `CAUTION_PASS`(-11점)를 유발하는데, 정작 `app.js` L858~876이 `safety.warnings`를 배너에 출력하지 않아 사용자는 왜 권리안전이 35점이 아닌 24점인지 화면에서 알 수 없다.

### 3-2. 탭 2 전송(`btnImjangSendToHug`) 시 `chkTrust` / `chkIllegal` / `chkGeunSaeng` 초기화 누락 (`web/app.js`, `web/index.html`)

- **원문 인용 (`web/index.html` L247~253 — 탭 2 위험 체크박스 5종):**
  ```html
  <label class="checkbox-item"><input type="checkbox" id="chkTrust" /> 신탁등기 물건</label>
  <label class="checkbox-item"><input type="checkbox" id="chkIllegal" /> 위반건축물 표기</label>
  <label class="checkbox-item"><input type="checkbox" id="chkGeunSaeng" /> 근린생활시설(근생)</label>
  <label class="checkbox-item"><input type="checkbox" id="chkRegLandlord" /> 등록임대사업자 매물</label>
  <label class="checkbox-item"><input type="checkbox" id="chkCorpLandlord" /> 법인 임대인</label>
  ```
- **원문 인용 (`web/app.js` L1294~1312):**
  ```js
  $('btnImjangSendToHug').addEventListener('click', () => {
    ...
    $('chkRegLandlord').checked = Boolean(cur.isRegisteredLandlord);
    $('chkCorpLandlord').checked = Boolean(cur.isCorpLandlord);
    renderAll();
    const hugTabBtn = $('tab-btn-hug');
    if (hugTabBtn) hugTabBtn.click();
  });
  ```
- **대조 및 실측 검증:**
  - `chkTrust`, `chkIllegal`, `chkGeunSaeng` 3개 체크박스 초기화 코드가 **완전히 누락**되어 있다(보증 기간 `propDays`도 이전 수정값이 남음).
  - Node 시뮬레이션 결과, 사용자가 앞서 탭 2에서 다른 빌라를 검토하며 `chkTrust`(신탁등기)를 체크한 뒤 탭 7에서 안전한 **매물 A(염창역 오피스텔, KB 2.2억 / 보증금 1.8억)**를 탭 2로 전송하면 `SAFE_PASS (최대 안전 보증금 19,800만 원)`가 아니라 **`REJECT (최대 안전 보증금 0만 원 · 신탁등기 물건)`**로 치명적 오판정이 발생한다.
  - 반대로 탭 7에서 `RF-01`(위반건축물·근생) 또는 `RF-02`(신탁등기·압류)가 체크된 매물을 탭 2로 보낼 때도 `evaluateImjangProperty()`(L4128~4130)는 `isTrust: false, isIllegal: false, isGeunSaeng: false`로 고정 계산하고 탭 2 전송 시에도 안내 없이 넘어가므로 권리 위험 연계성이 끊어진다.

### 3-3. 스마트폰 현장 터치 UX 및 `localStorage` 저장 안정성 (`web/styles.css`, `web/app.js`, `web/index.html`)

- **원문 인용 (`web/styles.css` L206~236, L368~377, L644~681):**
  - L215: `.form-group input[..., select, textarea] { font-size: 0.92rem; }` (약 `14.72px < 16px` → iOS Safari 포커스 시 화면 강제 확대)
  - L225~236: `.form-row`, `.checkbox-grid` 모두 `grid-template-columns: 1fr 1fr;` 고정 (≤600px 1열 전환 브레이크포인트 전무)
  - L369, L648, L674: `.btn { padding: 8px 14px; font-size: 0.84rem; }` (높이 약 33px), `.redflag-item { padding: 9px 11px; }`, `.quality-item { padding: 7px 10px; font-size: 0.82rem; }` — WCAG/HIG 최소 터치 타겟(44px) 미달 및 체크박스 크기 확대 미적용
- **원문 인용 (`web/app.js` L770~788, L910~971, L1261~1292):**
  - L1261~1292: `btnImjangLoadSamples`(전체 A/B/C 3개 슬롯 덮어쓰기)와 `btnImjangResetSlot`(현재 슬롯 초기화) 모두 **`confirm()` 확인 절차 0건**. 스마트폰 좁은 화면의 `.imjang-slot-bar`에서 `매물 C 편집` 바로 옆 버튼 오터치 1회로 3시간 현장 기록 전체가 복구 불가 증발한다.
  - L911, L939 & L1240~1258: 체크박스 1회 탭 또는 텍스트 1글자 입력(`input`+`change` 중복 리스너)마다 `rfWrap.innerHTML = ''` 및 `qWrap.innerHTML = ''`로 30개 체크리스트 DOM을 전면 파괴·재생성해 모바일 포커스 상실·스크롤 점프·한글 IME 버벅임을 유발한다.
  - L772~788: `loadImjangSlots()`가 `Array.isArray(raw) && raw.length === 3`만 확인해 원소 손상(`[null, {}, {}]`) 시 `syncImjangFormFromSlot`에서 `TypeError` 크래시가 발생하며, `saveImjangSlots()`는 `catch (_)` 무음 처리로 사생활 보호 모드/카카오톡 인앱 브라우저 저장 실패를 사용자에게 알리지 않는다. 또한 탭 1 스펙(연봉·종잣돈·입사일)은 `localStorage`에 저장되지 않아 현장 새로고침 시 A/B/C 대출 트랙과 점수가 기본값으로 급변한다.
- **원문 인용 (`web/index.html` L588):**
  > `"야외 모바일 현장에서는 실내 Wi-Fi LAN IP·정적 배포 URL로 열거나 본 페이지를 인쇄/PDF 저장해 병행하세요."`
  - **현실성 모순:** 야외 현장(염창·영등포·신림)에서는 집 PC의 사설 실내 Wi-Fi LAN IP(`192.168.x.x`)에 이동통신(5G/LTE)으로 접속할 수 없다. 또한 PC 사전임장 데이터를 스마트폰으로 옮기는 JSON 내보내기/불러오기 기능이 없어 기기 간 `localStorage` 단절을 해소할 방법이 없다.

### 3-4. 인쇄(`@media print`) 실용성 검증 (`web/styles.css`, `web/index.html`)

- **원문 인용 (`web/styles.css` L703~714):**
  ```css
  @media print {
    .preset-bar, .tabs, .btn-row, .ledger-filter-bar, .imjang-slot-bar {
      display: none !important;
    }
    .tab-panel {
      display: block !important;
    }
  }
  ```
- **대조 및 실측 검증:**
  1. `.tab-panel { display: block !important; }` 때문에 탭 7에서 현장 임장 스코어카드만 PDF/인쇄하려 해도 **숨겨진 탭 1~6 전체가 강제 전개되어 탭 6의 111건 정책 마스터 원장 테이블 + 30셀 매트릭스 + 포털 카드 47개(정적 39 + 동적 8)**까지 수십 페이지가 한꺼번에 인쇄된다.
  2. `web/index.html` L588에서 "본 페이지를 인쇄/PDF 저장해 병행하세요"라고 안내하지만, 정작 `#tab-imjang` 내부에는 인쇄 버튼이 없다(`btnPrint`는 탭 5 L420에만 존재).
  3. 인쇄 시 현재 편집 중인 1개 슬롯(A/B/C 중 택1)의 체크리스트만 DOM에 존재해 3개 매물 현장지를 한 번에 인쇄할 수 없고, `.card`·`.quality-item`·`tr`에 `break-inside: avoid` 및 `.grid-2` 1열 전환, `print-color-adjust: exact`가 빠져 인쇄 시 카드 잘림·2열 압축·색상 소실이 발생한다.

### 3-5. `/browser` 가상임장 프롬프트 복사 실용성 검증 (`web/engine.js`, `web/app.js`, `web/index.html`)

- **원문 인용 (`web/engine.js` L4289~4293):**
  ```js
  const extraPortal = isYouth
    ? ' ④ 서울시 청년안심주택 SOCO(https://soco.seoul.go.kr/youth/main/main.do)에서 해당 단지의 공공/민간 구분 및 HUG 임대보증금보증 가입 이력을 확인하고,'
    : '';
  return `/browser "${label}${memo}" ... ③ 부동산공시가격 알리미(https://www.realtyprice.kr) 기준 공시가격 126% 통과 여부를 점검해줘.${extraPortal} (※ 로봇 방지 CAPTCHA가 나타나면 우회하지 말고 멈춰서 사용자에게 알려줘.)`;
  ```
- **원문 인용 (`web/app.js` L1314~1335):**
  ```js
  const done = () => {
    const orig = btn.textContent;
    btn.textContent = '복사 완료! 채팅창에 붙여넣으세요';
    setTimeout(() => { btn.textContent = orig; }, 1800);
  };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(txt).then(done).catch(() => {
      $('imjangBrowserPrompt').select();
      document.execCommand('copy');
      done();
    });
  }
  ```
- **대조 및 실측 검증:**
  1. **`youth_private` 문장 끊김 버그:** 실행 결과 `"③ ... 점검해줘. ④ 서울시 청년안심주택 SOCO(...)에서 ... 가입 이력을 확인하고, (※ 로봇 방지 ...)"`처럼 `점검해줘.` 뒤에 종결어미 없는 쉼표 절이 붙어 비문이 된다.
  2. **매물 유형별 공식 조회 포털 오지정:** 샘플 A(`officetel_kb`, KB시세 90%), 샘플 B(`officetel_base`, 국세청 기준시가 126%), 아파트(`apartment`, KB시세 90%) 모두에 무조건 **`부동산공시가격 알리미(realtyprice.kr) 기준 공시가격 126%`**를 지시한다. 실무상 오피스텔 기준시가는 **국세청 홈택스(`https://www.hometax.go.kr`)**, KB시세 하위평균가 90%는 **KB부동산(`https://kbland.kr`)**을 조회해야 한다(하단 `imjangPortalLinks` 8종 L1010~1019에도 홈택스·KB부동산 누락).
  3. **비보안 HTTP 접속 시 복사 실패 미감지 및 버튼 텍스트 오염:** LAN IP(`http://192.168.x.x:8000/web/`) 접속 시 비보안 컨텍스트로 `navigator.clipboard`가 차단되며, fallback `document.execCommand('copy')`의 반환값(`boolean`)을 검사하지 않고 실패해도 `"복사 완료!"`를 표시한다(iOS `readonly` textarea는 `setSelectionRange(0, txt.length)` 필요). 또한 1.8초 내 연속 2회 클릭 시 `orig`가 `'복사 완료! 채팅창에 붙여넣으세요'`로 덮어씌워져 버튼 문구가 영구 고정된다.
  4. **주소 미특정 한계:** 별도 `도로명 주소/지번` 입력 칸이 없어 예시 3종처럼 추상적 별칭(`염창역 1·2번 출구 오피스텔 A`) 상태로 `/browser`를 실행하면 실거래가·공시가격 조회 대상 건물을 특정할 수 없다.

### 3-6. 긍정 확인 사항 (정상 구현 확인)
- 2026년 기준 수치(과세 보수월액 355만 원, 도시근로자 100% 3,813,363원 / 120% 4,576,036원, 중위 150% 3,846,357원 / 60% 1,538,543원, 순자산 3.45억, 자동차 4,542만, 버팀목 1.5억·연 2.6%, 서울시 이자지원 5,000만·2억) 및 P10 30대 체크리스트(`RF-01~05` + `CK-01~25` 각 4점 = 100점, 80 PASS / 68~76 HOLD / ≤64 DROP) 연동은 정확하다.
- 샘플 B(영등포구청 반전세 1.2억/35만)의 중기 90% 감면 하 월세 세액공제 실환급(`283,110원`)·소멸액(`502,290원`) 반영과 샘플 C(신림 다가구)의 공실 3호실 최우선변제금 `1.65억` 자동 합산 → `80.19%` 초과 `CONTRACT_FORBIDDEN` 최하위 격리 로직은 수치·실무 모두 우수하다.

---

## 4. 발견된 문제점 / 보완·재조사 권고사항

| 우선순위 | 영역 | 문제 요약 | 구체적 수정 권고안 |
| :---: | :--- | :--- | :--- |
| **P0 (필수)** | `engine.js` · `app.js` | 재직 1개월 미만(`pre_hire` / `2026_under_1m`) 시 임장 매물 대출 불가/제한 경고 누락 + `pre_hire`·`large`에 `(+중기우대)` 오라벨 | ① `evaluateImjangProperty()` 반환값에 `loanStatus`·`loanWarnings[]` 추가(`pre_hire`/`2026_under_1m` 시 `"1개월 만근 급여명세서(직인) 미확보 — 버팀목·이자지원 즉시 실행 불가/제한, P7 브릿지 선행 및 수탁은행 사전상담 필수"` 명시, 필요 시 등급 상한 `B_HOLD` 또는 `조건부` 배지 부여). ② `loanTrackName`을 `bSmeDiscount > 0` 여부(`sme`/`midsize` & `!pre_hire`)에 따라 동적 분기(`청년전용 버팀목` vs `+중기우대` vs `+중견우대`). ③ `imjangVerdictBanner`에 `safety.warnings`와 `loanWarnings`를 모두 노출. |
| **P0 (필수)** | `app.js` | `btnImjangSendToHug` 클릭 시 `chkTrust`·`chkIllegal`·`chkGeunSaeng` 초기화 누락으로 이전 매물 상태 오염(`SAFE_PASS` → `REJECT`) | `btnImjangSendToHug` 핸들러(L1294~1312)에 `$('chkTrust').checked = false; $('chkIllegal').checked = false; $('chkGeunSaeng').checked = false; $('propDays').value = '730';` 추가. 해당 슬롯에 `RF-01`/`RF-02`가 체크돼 있었다면 탭 2 상단에 `"임장 레드플래그(RF-01/RF-02)가 체크된 매물입니다. 등기부·건축물대장 항목을 직접 체크해 재검증하세요"` 안내 표시. |
| **P0 (필수)** | `engine.js` | 기본 프리셋(종잣돈 3,000만) Sample A의 서울시 이자지원 90% 전환 및 Sample B 반전세 9,600만 추정이 `safety.warnings`를 유발해 권리안전 점수 -11점(35→24) 오감점 | ① 반전세(`monthlyRent > 0`) 버팀목 추정 시 HUG 안심대출 월세 차감 상한(`Math.floor(Math.max(0, deposit - monthlyRent * 24) * 0.8)`) 반영 또는 HF 경로 병기. ② 서울시 이자지원(90%) 선택으로 인한 `loanAmount > 80%` 안내 경고를 매물 자체의 권리 결함 감점(`safetyScore = 24`)과 분리하거나, UI에 경고 사유를 명확히 출력. |
| **P1 (중요)** | `styles.css` · `index.html` · `app.js` | `@media print`가 7개 탭 전체(탭 6 111건 원장 포함)를 강제 인쇄 + 탭 7 인쇄 버튼 부재 + 페이지 잘림 | ① 탭 7 상단에 **"현재 매물 임장표 인쇄 / PDF"** 버튼 추가, 인쇄 시 `body.print-active-only` 클래스로 **현재 활성 탭(`#tab-imjang`)만 출력**되도록 분리(전체 보고서 인쇄는 탭 5 버튼 유지). ② `@media print`에 `.grid-2 { grid-template-columns: 1fr; }`, `.card, .redflag-item, .quality-item, tr { break-inside: avoid; }`, `#imjangBrowserPrompt, #imjangPortalLinks` 숨김, `print-color-adjust: exact` 추가. |
| **P1 (중요)** | `styles.css` · `app.js` · `index.html` | 스마트폰 현장 터치 UX 결함(44px 미달, iOS 16px 미만 줌, 오터치 즉시 삭제, 매 입력 30개 DOM 재생성) 및 `localStorage` 안전성 부족 | ① `btnImjangLoadSamples`·`btnImjangResetSlot`에 `window.confirm(...)` 추가. ② `@media (max-width: 600px)` 추가: 입력창 `font-size: 16px`, `.form-row`/`.checkbox-grid` 1열 전환, `.btn`/`.redflag-item`/`.quality-item` `min-height: 44px`, 체크박스 `width: 20px; height: 20px;`, 숫자 입력에 `inputmode="numeric"`. ③ 체크박스 변경 시 30개 DOM 재생성 대신 해당 체크박스 클래스·배너·비교표만 부분 갱신. ④ `loadImjangSlots()` 원소 유효성 검증 + `saveImjangSlots()` 실패 시 경고 배너 + JSON 내보내기/불러오기(PC↔스마트폰 연동) 추가 + L588의 `"야외 모바일 현장에서는 실내 Wi-Fi LAN IP"` 모순 문구를 `"야외 현장은 정적 배포 URL 또는 PDF 출력본·JSON 백업 활용(실내 Wi-Fi는 LAN IP 가능)"`으로 수정. |
| **P1 (중요)** | `engine.js` · `app.js` | `/browser` 프롬프트 `youth_private` 비문(`확인하고,`), 오피스텔/아파트 포털 오지정(`realtyprice.kr`), HTTP 복사 실패 미감지 및 연속클릭 텍스트 오염 | ① `youth_private` 절을 `"④ ... 이력을 함께 확인해줘."` 형태로 문장 완결 수정. ② `propertyType`에 따라 ③번 지시문을 분기(`officetel_base` → 홈택스 기준시가 126%, `officetel_kb`/`apartment` → KB부동산 하위평균가 90%, `villa`/`dagagu` → 공시가격 알리미 126%)하고 하단 포털 카드에 홈택스·KB부동산 추가. ③ `btnCopyBrowserPrompt`에서 `orig` 고정 상수 사용 + `execCommand('copy')` 반환값 확인(실패 시 `"수동 복사(Ctrl+C/길게 누르기)"` 안내) + iOS `setSelectionRange(0, txt.length)` 보강. ④ 매물 입력에 `도로명 주소 / 실제 단지명` 안내 보강. |

---

## 5. 최종 판정

핵심 도메인 기준(2026·2027 소득·자산·HUG 126%/60%/80%·중기 90% 감면 월세 소멸·P10 30대 체크리스트)의 계산 골격은 검증되었으나, **재직 1개월 미만(`pre_hire`/`2026_under_1m`) 대출 실행 제한 경고 누락**, **탭 2 전송 시 `chkTrust`/`chkIllegal`/`chkGeunSaeng` 초기화 누락에 따른 `REJECT` 오판정 버그**, **인쇄 시 111건 정책 원장 포함 7개 탭 전체 출력**, **모바일 오터치 즉시 삭제·iOS 줌·터치 타겟 미달**, **`/browser` 프롬프트 비문 및 오피스텔·아파트 포털 오지정** 등 신규 입사자의 실전 임장에서 직결되는 코드·UX 결함이 다수 확인되어 패치 후 재검증이 필요합니다.

**VERDICT: MINOR_FIX**
