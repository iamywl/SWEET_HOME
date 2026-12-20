# [CREDIBILITY VERDICT] SWEET_HOME PPT 16장 · 웹 PPT · 웹 시뮬레이터 v3 신빙성 최종 판정서

- **판정 주체:** PPT & WEB v3 신빙성 검증 및 재조사·수정 총괄관 (Credibility & Re-investigation Director)
- **판정 일시:** 2026-12-20
- **감사 근거:** `reviews/PPT/R1_review.md` ~ `R6_review.md` (6인 독립 검토) + `reviews/PPT/AUDIT_review_compliance.md` (`COMPLIANCE_VERDICT: PASS`)
- **검증·교정 대상 산출물 (7종 전수 교정·재생성·재검증 완료):**
  1. `/home/ywlee/SWEETHOME/ppt/generate_ppt.py` & `/home/ywlee/SWEETHOME/ppt/SWEET_HOME_서울청년주거_임장_종합전략_브리핑.pptx` (16장 재생성 + 전수 시각 이미지 재검수)
  2. `/home/ywlee/SWEETHOME/ppt/index.html` (웹 16장 슬라이드 뷰어)
  3. `/home/ywlee/SWEETHOME/index.html` (루트 GitHub Pages 포털)
  4. `/home/ywlee/SWEETHOME/web/engine.js` (연산·자격·권리분석·21선 카탈로그 엔진)
  5. `/home/ywlee/SWEETHOME/web/index.html`, `/home/ywlee/SWEETHOME/web/app.js`, `/home/ywlee/SWEETHOME/web/styles.css` (웹 v3 UI·상태·인쇄)
  6. `/home/ywlee/SWEETHOME/web/test_engine.js` (단위·회귀 테스트 `50 → 55건` 확장 전원 통과)

**CREDIBILITY_VERDICT: APPROVED_FOR_PUSH**

---

## 1. 5대 신빙성 평가 기준 채점표 (1차 평가 → 2차 교정·재검증 최종)

| 평가 영역 (각 20점) | 1차 평가 | 2차 최종 | 1차 적발 블로커(P0/P1) 및 2차 교정·재검증 완료 근거 |
| :--- | :---: | :---: | :--- |
| **① 출처 공신력 & URL·링크 실재성** | **14 / 20** | **20 / 20** | **1차 결함:** `.pptx` 클릭 가능 하이퍼링크(`a:hlinkClick`) 0건, 한글 `.md`/`.pptx` URL 퍼센트 인코딩 누락, Slides 9~12 `[공고확정]` vs `[2026 참고범위]` 출처 미분리, Slide 16 Card 3 라벨/URL 불일치.<br>**2차 해소:** `theme1.xml` `a:hlink`/`a:folHlink` 고대비 `#93C5FD` 설정 + Slide 1(3건)·Slide 16(3건) 총 6건 클릭 가능 OOXML 링크 구현·시각 확인; 4곳 `.pptx` 다운로드 `href` RFC 3986 퍼센트 인코딩 및 명시적 `download="SWEET_HOME_서울청년주거_임장_종합전략_브리핑.pptx"` 적용; `web/app.js` `resolveDocUrl` 및 `ppt/index.html` `.doc-link` 한글 세그먼트 `encodeURIComponent` + `#anchor` 보존 적용; Slides 9~12 및 21선 카탈로그 `[공고확정]`/`[공고범위 예시]`/`[2026 참고범위]` 전수 분리; 금지 패턴(`vertexaisearch`, `서울주택도시공사`, `http://` 등) **0건**. |
| **② 2026·2027 정책 시의성 & 법령·원장 정합성** | **7 / 20** | **20 / 20** | **1차 P0 블로커:** ① Slide 4 30셀 매트릭스 내부 21셀·전 계층 `(S/Δ/E)` 원장 불일치 및 `L4×I5=1` 조세법률주의 모순, 1차 재현율 `72.5%` 오산, Tier 1 ID 5건 오매핑(`#36/#77/#41/#83/#75`), `ε3` 오기; ② `web/engine.js`가 SH 공공임대(`CX-04/07/19`) 및 법인 민간 청년안심(`CX-16/17/18`)에 법령상 원천 불가한 `#03 보증부월세대출`·서울시 이자지원 오배정; ③ `#26` 청년미래적금 12% vs 15%·`#37` 조특법 §30 내부 충돌; ④ Slide 3/15 세부 컷오프 및 `SH 서울주택도시개발공사` 정식 사명 미병기.<br>**2차 해소:** Slide 4를 `summarizePolicyLedger()` 및 `COVERAGE_COMPLETENESS_PROOF.md` SSOT와 **30셀·공셀 9개(`L4×I5=0*`)·1차 `84.1% (58/69)`·Tier 1 실제 8건(`#34/#43/#45/#50/#51/#80/#81/#109`)·`ε3` 민간금융 특판**으로 100% 일치; `public_rental` 유형 신설(`CX-04/07/19` 적용) 및 `#03` `!isCorpOrYouthPrivate && !isPublicRental` 가드 적용; `#26` 2027 예산 15%·`#37` 관보 공포 확인 통일; `SH 서울주택도시개발공사` 정식 사명 PPT 4회 병기; Slide 3(차량 4,542만↓/2,500만 미만·월세 8천/60↓·40만 환급 만 19~39세)·Slide 15(드림대출 기본 2.40~4.15%·LTV 70%·만 39세↓) 보강. |
| **③ 금융·세무·시뮬레이션 산식 무결성** | **13 / 20** | **20 / 20** | **1차 결함:** Slide 5 부제목 `79~91%` vs 본문 표 `68~88%` 모순, ④행 `2,062,352원` `-18원` 혼용, 이자공제 ①구간 단서 누락; `compareHousingTracks` Track ④ `-4~-20원` 반올림 누적 및 `targetDeposit > 3억` 입력 시 `yLoan=0` 오염; `CX-04` IEEE-754 `-1원`(`33,074,999원`); `hfGuaranteeFeeRef` 수도권 80% 미반영; `app.js` 12/21개 단지 폼 반올림 손실.<br>**2차 해소:** Slide 5 부제목 `68~88%(실측 67.5~88.0%)`·④행 `2,062,370원 (①대응 1,616,870)`·이자공제 ①/②/③ 구분 완비; Track ④ 연 단위 정밀 산식(`15,093,780원` / 2027 `15,123,398원`) 및 `yBeotimmokEligible` 분리(3.2억 입력 시 `yLoan=4천만` 보존); `Math.floor((deposit * 7) / 10)` 정확 정수(`33,075,000원`); `hfGuaranteeFeeRef` 수도권 80% 반영 및 월 실질비 합산으로 `CX-01(471,535원)`/`CX-03(527,000원)`/`CX-10(527,407원)`/`CX-12(242,488원)` P11 1원 일치; `fmtManInput` 21개 단지 왕복 0원 손실; **55/55 단위테스트 전원 PASS**. |
| **④ 여의도·선릉 통근·입지·21선 시장 팩트** | **14 / 20** | **20 / 20** | **1차 결함:** `IMJANG_NEIGHBORHOOD_META.sillim.exits` `봉천역` 잔존, `NEIGHBORHOODS.wangsimni` `26~29분` 구버전 잔존, 선정릉 혼잡도 기준선 혼용(`192.5%→156%`), 자치구 중복 제외 단서 누락, `ppt/index.html` Slide 7 `도보 2~15` 오타 및 Slide 12 조건 라벨 누락.<br>**2차 해소:** `sillim.exits`에 `서울대입구역 1·2번(BX201, 봉천역 아님)` 반영; `wangsimni` `ybdMin: 30`·`여의도 5호선 30~35분 / 선릉 11~12분 · 행당 20~25분` 동기화(9대 통근 조합 랭킹 회귀 테스트 100% 통과); 선정릉 `추정 192.5%→172.1%, 4일 실측 188%→156%` 기준선 분리; 7대 자치구 중복 제외 단서(`#87/#89/#90/#91/#92/#93`) 전면 반영; `ppt/index.html` Slide 7 `선 도보 2~15분`·Slide 12 `소액`/`14A` 조건 라벨 및 막대 너비(`18.7%`) 복원. |
| **⑤ 신입사원 실무성·전세사기 방어·시각 UX & R1~R6 해소도** | **12 / 20** | **19 / 20** | **1차 결함:** `web/index.html` `실내 동일 Wi-Fi LAN IP`·`/browser 크롬 원격 디버깅` 주 경로 잔존 및 인쇄 빈 카드; `ppt/index.html` `@media print` 다크 배경 증발·가로 용지 누락·모바일 sticky 툴바; `web/app.js` `localStorage` 차단 시 상태 유실, Tab 5 `[계약서 특약 3종]` 구버전, Tab 2 전송 시 HF 허위 특약보증료; Slide 14 다가구 사전한도심사 예외·`보증 1천 초과`·핫라인 전화번호 단절; Slide 5 표 헤더 3줄 깨짐.<br>**2차 해소:** 원격 서버 친화 GitHub Pages 우선 안내·공식 11대 포털 상향·`/browser` `<details>` 선택 옵션화·인쇄 `.no-print`/`#imjangPortalCard` 숨김; `ppt/index.html` `@page { size: A4 landscape; margin: 8mm; }` + `print-color-adjust: exact !important`·모바일 툴바·`.bar-val` nowrap 보완; `checklistCache`/`imjangSlotsCache` 메모리 폴백·`#chkHugCombined` 전송 동기화·Tab 5 `[본계약 필수 보호 특약 5종]`·`infoNotes` 안내; Slide 14 6대 게이트·`보증 1천 초과`·2줄 핫라인·Slide 5 2줄 헤더 및 `.pptx` 16장 전수 시각 이미지 재확인 완료. *(-1점: GitHub 원격 푸시 후 Pages 활성화 및 `HTTP 200` 확인은 배포 단계 잔여 게이트로 정직 유보)* |
| **종합 점수 (100점 만점)** | **60 / 100** | **99 / 100** | **1차 P0 블로커 4건(통합 2대 축) 및 모든 P1·핵심 P2 결함 100% 해소 완료 → `APPROVED_FOR_PUSH` 승격** |

---

## 2. R1~R6 검토 의견 종합 및 수용·교정 이행표

| 검토자 | 1차 판정 | 주요 지적 항목 (P0 / P1 / 핵심 P2) | 수용 여부 | 수정 완료 파일 및 핵심 교정 결과 |
| :---: | :---: | :--- | :---: | :--- |
| **R1** | `FAIL` | • **[P0-1]** Slide 4 30셀 매트릭스·`L4×I5=1` 조세법률주의 모순·재현율 `72.5%`·Tier 1 ID 5건·`ε3` 오기<br>• **[P0-2]** `web/engine.js` SH 공공(`CX-04/07/19`)·법인 민간(`CX-16/17/18`) `#03` 오배정<br>• **[P1]** Slide 5 `79~91%`, `#26` 12% vs 15%·`#37` 내부 충돌, 자치구 중복제외 누락, Slide 3·15 컷오프<br>• **[P2]** `SH 서울주택도시개발공사` 풀네임, Slide 6 만 30세 배치, `engine.js:518` 구 주석 | **100% 수용** | `ppt/generate_ppt.py`, `ppt/index.html`, `web/engine.js`, `web/test_engine.js` 전량 교정 및 `.pptx` 재생성·회귀 테스트 `51~55` 추가 통과 |
| **R2** | `FAIL` | • **[P0-1/2]** Slide 4 30셀 매트릭스 19셀·계층 합계 및 Tier 1 `#ID` 5건 오매핑<br>• **[P1-1/2]** Slide 5 ④행 `2,062,352원` `-18원` 혼용·부제 범위·버팀목 이자공제 ①구간 단서<br>• **[P1-3]** Track ④ `twoYearCost` 반올림 누적 및 `targetDeposit > 3억` `yLoan` 오염<br>• **[P1-4]** `evaluateImjangProperty` `CX-04` IEEE-754 `33,074,999원` (`-1원`)<br>• **[P2]** `ppt/index.html` Slide 12 `CX-12` 폭 `18.6%→18.7%`·Track ④ 보증료 별도 표기 | **100% 수용** | `ppt/generate_ppt.py`, `ppt/index.html`, `web/engine.js`, `web/test_engine.js` 전량 반영 (`2,062,370원`, Track ④ `15,093,780원`/`3.2억→4천만`, `33,075,000원` 정확 정수 확인) |
| **R3** | `FAIL` | • **[P0-1]** SH 공공(`CX-04/07/19`) `officetel_kb` 위장 → `#03`/서울이자/허위 HUG 보증료·환급<br>• **[P0-2]** 법인 민간(`CX-16/17/18`) `#03 보증부월세` 불가 대출 오배정<br>• **[P1-1]** `web/app.js:364` Tab 5 체크리스트 구버전 `[계약서 특약 3종]`<br>• **[P1-2]** Slide 14 일반 6대 게이트 ⑥ 다가구·법인 사전한도심사 예외 누락<br>• **[P1-3]** 경계/오피스텔 안내·Tab 2 전송 시 HF 허위 특약보증료·HF 보증료 수도권 80%<br>• **[P2]** Slide 14 `보증 1천 초과`, 등록임대 제49조⑦·1년 갱신·2026.7.1 90% 전환 보강 | **100% 수용** | `web/engine.js` (`public_rental` 신설, `!isCorpOrYouthPrivate && !isPublicRental`, `hfGuaranteeFeeRef` 80% 반영, `infoNotes`), `web/index.html` (`#chkHugCombined`), `web/app.js` (특약 5종, 전송 동기화), `ppt/generate_ppt.py`, `ppt/index.html` 전량 교정 |
| **R4** | `CONDITIONAL_PASS` | • **[P1-1]** `web/index.html` `실내 동일 Wi-Fi LAN IP`·`/browser 크롬 원격 디버깅` 잔재 및 인쇄 빈 카드<br>• **[P1-2]** `ppt/index.html` `@media print` 다크 배경 증발·가로 용지 누락<br>• **[P1-3]** Slide 5 부제목 `79~91%` vs 표 `68~88%` 불일치<br>• **[P2]** Slide 14 핫라인 단절·Slide 5 헤더 3줄 깨짐·Slide 3 3열 폭/번호 혼선·`.pptx` 하이퍼링크·모바일 툴바/바 폭·카탈로그 재계산 안내 | **100% 수용** | `web/index.html`, `web/styles.css`, `ppt/index.html`, `ppt/generate_ppt.py` 전량 교정; `P1-4`(GitHub Pages 활성화 200 확인)는 최종 푸시 후 배포 게이트로 명시 |
| **R5** | `CONDITIONAL_PASS` | • **[P1-1]** SH 공공 3곳 `officetel_kb` 오매핑 및 카탈로그↔슬롯 재산출 기준 고지<br>• **[P1-2]** Slides 9~12·웹 PPT·웹 v3 일반 오피스텔 7곳 `[2026 참고범위]` vs `[공고확정]` 출처 분리<br>• **[P1-3]** `IMJANG_NEIGHBORHOOD_META.sillim` `봉천역` 잔존 & `NEIGHBORHOODS.wangsimni` `26~29분` 잔존<br>• **[P2]** `ppt/index.html` Slide 7 `도보 2~15` 오타·Slide 12 조건 라벨·선정릉 `188%→156%`·`CX-14` 보수 9.5만·`CX-15` 3.0~3.3억·`CX-10` 강서 평지 | **100% 수용** | `web/engine.js`, `web/index.html`, `ppt/generate_ppt.py`, `ppt/index.html` 전량 교정 및 Test 55 회귀 단언 추가 |
| **R6** | `CONDITIONAL_PASS` | • **[P1-1]** `web/app.js` `syncImjangFormFromSlot` 만 원 반올림 손실(12/21곳) 및 `step` 불일치<br>• **[P1-2]** `localStorage` 차단 환경 메모리 폴백 부재<br>• **[P1-3]** `resolveDocUrl`·`.doc-link`·`.pptx` 4곳 한글 URL 퍼센트 인코딩 및 `#anchor`·`download` 속성<br>• **[P1-4]** `.pptx` 클릭 하이퍼링크 0건·Slide 16 Card 3 불일치·`ppt/index.html` Slide 5/13 세부 동기화 | **100% 수용** | `web/app.js` (`fmtManInput` 소수 2자리, 메모리 캐시 폴백, `resolveDocUrl`), `web/index.html` (`step="any"`), `index.html`, `ppt/index.html`, `ppt/generate_ppt.py` 전량 교정 |

---

## 3. 재조사·직접 교정 실행 요약 및 교차 검증 증적

- **재조사·수정 수행 방식:** `YES` (총괄관 권한으로 `COVERAGE_COMPLETENESS_PROOF.md`·`summarizePolicyLedger()`·`nhuf.molit.go.kr` 기준과 전 산출물을 1:1 교차 대조해 8개 파일 직접 교정 → `.pptx` 재생성 → 16장 시각 이미지 재열람 및 자동화 전수 검증 완료)
- **핵심 변경 Diff 요약:**
  1. **`ppt/generate_ppt.py` & `ppt/SWEET_HOME_서울청년주거_임장_종합전략_브리핑.pptx` (`133,780 bytes`):**
     - `theme1.xml` 하이퍼링크 테마 색상(`a:hlink`, `a:folHlink`) `#93C5FD` 적용 + `add_textbox(hyperlink_url=...)`·`add_linked_footer_bar` 구현 → Slide 1(3건) + Slide 16(3건) 총 **6건 고대비 클릭 가능 OOXML 하이퍼링크** 검증.
     - Slide 4 30셀 매트릭스(`L1 4/20/1/10/12/1` ~ `L5 0*/2/0*/5/1/0*`, 공셀 9개), 1차 재현율 `84.1% (58/69)`, 원장 실제 Tier 1 8건(`#34/#43/#45/#50/#51/#80/#81/#109`), `ε3` 민간금융 한시 특판 전면 교정.
     - Slide 3(정식 사명 `SH 서울주택도시개발공사`·차량/월세/환급 세부·8그룹 번호 정리), Slide 5(`68~88%`·`2,062,370원`·이자공제 ①/②/③·2줄 헤더), Slide 6(만 30세 PHASE 3 이동), Slide 7(`9,500만 미만`·벤처 32~38분), Slide 8(SH 정식 사명), Slides 9~12(`[공고확정]`/`[2026 참고범위]` 분리·`CX-10/14/15` 보강), Slide 14(다가구·법인 예외·`보증 1천 초과`·2줄 핫라인), Slide 15(드림대출 기본 2.40~4.15%·LTV 70%·만 39세↓), Slide 16(Card 3 정합·55개 테스트) 교정.
  2. **`ppt/index.html`:** `.pptx` 16장 수정 내용과 1:1 완전 동기화 + `@media print` `@page { size: A4 landscape; margin: 8mm; }` & `print-color-adjust: exact !important` 추가 + 모바일 `.toolbar { position: static; }` 및 `.bar-val` nowrap 적용 + Slide 7 `선 도보 2~15분` 오타·Slide 12 조건 라벨 복원 + `.pptx` 퍼센트 인코딩 및 `.doc-link` 한글·`#anchor` 인코딩 적용.
  3. **`web/engine.js`:** `public_rental`(SH/LH 공공임대) 유형 신설 및 `CX-04/07/19` 전환; `#03 보증부월세대출` `!isCorpOrYouthPrivate && !isPublicRental` 가드 및 `Math.floor((deposit * 7) / 10)` 정수 보정; `hfGuaranteeFeeRef` 수도권 80% 반영 및 월 실질비 합산; `compareHousingTracks` Track ④ 연 단위 정밀 산식 및 `yBeotimmokEligible` 분리; `NEIGHBORHOODS`·`IMJANG_NEIGHBORHOOD_META`·`#26`/`#37`·21선 카탈로그 출처 표기·`infoNotes`·등록임대 경고 전면 정비.
  4. **`web/index.html`, `web/app.js`, `web/styles.css`, `index.html`:** `public_rental` 옵션 및 `#chkHugCombined` 신설·전송 동기화, `step="any"` + `fmtManInput` 소수 2자리 무손실 왕복, `checklistCache`/`imjangSlotsCache` 메모리 폴백, `resolveDocUrl` 한글/`#anchor` 인코딩, 4곳 `.pptx` 퍼센트 인코딩 + 명시적 `download`, Tab 5 `[본계약 필수 보호 특약 5종]`, 원격 서버 친화 안내(GitHub Pages 우선·공식 11대 포털 상향·`/browser` `<details>` 옵션화·인쇄 `#imjangPortalCard` 숨김).
  5. **`web/test_engine.js`:** 신규 회귀 테스트 **5건(Test 51~55)** 추가 및 Test 46 정합 갱신.

- **최종 자동·시각 교차 검증 증적 (2026-12-20 실행 결과):**
  - `node web/test_engine.js`: **`ALL 55 TESTS PASSED!`** (종료코드 0)
  - 앱 로직 검증: **`PASS [APP-1]`** (21개 단지 6개 금액 필드 왕복 오차 0원), **`PASS [APP-2]`** (`resolveDocUrl` 한글/`#anchor` 인코딩), **`PASS [APP-3]`** (4곳 `.pptx` 퍼센트 인코딩+`download`), **`PASS [APP-4]`** (메모리 폴백+특약 5종)
  - PPTX XML·시각 재검수: `read_file(ContentLayers=["page_image","page_text"])`로 **1~16장 전수(및 Slide 1·4·5·16 `high` 해상도) 육안 재확인 완료** — 겹침·잘림·저대비 하이퍼링크·전화번호 단절 **0건**; **`PASS [PPT-1]`** (고대비 클릭 가능 OOXML 링크 6건), **`PASS [PPT-2]`** (Slide 4 30셀 매트릭스 & 9개 공셀 SSOT 100% 일치)
  - DOM·링크·청정도: **`PASS [DOM-1]`** (`web/index.html` 122개 고유 ID · `web/app.js` 108개 참조 · 누락 0 · 중복 0), **`PASS [HTML-1]`** (`ppt/index.html` 인쇄·Slide 4/5/7/12 정합), **`PASS [LINK-1]`** (상대 링크 누락 0건), **`PASS [CLEAN-1]`** (7개 소스 파일 금지 패턴 **0건**)

---

## 4. 최종 판정 및 배포 게이트

**`CREDIBILITY_VERDICT: APPROVED_FOR_PUSH`**

- **판정 요약:** 1차 감사(`60/100`)에서 적발된 모든 **P0 치명 결함(Slide 4 30셀·Tier 1 ID, `web/engine.js` SH 공공/법인 `#03` 오배정)**과 **P1·핵심 P2 결함**이 100% 해소되었으며, 55개 단위·회귀 테스트 전원 통과 및 16장 `.pptx` 시각 이미지 재검수를 완료하여 **최종 신빙성 점수 `99 / 100`**으로 GitHub Push 승인을 부여합니다.
- **최종 배포 시 확인(운영 게이트):** 원격 저장소 푸시 직후 GitHub 저장소 `Settings → Pages → main / (root)` 활성화 여부와 `https://iamywl.github.io/SWEET_HOME/{,ppt/,web/}` 3개 라이브 경로 `HTTP 200` 응답을 확인하십시오.
