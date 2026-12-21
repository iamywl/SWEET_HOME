# `reviews/` — 멀티 에이전트 검증 · 감사 · 팩트체크 통합 아카이브

> **이 폴더는 무엇인가요?**  
> 본 저장소의 **모든 본문 문서(`APPLICATION_GUIDE.md`, `ROADMAP.md`, `COVERAGE_COMPLETENESS_PROOF.md`, `personas/P01~P14`, `research/01~10`), 23장 PPT(`ppt/`), 검산 엔진(`web/`)가 근거 없이 작성되지 않았음을 증명하는 감사 증적 아카이브**입니다. 일반 독자는 마크다운 본문과 `.pptx`만 보셔도 충분하며, 수치나 출처의 검증 이력을 직접 확인하고 싶을 때 이 폴더를 참고하시면 됩니다.

---

## 1. 2대 품질 보증 검증 파이프라인

1. **심층 6인 페르소나 4단계 게이트 (`P01` · `P07`~`P14` · `APPLICATION_GUIDE` · `COVERAGE_PROOF` · `WEB v1~v4` · `PPT 23장`):**
   - **① 6개 전문 검토 페르소나(`R1`~`R6`):** 정책법령(`R1`), 금융·세무 `python3 Decimal` 검산(`R2`), 보증리스크·사기방어(`R3`), 신입사원 실무현실(`R4`), 여의도·선릉 통근·시세(`R5`), 링크 무결성·보안·GFM 구조(`R6`) 병렬 감사
   - **② 검토 이행 감사관(`AUDIT_review_compliance.md`):** 6인 전원의 실제 실행 로그(`transcript.jsonl`)를 파싱해 100% 완독 여부, 도구 실행 성공률, 원문 행 번호·인용구 일치율, 보고서 간 4-gram/5-gram Jaccard 유사도(복붙 부재) 감사
   - **③ 신빙성 평가 및 표적 재조사 디렉터(`CREDIBILITY_verdict.md`):** 100점 만점 채점 후 결함 발견 시 전용 재조사 에이전트를 투입해 웹·코드 재검증 및 원문 수정 후 `APPROVED_FOR_PUSH` 승인
2. **주제별 4단계 검증 파이프라인 (`ROADMAP` · `research/01~10` · `personas/P01~P06`):**
   - 각 폴더 내 `persona_review.md`(3관점 리뷰) · `factcheck.md`(출처 대조) · `audit.md`(리뷰 감사·필수수정 목록) · `recheck.md`(수정 후 재검토) + `2026-12_재검증/` · `2026-12_커버리지/` 교차 동기화 로그 수록

---

## 2. 전체 검증 아카이브 인덱스

### 핵심 종합 문서 · PPT & 웹 시뮬레이터 검증
| 대상 | 폴더 | 이행 감사 | 신빙성 점수 (1차 → 최종) | 핵심 증적 |
| :--- | :--- | :---: | :---: | :--- |
| **최종 마크다운 전환 · 23장 PPT & 웹 v4.1 (57개 단지 · 70 테스트)** | [FINAL_MD_PPT57/](./FINAL_MD_PPT57/) | [PASS](./FINAL_MD_PPT57/AUDIT_review_compliance.md) | **77 → 99 / 100** ([판정서](./FINAL_MD_PPT57/CREDIBILITY_verdict.md)) | 웹 호스팅 비활성화(`HTTP 404`) · 23장 시각 전수 검수 · 57선 1원 검산 & `commuteOverride` · 70/70 테스트 PASS · 링크 1,075건 0깨짐 |
| **16장 전략 PPT & 웹 v3 (21개 실제 단지 연동)** | [PPT/](./PPT/) | [PASS](./PPT/AUDIT_review_compliance.md) | **60 → 99 / 100** ([판정서](./PPT/CREDIBILITY_verdict.md)) | 16장 시각 전수 검수, Slide 4 30셀 원장 100% 일치, `public_rental`·`#03` 가드, 55/55 테스트 PASS |
| **100% 정책 커버리지 증명서 (111건)** | [COVERAGE_PROOF/](./COVERAGE_PROOF/) | [PASS](./COVERAGE_PROOF/AUDIT_review_compliance.md) | **57 → 99 / 100** ([판정서](./COVERAGE_PROOF/CREDIBILITY_verdict.md)) | 2단계 Capture-Recapture 92→111건, 공셀 11→9개 정정, 18개 표 오류 0건 |
| **웹 시뮬레이터 v1 (탭 1~5)** | [WEB/v1_simulator/](./WEB/v1_simulator/) | [PASS](./WEB/v1_simulator/AUDIT_review_compliance.md) | **71 → 99 / 100** ([판정서](./WEB/v1_simulator/CREDIBILITY_verdict.md)) | 261구간 `Decimal` 0원 오차, HUG 24셀 공식 요율표, 9대 통근 조합 동점 역전 0건 |
| **웹 시뮬레이터 v2 (임장 탭 7)** | [WEB/v2_imjang/](./WEB/v2_imjang/) | [PASS](./WEB/v2_imjang/AUDIT_review_compliance.md) | **55 → 99 / 100** ([판정서](./WEB/v2_imjang/CREDIBILITY_verdict.md)) | 신탁/위반/근생 연동, HF 90% 특약 분리, Step 0 경고, 46/46 단위 테스트 PASS |
| **주거 로드맵 (`ROADMAP.md`)** | [ROADMAP/](./ROADMAP/) | [audit.md](./ROADMAP/audit.md) | [recheck.md](./ROADMAP/recheck.md) | 필수수정 10건 반영 + `06~10` 교차 동기화 완료 |

### 심층 페르소나 (`personas/P01` ~ `P14`) & 실전 신청 매뉴얼 검증
- **교차 프레임워크 MECE 감사:** [PERSONA_FRAMEWORK_REVIEW.md](./personas/PERSONA_FRAMEWORK_REVIEW.md)
- **개별 검증 폴더:**
  - [P01/](./personas/P01/) *(초기 4파일 + 6인 심층 재검증 **69 → 98/100** [판정서](./personas/P01/CREDIBILITY_verdict.md))*
  - [P02/](./personas/P02/) · [P03/](./personas/P03/) · [P04/](./personas/P04/) · [P05/](./personas/P05/) · [P06/](./personas/P06/)
  - [P07/](./personas/P07/) *(6인 감사 PASS · **53 → 98/100** [판정서](./personas/P07/CREDIBILITY_verdict.md))*
  - [P08/](./personas/P08/) *(6인 감사 PASS · **66 → 98/100** [판정서](./personas/P08/CREDIBILITY_verdict.md))*
  - [P09/](./personas/P09/) *(6인 감사 PASS · **63 → 99/100** [판정서](./personas/P09/CREDIBILITY_verdict.md))*
  - [P10/](./personas/P10/) *(6인 감사 PASS · **67 → 98/100** [판정서](./personas/P10/CREDIBILITY_verdict.md))*
  - [P11/](./personas/P11/) *(6인 감사 PASS · **58 → 98/100** [판정서](./personas/P11/CREDIBILITY_verdict.md) — 핵심 21개 실제 단지 자율 실사)*
  - [P12/](./personas/P12/) *(6인 감사 PASS · **72 → 98/100** [판정서](./personas/P12/CREDIBILITY_verdict.md) — 서울 25개 구 감사 & 7호선 18선 실사)*
  - [P13/](./personas/P13/) *(6인 감사 PASS · **71 → 98/100** [판정서](./personas/P13/CREDIBILITY_verdict.md) — 선릉 0·1환승 전수망 & 18선 확장 실사)*
  - [P14/](./personas/P14/) *(6인 감사 PASS · **60 → 99/100** [판정서](./personas/P14/CREDIBILITY_verdict.md) — 3대 공공주택 완전해부 & `APPLICATION_GUIDE.md` 실전 신청 매뉴얼)*

### 주제별 리서치 (`research/01` ~ `10`) 및 교차 재검증
- **주제별 검증 폴더:** [01/](./research/01/) · [02/](./research/02/) · [03/](./research/03/) · [04/](./research/04/) · [05/](./research/05/) · [06/](./research/06/) · [07/](./research/07/) · [08/](./research/08/) · [09/](./research/09/) · [10/](./research/10/)
- **2026-12 전수 교차 재검증 & 동기화 로그:** [2026-12_재검증/](./2026-12_재검증/) (`factcheck_finance.md`, `factcheck_housing.md`, `gap_analysis.md`, `sync_log_06-08.md`, `sync_log_09-10.md`, `recheck_*.md`)
- **공식 카탈로그 대조 감사:** [2026-12_커버리지/](./2026-12_커버리지/) (`national_catalog.md`, `seoul_catalog.md`)
