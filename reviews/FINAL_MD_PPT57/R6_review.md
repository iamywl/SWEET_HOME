# R6 검토 보고서 — 저장소 구조 · 링크 무결성 · 마크다운 우선(Markdown-First) · 위생 전수 감사 (`FINAL_MD_PPT57`)

> **검토 일시:** 2026-12-21  
> **검토 대상:** `/home/ywlee/SWEETHOME` 전체 활성 저장소(38개 활성 텍스트 파일 + `ppt/*.pptx` 23장 바이너리 + `reviews/README.md`) 및 GitHub Pages 비활성화 상태  
> **검토 게이트:** Final Push `#L` (`reviews/FINAL_MD_PPT57/`)

---

## 1. 검토 페르소나 및 검증 범위

- **배정 페르소나:** **R6 (Repository Structure, Link Integrity, Markdown-First & Hygiene Reviewer)**
- **핵심 검증 4대 축:**
  1. **GitHub Pages 비활성화 및 루트/PPT HTML 제거 검증:** `index.html`, `.nojekyll`, `ppt/index.html`의 워킹 트리 삭제 및 Git 삭제 스테이징(`D `) 상태, 원격 `gh api repos/iamywl/SWEET_HOME/pages` HTTP `404` 응답 확인.
  2. **활성 저장소 금지 문자열 위생 전수 감사:** `.git/` 및 과거 감사 이력 `reviews/`를 제외한 활성 파일 전수(38개: `.md` 32, `.js` 3, `.html` 1, `.css` 1, `.py` 1) + 별도 활성 인덱스 `reviews/README.md` + 컴파일된 `.pptx` 내부 XML 46개(`slide1~23.xml`, `notesSlide1~23.xml`, `_rels`) 대상 9대 금지 패턴(`iamywl.github.io`, `GitHub Pages`, `서울주택도시공사`, `http://`, `vertexaisearch`, `grounding-api-redirect`, `www.nhis.go.kr`, `02-2133-6283`, `ppt/index.html`) 탐지 및 파일·행 단위 보고.
  3. **상대 경로 링크 무결성 크롤링:** 활성 `.md` 32개 + `reviews/README.md` + `web/index.html` + `web/engine.js`·`web/app.js`의 모든 상대 경로 링크가 디스크에 실존하는지 전수 확인하고, 삭제된 `index.html`·`ppt/index.html`로의 끊긴 링크 유무 및 GitHub 원본 `.pptx` raw 다운로드 URL HTTP 응답 확인.
  4. **핵심 안내 문서 수치·정합성 교차 대조:** `README.md`, `ROADMAP.md`, `personas/README.md`, `personas/P10_여의도선릉_온라인사전임장_실전동선_단지검증형.md`, `ppt/README.md`, `web/README.md`, `reviews/README.md`(+ `research/README.md`, `ppt/generate_ppt.py`, `web/test_engine.js`) 전문 정독 후 실제 디스크 모수(`14대 페르소나`, `25개 구`, `57개 실제 단지`, `111건 정책`, `23장 PPT`, `68개 테스트`) 및 2026 정책 기준(2025.7.1. 청년안심 무이자 신규 종료, 2025.7.11. SH 사명 변경 등) 교차 검증.

---

## 2. 실행한 검증 도구/명령어 및 결과 증적

### 2-1. Git 상태 · 삭제 파일 · GitHub Pages API 확인
```bash
git status --short && for f in index.html .nojekyll ppt/index.html; do [ -e "$f" ] && echo "EXISTS: $f" || echo "REMOVED: $f"; done && gh api repos/iamywl/SWEET_HOME/pages 2>&1; echo "EXIT_CODE=$?"
```
**실행 결과 증적:**
```text
D  .nojekyll
 M README.md
 M ROADMAP.md
D  index.html
 M "personas/P10_\354\227\254\354\235\230\353\217\204\354\204\240\353\246\211_\354\230\250\353\235\274\354\235\270\354\202\254\354\240\204\354\236\204\354\236\245_\354\213\244\354\240\204\353\217\231\354\204\240_\353\213\250\354\247\200\352\262\200\354\246\235\355\230\225.md"
 M personas/README.md
 M ppt/README.md
 M "ppt/SWEET_HOME_\354\204\234\354\232\270\354\262\255\353\205\204\354\243\274\352\261\260_\354\236\204\354\236\245_\354\242\205\355\225\251\354\240\204\353\236\265_\353\270\214\353\246\254\355\225\221.pptx"
 M ppt/generate_ppt.py
D  ppt/index.html
 M reviews/README.md
 M web/README.md
 M web/app.js
 M web/engine.js
 M web/index.html
 M web/styles.css
 M web/test_engine.js
=== FILE CHECK ===
REMOVED: index.html
REMOVED: .nojekyll
REMOVED: ppt/index.html
=== GH PAGES API ===
{
  "message": "Not Found",
  "documentation_url": "https://docs.github.com/rest/pages/pages#get-a-apiname-pages-site",
  "status": "404"
}
gh: Not Found (HTTP 404)
EXIT_CODE=1
```
- **판정:** `index.html`, `.nojekyll`, `ppt/index.html` 3개 파일 모두 워킹 트리에서 삭제되었고 Git 인덱스에 삭제 스테이징(`D `) 완료. 원격 GitHub Pages API `HTTP 404`로 **Pages 완전 비활성화(OFF) 확인**.

---

### 2-2. 활성 저장소 금지 문자열 전수 스캔 (`.git/`, `reviews/` 제외 38개 파일 + `reviews/README.md` + `.pptx` XML 46개)
```bash
python3 # 38개 활성 파일(.md/.js/.html/.css/.py) + reviews/README.md 대상 9대 금지 문자열 + index.html/github.io/.nojekyll 추가 스캔
```
**실행 결과 요약 (전체 41건 히트 중 테스트 부정단언 30건 vs 본문 실존 11건):**

| 금지 문자열 | 활성 38개 파일 총 히트 | `web/test_engine.js` 부정 단언(허용) | **비테스트 본문 실존 히트** | `reviews/README.md` | `.pptx` 23슬라이드+23노트+rels |
| :--- | :---: | :---: | :---: | :---: | :---: |
| `iamywl.github.io` | 2 | 2 (`L2072, L2077`) | **0건** | 0 | 0 |
| `GitHub Pages` *(대소문자 무시)* | 3 | 3 (`L2072, L2073, L2077`) | **0건** | 0 | 0 |
| `서울주택도시공사` | 16 | 6 (`L1014, 1019, 1249, 1687, 2072, 2077`) | **10건** *(실오류 1 + 검색어 1 + 괄호 병기 8)* | 0 | 0 |
| `http://` | 8 | 7 (`L1013, 1014, 1019, 1249, 1687, 2072, 2077`) | **1건** (`research/02_공공임대.md:236`) | 0 | 0 |
| `vertexaisearch` | 6 | 6 (`L1014, 1019, 1249, 1687, 2072, 2077`) | **0건** | 0 | 0 |
| `grounding-api-redirect` | 4 | 4 (`L1019, 1249, 1687, 2077`) | **0건** | 0 | 0 |
| `www.nhis.go.kr` | 1 | 1 (`L2129`) | **0건** | 0 | 0 |
| `02-2133-6283` | 1 | 1 (`L2130`) | **0건** | 0 | 0 |
| `ppt/index.html` | 0 | 0 | **0건** | 0 | 0 |

**비테스트 본문 실존 히트 11건 정확한 파일·라인 목록:**
1. **`./research/02_공공임대.md:236`** (`http://` — **P1 실결함**):  
   `참고용 미러(비공식 미러, 인증서 오류): http://gbhouse.or.kr/pages/download.php?sn=474&fname=m192%2F2604%2F02%2F20260402_5eb8290b10a8aee4ba81d9eb536eafdb`
2. **`./personas/P04_입사전후타이밍_전세임대_월세현금지원형.md:64`** (`서울주택도시공사` — **P1 실결함**):  
   `입주 대상자가 원하는 동네의 민간 주택(전용 85㎡ 이하)을 직접 물색하면, **LH(한국토지주택공사) 또는 SH(서울주택도시공사)**가 집주인과 전세계약을 체결한 뒤...`
3. **`./personas/P01_최저주거비_공공임대_중기전용주택형.md:36`** (`서울주택도시공사` — **P2 구 검색 프롬프트**):  
   `| **필수 1** | \`2026 SH 서울주택도시공사 LH 청년 매입임대주택 3순위 1인가구 소득기준 자산기준 보증금 월세\` |`
4. **괄호형 구 사명 병기 8건 (`서울주택도시개발공사(구 서울주택도시공사, 2025.7.11 사명 변경)` 형태 — P2 엄격 무히트 정책 시 정리 검토):**
   - `./personas/P01_최저주거비_공공임대_중기전용주택형.md:59`, `:241`
   - `./personas/P03_초역세권신축_청년안심주택_서울시이자지원형.md:60`, `:248`
   - `./personas/P04_입사전후타이밍_전세임대_월세현금지원형.md:245`
   - `./personas/P06_여의도_선릉_양방향출퇴근_골든입지형.md:276`
   - `./personas/P07_입사초기공백기_단기브릿지_사택코리빙형.md:138`, `:318`

- **추가 스캔 (`index.html`, `github.io`, `.nojekyll`):** `.nojekyll` 0건, `github.io` 비테스트 0건, `index.html` 15건 전수 `web/index.html` 또는 `web/README.md` 내 `./index.html` 참조로 루트 `index.html`·`ppt/index.html` 잔존 링크 **0건**.

---

### 2-3. 상대 경로 링크 크롤러 & 외부 GitHub URL 실측
```bash
python3 # 활성 32개 .md + reviews/README.md + web/index.html + web/engine.js + web/app.js 상대 링크 실존 검증
curl -sIL --max-time 8 "https://github.com/iamywl/SWEET_HOME"
curl -sIL --max-time 8 "https://github.com/iamywl/SWEET_HOME/raw/main/ppt/SWEET_HOME_%EC%84%9C%EC%9A%B8%EC%B2%AD%EB%85%84%EC%A3%BC%EA%B1%B0_%EC%9E%84%EC%9E%A5_%EC%A2%85%ED%95%A9%EC%A0%84%EB%9E%B5_%EB%B8%8C%EB%A6%AC%ED%95%91.pptx"
```
**실행 결과 증적:**
- **활성 `.md` 32개 (`reviews/` 제외):** 상대 경로 링크 **981건 전수 실존 (끊긴 링크 0건)**  
  *(주요 파일별: `README.md` 37건, `ROADMAP.md` 278건, `APPLICATION_GUIDE.md` 9건, `COVERAGE_COMPLETENESS_PROOF.md` 135건, `personas/README.md` 105건, `personas/P10` 10건, `ppt/README.md` 7건, `web/README.md` 5건, `research/README.md` 25건 — 참고: `research/10_추가금융_공급유형_취득세.md:296,458`의 `[별표 1](시행 2026.8.28)`은 공백 포함으로 CommonMark/GFM 링크 비파싱 일반 텍스트)*
- **`reviews/README.md`:** 상대 경로 링크 **51건 전수 실존 (끊긴 링크 0건)**
- **`web/index.html`:** 상대 경로 `href`/`src` **42건 전수 실존 (끊긴 링크 0건)**
- **`web/engine.js` (21건) · `web/app.js` (1건):** 상대 파일 참조 **22건 전수 실존 (끊긴 링크 0건)**
- **총계:** **1,096건 상대 경로 링크 중 끊긴 링크 0건 (100% PASS)**.
- **외부 GitHub URL 실측:** 저장소 루트 `HTTP/2 200`, `raw/main/ppt/...pptx` 다운로드 링크 `302 → raw.githubusercontent.com → HTTP/2 200` 확인.

---

### 2-4. 디스크 실물 모수 · 테스트 실행 · PPTX XML 전수 검산
```bash
node web/test_engine.js 2>&1 | tail -n 30
python3 # personas/research 파일 수, .pptx ZIP 내 slide*.xml 수, notesSlide*.xml 텍스트 스캔
```
**실행 결과 증적:**
- `personas/P01~P14`: **14개 파일** 실존 (`P01` ~ `P14`)
- `research/01~10`: **10개 파일** 실존 (`01` ~ `10`)
- `web/engine.js`: `SEOUL_25_GU_AUDIT` **25개 구**, `ALL_COMPLEX_IMJANG_CATALOG` **57개 단지** (`CX=21, L7=18, SL=18`), 정책 원장 **111건**
- `ppt/SWEET_HOME_서울청년주거_임장_종합전략_브리핑.pptx`: ZIP 내부 `ppt/slides/slide1.xml`~`slide23.xml` **정확히 23장** 실존
- `node web/test_engine.js`: `test()` 호출 **68개**, **`ALL 68 TESTS PASSED!`** (종료 코드 `0`)
- **`.pptx` 내부 노트 스캔에서 구 수치 잔존 1건 발견:** `ppt/notesSlides/notesSlide3.xml` (`ppt/generate_ppt.py:575` 유래) 내 **`web/engine.js 55개 단위테스트`** 발견!

---

## 3. 원문 인용 대조 및 팩트/수치 검증 내역

### 3-1. 핵심 안내 문서 7종 + `ppt/generate_ppt.py` 수치 정합성 매트릭스

| 기준 항목 (디스크 실물) | `README.md` | `ROADMAP.md` | `personas/README.md` | `personas/P10` | `ppt/README.md` | `web/README.md` | `reviews/README.md` | `ppt/generate_ppt.py` (`.pptx`) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **14대 페르소나** (`14`) | ✅ `14대` (`P01~P14`) | *(P11~14 연계)* | ✅ `14대` (`P01~P14`) | *(P10 단독)* | ✅ `14대` (`P01~P14`) | ✅ `14대` (`P01~P14`) | ⚠️ L4 `P01~P14` / **L10 `P07~P11`** | ✅ `14대` (`P01~P14`) |
| **25개 구** (`25`) | ✅ `25개 전 자치구` | ✅ `서울 25개 구` | ✅ `25개 전 자치구` | ✅ `25개 전 자치구` | ✅ `25개 전 자치구` | ✅ `25개 전 자치구` | ✅ `서울 25개 구` | ✅ `25개 구` |
| **57개 실제 단지** (`57`) | ✅ `57개` (`21+18+18`) | ✅ `총 57개 실제 단지` | ✅ `57개 실제 단지` | *(7대 권역 입지)* | ✅ `57개 실제 단지` | ✅ `57개 실제 단지` | *(L24 과거 v3 21선)* | ✅ `57개 실제 단지` |
| **111건 정책** (`111`) | ✅ `111건` / `111개` | *(개별 연계)* | ✅ `111개` / `111건` | *(PROOF 연계)* | ✅ `111건` / `111개` | ✅ `111건` | ✅ `111건` | ✅ `111건` |
| **23장 PPT** (`23`) | ✅ `23장` | *(미언급)* | ✅ L7 `23장` *(L97 과거 v3 16장)* | *(미언급)* | ✅ `23장` (`01~23`) | ✅ `23장 .pptx` | ✅ L4 `23장` *(L24 과거 v3 16장)* | ✅ `23장` (실제 23슬라이드) |
| **68개 테스트** (`68`) | ⚠️ L60 `68+건` | *(미언급)* | *(L99 과거 v2 46)* | *(미언급)* | *(미언급)* | ⚠️ L4,11,43 `68+` | *(L24 과거 v3 55)* | ❌ **L575 `55개` 잔존** (L413/1696/1732 `68개`) |

### 3-2. 원문 구체적 인용 및 팩트·정합성 대조 (7개 핵심 인용)

1. **`personas/P10_여의도선릉_온라인사전임장_실전동선_단지검증형.md:19`** *(2025.7.1. 구 무이자 종료 미반영)*
   > `> ④ **청년안심주택:** 공공 3순위 457.6만 원↓ 여유 / 민간 특공 1순위 381.3만 원↓ 경계(2·3순위 457.6만 원↓ 여유, 단 무이자 보증금 지원 최대 4,500만 원은 도시근로자 100% 381.3만 원↓ 경계·서울시 이자지원 중복 불가)`
   - **대조 결과:** `README.md:77`, `ROADMAP.md:5`, `personas/README.md:20,38,59`, `ppt/README.md:29`, `web/README.md:27`은 모두 **청년안심주택 구 보증금 무이자 지원(최대 4,500만 원)이 2025.7.1. 신규 종료**되었음을 명시하고 있으나, `P10:19`만 여전히 현행 지원 제도처럼 서술되어 교차 모순이 발생함.

2. **`personas/P10_여의도선릉_온라인사전임장_실전동선_단지검증형.md:114, 197` vs `205` 및 `113, 281`** *(GitHub Pages 종료 후 모바일 웹 잔존 표기)*
   > - L114: `*(※ 로컬 web/index.html은 PC 사전·사후 정산용이며, 야외 현장에서는 제4-3장 오프라인 체크표·브라우저 PDF 인쇄본을 병행한다.)*`
   > - **L205:** `| 시간대 | 구간 · 이동 수단 | 소요 | 현장 실행 미션 (오프라인 체크표 · 모바일 웹 시뮬레이터 기록) |`
   > - **L113 / L281:** `5. **Kit 5 — 웹 시뮬레이터 탭 2·탭 4·탭 7(Phase 3 설계 연계) PC 사전·사후 정산:**` / `### 4-3. 현장 물리 임장 30대 오감 체크리스트 (웹 시뮬레이터 탭 7 스코어카드 Phase 3 설계 1:1 매핑)`
   - **대조 결과:** GitHub Pages를 OFF하고 루트 `index.html`을 삭제함에 따라 야외 모바일 호스팅 웹 시뮬레이터가 존재하지 않음에도, L205에 `모바일 웹 시뮬레이터 기록` 문구가 잔존함. 또한 L13·L114·L283은 탭 7 `구현 완료`로 갱신했으나 L113·L281 제목에는 구현 전 문구인 `Phase 3 설계`가 남아 있음.

3. **`ppt/generate_ppt.py:575` & `.pptx` (`ppt/notesSlides/notesSlide3.xml`)** *(발표자 노트 구 테스트 수 `55개` 잔존)*
   > `set_notes(s3, "급여·4대보험·세법·10대 자격 판정 정밀 보정. web/engine.js 55개 단위테스트와 1원 오차 없이 일치합니다.\n" ...)`
   - **대조 결과:** 동일 파일 L413(`23장 PPTX & 68개 자동 검산 테스트`), L1696(`68개 자동 검산 테스트`), L1732(`68개 검산 테스트`) 및 실측 `node web/test_engine.js`(`ALL 68 TESTS PASSED!`)와 충돌. 실제 배포물 `.pptx`의 3번 슬라이드 노트에 `55개 단위테스트`가 그대로 컴파일되어 있음.

4. **`reviews/README.md:10` vs `4, 39~42`** *(6인 게이트 대상 범위 오기 `P07~P11`)*
   > - L4: `본 저장소의 **모든 본문 문서(APPLICATION_GUIDE.md, ROADMAP.md, COVERAGE_COMPLETENESS_PROOF.md, personas/P01~P14, research/01~10), 23장 PPT(ppt/), 검산 엔진(web/)**...`
   > - **L10:** `1. **심층 6인 페르소나 4단계 게이트 (\`P01\` · \`P07\`~\`P11\` · \`COVERAGE_PROOF\` · \`WEB v1/v2\` · \`PPT & WEB v3\`):**`
   > - L40~42: `P12/ (6인 감사 PASS · 72 → 98/100)`, `P13/ (6인 감사 PASS · 71 → 98/100)`, `P14/ (6인 감사 PASS · 60 → 99/100)`
   - **대조 결과:** L10이 과거 시점 범위(`P07~P11`)에 머물러 있어 바로 아래 L40~42의 `P12`~`P14` 6인 감사 기록 및 L4의 `P01~P14` 선언과 불일치함.

5. **`personas/P04_입사전후타이밍_전세임대_월세현금지원형.md:64` vs `245`** *(구 SH 사명 미교정)*
   > - **L64:** `입주 대상자가 원하는 동네의 민간 주택(전용 85㎡ 이하)을 직접 물색하면, **LH(한국토지주택공사) 또는 SH(서울주택도시공사)**가 집주인과 전세계약을 체결한 뒤 청년에게 초저금리로 재임대하는 제도입니다.`
   > - L245: `2. **[서울주택도시개발공사(SH, 구 서울주택도시공사) 공식 홈페이지 및 인터넷청약](https://www.i-sh.co.kr)**`
   - **대조 결과:** L245에서는 2025.7.11 사명 변경(`서울주택도시개발공사`)을 반영했으나, 본문 핵심 설명인 L64에는 구 사명 `SH(서울주택도시공사)`가 현행 명칭으로 그대로 남아 있음.

6. **`research/02_공공임대.md:236`** *(비공식 평문 `http://` 미러 링크 잔존)*
   > `- SH 2026년 1차 청년안심주택(공공임대) 모집공고 PDF (2026.3.31, 1인 100% 4,576,036원, 영등포·동작 단지 임대료) — 공식 원문은 SH 인터넷청약(https://www.i-sh.co.kr) 또는 soco 공지에서 내려받으세요(공식 fileDown 경로 미확인). 참고용 미러(비공식 미러, 인증서 오류): http://gbhouse.or.kr/pages/download.php?sn=474&fname=...`
   - **대조 결과:** 활성 리서치 문서 전체에서 유일하게 남은 평문 `http://` URL이며, 작성자 스스로 `(비공식 미러, 인증서 오류)`로 표기한 비보안 외부 링크임.

7. **`personas/README.md:60~63`** *(번호 목록 `4.` 중복 오타)*
   > `3. **동네 선정 & 실제 단지 57선 검증 + 주말 발품:** ...`  
   > `4. **3대 공공·정책주택 심층 비교 & 포털·서류 실전 신청:** ...`  
   > **`4.`** `**계약서 도장 찍기 전(전세·반전세·민간 청년안심주택 공통 필수):** ...`  
   > `5. **입사 첫 달부터 5년 뒤 내 집 마련·이직·결혼까지 설계하려면:** ...`
   - **대조 결과:** `P14` 항목 추가 시 번호 재정렬이 누락되어 마크다운 원문에 `4.`가 2회 중복됨 (`1~6`으로 정리 필요).

---

## 4. 발견된 문제점 / 보완·재조사 권고사항

### 🔴 P0 (즉시 배포 차단 결함) — **0건**
- GitHub Pages OFF(`HTTP 404`), 루트 `index.html`·`.nojekyll`·`ppt/index.html` 삭제 및 삭제 스테이징 완료, `iamywl.github.io`·`GitHub Pages`·`vertexaisearch`·`grounding-api-redirect`·`www.nhis.go.kr`·`02-2133-6283`·`ppt/index.html` 본문 잔존 0건, 1,096건 상대 링크 중 깨진 링크 0건, `node web/test_engine.js` 68/68 PASS, `.pptx` 23장 정상 생성 확인. **구조적·링크 차단 사유 없음.**

### 🟠 P1 (최종 Push 전 반드시 교정 권고) — **6건**
1. **[P1-1 | 위생 `http://`] `research/02_공공임대.md:236`:** 비공식 평문 `http://gbhouse.or.kr/...` 미러 링크 삭제(같은 줄에 이미 공식 `https://www.i-sh.co.kr`·`soco` 안내 존재).
2. **[P1-2 | 위생 구 SH 사명] `personas/P04_입사전후타이밍_전세임대_월세현금지원형.md:64`:** `SH(서울주택도시공사)` → `SH(서울주택도시개발공사)`로 정정.
3. **[P1-3 | Markdown-First 정합] `personas/P10_여의도선릉_온라인사전임장_실전동선_단지검증형.md:205`:** Course A 표 헤더의 `(오프라인 체크표 · 모바일 웹 시뮬레이터 기록)`을 L114·L197과 동일하게 `(오프라인 체크표 · 귀가 후 로컬 PC web/index.html 정산)`으로 정정.
4. **[P1-4 | 정책 팩트 교차 정합] `personas/P10_여의도선릉_온라인사전임장_실전동선_단지검증형.md:19`:** 청년안심주택 `무이자 보증금 지원 최대 4,500만 원` 설명에 `2025.7.1. 신규 종료` 사실을 반영하여 `README.md`·`ROADMAP.md`·`personas/README.md`·`ppt/README.md`·`web/README.md`와 일치시킴.
5. **[P1-5 | PPT 수치 정합] `ppt/generate_ppt.py:575` 및 `.pptx` 재생성:** Slide 3 발표자 노트의 `web/engine.js 55개 단위테스트` → `web/engine.js 68개 단위테스트`로 수정 후 `python3 ppt/generate_ppt.py`로 `.pptx` 재빌드.
6. **[P1-6 | 문서 모수 정합] `reviews/README.md:10`:** `P01 · P07~P11` → `P01 · P07~P14`로 갱신.

### 🟡 P2 (품질 보완 · 마크다운 완성도 제고) — **5건**
1. **[P2-1] `personas/README.md:61~63`:** 3장 의사결정 트리 중복 번호 `4.` → `1~6` 순차 정리.
2. **[P2-2] `README.md:60` & `web/README.md:4,11,43`:** 테스트 수 `68+건`/`68+ 테스트`를 실측 정확한 `68개`로 통일(`ppt/generate_ppt.py`와 표기 일원화).
3. **[P2-3] `personas/P10:113,281`:** 이미 구현 완료된 탭 7 제목의 `(Phase 3 설계 연계)` / `Phase 3 설계 1:1 매핑` → `(구현 완료)` / `1:1 매핑`으로 정돈.
4. **[P2-4] `personas/P01:36` 및 `P01/P03/P04/P06/P07` 괄호 병기 8곳:** `P01:36` 검색 키워드의 `서울주택도시공사`를 `서울주택도시개발공사`로 갱신하고, 저장소 전체에서 문자 단위 무히트(`0 hits`) 위생 정책을 강제하려면 8곳의 `(구 서울주택도시공사, 2025.7.11 사명 변경)`을 `(2025.7.11 사명 변경)`으로 간소화 검토.
5. **[P2-5] `web/index.html:654` & 최종 게이트 인덱스:** `WEB v2` 카드의 `"모바일 임장 스코어카드"` 문구를 `"현장 임장 스코어카드"`로 다듬고, 이번 `FINAL_MD_PPT57` 게이트 통과 직후 `reviews/README.md`와 `personas/README.md` 5장 표에 `FINAL_MD_PPT57 (23장 PPT · 57개 실제 단지 · WEB v4 68개 테스트)` 행 추가 권장.

---

## 5. 최종 판정

**`VERDICT: MINOR_FIX`**

- **판정 근거:** GitHub Pages 비활성화(`HTTP 404`), 루트·PPT HTML 3종 삭제 스테이징, 활성 저장소 1,096건 상대 링크 무결성(0건 깨짐), `iamywl.github.io`/`GitHub Pages`/`vertexaisearch`/`grounding-api-redirect`/`www.nhis.go.kr`/`02-2133-6283`/`ppt/index.html` 본문 0건, 23장 `.pptx` 실물 및 68/68 테스트 통과 등 **P0 배포 차단 사유는 0건**입니다. 다만 별도 외부 재조사 없이 즉시 수정 가능한 **6건의 P1 위생·정합 결함**(`research/02:236` 평문 `http://` 비공식 미러, `personas/P04:64` 구 SH 사명, `personas/P10:19` 25.7.1 무이자 종료 미반영 및 `P10:205` 모바일 웹 잔존 문구, `ppt/generate_ppt.py:575`/`.pptx` 노트 `55개` 구 테스트 수, `reviews/README.md:10` `P07~P11` 구 범위)을 보정한 뒤 최종 푸시할 것을 권고합니다.
