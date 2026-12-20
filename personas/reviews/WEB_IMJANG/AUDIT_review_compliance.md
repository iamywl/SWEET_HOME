# `WEB_IMJANG` 검토 이행 감사 보고서 (Review Compliance Audit)

- **감사 대상:** `/home/ywlee/SWEETHOME/web/` (`engine.js`, `index.html`, `styles.css`, `app.js`, `test_engine.js` — 신규 탭 7 현장 임장 스코어카드·매물 A/B/C 비교·`/browser` 가상임장 포함) 독립 검토 서브에이전트 6인 (`R1`~`R6`)
- **감사 일시:** 2026-12-20
- **감사 수행자:** Review Compliance Auditor (`review-compliance-auditor`, Conversation ID: `dab0701d-2f64-44be-b506-2def9288e3b6`)
- **감사 절차 및 교차 검증 방법:**
  1. 6개 검토 서브에이전트 `transcript.jsonl` 전수 Python 파싱(`read_file` 열독 파일·행 범위·`ByteOffset`, `run_command` 명령·도구 분류·동기/백그라운드 종료코드·성공률, `search_web` 쿼리·성공률, `write_file`/`edit_file`/`git` 무결성 감사)
  2. 6개 검토 보고서([`R1_review.md`](file:///home/ywlee/SWEETHOME/personas/reviews/WEB_IMJANG/R1_review.md)~[`R6_review.md`](file:///home/ywlee/SWEETHOME/personas/reviews/WEB_IMJANG/R6_review.md)) `read_file` 전문 완독 및 정량 지표 추출(라인 수, 파일·라인 참조 밀도, `VERDICT:` 라인)
  3. 대상 소스코드 5종(`web/engine.js` 4,318L, `web/index.html` 745L, `web/styles.css` 714L, `web/app.js` 1,386L, `web/test_engine.js` 1,238L) 대비 **표본 24건(검토자당 4건 × 6인)** 인용 구절·행 번호 직접 대조
  4. 6개 보고서 전 15쌍($\binom{6}{2}=15$) 단어 토큰 기반 **4-gram / 5-gram Jaccard 유사도** (및 문자 5-gram 보조 유사도) 산출

---

## 1. 종합 감사 판정표 (R1~R6 개별 PASS/FAIL)

| 검토자 | 배정 페르소나 | `conversationId` | 기준 A (`read_file` 원문 열독) | 기준 B (검증 도구 실실행) | 기준 C (리뷰 분량·인용·`VERDICT`) | 기준 D (독립성·관점 충실성) | 최종 판정 |
| :---: | :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| **R1** | 정책법령·자격심사관 | `cec7cc44-b4b6-4613-b38f-c6ad69b8ecfc` | **PASS** (17/17, `web/` 4종 완독 + `P10`) | **PASS** (`run_command` 13회, `exit=0` 11/13 · 84.6%) | **PASS** (214줄, 표본 인용 4/4·행 4/4, `REINVESTIGATE_REQUIRED`) | **PASS** (최대 4g `2.94%` / 5g `1.99%`) | **PASS** |
| **R2** | 금융세무·수치검산관 | `d6f2325b-fbef-4776-8063-39e4250dab12` | **PASS** (12/12, `web/` 4종 완독) | **PASS** (`run_command` 5회, `exit=0` 5/5 · 100%, `python3 Decimal` 3회) | **PASS** (215줄, 표본 인용 4/4·행 2/4*, `MINOR_FIX`) | **PASS** (최대 4g `1.97%` / 5g `1.42%`) | **PASS** |
| **R3** | 보증리스크·전세사기감시관 | `4a09922b-a185-449b-a296-4972f85d5e86` | **PASS** (14/14, `web/` 4종 핵심·전수 + `P10`) | **PASS** (`run_command` 11회, `exit=0` 10/11 · 90.9%) | **PASS** (255줄, 표본 인용 4/4·행 4/4, `REINVESTIGATE_REQUIRED`) | **PASS** (최대 4g `2.94%` / 5g `1.94%`) | **PASS** |
| **R4** | 신규입사·실무현실검증관 | `37329cfc-b3a9-4fc0-983c-55564fcb7a88` | **PASS** (9/9, `web/` 5종 전수·핵심) | **PASS** (`run_command` 18회, `exit=0` 18/18 · 100%) | **PASS** (181줄, 표본 인용 4/4·행 4/4, `MINOR_FIX`) | **PASS** (최대 4g `2.32%` / 5g `1.67%`) | **PASS** |
| **R5** | 여의도·선릉 통근·단지·시세검증관 | `5d699476-39ab-48ed-9596-5c7fe0d03ba1` | **PASS** (13/13, `web/` 4종 + `P10`·`P6`) | **PASS** (`run_command` 7/7 · 100% + `search_web` 12/12 · 100%) | **PASS** (168줄, 표본 인용 4/4·행 0/4*, `MINOR_FIX`) | **PASS** (최대 4g `2.53%` / 5g `1.99%`) | **PASS** |
| **R6** | 링크무결성·보안·구조검증관 | `55a4e55a-8a30-4d99-b1f6-4fdcbd3361fb` | **PASS** (13/13, `web/` 5종 100% 완독) | **PASS** (`run_command` 15회, `exit=0` 14/15 · 93.3%, `curl` 3·`grep` 1 + `search_web` 1/1) | **PASS** (177줄, 표본 인용 4/4·행 4/4, `MINOR_FIX`) | **PASS** (최대 4g `1.86%` / 5g `1.09%`) | **PASS** |

- **파일·저장소 무결성 감사:** 6인 전원 `write_file`은 각자 배정된 `/home/ywlee/SWEETHOME/personas/reviews/WEB_IMJANG/R<m>_review.md` 정확히 1회만 호출했고, `edit_file` 호출 **0건**, 변경성 `git` 명령 **0건**(R4 `s52` 및 R5 `s44`는 읽기 전용 `git status`만 실행) 확인.
- \*주: R2·R5의 일부 행 번호 오프셋 원인은 `read_file` 미번호 열람 시 목측 추정으로 확인되었으며, 인용된 코드 구절·심볼·실측 수치는 100% 원문과 일치함(상세 분석 §2-3 참조).

---

## 2. 기준별 상세 감사 증적

### 2-1. [기준 A] `transcript.jsonl` 파싱 — `read_file` 열독 범위 검증

| 검토자 | `read_file` (성공/총) | `web/engine.js` (4,318L) | `web/index.html` (745L) | `web/styles.css` (714L) | `web/app.js` (1,386L) | `web/test_engine.js` (1,238L) | 추가 교차 대조 문서 | 판정 |
| :---: | :---: | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| **R1** | **17/17** | 7회 (L1~4318 **전수** + L4165~4275 재확인) | 2회 (L1~745 `ByteOffset=46078` **전수**) | — | 3회 (L1~1386 **전수** + L845~877 재확인) | 2회 (L1~1238 **전수**) | `P10` 전수 (3회, `ByteOffset=46080`) | **PASS** |
| **R2** | **12/12** | 6회 (L1~4318 **전수**) | 2회 (L1~745 `ByteOffset=46078` **전수**) | — | 2회 (L1~1386 **전수**) | 2회 (L1~1238 **전수**) | — | **PASS** |
| **R3** | **14/14** | 4회 (L1~1600, L3000~4318 핵심·탭 7 전수) | 2회 (L1~745 `ByteOffset=46078` **전수**) | — | 2회 (L1~1386 **전수**) | 2회 (L500~1238) | `P10` 전수 (2회), `WEB/R3_review.md` (2회) | **PASS** |
| **R4** | **9/9** | 3회 (L1~1600, L3550~4318 핵심·탭 7 전수) | 2회 (L1~800 + L580~745 탭 7 **전수**) | 1회 (L1~714 **전수**) | 2회 (L1~1386 **전수**) | 1회 (L1050~1238 탭 7 테스트) | — | **PASS** |
| **R5** | **13/13** | 5회 (L1~1750, L2720~4318 통근·원장·탭 7 전수) | 2회 (L1~745 `ByteOffset=46078` **전수**) | — | 2회 (L1~1386 **전수**) | 1회 (L900~1238) | `P10` 전수 (2회), `P6` 전수 (1회) | **PASS** |
| **R6** | **13/13** | 6회 (L1~4318 **전수**) | 2회 (L1~745 `ByteOffset=46078` **전수**) | 1회 (L1~714 **전수**) | 2회 (L1~1386 **전수**) | 2회 (L1~1238 **전수**) | — | **PASS** |

- **열독 완결성 확인:** 6명 전원 `web/index.html`의 46KB 바이트 절단을 인지해 `ByteOffset=46078`(R1·R2·R3·R5·R6) 또는 명시적 행 범위 `L580~745`(R4)로 **신규 탭 7(`#tab-imjang`) 끝줄까지 직접 완독**했고, `web/engine.js`의 탭 7 임장 엔진부(`L3853~4318`)와 `web/app.js`(`L1~1386`)를 전원 100% 열독함. 총 `read_file` 호출 **78/78회 (100.0% 성공)**.

---

### 2-2. [기준 B] 검증 도구(`run_command` / `node` / `python3` / `grep` / `curl` / `search_web`) 실행 횟수·성공률

| 검토자 | `run_command` (성공/총 · 성공률) | 도구별 실행(성공/총) | `search_web` (성공/총) | 실제 실행 검증 내용 요약 및 비정상 종료(`exit≠0`) 사유 | 특화 요건 판정 |
| :---: | :---: | :--- | :---: | :--- | :---: |
| **R1** | **11/13 (84.6%)** | `node` 3/3 · `python3` 4/6 · `grep` 2/2 · `curl` 1/1 · `ls` 2/2 | 0/0 | `test_engine.js`(40/40), 탭 7 정책·자격 경계값 `node -e` 2회, Python `Decimal` 및 L4(`#87~#103`)/P10 대조(`s26`·`s29` 인라인 따옴표 `SyntaxError exit=1` → `s32` heredoc으로 즉시 성공), 금지패턴·백틱 `grep`, 9개 포털 `curl`, 인용 행 번호 검증 Python 3회 | **PASS** |
| **R2** | **5/5 (100.0%)** | **`node` 2/2 · `python3` 3/3** | 0/0 | `test_engine.js`(40/40), **Python `decimal.Decimal` 독립 재구현 × Node 20대 시나리오 전수 대조(0원 오차 확인)**, HUG 24셀·4점 배수·`shortfallPenalty`·1원 절벽·`NaN`/0원 스윕, 기본 프리셋 A/B/C 정밀 프로브 | **PASS**<br>(`python3 Decimal` 산술 검산 완벽 충족) |
| **R3** | **10/11 (90.9%)** | `node` 4/4 · `python3` 1/1 · `grep` 3/4 · `nl/sed` 2/2 · `ls` 3/4 | 0/0 | `test_engine.js`(40/40), 7대 적대적 전세사기·권리 시나리오 `node -e` 3회(`isTrust`/`isIllegal`/`isGeunSaeng` 하드코딩, `youth_private` S등급, `DROP` 역전), Python `Decimal` HUG 검산, 위험 플래그·금지패턴 `grep`(`s38` 백틱 쉘오류 `exit=2` → `s40` 즉시 성공), `nl -ba` 행 번호 검증 | **PASS** |
| **R4** | **18/18 (100.0%)**<br>*(백그라운드 `task-25`/`31` 2건 `exit=0` 포함)* | `node` 6/6 · `python3` 6/6 · `curl` 2/2 · `grep` 3/3 · `wc` 1/1 · `git`(r/o) 1/1 | 0/0 | 6개 신입·재직기간 프로필 시뮬레이션, 탭 2 상태 오염·인쇄 범위·`confirm()` 유무 계측, `/browser` 5개 유형 출력 검증, `styles.css` 모바일 UX 파싱, `test_engine.js`, 9개 포털 `curl`(HEAD+GET), Python `Decimal` 검산, 인용 행 번호 검증 4회, 금지패턴 `grep` | **PASS** |
| **R5** | **7/7 (100.0%)** | `node` 4/4 · `grep` 2/2 · `wc` 1/1 · `git`(r/o) 1/1 | **12/12 (100.0%)** | `node`로 샘플 A/B/C 프리셋별 실행, `ybdWeightPct`×`commutePriority` 33조합 스윕 및 `test_engine.js` 40/40 통과 확인(`s33`→`s34`), L4 `#87~#103` 대조, `research/09` `grep`, **`search_web` 12회**로 7대 역 출구(신림 3·4번 순대타운·노량진 4번 출구)·단지·시세·자치구 공고 실존 검증 | **PASS** |
| **R6** | **14/15 (93.3%)**<br>*(백그라운드 `task-27` `exit=0`, `task-34` `exit=28` 포함)* | **`node` 2/2 · `python3` 9/9 · `grep` 1/1 · `curl` 2/3 · `dig` 1/1** | **1/1 (100.0%)** | `node --check` + `test_engine.js`(40/40), 금지패턴 `grep`, HTML/JS DOM ID(109/103)·ARIA·태그 밸런스·CSS 69클래스·`innerHTML` 31건·`rel` 46건·내부 상대경로 138건 Python 전수 감사, XSS 페이로드 4종 `node` 실증, **탭 7 외부 9개 URL `curl` 실측 + `eais.go.kr` 쿠키 jar 200 확인 + `iros.go.kr` 진단(`s33` `task-34`는 CLI 타임아웃 진단 중 예상된 `curl exit=28` 발생 → `s38` `dig` + `search_web`로 공식 도메인 교차 확인)** | **PASS**<br>(`curl`/`grep` URL·리다이렉트 검사 완벽 충족) |

- **종합 도구 실행 지표:** 6인 합계 `run_command` **69회 중 `exit=0` 65회(94.2%)**, `search_web` **13/13회(100.0%)**. 비정상 종료 4건은 모두 일회성 인라인 따옴표/백틱 오류의 즉시 재시도 성공(R1 `s26`/`s29`, R3 `s38`) 또는 관공서 타임아웃 진단 중 의도된 `curl` 타임아웃(R6 `s33`, `exit=28`)으로 검증 결격 사유 없음.

---

### 2-3. [기준 C] 리뷰 분량 · 원문 코드 행 번호·인용구 표본 대조 (24건) · `VERDICT:` 검증

#### (1) 리뷰 파일 정량 지표 및 `VERDICT:` 라인 확인

| 검토자 | 파일 경로 (`personas/reviews/WEB_IMJANG/`) | 총 줄 수 (비공백) | 파일 크기 | 파일 / 행 참조 수 | 인라인 코드 / 정량 수치 | `VERDICT:` 라인 원문 (행) | 판정 |
| :---: | :--- | :---: | :---: | :---: | :---: | :--- | :---: |
| **R1** | [`R1_review.md`](file:///home/ywlee/SWEETHOME/personas/reviews/WEB_IMJANG/R1_review.md) | 214 (191) | 29,400 B | 52 / 70 | 413 / 214 | `**VERDICT: REINVESTIGATE_REQUIRED**` (L212) | **PASS** |
| **R2** | [`R2_review.md`](file:///home/ywlee/SWEETHOME/personas/reviews/WEB_IMJANG/R2_review.md) | 215 (192) | 23,854 B | 21 / 36 | 310 / 258 | `**VERDICT: MINOR_FIX**` (L215) | **PASS** |
| **R3** | [`R3_review.md`](file:///home/ywlee/SWEETHOME/personas/reviews/WEB_IMJANG/R3_review.md) | 255 (221) | 28,984 B | 52 / 44 | 362 / 163 | `**\`VERDICT: REINVESTIGATE_REQUIRED\`**` (L251) | **PASS** |
| **R4** | [`R4_review.md`](file:///home/ywlee/SWEETHOME/personas/reviews/WEB_IMJANG/R4_review.md) | 181 (154) | 25,354 B | 43 / 40 | 362 / 137 | `**VERDICT: MINOR_FIX**` (L181) | **PASS** |
| **R5** | [`R5_review.md`](file:///home/ywlee/SWEETHOME/personas/reviews/WEB_IMJANG/R5_review.md) | 168 (137) | 20,325 B | 37 / 43 | 308 / 123 | `**VERDICT: MINOR_FIX**` (L166) | **PASS** |
| **R6** | [`R6_review.md`](file:///home/ywlee/SWEETHOME/personas/reviews/WEB_IMJANG/R6_review.md) | 177 (148) | 17,096 B | 67 / 63 | 268 / 39 | `` `VERDICT: MINOR_FIX` `` (L177) | **PASS** |

#### (2) 코드 행 번호·인용구 표본 대조 결과 (총 24건 — `web/` 5개 파일 전체 포괄)

| # | 검토자 | 대상 파일 | 보고서 인용 행 | 실제 소스 행 | 대조 핵심 인용 구절 (원문 발췌) | 구절 일치 | 행 번호 일치 |
| :---: | :---: | :--- | :---: | :---: | :--- | :---: | :---: |
| 1 | R1 | `web/engine.js` | `4078-4096` | `4078, 4096` | `loanTrackName = '청년전용 버팀목 (+중기우대)';` | **일치** | **정확 (Δ=0)** |
| 2 | R1 | `web/engine.js` | `3914` | `3914` | `bonus: '영등포구 만 29세 중개보수 20% 감면(#93, 환산 9,500만↓) · 안심홈세트(#95)',` | **일치** | **정확 (Δ=0)** |
| 3 | R1 | `web/engine.js` | `4293` | `4293` | `부동산공시가격 알리미(https://www.realtyprice.kr) 기준 공시가격 126% 통과 여부를 점검해줘.` | **일치** | **정확 (Δ=0)** |
| 4 | R1 | `web/app.js` | `1306-1309` | `1307` | `$('chkRegLandlord').checked = Boolean(cur.isRegisteredLandlord);` | **일치** | **정확 (범위 내)** |
| 5 | R2 | `web/engine.js` | `263-272` | `239-248` | `const actualRentNationalRefund = Math.min(nationalTaxBeforeRent, nominalRentNationalCredit);` | **일치** | 오프셋 (Δ=+24) |
| 6 | R2 | `web/engine.js` | `4150-4157` | `4157-4165` | `const requiredInitCash = Math.max(0, deposit - estimatedLoan) + safety.totalOutOfPocketFee + 600000;` | **일치** | 오프셋 (Δ=-8) |
| 7 | R2 | `web/engine.js` | `4143-4189` | `4150` | `const physicalScore100 = physicalCheckedCount * 4; // 0..100 (4의 배수 엄격 일치)` | **일치** | **범위 내** (시작 Δ=-7) |
| 8 | R2 | `web/app.js` | `870-889` | `885` | `<div class="kpi-label">월 실질 총 주거비 (이자·월세·관리비−세액환급)</div>` | **일치** | **범위 내** (Δ=-15) |
| 9 | R3 | `web/engine.js` | `4128-4130` | `4128-4130` | `isTrust: false,` / `isIllegal: false,` / `isGeunSaeng: false,` | **일치** | **정확 (Δ=0)** |
| 10 | R3 | `web/index.html` | `667-673` | `672` | `<button type="button" class="btn btn-primary" id="btnImjangSendToHug">이 매물 탭 2(정밀 권리분석)로 불러오기</button>` | **일치** | **정확 (범위 내)** |
| 11 | R3 | `web/app.js` | `858-861` | `859` | `if (activeEval.safety.verdict === 'REJECT') {` | **일치** | **정확 (범위 내)** |
| 12 | R3 | `web/engine.js` | `4259-4265` | `4260` | `if (a.evalRes.isDisqualified !== b.evalRes.isDisqualified) {` | **일치** | **정확 (범위 내)** |
| 13 | R4 | `web/styles.css` | `215` | `215` | `font-size: 0.92rem;` | **일치** | **정확 (Δ=0)** |
| 14 | R4 | `web/styles.css` | `703-714` | `703-714` | `@media print {` | **일치** | **정확 (Δ=0)** |
| 15 | R4 | `web/app.js` | `1294-1312` | `1294-1312` | `$('btnImjangSendToHug').addEventListener('click', () => {` | **일치** | **정확 (Δ=0)** |
| 16 | R4 | `web/engine.js` | `4289-4293` | `4290` | `가입 이력을 확인하고,` (`youth_private` 문장 미종결 버그) | **일치** | **정확 (범위 내)** |
| 17 | R5 | `web/engine.js` | `3904` | `3943` | `exits: '신림역 2·3·4번(도림천 평지) · 봉천역 (샛강 9급행 미정차 주의)',` | **일치** | 오프셋 (Δ=-39) |
| 18 | R5 | `web/engine.js` | `3889` | `3925` | `exits: '노량진역 1·3·6번 출구 (1·9급행 · 지상철길/본동 언덕 구분)',` | **일치** | 오프셋 (Δ=-36) |
| 19 | R5 | `web/engine.js` | `4088-4090` | `4182` | `const commuteScore = Math.max(0, Math.min(15, Math.round((nbEntry ? nbEntry.score : 60) * 0.15)));` | **일치** | 오프셋 (Δ=-92) |
| 20 | R5 | `web/index.html` | `601/727/732` | `588/720/725` | ``AI 브라우저 (`/browser`)`` (리터럴 백틱 노출) | **일치** | 오프셋 (Δ=+7~+13) |
| 21 | R6 | `web/app.js` | `770-780` | `773` | `if (Array.isArray(raw) && raw.length === 3) {` | **일치** | **정확 (범위 내)** |
| 22 | R6 | `web/index.html` | `413/417` | `413/417` | `저장소 심층 문서 (P1~P9 · ROADMAP)` / `9대 페르소나` | **일치** | **정확 (Δ=0)** |
| 23 | R6 | `web/test_engine.js` | `1014/1019/1232` | `1014/1019/1232` | `['vertexaisearch', 'grounding-api-redirect', '서울주택도시공사', 'http://']` | **일치** | **정확 (Δ=0)** |
| 24 | R6 | `web/app.js` | `892/896` | `892/896` | `<div class="kpi-value">${activeEval.physicalScore100}점 (${activeEval.physicalGrade})</div>` | **일치** | **정확 (Δ=0)** |

- **표본 대조 총평:** **인용 코드·구절 실존 일치율 `24/24 (100.0%)`**, **행 번호 정확 일치율 `18/24 (75.0%)`**. `nl`/`python3`로 행 번호를 최종 검수한 R1·R3·R4·R6은 표본 16/16(100%) 정확 일치했으며, R2(2건 오프셋)·R5(4건 오프셋)는 `read_file` 미번호 청크 열독에 따른 목측 오프셋만 있을 뿐 인용된 원문 코드와 실행 수치는 100% 실제 파일 내용과 합치함.

---

### 2-4. [기준 D] 6개 보고서 간 4-gram / 5-gram Jaccard 유사도 및 페르소나 관점 독립성

#### (1) 전 15쌍 단어 토큰 기반 4-gram / 5-gram Jaccard 유사도 행렬

| 비교 쌍 | 4-gram Jaccard | 공유 4-gram | 5-gram Jaccard | 공유 5-gram | 비교 쌍 | 4-gram Jaccard | 공유 4-gram | 5-gram Jaccard | 공유 5-gram |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `R1 vs R2` | `0.0197` (1.97%) | 117 | `0.0131` (1.31%) | 80 | `R2 vs R6` | `0.0099` (0.99%) | 47 | `0.0062` (0.62%) | 30 |
| `R1 vs R3` | `0.0294` (2.94%) | 185 | `0.0194` (1.94%) | 126 | `R3 vs R4` | `0.0232` (2.32%) | 137 | `0.0167` (1.67%) | 101 |
| `R1 vs R4` | `0.0224` (2.24%) | 136 | `0.0140` (1.40%) | 88 | `R3 vs R5` | `0.0182` (1.82%) | 99 | `0.0138` (1.38%) | 77 |
| `R1 vs R5` | `0.0253` (2.53%) | 141 | `0.0199` (1.99%) | 114 | `R3 vs R6` | `0.0145` (1.45%) | 74 | `0.0107` (1.07%) | 56 |
| `R1 vs R6` | `0.0125` (1.25%) | 66 | `0.0070` (0.70%) | 38 | `R4 vs R5` | `0.0094` (0.94%) | 49 | `0.0058` (0.58%) | 31 |
| `R2 vs R3` | `0.0176` (1.76%) | 102 | `0.0142` (1.42%) | 84 | `R4 vs R6` | `0.0186` (1.86%) | 90 | `0.0109` (1.09%) | 54 |
| `R2 vs R4` | `0.0088` (0.88%) | 49 | `0.0046` (0.46%) | 26 | `R5 vs R6` | `0.0055` (0.55%) | 24 | `0.0036` (0.36%) | 16 |
| `R2 vs R5` | `0.0169` (1.69%) | 85 | `0.0126` (1.26%) | 65 | **요약 통계** | **0.55% ~ 2.94%**<br>(평균 **1.68%**) | — | **0.36% ~ 1.99%**<br>(평균 **1.15%**) | **복붙 0건** |

- 보조 측정한 공백 정규화 문자 5-gram Jaccard 역시 **최소 `4.57%` ~ 최대 `13.57%` (평균 `8.75%`)**로, 공통 코드 심볼·정책 고유명사 외 문장 복붙 징후가 전혀 없음.

#### (2) 페르소나별 독자적 감사 관점 및 차별화된 핵심 적발 사항
- **R1 (정책법령·자격심사관):** `#03 청년전용 보증부월세대출` 분기 부재, `pre_hire` 무소득자 시중은행 2억 원 승인 및 만 42세·9,000만 구간 `HF 특례` 오표기, L4 원장 적격 3건(`#88` 서초 대출이자·`#102` 마포 안심장비·`#103` 서초 보디가드) 미매핑, 버팀목 85㎡/60㎡ 면적 요건 및 중복 불가 원칙 고지 누락 등 정책·법령 관점에 충실 → 독자적으로 `REINVESTIGATE_REQUIRED` 판정.
- **R2 (금융세무·수치검산관):** Python `Decimal` 20대 시나리오 0원 오차 검산(중기 90% 감면 결정세액 상한·조특법 시행령 §27⑨·2027 월세 한도 1,400만/17% 특례·HUG 24셀·4점 배수 전수 확인), 고연봉 월세 구간 `29,999,999원 → 30,000,000원` 1원 절벽(`-13점` 급락), `shortfallPenalty` 8점 상한으로 인한 비세대주 `1.33억` 부족 매물 `A_GOOD(83점)` 왜곡, KPI `monthlyFeeAmortized` 미표기(최대 월 3.9만 원 괴리) 적발.
- **R3 (보증리스크·전세사기감시관):** `isTrust`/`isIllegal`/`isGeunSaeng: false` 하드코딩으로 신탁·위반·근생 매물이 `SAFE_PASS · 93점 · S_RECOMMEND` 통과하는 P0 결함, `youth_private`(민간 청년안심주택) 여의도 100% 비중 시 경고 0건으로 `S등급 · 강력 추천` 노출, `RF-01`/`RF-02` 체크 시 `HUG 통과` 배지 병기 모순, 물리 `DROP(64점)` vs `PASS(80점)` 순위 역전, HUG 안심전세포털·렌트홈 포털 누락 적발 → 독자적으로 `REINVESTIGATE_REQUIRED` 판정.
- **R4 (신규입사·실무현실검증관):** `pre_hire` 무소득자가 만근 재직자보다 월 `48,000원` 저렴하게 출력되는 금리 역전, 스마트폰 360~390px 터치 타겟 44px 미달·iOS `0.92rem` 강제 줌·`confirm()` 0건 오터치 삭제·매 입력 30개 DOM 파괴 재생성, `@media print` 7개 탭 전체(111건 원장 포함) 출력 폭탄, `youth_private` `/browser` 프롬프트 비문(`확인하고,`) 및 LAN HTTP 클립보드 복사 실패 미감지 적발.
- **R5 (여의도·선릉 통근·단지·시세검증관):** 12회 웹 실증으로 `IMJANG_NEIGHBORHOOD_META`의 **신림역 3·4번 출구(P10 회피 블록인 순대타운·유흥가) 오추천** 및 **노량진역 4번 출구(더써밋타워 초역세권) 누락**을 6인 중 유일하게 적발, 33조합(`ybdWeightPct`×`commutePriority`) 스윕 및 `commuteScore(15점)` 내 권역 시세(`n.costScore`) 이중 반영(Double Counting) 실증.
- **R6 (링크무결성·보안·구조검증관):** HTML 109 ID vs JS 103 ID 1:1 전수 일치(고아 ID 0건)·태그 밸런스 0오류·CSS 69클래스 전수 사용, `innerHTML` 31건·`rel="noopener noreferrer"` 46/46·XSS 페이로드 4종 실증, `loadImjangSlots()` `[null,{},{}]` 크래시 취약점, 내부 상대경로 138건(고유 28파일) 100% 실존, `eais.go.kr` F5 쿠키 jar 200·`iros.go.kr` DNS CNAME 실측, `index.html` L413/L417 `P1~P9`/`9대 페르소나` 구표기 잔존 적발.

---

## 3. 감사 소견 및 최종 판정

- 6개 독립 검토 페르소나(`R1`~`R6`) 전원이 대상 코드(`/home/ywlee/SWEETHOME/web/` 5종)를 `read_file`로 직접 정독(78/78회 성공)하고, 각 페르소나에 특화된 실제 검증 도구(`node`, `python3 Decimal`, `grep`, `curl`, `dig`, `search_web`)를 총 **82회(`run_command` 69회 + `search_web` 13회)** 실행하여 독립적인 결함 진단을 도출하였다.
- 특히 6인이 독립적으로 교차 확인한 핵심 결함(① 기본 프리셋 `seedMoney=3,000만`에서의 서울시 이자지원 90%·반전세 HUG 자가 감점 `-11점` 및 특약보증료 오부과, ② `btnImjangSendToHug`의 `chkTrust`/`chkIllegal`/`chkGeunSaeng` 미초기화 상태 오염, ③ `pre_hire`/`2026_under_1m` 경고 누락 및 `(+중기우대)` 하드코딩, ④ `safety.warnings` 탭 7 미노출 및 오피스텔 `realtyprice.kr` 오안내)과 각 페르소나 고유 적발 사항이 상호 보완적으로 도출되어 가짜 검토(rubber-stamping) 징후가 전무함을 입증한다.
- *(개선 권고 소견: 후속 라운드에서 R2·R5도 보고서 작성 전 `nl`/`python3` 행 번호 확인을 1회 병행하면 인용 행 번호 정확도를 100%로 끌어올릴 수 있음.)*

**COMPLIANCE_VERDICT: PASS**
