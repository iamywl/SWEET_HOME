# [Reviewer R5] 서울 25개 자치구 · 7호선 전 구간 · 선릉 0/1환승 교통 정확도 최종 감사 보고서 (`FINAL_MD_PPT57`)

> **검토 일시:** 2026-12-21  
> **검토자:** Reviewer R5 (Seoul 25-Gu, Line 7 & Seolleung 0/1-Transfer Transit Accuracy Reviewer)  
> **기준 원장 문서:** `personas/P12_서울25개자치구_7호선전구간_실제단지18선_종단임장리포트.md` · `personas/P13_선릉0환승1환승_지하철버스전수망_전세월세_실제단지18선_확장임장리포트.md` · `personas/P11_여의도선릉_7대권역_실제단지21선_온라인임장_실사판독리포트.md`  
> **감사 대상 파일:** `ppt/generate_ppt.py` (Slides 7, 14~20 및 전체 23슬라이드 교차점검) · `ppt/SWEET_HOME_서울청년주거_임장_종합전략_브리핑.pptx` (컴파일 OOXML 실물) · `web/engine.js` · `web/app.js` · `web/index.html`

---

## 1. 검토 페르소나 및 검증 범위

- **페르소나 역할:** 서울 25개 전 자치구 전수 감사, 7호선 전 구간(온수~도봉산 41역 중 25역) 종단 통근·혼잡도, 선릉역(GBD) 0환승·1환승 지하철 및 직통버스 13개·미경유 10개 노선 교정, 비서울 행정구역 경계 함정(광명·성남·구리/남양주), 역·출구 팩트 교정 및 Tab 4·Tab 7 웹 렌더링 정합성을 `P12`·`P13` 원장과 1:1 대조 검증.
- **전수 정독 완료 범위:**
  1. `personas/P12` (L1~L411 전량), `personas/P13` (L1~L325 전량), `personas/P11` 핵심 역·출구 교정 구간
  2. `ppt/generate_ppt.py` (L1~L1761 전량, 특히 Slide 7 `L790~L835`, Slide 14 `L1147~L1218`, Slide 15 `L1219~L1272`, Slide 16 `L1273~L1337`, Slide 17 `L1338~L1388`, Slide 18 `L1389~L1441`, Slide 19 `L1442~L1492`, Slide 20 `L1493~L1565`) 및 실제 생성된 `.pptx` 23슬라이드 OOXML 전수 추출
  3. `web/engine.js` (`NEIGHBORHOODS` `L1411~L1525`, `IMJANG_NEIGHBORHOOD_META` `L4012~L4127`, `LINE7_CORRIDORS` `L4129~L4136`, `SEOLLEUNG_EXT_CORRIDORS` `L4138~L4145`, `SEOUL_25_GU_AUDIT` `L4147~L4173`, `NON_SEOUL_BORDER_TRAPS` `L4175~L4188`, `SEOLLEUNG_DIRECT_BUSES` `L4190~L4204`, `SEOLLEUNG_NON_STOPPING_BUSES` `L4206`, `evaluateImjangProperty` `L4360~L4760`, `ALL_COMPLEX_IMJANG_CATALOG` 57선 `L4890~L8030`)
  4. `web/app.js` (L1~L1811 전량, 특히 Tab 4 `L1348~L1420` 및 Tab 7 `L1005~L1515`)
  5. `web/index.html` (L1~L952 전량, 특히 Tab 4 `L390~L475` 및 Tab 7 `L660~L940`)

---

## 2. 실행한 검증 도구/명령어 및 결과 증적

### 2-1. 기존 자동 테스트 스위트 및 파일 동기화·URL 위생 검증
```bash
node /home/ywlee/SWEETHOME/web/test_engine.js
# 결과: ALL 68 TESTS PASSED! (테스트 [56]~[68] v4 25개 구·선릉 13버스·57개 단지 정합 포함)

ls -la --time-style=full-iso ppt/generate_ppt.py ppt/SWEET_HOME_서울청년주거_임장_종합전략_브리핑.pptx web/engine.js web/app.js web/index.html
# 결과:
# generate_ppt.py : 2026-12-21 07:30:14 UTC (144,122 bytes)
# .pptx 바이너리   : 2026-12-21 07:30:23 UTC (181,442 bytes — generate_ppt.py 수정 9초 후 정상 재생성 확인)

grep -rn "vertexaisearch\|grounding-api-redirect" ppt/generate_ppt.py web/engine.js web/app.js web/index.html personas/P12*.md personas/P13*.md
# 결과: ZERO redirect URLs found

# 공식 포털 HTTP 응답 확인 (GET 기준)
# https://housing.seoul.go.kr/site/main/home -> HTTP 200 (HEAD -I는 서버 정책상 404, GET 200 정상)
# https://soco.seoul.go.kr/youth/main/main.do -> HTTP 200
# https://www.gwangjin.go.kr -> HTTP 200
# https://www.junggu.seoul.kr -> HTTP 200
```

### 2-2. `python3` OOXML(`.pptx`) × `node` (`engine.js`) × `P12`/`P13` 전수 교차 검산 증적
1. **서울 25개 자치구 3자 대조 (`P12` vs `.pptx` Slide 14 vs `SEOUL_25_GU_AUDIT`):**
   - 총 자치구 수: `P12 = 25`, `Slide 14 = 25 (좌 13 + 우 12)`, `SEOUL_25_GU_AUDIT = 25` (중복 0건).
   - 등급 분포: `Tier S: 3 (영등포·동작·성동)` / `Tier A: 5 (광진·강서·관악·강남·서초)` / `Tier B: 10 (구로·금천·중랑·송파·강동·동대문·마포·양천·용산·중구)` / `Tier C: 7 (종로·서대문·은평·성북·노원·강북·도봉)` — **3자 100% 일치**.
   - 7호선 통과 자치구(`hasLine7=true` / `O`): **10개 구** (`영등포·동작·광진·강남·서초·구로·금천·중랑·노원·도봉`) — **3자 100% 일치**.
   - YBD/GBD D2D 소요시간 범위: 25개 전 구 100% 일치 (`노원구`의 `62~78분+` 포함).
2. **선릉 직통버스 13개 & 미경유 10개 전역 감사 (`P13` vs `.pptx` 23슬라이드 전량 vs `engine.js`·`app.js`·`index.html`):**
   - `SEOLLEUNG_DIRECT_BUSES` 13개: `['360','341','146','740','472','4312','333','6411','3414','3426','N13','N31','N61']` — Slide 15와 **13/13 완전 일치**.
   - `SEOLLEUNG_NON_STOPPING_BUSES` 10개: `['242','3411','3412','301','350','401','420','143','3422','4319']` — Slide 15와 **10/10 완전 일치**, 직통 배열과의 교집합 `[]` (0건).
   - 23슬라이드 전체 OOXML 및 웹 3종 파일 정규식 스캔 결과, 미경유 10개 노선이 선릉 정차 노선으로 오분류된 사례 **0건** (오직 미정차 경고·교정 문맥 또는 세대수/월세 등 비버스 수치로만 출현).
3. **신규 36개 단지(`L7-01~18`, `SL-01~18`) 수치·등급·통근·필터 자동 검산:**
   - `P12` 마스터표 18선(`L7-01~18`) vs `engine.js` `LINE7_COMPLEX_IMJANG_CATALOG`: `initCashWon`, `monthlyCostWon`, `rirPct`, `verdict` (`S4/A9/B5/X0`) **18/18 1원 단위 일치**.
   - `P13` 마스터표 18선(`SL-01~18`) vs `engine.js` `SEOLLEUNG_COMPLEX_IMJANG_CATALOG`: `SL-03(X)` 분리 포함 **18/18 1원 단위 일치** (`S5/A8/B4/X1`).
   - `index.html` `<select id="cxNeighborhood">` 및 `<select id="imjNeighborhood">`: `IMJANG_NEIGHBORHOOD_META` 19개 키와 **누락 0 / 잉여 0 완전 일치**.
   - **결함 탐지 결과 (`node` 실행 증적):**
     - `evaluateImjangProperty(c.slotPreset, defProf)` 실행 시 **9개 확장 단지**에서 `commuteYbdMin`/`commuteGbdMin`이 `P12`/`P13` 실측 대비 **10~19분 괴리** 발생 (`SL-12 불광 Δ여=-19m/Δ선=-8m`, `SL-16 목동 Δ선=-18m`, `SL-18 서초 Δ선=+16m/Δ여=-11m`, `SL-15 미아 Δ여=-16m/Δ선=-11m`, `SL-05 길동 Δ선=-15m`, `L7-16·17 상봉 Δ여=+9m/Δ선=+10m` 등).
     - `filterRealComplexCatalog({catalogScope:'ALL', leaseFilter:'PUBLIC'})` 실행 시 총 **23건**만 반환되어, SH 공공임대 세대를 보유한 청년안심주택 **15개 단지(`L7-04/08/10/18`, `SL-11`, `CX-06/08/09/11/13/14/16/17/18/20`)**가 필터에서 누락됨.

---

## 3. 원문 인용 대조 및 팩트/수치 검증 내역

### 3-1. 서울 25개 자치구 전수 감사 & 4대 신규 정책/함정 검증 (`PASS`)
1. **광진형 월세 240만 (`P12` L50 vs `Slide 14` L1178·L1211 vs `engine.js` L4151):**
   - `generate_ppt.py:1178`: `["광진 (A)", "O", "여 40~49 / 선 24~31", "월 77만 / 전 2.33억", "★광진형 월세 240만(신규발굴)"]` 및 `L1211`: `① 광진형 청년월세 240만(중위150%↓·8천/60↓·중복X)`
   - `web/engine.js:4151`: `districtPolicy: '광진형 청년월세 240만(신규발굴 · 중위 150%↓·8천/60만↓·중복제외) · 안심홈', tier: 'Tier A'` → **P12 원문과 완전 정합**.
2. **은평형 월세 120만 (`P12` L67 vs `Slide 14` L1197·L1212 vs `engine.js` L4168):**
   - `generate_ppt.py:1197`: `["은평 (C)", "X", "여 36~48 / 선 52~64", "월 58~68 / 전 1.70억", "★은평형 월세 120만(선릉 컷)"]`
   - `web/engine.js:4168`: `districtPolicy: '은평형 청년월세 120만(신규발굴 · 재산 1억↓·중복제외) · 선릉 D2D 초과 컷오프', tier: 'Tier C'` → **완전 정합**.
3. **중구 내편청년 6억↓ 40만 (`P12` L64 vs `Slide 14` L1194·L1212 vs `engine.js` L4165):**
   - `generate_ppt.py:1194`: `["중구 (B)", "X", "여 28~34 / 선 31~38", "월 68~75 / 전 2.31억", "★내편청년 이사비 40(6억↓!)"]`
   - `web/engine.js:4165`: `districtPolicy: '내편청년 중구 중개·이사비 최대 40만(신규발굴 · 임대차 6억↓!) · 안심홈', tier: 'Tier B'` → **완전 정합**.
4. **서대문 2027 중위 120%↓ 초과 탈락 (`P12` L66 vs `Slide 14` L1196·L1213 vs `engine.js` L4167):**
   - `generate_ppt.py:1213`: `④ 서대문 2027 중개조례는 중위 120%(307.7만↓)라 월 355만 초과 탈락!`
   - `web/engine.js:4167`: `districtPolicy: '2027.1.1 중개보수 조례(중위 120%↓ → 본 프로필 월 355만 초과 탈락!) · 안심장비', tier: 'Tier C'` → **2026 기준 중위 120%(`3,077,086원`) < 과세 보수월액 `355만 원` 산술 검증 완료, 완전 정합**.

### 3-2. 선릉 13개 검증 직통버스 & 10개 미경유 노선 검증 (`PASS`)
- `generate_ppt.py:1242-1251` (Slide 15): `360`, `341`, `146`, `740` (`여의도·고터 X!`), `472` (`은평 X!`), `4312` (`구 4412`), `333` (`편도 · 출근만 정차·퇴근 미경유`), `6411` (`회차 · 선릉 7번 회차`), `3414·3426`, `N13·31·61` 총 13개 노선 + 하단 빨간 배너(`L1263`): `242 · 3411 · 3412 · 301 · 350 · 401 · 420 · 143 · 3422 · 4319번은 선릉역에 정차하지 않습니다!`
- `web/engine.js:4190-4206`: 동일 13개 직통 객체 + 동일 10개 `SEOLLEUNG_NON_STOPPING_BUSES` 배열.
- `web/app.js:1395-1417`: Tab 4 `#nonStoppingBusNotice`와 `#seolleungBusTableBody`에 10개 미경유 노선 및 13개 직통버스 전수 렌더링 확인.

### 3-3. 비서울 행정구역 경계 함정 검증 (`PASS`)
- `generate_ppt.py:1309-1333` (Slide 16):
  - **광명 (`철산·광명사거리`)**: 서울시 이자지원(연 400만 vs 광명 60~70만·버팀목 제외)·월세 240만·이사비 40만·안심계약 동행·기후동행 광명버스 X → `연 최대 330~400만 손실`, `K-패스 청년 30% / The 경기패스` 우회 명시.
  - **성남·구리/남양주**: `복정역 역사는 송파구 장지동이나 2번 출구 원룸촌(동서울대·복정동)과 다음 역 가천대~모란은 경기도 성남시!`, `8호선 비서울: 남위례~모란(성남) 및 장자호수공원~별내(구리·남양주)는 서울시·SH 지원 전액 배제`.
- `web/engine.js:4175-4188` (`NON_SEOUL_BORDER_TRAPS`) & `web/app.js:1369-1378`: 2대 경계 함정(3개 구간 포함)이 Tab 4 `#borderTrapsBox`에 경고 배너로 100% 정상 출력됨.

### 3-4. 6대 역·출구 및 노선 제한 팩트 교정 전수 대조 (`PASS`)
| 교정 항목 | `ppt/generate_ppt.py` (`.pptx` 확인) | `web/engine.js` | 오기 잔존 |
| :--- | :--- | :--- | :---: |
| **상도 휴엔하임 → 장승배기 4번** | Slide 8 `L858`, Slide 17 `L1354` (`상도역 아닌 장승배기 4번 1분`), Slide 20 `L1510` | `IMJANG_NEIGHBORHOOD_META` `L4070`, `L7-07` `L6098·L6108·L6112` | **0건** |
| **BX201 → 서울대입구 1·2번** | Slide 7 `L805·L828`, Slide 8 `L858`, Slide 11 `L1000`, Slide 20 `L1506` | `IMJANG_NEIGHBORHOOD_META` `L4046`, `CX-18` `L5560·L5575` | **0건** |
| **효성해링턴 → 당산 11번** | Slide 2 `L483`, Slide 7 `L800`, Slide 8 `L858`, Slide 9 `L916` | `IMJANG_NEIGHBORHOOD_META` `L4016`, `CX-01` `L4898·L4912` | **0건** |
| **포레나당산 → 영등포구청 6번** | Slide 7 `L801`, Slide 8 `L858`, Slide 9 `L919` (`2·5 영등포구청 6번 146m`) | `NEIGHBORHOODS` `L1427`, `IMJANG_NEIGHBORHOOD_META` `L4022`, `CX-04` `L5015` | **0건** |
| **청량리 분당선 평일 ~9회 제한** | Slide 15 `L1228`, Slide 18 `L1405`, Slide 19 `L1484` | `IMJANG_NEIGHBORHOOD_META` `L4106`, `SEOUL_25_GU_AUDIT` `L4161`, `SL-09` `L7354` | **0건** |
| **L7-18 노원 여의도 D2D 72~78분 컷오프** | Slide 8 `L869`, Slide 14 `L1199` (`62~78+`), Slide 16 `L1290`, Slide 17 `L1379` (`여의도 D2D 72~78분+`) | `IMJANG_NEIGHBORHOOD_META` `L4088`, `SEOUL_25_GU_AUDIT` `L4170`, `L7-18` `L6780·L6794` | **0건** |

### 3-5. 결함이 발견된 원문 코드 인용 (P1 2건 핵심 증적)
- **인용 1 (`web/engine.js:4138-4145` & `L4691-L4696` — 광역 권역 평균값으로 인한 개별 단지 통근시간 왜곡):**
  ```js
  // web/engine.js:4135, 4142-4144
  { id: 'l7_jungnang_nowon', name: '7호선 ⑥ 사가정 · 상봉 · 노원', ..., ybdMin: 56, gbdMin: 40, ... }
  { id: 'sl_mapo_seodaemun_ep', name: '선릉확장 ④ 공덕 · 충정로 · 불광', ..., ybdMin: 18, gbdMin: 37, ... }
  { id: 'sl_yongsan_jung_seongbuk', name: '선릉확장 ⑤ 삼각지 · 충무로 · 미아사거리', ..., ybdMin: 24, gbdMin: 29, ... }
  { id: 'sl_yangcheon_gudi_seocho', name: '선릉확장 ⑥ 오목교 · 구디 · 서초역', ..., ybdMin: 19, gbdMin: 24, ... }
  ```
  - `evaluateImjangProperty()`(`L4691-L4696`)가 개별 단지(`slotPreset`)의 실제 역 통근시간을 받지 않고 권역 대표값만 조회함에 따라, `SL-12 불광`(P13 실측 여 35~39 / 선 43~46)이 `여 18분 / 선 37분`으로, `SL-18 서초`(P13 실측 여 28~31 / 선 7~8)가 `여 19분 / 선 24분`으로, `L7-16·17 상봉`(순수 여 46~47 / 선 30)과 `L7-18 노원`(순수 여 59~61 / D2D 72~78+)이 모두 동일한 `여 56분 / 선 40분 (2/15점)`으로 출력됨.
- **인용 2 (`web/engine.js:5906, 6154, 6278, 6774, 7463` & `L7962-L7978` — `PUBLIC` 임대유형 필터 누락 불일치):**
  ```js
  // L7-06 (공공 164): leaseModes: ['WOLSE', 'PUBLIC']  <-- 포함
  // L7-04 (공공 70):  leaseModes: ['JEONSE', 'WOLSE']  <-- 누락 (L5906)
  // L7-08 (공공 64):  leaseModes: ['WOLSE']            <-- 누락 (L6154)
  // L7-10 (공공 86):  leaseModes: ['WOLSE']            <-- 누락 (L6278)
  // L7-18 (공공 88):  leaseModes: ['WOLSE']            <-- 누락 (L6774)
  // SL-11 (공공 48):  leaseModes: ['WOLSE']            <-- 누락 (L7463)
  // inferComplexLeaseModes (L7968): preset.propertyType === 'public_rental' || summary.includes('SH ')
  //   -> CORE21 중 공공비율 47.7~50%인 CX-13 라봄성동(공공 165)·CX-14 청아진(공공 133) 등 10곳 누락
  ```

---

## 4. 발견된 문제점 / 보완·재조사 권고사항 (P0 / P1 / P2)

### 🔴 P0 (치명적 사실 오류 / 배포 차단 결함) — **0건**
- 25개 자치구 전수 감사·등급 분포·신규 4대 정책, 선릉 13개 직통/10개 미경유 버스, 비서울 3대 경계 함정, 6대 역·출구 교정, 36개 신규 단지 1원 검산 수치 및 `.pptx` 동기화 모두 P0 결함 **없음**.

### 🟠 P1 (실사용 정확도 영향 — 수정 권고) — **2건**
1. **`[P1-1]` Tab 7 임장 스코어카드(`web/engine.js`) 광역 권역 평균 통근시간 적용으로 인한 9개 확장 단지 10~19분 통근 왜곡**
   - **영향 범위:** `SL-12 불광`(여의도 **-19분**, 선릉 -8분 과소), `SL-16 목동`(선릉 **-18분** 과소), `SL-18 서초`(선릉 **+16분** 과대, 여의도 -11분), `SL-15 미아`(여의도 **-16분**, 선릉 -11분 과소), `SL-05 길동`(선릉 **-15분**), `SL-03 잠실 SH분리`(선릉 +14분), `SL-10 공덕`(여의도 +11분), `L7-16·17 상봉`(여 +9분/선 +10분 과대 감점으로 `L7-18 노원`과 동일 통근점수 `2/15점` 부여).
   - **권고 조치:** `slotPreset` 및 `altSlotPreset`에 선택적 `commuteYbdMin`, `commuteGbdMin`(필요 시 `commuteYbdTransfers`, `commuteGbdTransfers`) 오버라이드 필드를 추가하고 `evaluateImjangProperty()`(`L4691-L4715`)가 우선 적용(사용자 직접 입력 매물은 권역 기본값 폴백)하도록 보완.
2. **`[P1-2]` Tab 7 임대유형 필터 `SH·LH 공공임대 포함`(`PUBLIC`)의 15개 공공 세대 보유 단지 누락 불일치 (`web/engine.js`)**
   - **영향 범위:** `L7-04 비스타동원`(공공 70)·`L7-08 이수 스타팰리스`(공공 64)·`L7-10 리스트 강남`(공공 86)·`L7-18 해링턴 노원`(공공 88)·`SL-11 어바니엘 충정로`(공공 48~49) 5곳의 `leaseModes` 배열에 `'PUBLIC'`이 누락되었고, `CORE21`에서는 `inferComplexLeaseModes()`(`L7968`)가 `typeLabel`의 `공공 \d+`를 판별하지 않아 공공비율 47.7~50% 최핵심 단지인 **`CX-13 라봄성동(공공 165)`·`CX-14 청아진(공공 133)` 등 10곳**이 제외됨.
   - **권고 조치:** `L7-04/08/10/18`, `SL-11`의 `leaseModes`에 `'PUBLIC'`을 추가하고 `inferComplexLeaseModes()`에서 `/공공\s*\d+|SH\s*\d+|LH\s*\d+/.test((item.typeLabel || '') + ' ' + (item.builtAndUnits || ''))` 조건을 반영(단, `X`등급 민간 경보 단지인 `CX-06/09`·`SL-03` 포함 정책은 일관 기준 통일).

### 🟡 P2 (경미한 표현 정밀도 · UX 개선) — **5건**
1. **`[P2-1]` Slide 14 (`ppt/generate_ppt.py:1177-1201`) 9개 자치구 `(참고)` 전세 범위 단일화 표기:** `성동(2.05~2.25→2.15억)`, `강서(1.85~2.10→1.98억)`, `중랑(1.70~2.05→1.88억)`, `송파(2.05~2.25→2.15억)`, `동대문(1.95~2.15→2.05억)`, `양천(1.90~2.15→2.02억)`, `종로(1.60~2.05→1.83억)`, `서대문(1.45~1.85→1.65억)`, `성북(1.55~1.95→1.75억)`에 `(참고)` 또는 `약`/`~` 표기가 빠져 다방여지도 공식 확정치와 구분되지 않으며, 양천(`2.025→2.02`) vs 강서·중랑·종로(`x.xx5→올림`) 반올림 기준이 미세 혼재. `약 2.15억` 형태 또는 각주 명시 권장.
2. **`[P2-2]` Tab 4 선릉 직통버스 배지 (`web/app.js:1409`) `편도` vs `회차` 분리:** `333`(퇴근 복정행 미경유 단방향 `편도`)과 `6411`(선릉 7번 회차로 승차 귀가 가능 `회차`)이 동일한 `편도/회차` 배지로 출력됨. `SEOLLEUNG_DIRECT_BUSES`에 `directionLabel`(`양방향`/`편도`/`회차`)을 두어 Slide 15와 1:1 통일 권장.
3. **`[P2-3]` `web/engine.js` 메타 텍스트 3건 미세 보강:**
   - `SEOLLEUNG_EXT_CORRIDORS` `L4143`(`sl_yongsan_jung_seongbuk`) `lines`에 `472` 추가, `L4144`(`sl_yangcheon_gudi_seocho`) `lines`에 `6411` 추가(`P13` §2장 동기화).
   - `SEOUL_25_GU_AUDIT[0]`(`L4148`) 및 Slide 14(`L1175`) 영등포 `#93` 기준 `9,500만↓` → `9,500만 미만`으로 엄격 부등호 통일.
   - `NON_SEOUL_BORDER_TRAPS[0]`(`L4179`)에 광명 기후동행카드 `지하철(철산·광명사거리) 승하차는 가능 / 광명버스 불가 → K-패스(30%)·The 경기패스 우회` 명시 보강.
4. **`[P2-4]` Slide 20 (`ppt/generate_ppt.py:1511`) `Course E` 건대입구 출구 표기:** `건대입구 6번 L7-13·15` → `L7-15 건대입구역자이엘라`는 5번 출구(P12 L172)이므로 `건대입구 5·6번 L7-13·15`로 정교화 권장.
5. **`[P2-5]` Tab 4 (`web/index.html:413`) 7대 권역 랭킹 각주 보강:** 상단 가중 통근 랭킹은 핵심 7대 권역(`NEIGHBORHOODS`)만 산출하고 확장 12축(`LINE7_CORRIDORS`+`SEOLLEUNG_EXT_CORRIDORS`)은 Tab 7에 연동됨을 각주 1줄로 안내 권장.

---

## 5. 최종 판정

**VERDICT: MINOR_FIX**

> **판정 사유 요약:** 서울 25개 전 자치구(Tier S3/A5/B10/C7 및 신규 4대 정책), 선릉 13개 직통버스·10개 미경유 노선, 비서울 3대 경계 함정, 6대 역·출구 교정, 36개 신규 단지 1원 검산 수치 및 `.pptx` 동기화는 **P0 결함 0건으로 100% 정확**합니다. 다만 `web/engine.js`의 Tab 7 임장 평가 시 9개 확장 단지에서 발생하는 **광역 권역 평균 통근시간 10~19분 왜곡(`P1-1`)**과 **`PUBLIC` 임대유형 필터의 15개 공공 세대 포함 단지 누락 불일치(`P1-2`)**를 경미 수정(MINOR_FIX) 후 최종 푸시하는 것을 권고합니다.
