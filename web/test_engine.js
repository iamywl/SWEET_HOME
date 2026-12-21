'use strict';

const assert = require('assert');
const E = require('./engine.js');

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log(`PASS [${passed}]: ${name}`);
}

// 1. 2026년 기본 프로필(연봉 4,500만, 식대 월 20만 비과세, 청약공제 0 기준) 세법·4대보험 정밀 검산
test('2026 4대보험 10원 절사 및 과세보수월액 355만 정확 일치', () => {
  const p = E.calculatePayrollAndTax({
    baseYear: 2026,
    age: 29,
    annualSalary: 45000000,
    annualBonus: 0,
    mealNonTaxMonthly: 200000,
    subscriptionAnnual: 0,
    companyType: 'sme_eligible',
    joinTiming: '2026_hired_full',
    monthlyRent: 600000,
  });
  assert.strictEqual(p.taxableAnnual, 42600000);
  assert.strictEqual(p.taxableMonthly, 3550000);
  assert.strictEqual(p.pensionMonthly, 168620);
  assert.strictEqual(p.healthMonthly, 127620);
  assert.strictEqual(p.careMonthly, 16760);
  assert.strictEqual(p.empMonthly, 31950);
  assert.strictEqual(p.insuranceMonthly, 344950);
  assert.strictEqual(p.insuranceAnnual, 4139400);
  assert.strictEqual(p.calculatedTax, 2538090);
  assert.strictEqual(p.smeTaxReduction, 2000000);
  assert.strictEqual(p.normalEarnedCredit, 663200);
  assert.strictEqual(p.adjustedEarnedCredit, 140602);
  assert.strictEqual(p.standardCredit, 0);
  assert.strictEqual(p.nationalTaxBeforeRent, 397488);
  assert.strictEqual(p.localTaxBeforeRent, 39740);
  assert.strictEqual(p.totalTaxBeforeRent, 437228);
  assert.strictEqual(p.actualRentTotalRefund, 437228);
  assert.ok(p.wastedRentCredit > 900000, '중기 90% 감면 시 월세 세액공제 대량 소멸 검증');
});

// 2. 2027년 4대보험 요율(국민연금 5.0%, 장기요양 13.90%) 및 월세공제 1,400만 한도 검산
test('2027 4대보험 요율(국민연금 5.0%, 요양 13.90%) 및 월세 한도 1,400만 반영', () => {
  const p = E.calculatePayrollAndTax({
    baseYear: 2027,
    age: 30,
    annualSalary: 45000000,
    mealNonTaxMonthly: 200000,
    companyType: 'sme_excluded',
    joinTiming: '2027_hired',
    monthlyRent: 1200000,
  });
  assert.strictEqual(p.pensionMonthly, 177500);
  assert.strictEqual(p.careMonthly, 17730);
  assert.strictEqual(p.insuranceMonthly, 354800);
  assert.strictEqual(p.rentCreditCap, 14000000);
  assert.strictEqual(p.smeTaxReduction, 0);
});

// 3. 감면 제외 업종 시 월세 세액공제 전액 환급 확인
test('감면 제외 업종 시 월세 60만 17% 세액공제 소멸 0원', () => {
  const p = E.calculatePayrollAndTax({
    baseYear: 2026,
    age: 29,
    annualSalary: 45000000,
    mealNonTaxMonthly: 200000,
    companyType: 'sme_excluded',
    joinTiming: '2026_hired_full',
    monthlyRent: 600000,
  });
  assert.strictEqual(p.smeTaxReduction, 0);
  assert.strictEqual(p.wastedRentCredit, 0);
  assert.strictEqual(p.actualRentTotalRefund, 1224000 + 122400);
});

// 4. 10대 주거지원 자격 판정 (기본 프로필)
test('기본 프로필 10대 자격 판정 정합성 (버팀목 2.6%, 서울시 이자지원 2.47%, 국토부 월세 제외)', () => {
  const profile = {
    baseYear: 2026,
    age: 29,
    annualSalary: 45000000,
    mealNonTaxMonthly: 200000,
    joinTiming: '2026_hired_full',
    companyType: 'sme_eligible',
    netAsset: 30000000,
    carValue: 0,
    targetDeposit: 180000000,
    targetRent: 0,
    cofix: 3.02,
  };
  const payroll = E.calculatePayrollAndTax(profile);
  const el = E.evaluateEligibility(profile, payroll);
  assert.strictEqual(el.beotimmokRate, 2.6);
  assert.strictEqual(el.beotimmokLimit, 144000000);
  assert.strictEqual(el.beotimmokStatus, 'PASS');
  assert.strictEqual(el.seoulInterestRate, 2.47);
  assert.strictEqual(el.seoulInterestLimit, 162000000);
  assert.strictEqual(el.seoulInterestStatus, 'PASS');

  const byId = Object.fromEntries(el.items.map((x) => [x.id, x]));
  assert.strictEqual(byId.beotimmok.status, 'PASS');
  assert.strictEqual(byId.seoul_interest.status, 'PASS');
  assert.strictEqual(byId.public_120.status, 'PASS');
  assert.strictEqual(byId.public_100.status, 'WARN');
  assert.strictEqual(byId.molit_rent.status, 'FAIL');
  assert.strictEqual(byId.dream_housing.status, 'PASS');
});

// 5. 재직 1개월 미만 시 버팀목·서울시 이자지원 WARN 경고 확인
test('재직 1개월 미만 시 청년버팀목 및 서울시 이자지원 WARN', () => {
  const profile = {
    baseYear: 2026,
    age: 29,
    annualSalary: 45000000,
    mealNonTaxMonthly: 200000,
    joinTiming: '2026_under_1m',
    companyType: 'sme_eligible',
    netAsset: 30000000,
    targetDeposit: 180000000,
  };
  const el = E.evaluateEligibility(profile, E.calculatePayrollAndTax(profile));
  const b = el.items.find((x) => x.id === 'beotimmok');
  const s = el.items.find((x) => x.id === 'seoul_interest');
  assert.strictEqual(b.status, 'WARN');
  assert.ok(b.detail.includes('만근'));
  assert.strictEqual(s.status, 'WARN');
  assert.ok(s.detail.includes('하나은행'));
});

// 6. HUG 126% 다세대 통과 + 60% 할인 + 40만 환급 실부담 0원
test('HUG 다세대 Case 1-A 통과 및 보증료·대출특약보증료 10원 절사 일치', () => {
  const s = E.analyzePropertySafety({
    baseYear: 2026,
    propertyType: 'villa',
    officialPrice: 150000000,
    seniorMortgage: 0,
    deposit: 180000000,
    loanAmount: 144000000,
    days: 730,
    youthEligible50M: true,
  });
  assert.strictEqual(s.verdict, 'SAFE_PASS');
  assert.strictEqual(s.hasStructuralBlocker, false);
  assert.strictEqual(s.housePrice, 210000000);
  assert.strictEqual(s.maxTotalCap90, 189000000);
  assert.strictEqual(s.rawFee, 662400);
  assert.strictEqual(s.tenantFeeBeforeSupport, 264960);
  assert.strictEqual(s.seoulSupportRefund, 264960);
  assert.strictEqual(s.netReturnFee, 0);
  assert.strictEqual(s.loanSpecialFee, 71420);
});

// 7. HUG 126% 초과 거절 + 반전세 역산 확인
test('HUG 다세대 126% 초과 시 REJECT 및 반전세 월세 역산', () => {
  const s = E.analyzePropertySafety({
    baseYear: 2026,
    propertyType: 'villa',
    officialPrice: 150000000,
    deposit: 210000000,
    days: 730,
  });
  assert.strictEqual(s.verdict, 'REJECT');
  assert.strictEqual(s.hasStructuralBlocker, false);
  assert.strictEqual(s.maxSafeDeposit, 189000000);
  assert.strictEqual(s.excessDeposit, 21000000);
  assert.strictEqual(s.suggestedRentHug, 113750);
});

// 8. HUG 선순위 근저당 60% 초과 거절 및 구조적 결함(maxSafeDeposit=0) 확인
test('HUG 선순위 60% 초과 시 REJECT + hasStructuralBlocker=true 및 역산 0원 고정', () => {
  const s = E.analyzePropertySafety({
    baseYear: 2026,
    propertyType: 'villa',
    officialPrice: 200000000,
    seniorMortgage: 180000000,
    deposit: 60000000,
  });
  assert.strictEqual(s.verdict, 'REJECT');
  assert.strictEqual(s.hasStructuralBlocker, true);
  assert.strictEqual(s.maxSafeDeposit, 0);
  assert.strictEqual(s.excessDeposit, 0);
  assert.strictEqual(s.suggestedRentLegal, 0);
  assert.strictEqual(s.suggestedRentHug, 0);
  assert.ok(s.blockers.some((b) => b.includes('60%')));
});

// 9. 등록임대사업자 매물 75:25 분담 일관화 및 서울시 40만 원 보증료 환급 0원 제외
test('등록임대사업자 매물 75:25 법정 분담 일관화 및 서울시 40만 환급 0원 제외', () => {
  const s = E.analyzePropertySafety({
    baseYear: 2026,
    propertyType: 'villa',
    officialPrice: 150000000,
    deposit: 180000000,
    isRegisteredLandlord: true,
    youthEligible50M: true,
  });
  assert.strictEqual(s.effectiveRegisteredLandlord, true);
  assert.strictEqual(s.rawFee, 662400);
  assert.strictEqual(s.tenantFeeBeforeSupport, 165600); // 25% 임차인 부담
  assert.strictEqual(s.landlordFeeShare, 496800); // 75% 임대인 부담
  assert.strictEqual(s.seoulSupportRefund, 0);
  assert.strictEqual(s.netReturnFee, 165600);
  assert.ok(s.warnings.some((w) => w.includes('민특법 제45조 제2항')));
});

// 10. 다가구주택 80% 룰 초과 거절 및 법인 임대인 안심대출 결합 불가 확인
test('다가구주택 선순위 합계 80% 룰 초과 REJECT 및 법인 임대인 대출특약보증료 0', () => {
  const s = E.analyzePropertySafety({
    baseYear: 2026,
    propertyType: 'dagagu',
    officialPrice: 1000000000,
    seniorMortgage: 420000000,
    otherSeniorDeposits: 790000000,
    deposit: 50000000,
    loanAmount: 40000000,
    isCorpLandlord: true,
  });
  assert.strictEqual(s.verdict, 'REJECT');
  assert.strictEqual(s.hasStructuralBlocker, true);
  assert.strictEqual(s.maxSafeDeposit, 0);
  assert.ok(s.blockers.some((b) => b.includes('80%')));
  assert.strictEqual(s.loanSpecialFee, 0);
});

// 11. 위반건축물 · 근생 · 신탁 즉시 차단 및 구조적 결함 처리
test('위반건축물·근생·신탁등기 즉시 REJECT 및 hasStructuralBlocker=true', () => {
  const s = E.analyzePropertySafety({
    officialPrice: 200000000,
    deposit: 100000000,
    isTrust: true,
    isIllegal: true,
    isGeunSaeng: true,
  });
  assert.strictEqual(s.verdict, 'REJECT');
  assert.strictEqual(s.hasStructuralBlocker, true);
  assert.strictEqual(s.maxSafeDeposit, 0);
  assert.strictEqual(s.blockers.length, 3);
});

// 12. 법인 사택 비과세 노사 Win-Win 절감액 및 출퇴근 혼잡회피 랭킹 검증
test('법인 사택 비과세 노사 절감액 및 혼잡회피 랭킹(왕십리 1위·영등포구청 2위)', () => {
  const profile = {
    baseYear: 2026,
    age: 29,
    annualSalary: 45000000,
    mealNonTaxMonthly: 200000,
    joinTiming: '2026_hired_full',
    companyType: 'sme_eligible',
    seedMoney: 30000000,
    emergencyReserve: 2000000,
    targetDeposit: 180000000,
    targetRent: 600000,
    ybdWeightPct: 50,
    commutePriority: 'no_congestion',
  };
  const payroll = E.calculatePayrollAndTax(profile);
  const el = E.evaluateEligibility(profile, payroll);
  const cmp = E.compareHousingTracks(profile, payroll, el);
  const corp = cmp.tracks.find((t) => t.id === 'corp_housing');
  assert.ok(corp.corpWinWin.employeeSavedAnnual > 1400000, '근로자 연 140만+ 절감');
  assert.ok(corp.corpWinWin.employerSavedAnnual > 1300000, '사업주 연 130만+ 절감');

  const comm = E.recommendNeighborhoodsAndPersonas(profile, el);
  assert.strictEqual(comm.neighborhoods[0].id, 'wangsimni');
  assert.strictEqual(comm.neighborhoods[1].id, 'yeongdeungpo_gucheong');
});

// 13. safeNum Falsy(0) 보존 및 NaN/Infinity/비정상 문자열 안전 처리
test('safeNum: 명시적 0 입력 보존 및 NaN/Infinity/비정상 문자열 폴백 방어', () => {
  assert.strictEqual(E.safeNum(0, 123), 0);
  assert.strictEqual(E.safeNum('0', 123), 0);
  assert.strictEqual(E.safeNum('', 123), 123);
  assert.strictEqual(E.safeNum(null, 123), 123);
  assert.strictEqual(E.safeNum(undefined, 123), 123);
  assert.strictEqual(E.safeNum(NaN, 123), 123);
  assert.strictEqual(E.safeNum(Infinity, 123), 123);
  assert.strictEqual(E.safeNum('abc', 123), 123);

  // mealNonTaxMonthly: 0 이 200000으로 덮어씌워지지 않음
  const pZeroMeal = E.calculatePayrollAndTax({
    baseYear: 2026,
    annualSalary: 45000000,
    mealNonTaxMonthly: 0,
  });
  assert.strictEqual(pZeroMeal.mealNonTaxMonthly, 0);
  assert.strictEqual(pZeroMeal.taxableAnnual, 45000000);

  // NaN 입력 전파 없음
  const pBad = E.calculatePayrollAndTax({
    annualSalary: 'not_a_number',
    annualBonus: Infinity,
    mealNonTaxMonthly: NaN,
  });
  assert.strictEqual(pBad.grossAnnual, 0);
  assert.ok(Number.isFinite(pBad.netMonthlyIncome));

  // seedMoney: 0, emergencyReserve: 0, targetDeposit: 0 보존
  const elZero = E.evaluateEligibility({ targetDeposit: 0, targetRent: 0 }, pZeroMeal);
  assert.strictEqual(elZero.beotimmokLimit, 0);
  const cmpZero = E.compareHousingTracks(
    { seedMoney: 0, emergencyReserve: 0, targetDeposit: 0, targetRent: 0 },
    pZeroMeal,
    elZero
  );
  assert.strictEqual(cmpZero.seedMoney, 0);
  assert.strictEqual(cmpZero.emergencyReserve, 0);
  assert.strictEqual(cmpZero.usableSeed, 0);
  assert.strictEqual(cmpZero.tracks.find((t) => t.id === 'beotimmok').deposit, 0);

  // officialPrice: 0 및 deposit: 0 보존
  const sZeroPrice = E.analyzePropertySafety({ officialPrice: 0, deposit: 0 });
  assert.strictEqual(sZeroPrice.housePrice, 0);
  assert.strictEqual(sZeroPrice.hasStructuralBlocker, true);
  assert.strictEqual(sZeroPrice.verdict, 'REJECT');
  assert.strictEqual(sZeroPrice.rawFee, 0);
});

// 14. 소득세법 제59조 총급여 1.2억 초과 근로소득세액공제 한도(20만 원 하한)
test('소득세법 제59조 총급여 1.2억 초과 근로소득세액공제 한도 20만 원 적용', () => {
  const p1204 = E.calculatePayrollAndTax({
    baseYear: 2026,
    age: 35,
    annualSalary: 122800000, // 식대 240만 차감 시 과세 120,400,000 -> 한도 50만 - 20만 = 30만
    mealNonTaxMonthly: 200000,
    companyType: 'large',
  });
  assert.strictEqual(p1204.taxableAnnual, 120400000);
  assert.strictEqual(p1204.normalEarnedCredit, 300000);

  const p1300 = E.calculatePayrollAndTax({
    baseYear: 2026,
    age: 35,
    annualSalary: 132400000, // 과세 1.3억 -> 하한 20만
    mealNonTaxMonthly: 200000,
    companyType: 'large',
  });
  assert.strictEqual(p1300.normalEarnedCredit, 200000);
});

// 15. adjustedEarnedCredit IEEE-754 -1원 오차 제거 (연봉 3,700만, 청약 0 -> 정확히 72720)
test('adjustedEarnedCredit 정수 분자 선곱셈: 연봉 3,700만(청약 0) 정확히 72,720원 산출', () => {
  const p = E.calculatePayrollAndTax({
    baseYear: 2026,
    age: 29,
    annualSalary: 37000000,
    mealNonTaxMonthly: 200000,
    subscriptionAnnual: 0,
    companyType: 'sme_eligible',
    joinTiming: '2026_hired_full',
  });
  assert.strictEqual(p.normalEarnedCredit, 727200);
  assert.strictEqual(p.adjustedEarnedCredit, 72720);
});

// 16. 부분 월세 환급 지방소득세 -10원 오차 제거 검증
test('부분 월세 환급 시 지방소득세 차감 정합성 (전후 지방세 차분 일치)', () => {
  const p = E.calculatePayrollAndTax({
    baseYear: 2026,
    age: 29,
    annualSalary: 45000000,
    mealNonTaxMonthly: 200000,
    subscriptionAnnual: 0,
    companyType: 'sme_excluded',
    joinTiming: '2026_hired_full',
    monthlyRent: 130000, // 연 156만 * 17% = 265,200 (부분 환급 구간)
  });
  const expectedNationalAfter = Math.max(0, p.nationalTaxBeforeRent - 265200);
  const expectedLocalAfter = E.floor10(expectedNationalAfter * 0.1);
  const expectedTotalRefund = 265200 + (p.localTaxBeforeRent - expectedLocalAfter);
  assert.strictEqual(p.actualRentTotalRefund, expectedTotalRefund);

  // 1의 자리가 8인 결정세액에서 1의 자리가 9인 공제 발생 시 -10원 오차 미발생 확인
  const pEdge = E.calculatePayrollAndTax({
    baseYear: 2026,
    age: 29,
    annualSalary: 45000000,
    mealNonTaxMonthly: 200000,
    subscriptionAnnual: 0,
    companyType: 'sme_eligible',
    joinTiming: '2026_hired_full',
    monthlyRent: 150000, // 연 180만 * 17% = 306,000; 397,488 - 306,000 = 91,488 -> 지방세 39,740 - 9,140 = 30,600
  });
  assert.strictEqual(pEdge.actualRentTotalRefund, 306000 + 30600);
});

// 17. 2027년 청년(만 15~34세, 총급여 5,500만~8,000만) 월세 세액공제 17% 특례
test('2027년 청년(만 15~34세) 총급여 5,500만~8,000만 월세 17% 특례 vs 만 35세 15%', () => {
  const pYouth27 = E.calculatePayrollAndTax({
    baseYear: 2027,
    age: 32,
    annualSalary: 65000000, // 과세 6,260만
    mealNonTaxMonthly: 200000,
    companyType: 'large',
    monthlyRent: 800000,
  });
  assert.strictEqual(pYouth27.isYouth2027RentSpecial, true);
  assert.strictEqual(pYouth27.rentCreditRate, 0.17);

  const pOlder27 = E.calculatePayrollAndTax({
    baseYear: 2027,
    age: 35,
    annualSalary: 65000000,
    mealNonTaxMonthly: 200000,
    companyType: 'large',
    monthlyRent: 800000,
  });
  assert.strictEqual(pOlder27.isYouth2027RentSpecial, false);
  assert.strictEqual(pOlder27.rentCreditRate, 0.15);

  const pYouth26 = E.calculatePayrollAndTax({
    baseYear: 2026,
    age: 32,
    annualSalary: 65000000,
    mealNonTaxMonthly: 200000,
    companyType: 'large',
    monthlyRent: 800000,
  });
  assert.strictEqual(pYouth26.isYouth2027RentSpecial, false);
  assert.strictEqual(pYouth26.rentCreditRate, 0.15);
});

// 18. pre_hire 하이브리드 세액 왜곡 제거 & 2027_hired 미연장 보수 시뮬레이션
test('pre_hire 중기 감면 일관 계산 + 자격심사 무소득 0원 유지 + 2027 미연장 보수 토글', () => {
  const preInput = {
    baseYear: 2026,
    age: 29,
    annualSalary: 45000000,
    mealNonTaxMonthly: 200000,
    companyType: 'sme_eligible',
    joinTiming: 'pre_hire',
    monthlyRent: 550000,
  };
  const pPre = E.calculatePayrollAndTax(preInput);
  assert.strictEqual(pPre.isPreHireEstimate, true);
  assert.strictEqual(pPre.smeTaxCutActive, true);
  assert.strictEqual(pPre.smeTaxReduction, 2000000);

  const elPre = E.evaluateEligibility(preInput, pPre);
  assert.strictEqual(elPre.effectiveAnnualIncome, 0);
  const byId = Object.fromEntries(elPre.items.map((x) => [x.id, x]));
  assert.strictEqual(byId.sme_package.status, 'WARN');
  assert.ok(byId.sme_package.detail.includes('취득 후 적용 예정'));
  assert.strictEqual(byId.dream_housing.status, 'WARN');

  const p2027NoExt = E.calculatePayrollAndTax({
    baseYear: 2027,
    age: 30,
    annualSalary: 45000000,
    mealNonTaxMonthly: 200000,
    companyType: 'sme_eligible',
    joinTiming: '2027_hired',
    assume2027Extension: false,
  });
  assert.strictEqual(p2027NoExt.smeTaxCutActive, false);
  assert.strictEqual(p2027NoExt.smeTaxReduction, 0);
});

// 19. isHouseholder: false 시 세대주 필수 5개 제도 전원 FAIL 및 한도 0
test('부모 세대원 합가(isHouseholder=false) 시 세대주 필수 5개 제도 FAIL 및 대출한도 0원', () => {
  const input = {
    baseYear: 2026,
    age: 29,
    annualSalary: 45000000,
    mealNonTaxMonthly: 200000,
    companyType: 'sme_eligible',
    joinTiming: '2026_hired_full',
    netAsset: 30000000,
    targetDeposit: 180000000,
    targetRent: 500000,
    isHouseholder: false,
  };
  const el = E.evaluateEligibility(input, E.calculatePayrollAndTax(input));
  const byId = Object.fromEntries(el.items.map((x) => [x.id, x]));
  ['beotimmok', 'seoul_interest', 'seoul_rent', 'seoul_moving', 'hug_fee_support'].forEach((id) => {
    assert.strictEqual(byId[id].status, 'FAIL', `${id} must FAIL when isHouseholder=false`);
    assert.ok(byId[id].detail.includes('단독세대주'), `${id} detail must mention 단독세대주`);
  });
  assert.strictEqual(el.beotimmokLimit, 0);
  assert.strictEqual(el.seoulInterestLimit, 0);
});

// 20. 청년버팀목 만 25세 미만 단독세대주 -0.3%p (2.30%, 한도 1.2억) & 중견기업(midsize) 우대
test('청년버팀목 만 24세 단독세대주 연 2.30%(한도 1.2억) & 중견기업 우대 -0.3%p', () => {
  const input24 = {
    baseYear: 2026,
    age: 24,
    annualSalary: 45000000,
    mealNonTaxMonthly: 200000,
    companyType: 'sme_eligible',
    joinTiming: '2026_hired_full',
    isHouseholder: true,
    targetDeposit: 180000000,
  };
  const el24 = E.evaluateEligibility(input24, E.calculatePayrollAndTax(input24));
  assert.strictEqual(el24.beotimmokRate, 2.3);
  assert.strictEqual(el24.beotimmokLimit, 120000000);
  assert.ok(el24.items[0].detail.includes('60㎡'));

  const inputMid = {
    baseYear: 2026,
    age: 29,
    annualSalary: 45000000,
    mealNonTaxMonthly: 200000,
    companyType: 'midsize',
    joinTiming: '2026_hired_full',
    isHouseholder: true,
    targetDeposit: 180000000,
  };
  const pMid = E.calculatePayrollAndTax(inputMid);
  assert.strictEqual(pMid.smeTaxReduction, 0);
  const elMid = E.evaluateEligibility(inputMid, pMid);
  assert.strictEqual(elMid.beotimmokRate, 2.6); // 중견 -0.3%p 적용
  const byId = Object.fromEntries(elMid.items.map((x) => [x.id, x]));
  assert.strictEqual(byId.sme_package.status, 'FAIL');
  assert.ok(byId.sme_package.detail.includes('중견'));
});

// 21. 소득 초과 시 +- 이중부호 버그 0건 & 자격 FAIL 시 한도 0 강제
test('소득 초과 시 +- 이중부호 없음 및 자격 FAIL 시 대출한도 0원 강제', () => {
  const input = {
    baseYear: 2026,
    age: 31,
    annualSalary: 80000000,
    mealNonTaxMonthly: 200000,
    companyType: 'large',
    joinTiming: 'over_1y',
    targetDeposit: 200000000,
  };
  const el = E.evaluateEligibility(input, E.calculatePayrollAndTax(input));
  assert.strictEqual(el.beotimmokLimit, 0);
  assert.strictEqual(el.seoulInterestLimit, 0);
  el.items.forEach((item) => {
    assert.ok(!item.marginText.includes('+-'), `${item.id} marginText must not contain +-`);
    assert.ok(!item.detail.includes('+-'), `${item.id} detail must not contain +-`);
  });
});

// 22. 공공임대 120% (대기업+자산2.8억 FAIL, 만42세+대기업 FAIL, 중기+자산2.8억 WARN) & 100% 연령 상한
test('공공임대 120%/100% 연령·중소기업 일자리연계형 분리 검증', () => {
  const largeAssetHigh = {
    baseYear: 2026,
    age: 29,
    annualSalary: 40000000,
    companyType: 'large',
    netAsset: 280000000,
  };
  const el1 = E.evaluateEligibility(largeAssetHigh, E.calculatePayrollAndTax(largeAssetHigh));
  assert.strictEqual(el1.public120Status, 'FAIL');

  const largeAge42 = {
    baseYear: 2026,
    age: 42,
    annualSalary: 40000000,
    companyType: 'large',
    netAsset: 50000000,
  };
  const el2 = E.evaluateEligibility(largeAge42, E.calculatePayrollAndTax(largeAge42));
  assert.strictEqual(el2.public120Status, 'FAIL');
  assert.strictEqual(el2.public100Status, 'FAIL');

  const smeAssetHigh = {
    baseYear: 2026,
    age: 29,
    annualSalary: 40000000,
    companyType: 'sme_eligible',
    joinTiming: '2026_hired_full',
    netAsset: 280000000,
  };
  const el3 = E.evaluateEligibility(smeAssetHigh, E.calculatePayrollAndTax(smeAssetHigh));
  assert.strictEqual(el3.public120Status, 'WARN');
  assert.ok(el3.items.find((x) => x.id === 'public_120').detail.includes('일자리연계형'));
});

// 23. 서울시 월세지원 재산(1.3억)·차량(2,500만) 검증 & 국토부 월세 2027 예산안·동적 소득 출력
test('서울시 월세지원 일반재산 1.3억·차량 2,500만 차단 & 국토부 월세 동적 출력·2027 예산안 병기', () => {
  const highAsset = {
    baseYear: 2026,
    age: 29,
    annualSalary: 36000000,
    netAsset: 140000000,
    carValue: 0,
    targetDeposit: 10000000,
    targetRent: 500000,
  };
  const elA = E.evaluateEligibility(highAsset, E.calculatePayrollAndTax(highAsset));
  const srA = elA.items.find((x) => x.id === 'seoul_rent');
  assert.strictEqual(srA.status, 'FAIL');
  assert.ok(srA.detail.includes('1억 3,000만'));
  assert.ok(!srA.detail.includes('모두 충족'));

  const highCar = { ...highAsset, netAsset: 30000000, carValue: 25000000 };
  const elC = E.evaluateEligibility(highCar, E.calculatePayrollAndTax(highCar));
  const srC = elC.items.find((x) => x.id === 'seoul_rent');
  assert.strictEqual(srC.status, 'FAIL');
  assert.ok(srC.detail.includes('2,500만'));

  const y2027 = {
    baseYear: 2027,
    age: 36,
    annualSalary: 28000000, // 과세 월 213.3만 (2027 중위 60% 초과, 중위 100% 273.6만 이하)
    mealNonTaxMonthly: 200000,
    netAsset: 20000000,
    targetDeposit: 10000000,
    targetRent: 550000,
  };
  const el27 = E.evaluateEligibility(y2027, E.calculatePayrollAndTax(y2027));
  const mr = el27.items.find((x) => x.id === 'molit_rent');
  const sm = el27.items.find((x) => x.id === 'seoul_moving');
  assert.strictEqual(mr.status, 'WARN');
  assert.ok(mr.detail.includes('2027년 예산안'));
  assert.ok(!mr.detail.includes('4,500만'));
  assert.ok(!sm.detail.includes('4,500만'));
});

// 24. HUG 2025.03.31 공식 보증료율표 24개 셀 전수 검증
test('HUG 2025.03.31 공식 보증료율표 아파트 12구간 + 기타주택 12구간 전수 일치', () => {
  const aptExpected = [
    [100000000, [0.097, 0.117, 0.137]],
    [200000000, [0.102, 0.124, 0.146]],
    [500000000, [0.107, 0.131, 0.154]],
    [700000000, [0.113, 0.138, 0.164]],
  ];
  const otherExpected = [
    [100000000, [0.111, 0.142, 0.172]],
    [200000000, [0.117, 0.151, 0.184]],
    [500000000, [0.124, 0.161, 0.197]],
    [700000000, [0.132, 0.172, 0.211]],
  ];
  // 부채비율 60% / 75% / 85% 유도 (주택가 90% = deposit / ratio)
  const ratios = [0.6, 0.75, 0.85];

  aptExpected.forEach(([dep, rates]) => {
    ratios.forEach((r, idx) => {
      const kbPrice = Math.round(dep / (0.9 * r));
      const s = E.analyzePropertySafety({
        propertyType: 'apartment',
        officialPrice: kbPrice,
        deposit: dep,
        days: 365,
      });
      assert.strictEqual(
        s.annualRatePct,
        rates[idx],
        `apt dep=${dep} ratio=${r} expected ${rates[idx]} got ${s.annualRatePct}`
      );
    });
  });

  otherExpected.forEach(([dep, rates]) => {
    ratios.forEach((r, idx) => {
      const kbPrice = Math.round(dep / (0.9 * r));
      const s = E.analyzePropertySafety({
        propertyType: 'officetel_kb',
        officialPrice: kbPrice,
        deposit: dep,
        days: 365,
      });
      assert.strictEqual(
        s.annualRatePct,
        rates[idx],
        `other dep=${dep} ratio=${r} expected ${rates[idx]} got ${s.annualRatePct}`
      );
    });
  });

  const yp = E.analyzePropertySafety({
    propertyType: 'youth_private',
    officialPrice: 200000000,
    deposit: 150000000,
  });
  assert.strictEqual(yp.annualRatePct, 0.269);
});

// 25. HUG 반전세 7억 환산보증금 상한 + 반전세 안심대출 경고 + 윤년(731일) 단일 절사
test('HUG 반전세 환산보증금 7억 초과 차단 · 안심대출 경고 · 윤년 731일 단일 절사', () => {
  // 보증금 5.5억 + 월세 90만 (2026 6.5%: 1,080만/0.065 = 1.66억 -> 합 7.16억 > 7억)
  const s7 = E.analyzePropertySafety({
    baseYear: 2026,
    propertyType: 'apartment',
    officialPrice: 1000000000,
    deposit: 550000000,
    monthlyRent: 900000,
    loanAmount: 430000000,
    days: 730,
  });
  assert.strictEqual(s7.verdict, 'REJECT');
  assert.ok(s7.convertedDepositHug > 700000000);
  assert.ok(s7.blockers.some((b) => b.includes('환산보증금')));
  assert.ok(s7.warnings.some((w) => w.includes('반전세 HUG 안심대출')));

  // 윤년 731일 단일 floor10 검증
  const sLeap = E.analyzePropertySafety({
    baseYear: 2026,
    propertyType: 'villa',
    officialPrice: 150000000,
    deposit: 180000000,
    days: 731,
    hugDiscountEligible: true,
    seoulRefundEligible: false,
  });
  const expectedRawExact = 180000000 * 0.00184 * (731 / 365);
  assert.strictEqual(sLeap.tenantFeeBeforeSupport, E.floor10(expectedRawExact * 0.4));
});

// 26. 다가구 공실·후순위 최우선변제금 자동 합산 (호실당 5,500만)
test('다가구 공실·후순위 호실 최우선변제금(호실×5,500만) 자동 합산 및 80% 초과 차단', () => {
  const s = E.analyzePropertySafety({
    baseYear: 2026,
    propertyType: 'dagagu',
    officialPrice: 500000000, // 주택가 7억, 80% = 5.6억
    seniorMortgage: 200000000,
    otherSeniorDeposits: 250000000, // 합 4.5억 (통과권)
    vacantOrJuniorUnits: 3, // +1.65억 -> 총 선순위 6.15억 > 5.6억(80% 초과!)
    deposit: 50000000,
  });
  assert.strictEqual(s.vacantOrJuniorUnits, 3);
  assert.strictEqual(s.vacantPriorityReserve, 165000000);
  assert.strictEqual(s.totalSeniorAll, 615000000);
  assert.strictEqual(s.verdict, 'REJECT');
  assert.strictEqual(s.hasStructuralBlocker, true);
  assert.ok(s.blockers.some((b) => b.includes('80%')));
});

// 27. youth_private 법인·등록임대 자동 연동 & hugDiscountEligible vs seoulRefundEligible 분리
test('youth_private 법인/등록임대 자동 연동 및 40대 무주택 HUG 60% 할인/서울시 환급 분리', () => {
  const yp = E.analyzePropertySafety({
    propertyType: 'youth_private',
    officialPrice: 200000000,
    seniorMortgage: 130000000, // maxTotalCap90=2.52억의 50% 초과 -> 의무보증엔 개인 10% 할증 미적용
    deposit: 100000000,
    loanAmount: 80000000,
    days: 730,
  });
  assert.strictEqual(yp.effectiveCorpLandlord, true);
  assert.strictEqual(yp.effectiveRegisteredLandlord, true);
  assert.strictEqual(yp.seniorSurcharge, false);
  assert.strictEqual(yp.loanSpecialFee, 0);
  assert.strictEqual(yp.seoulSupportRefund, 0);
  assert.strictEqual(yp.tenantFeeBeforeSupport + yp.landlordFeeShare, yp.rawFee);

  // 만 42세·연 4,500만·무주택: HUG 60% 할인은 적용, 서울시 40만 환급은 제외
  const s42 = E.analyzePropertySafety({
    propertyType: 'villa',
    officialPrice: 150000000,
    deposit: 180000000,
    days: 730,
    hugDiscountEligible: true,
    seoulRefundEligible: false,
  });
  assert.strictEqual(s42.tenantFeeBeforeSupport, 264960);
  assert.strictEqual(s42.seoulSupportRefund, 0);
  assert.strictEqual(s42.netReturnFee, 264960);
});

// 28. compareHousingTracks 자격 FAIL 연동 · 월세 0원 시 Track 3 독립 공제 · 사택 연금상한/부족금
test('compareHousingTracks 자격 FAIL 대출 0원 · Track 3 독립 월세공제 · 사택 연금상한 반영', () => {
  // 1) 연봉 5,200만+200만(과세 5,160만): 버팀목·서울시이자지원·청년안심무이자 FAIL
  const p5200 = {
    baseYear: 2027,
    age: 31,
    annualSalary: 52000000,
    annualBonus: 2000000,
    mealNonTaxMonthly: 200000,
    joinTiming: 'over_1y',
    companyType: 'sme_eligible',
    seedMoney: 85000000,
    emergencyReserve: 5000000,
    netAsset: 85000000,
    targetDeposit: 220000000,
    targetRent: 0,
  };
  const pr5200 = E.calculatePayrollAndTax(p5200);
  const el5200 = E.evaluateEligibility(p5200, pr5200);
  const cmp5200 = E.compareHousingTracks(p5200, pr5200, el5200);
  const tB = cmp5200.tracks.find((t) => t.id === 'beotimmok');
  const tS = cmp5200.tracks.find((t) => t.id === 'seoul_interest');
  const tW = cmp5200.tracks.find((t) => t.id === 'normal_wolse');
  const tY = cmp5200.tracks.find((t) => t.id === 'youth_safe');
  assert.strictEqual(tB.eligible, false);
  assert.strictEqual(tB.loan, 0);
  assert.strictEqual(tS.eligible, false);
  assert.strictEqual(tS.loan, 0);
  assert.strictEqual(tY.eligible, false);
  assert.strictEqual(tY.loan, 0);
  // targetRent=0이어도 Track 3은 독립 60만 월세 세액공제 반영
  assert.ok(tW.monthlyNetWithOpp < tW.monthlyCash, 'Track 3 must apply independent 60만 wolse tax credit');

  // 2) 종잣돈 5만 원(usableSeed < 10만) 시 법인사택 cashShortfall = 5만 원 & 고연봉(9,000만) 국민연금 상한 차분
  const pHigh = {
    baseYear: 2026,
    age: 33,
    annualSalary: 90000000,
    mealNonTaxMonthly: 200000,
    seedMoney: 50000,
    emergencyReserve: 0,
    targetDeposit: 10000000,
    targetRent: 550000,
  };
  const prHigh = E.calculatePayrollAndTax(pHigh);
  const elHigh = E.evaluateEligibility(pHigh, prHigh);
  const cmpHigh = E.compareHousingTracks(pHigh, prHigh, elHigh);
  const corpHigh = cmpHigh.tracks.find((t) => t.id === 'corp_housing');
  assert.strictEqual(corpHigh.cashShortfall, 50000);
  // 연봉 9,000만(월 과세 730만 > 연금상한 637만)이므로 국민연금 추가 절감 0원 -> 4,500만 대비 사업주 절감액 적어야 함
  const pr45 = E.calculatePayrollAndTax({ ...pHigh, annualSalary: 45000000 });
  const cmp45 = E.compareHousingTracks(
    { ...pHigh, annualSalary: 45000000 },
    pr45,
    E.evaluateEligibility({ ...pHigh, annualSalary: 45000000 }, pr45)
  );
  assert.ok(
    corpHigh.corpWinWin.employerSavedAnnual <
      cmp45.tracks.find((t) => t.id === 'corp_housing').corpWinWin.employerSavedAnnual,
    '국민연금 상한 초과 구간은 사업주 연금 절감 0원 반영'
  );
});

// 29. 9대 통근 조합 동점 역전 0건 및 핵심 순위 정합성 전수 검증
test('여의도×선릉 9대 통근 조합 동점 역전 0건 및 핵심 권역 순위 검증', () => {
  const weights = [0, 50, 100];
  const priorities = ['balanced', 'no_congestion', 'low_cost'];
  const snapshots = {};

  weights.forEach((w) => {
    priorities.forEach((pr) => {
      const res = E.recommendNeighborhoodsAndPersonas({ ybdWeightPct: w, commutePriority: pr });
      const list = res.neighborhoods;
      assert.strictEqual(list.length, 7);
      for (let i = 0; i < list.length - 1; i++) {
        assert.ok(
          list[i].rawPenalty <= list[i + 1].rawPenalty,
          `rawPenalty order broken at ${w}% ${pr}`
        );
        assert.ok(
          list[i].score >= list[i + 1].score,
          `score inversion at ${w}% ${pr}: ${list[i].id}(${list[i].score}) < ${list[i + 1].id}(${list[i + 1].score})`
        );
      }
      snapshots[`${w}_${pr}`] = list.map((x) => x.id);
    });
  });

  // 50% | no_congestion: 1위 왕십리, 2위 영등포구청 (당산보다 상위)
  assert.strictEqual(snapshots['50_no_congestion'][0], 'wangsimni');
  assert.strictEqual(snapshots['50_no_congestion'][1], 'yeongdeungpo_gucheong');
  assert.ok(
    snapshots['50_no_congestion'].indexOf('yeongdeungpo_gucheong') <
      snapshots['50_no_congestion'].indexOf('dangsan')
  );

  // 50% | balanced: 선정릉은 5대 주요 권역보다 하위
  const idxSeon = snapshots['50_balanced'].indexOf('seonjeongneung');
  ['yeongdeungpo_gucheong', 'dangsan', 'noryangjin', 'wangsimni', 'sillim'].forEach((id) => {
    assert.ok(
      snapshots['50_balanced'].indexOf(id) < idxSeon,
      `50% balanced: ${id} must rank above seonjeongneung`
    );
  });

  // 0% | low_cost: 신림 1위, 왕십리 > 염창
  assert.strictEqual(snapshots['0_low_cost'][0], 'sillim');
  assert.ok(
    snapshots['0_low_cost'].indexOf('wangsimni') < snapshots['0_low_cost'].indexOf('yeomchang')
  );

  // 100% | balanced: 영등포구청·당산·노량진 Top 3
  const top3Ybd = new Set(snapshots['100_balanced'].slice(0, 3));
  assert.ok(top3Ybd.has('yeongdeungpo_gucheong'));
  assert.ok(top3Ybd.has('dangsan'));
  assert.ok(top3Ybd.has('noryangjin'));
});

// 30. 페르소나 매칭 검증 (5,000만 초과 P9 1순위 & P2 제외, 3,600만 P2 포함, COFIX 동적 금리)
test('페르소나 매칭: 연 5,000만 초과 P9 최우선·P2 제외, 3,600만 P2 포함, COFIX 동적 반영', () => {
  assert.strictEqual(Object.keys(E.PERSONA_FILES).length, 14);

  // 1) 연봉 5,400만(과세 5,160만 > 5,000만): P9 1위 & P2 미포함
  const highInput = {
    baseYear: 2027,
    age: 31,
    annualSalary: 52000000,
    annualBonus: 2000000,
    mealNonTaxMonthly: 200000,
    seedMoney: 85000000,
    targetDeposit: 220000000,
    joinTiming: 'over_1y',
  };
  const elHigh = E.evaluateEligibility(highInput, E.calculatePayrollAndTax(highInput));
  const recHigh = E.recommendNeighborhoodsAndPersonas(highInput, elHigh);
  assert.strictEqual(recHigh.personaRecs[0].id, 'P9');
  assert.ok(!recHigh.personaRecs.some((r) => r.id === 'P2'), 'P2 must be excluded when income > 5,000만');

  // 2) 종잣돈 3,600만 + 버팀목 통과: P2 포함 + COFIX 3.50% 동적 금리(2.95%) 반영
  const midSeedInput = {
    baseYear: 2026,
    age: 29,
    annualSalary: 45000000,
    mealNonTaxMonthly: 200000,
    seedMoney: 36000000,
    targetDeposit: 180000000,
    cofix: 3.5,
  };
  const elMid = E.evaluateEligibility(midSeedInput, E.calculatePayrollAndTax(midSeedInput));
  const recMid = E.recommendNeighborhoodsAndPersonas(midSeedInput, elMid);
  assert.ok(recMid.personaRecs.some((r) => r.id === 'P2'), 'seedMoney 3,600만 must include P2');
  const p3 = recMid.personaRecs.find((r) => r.id === 'P3');
  assert.ok(p3.reason.includes('2.95%'), 'P3 reason must dynamically reflect COFIX 3.50 -> 2.95%');
  assert.ok(!p3.reason.includes('2.47%'), 'P3 reason must not hardcode 2.47%');
});

// 31. 전수 정책 111건 원장 · 30셀 매트릭스 · 구조적 공셀 9개 · 41건 3티어 정확 일치 검증
test('POLICY_UNIVERSE_LEDGER 111건 (S 28 / Δ 41[신규 33+보강 8] / E 42), 30셀·공셀 9개·티어 41건 정합성', () => {
  const fs = require('fs');
  const path = require('path');
  assert.ok(fs && path);
  assert.strictEqual(E.POLICY_UNIVERSE_LEDGER.length, 111);
  const sum = E.summarizePolicyLedger();
  assert.strictEqual(sum.totals.total, 111);
  assert.strictEqual(sum.totals.S, 28);
  assert.strictEqual(sum.totals.DELTA_NEW, 33);
  assert.strictEqual(sum.totals.DELTA_UP, 8);
  assert.strictEqual(sum.totals.DELTA, 41);
  assert.strictEqual(sum.totals.E, 42);
  assert.strictEqual(sum.totals.eligiblePool, 69);

  // 계층별 합계
  assert.strictEqual(sum.byLayer.L1.total, 48);
  assert.strictEqual(sum.byLayer.L2.total, 21);
  assert.strictEqual(sum.byLayer.L3.total, 17);
  assert.strictEqual(sum.byLayer.L4.total, 17);
  assert.strictEqual(sum.byLayer.L5.total, 8);

  // 수단별 합계
  assert.strictEqual(sum.byInstrument.I1.total, 22);
  assert.strictEqual(sum.byInstrument.I2.total, 30);
  assert.strictEqual(sum.byInstrument.I3.total, 6);
  assert.strictEqual(sum.byInstrument.I4.total, 28);
  assert.strictEqual(sum.byInstrument.I5.total, 13);
  assert.strictEqual(sum.byInstrument.I6.total, 12);

  // 구조적 공셀 9개 정확 일치
  const zeroKeys = [];
  ['L1', 'L2', 'L3', 'L4', 'L5'].forEach((l) => {
    ['I1', 'I2', 'I3', 'I4', 'I5', 'I6'].forEach((i) => {
      if (sum.matrix[l][i].total === 0) zeroKeys.push(`${l}:${i}`);
    });
  });
  assert.strictEqual(zeroKeys.length, 9);
  assert.deepStrictEqual(
    zeroKeys.sort(),
    Object.keys(E.COVERAGE_PROOF_META.structuralZeroReasons).sort()
  );

  // 41건 3티어(8 / 29 / 4) 검증
  const tierCounts = { 'Tier 1': 0, 'Tier 2': 0, 'Tier 3': 0 };
  E.POLICY_UNIVERSE_LEDGER.forEach((item, idx) => {
    assert.strictEqual(item.num, idx + 1);
    assert.strictEqual(item.id, `#${String(idx + 1).padStart(2, '0')}`);
    if (item.status === 'DELTA_NEW' || item.status === 'DELTA_UP') {
      assert.ok(tierCounts[item.tier] !== undefined, `${item.id} must have valid tier`);
      tierCounts[item.tier] += 1;
    } else {
      assert.strictEqual(item.tier, null, `${item.id} non-DELTA must have null tier`);
    }
  });
  assert.deepStrictEqual(tierCounts, { 'Tier 1': 8, 'Tier 2': 29, 'Tier 3': 4 });
});

// 32. filterPolicyLedger 위치 인자 및 옵션 객체 필터링·검색 정확성 검증
test('filterPolicyLedger 위치 인자·객체 API · 계층·수단·분류·티어·한글 검색 검증', () => {
  // 위치 인자: (layer, status, query, instrument)
  const l4Delta = E.filterPolicyLedger('L4', 'DELTA', '');
  assert.strictEqual(l4Delta.items.length, 15);
  assert.strictEqual(l4Delta.summary.totals.DELTA, 15);

  const l4I2 = E.filterPolicyLedger('L4', 'ALL', '', 'I2');
  assert.strictEqual(l4I2.items.length, 3);
  assert.deepStrictEqual(
    l4I2.items.map((x) => x.id),
    ['#87', '#88', '#89']
  );

  // 옵션 객체 API
  const eligible = E.filterPolicyLedger({ status: 'ELIGIBLE' });
  assert.strictEqual(eligible.items.length, 69);

  const excluded = E.filterPolicyLedger({ status: 'E' });
  assert.strictEqual(excluded.items.length, 42);

  const t1 = E.filterPolicyLedger({ tier: 'Tier 1' });
  assert.strictEqual(t1.items.length, 8);

  // 키워드 검색
  const isa = E.filterPolicyLedger({ query: '서민형 ISA' });
  assert.ok(isa.items.some((x) => x.id === '#45'));

  const hfGuard = E.filterPolicyLedger({ query: '전세지킴' });
  assert.ok(hfGuard.items.some((x) => x.id === '#51'));

  const gangnam = E.filterPolicyLedger({ query: '강남구' });
  assert.ok(gangnam.items.some((x) => x.id === '#87'));
  assert.ok(gangnam.items.some((x) => x.id === '#96'));

  const byId = E.filterPolicyLedger({ query: '#87' });
  assert.strictEqual(byId.items.length, 1);
  assert.strictEqual(byId.items[0].id, '#87');
});

// 33. 금지 패턴(리다이렉트 URL, 구 SH 사명, http://) 0건 및 전수 https:// 포털 검증
test('전수 원장·메타 금지 패턴(vertexaisearch·서울주택도시공사·http://) 0건 및 https:// 강제', () => {
  const serialized = JSON.stringify({
    meta: E.COVERAGE_PROOF_META,
    ledger: E.POLICY_UNIVERSE_LEDGER,
  });
  ['vertexaisearch', 'grounding-api-redirect', '서울주택도시공사', 'http://'].forEach((bad) => {
    assert.ok(!serialized.includes(bad), `Banned substring found in ledger/meta: ${bad}`);
  });
  E.POLICY_UNIVERSE_LEDGER.forEach((item) => {
    assert.ok(
      typeof item.portalUrl === 'string' && item.portalUrl.startsWith('https://'),
      `${item.id} portalUrl must start with https://`
    );
  });
});

// 34. 디스크 COVERAGE_COMPLETENESS_PROOF.md 111건 1:1 동기화 및 상대 문서 링크 실존 검증
test('COVERAGE_COMPLETENESS_PROOF.md 111건 1:1 ID·계층·수단·분류 일치 및 docLinks 실존 검증', () => {
  const fs = require('fs');
  const path = require('path');
  const proofPath = path.resolve(__dirname, '../COVERAGE_COMPLETENESS_PROOF.md');
  const md = fs.readFileSync(proofPath, 'utf8');
  const sec3 = md.split('## 제3장.')[1].split('## 제4장.')[0];
  const layerHeaders = [
    ['### 3-1.', 'L1'],
    ['### 3-2.', 'L2'],
    ['### 3-3.', 'L3'],
    ['### 3-4.', 'L4'],
    ['### 3-5.', 'L5'],
  ];
  let curLayer = null;
  const parsed = [];
  sec3.split('\n').forEach((line) => {
    layerHeaders.forEach(([h, l]) => {
      if (line.includes(h)) curLayer = l;
    });
    if (line.startsWith('| #')) {
      const parts = line
        .trim()
        .replace(/^\||\|$/g, '')
        .split('|')
        .map((s) => s.trim());
      const inst = 'I' + parts[1].match(/I_([1-6])/)[1];
      const stRaw = parts[3].replace(/`/g, '').trim();
      const stMap = { '[S]': 'S', '[E]': 'E', '[Δ-신규]': 'DELTA_NEW', '[Δ-보강]': 'DELTA_UP' };
      parsed.push({ id: parts[0], layer: curLayer, instrument: inst, status: stMap[stRaw] });
    }
  });
  assert.strictEqual(parsed.length, 111);
  parsed.forEach((row, idx) => {
    const item = E.POLICY_UNIVERSE_LEDGER[idx];
    assert.strictEqual(item.id, row.id);
    assert.strictEqual(item.layer, row.layer);
    assert.strictEqual(item.instrument, row.instrument);
    assert.strictEqual(item.status, row.status);
    (item.docLinks || []).forEach((dl) => {
      assert.ok(
        !dl.href.includes('research/09_') && !dl.href.includes('research/10_'),
        `${item.id} must not link to untracked research 09/10`
      );
      const absTarget = path.resolve(__dirname, dl.href);
      assert.ok(fs.existsSync(absTarget), `Missing docLink file: ${absTarget}`);
    });
  });
});

// 35. 임장 30대 체크리스트 스키마 (RF-01~05 5항목 + CK-01~25 25항목×4점=100점) 검증
test('P10 연동 임장 스키마: RF-01~05 (5건) + CK-01~25 (25건×4점=100점) 및 7대 권역 메타 정합성', () => {
  assert.strictEqual(E.IMJANG_RED_FLAGS.length, 5);
  assert.strictEqual(E.IMJANG_QUALITY_CHECKS.length, 25);
  const totalPts = E.IMJANG_QUALITY_CHECKS.reduce((acc, q) => acc + q.points, 0);
  assert.strictEqual(totalPts, 100);
  assert.deepStrictEqual(
    E.IMJANG_RED_FLAGS.map((r) => r.code),
    ['RF-01', 'RF-02', 'RF-03', 'RF-04', 'RF-05']
  );
  assert.strictEqual(Object.keys(E.IMJANG_NEIGHBORHOOD_META).length, 19);
  assert.ok(E.IMJANG_NEIGHBORHOOD_META.yeomchang.exits.includes('1·2번'));
  assert.ok(E.IMJANG_NEIGHBORHOOD_META.yeongdeungpo_gucheong.exits.includes('포레나당산'));
});

// 36. evaluateImjangProperty: 예시 A 통과 (버팀목 2.6%·HUG 통과·S등급) 및 4점 배수 PASS/HOLD/DROP 분기
test('evaluateImjangProperty: 예시 A(염창 1.8억) HUG 통과·S등급 및 4점 배수 PASS(80)/HOLD(76)/DROP(64) 경계', () => {
  const sampleA = E.IMJANG_SAMPLE_PRESETS[0];
  const resA = E.evaluateImjangProperty(sampleA, {
    baseYear: 2026,
    age: 29,
    annualSalary: 45000000,
    mealNonTaxMonthly: 200000,
    seedMoney: 45000000,
    emergencyReserve: 2000000,
  });
  assert.strictEqual(resA.isDisqualified, false);
  assert.strictEqual(resA.safety.verdict, 'SAFE_PASS');
  assert.strictEqual(resA.estimatedLoan, 144000000);
  assert.strictEqual(resA.loanRatePct, 2.6);
  assert.strictEqual(resA.monthlyInterest, 312000);
  assert.strictEqual(resA.physicalScore100, 92);
  assert.strictEqual(resA.physicalGrade, 'PASS');
  assert.strictEqual(resA.finalGrade, 'S_RECOMMEND');
  assert.strictEqual(resA.cashShortfall, 0);

  // 경계 테스트: 20개=80 PASS, 19개=76 HOLD, 16개=64 DROP
  const all25 = E.IMJANG_QUALITY_CHECKS.map((q) => q.code);
  assert.strictEqual(E.evaluateImjangProperty({ ...sampleA, qualityChecks: all25.slice(0, 20) }).physicalGrade, 'PASS');
  assert.strictEqual(E.evaluateImjangProperty({ ...sampleA, qualityChecks: all25.slice(0, 19) }).physicalGrade, 'HOLD');
  assert.strictEqual(E.evaluateImjangProperty({ ...sampleA, qualityChecks: all25.slice(0, 17) }).physicalGrade, 'HOLD');
  assert.strictEqual(E.evaluateImjangProperty({ ...sampleA, qualityChecks: all25.slice(0, 16) }).physicalGrade, 'DROP');
});

// 37. 레드플래그 1건 또는 HUG REJECT 시 점수 무관 CONTRACT_FORBIDDEN 및 compareImjangProperties 최하위 격리
test('레드플래그 1건 또는 HUG REJECT 시 CONTRACT_FORBIDDEN 강제 및 비교표 최하위 격리', () => {
  const all25 = E.IMJANG_QUALITY_CHECKS.map((q) => q.code);
  const perfectWithRedFlag = {
    slotId: 'R',
    nickname: '100점이지만 레드플래그 1건 매물',
    neighborhoodId: 'dangsan',
    propertyType: 'officetel_kb',
    officialPrice: 250000000,
    deposit: 180000000,
    monthlyRent: 0,
    maintenanceFee: 80000,
    redFlags: ['RF-05'],
    qualityChecks: all25,
  };
  const weakClean = {
    slotId: 'W',
    nickname: '점수 낮지만 안전한 매물',
    neighborhoodId: 'sillim',
    propertyType: 'villa',
    officialPrice: 150000000,
    deposit: 150000000,
    monthlyRent: 0,
    maintenanceFee: 100000,
    redFlags: [],
    qualityChecks: all25.slice(0, 17), // 68점 HOLD
  };
  const ranked = E.compareImjangProperties([perfectWithRedFlag, weakClean], {
    baseYear: 2026,
    annualSalary: 45000000,
    seedMoney: 45000000,
  });
  assert.strictEqual(ranked[0].slotId, 'W', '정상 매물이 레드플래그 매물보다 반드시 상위 랭크');
  assert.strictEqual(ranked[1].slotId, 'R');
  assert.strictEqual(ranked[1].isDisqualified, true);
  assert.strictEqual(ranked[1].finalGrade, 'CONTRACT_FORBIDDEN');

  // 샘플 3종 비교: A(#1) > B(#2) > C(#3 CONTRACT_FORBIDDEN, 다가구 80% 초과 + RF-02)
  const sampleRanked = E.compareImjangProperties(E.IMJANG_SAMPLE_PRESETS, {
    baseYear: 2026,
    annualSalary: 45000000,
    seedMoney: 45000000,
  });
  assert.strictEqual(sampleRanked[0].slotId, 'A');
  assert.strictEqual(sampleRanked[1].slotId, 'B');
  assert.strictEqual(sampleRanked[2].slotId, 'C');
  assert.strictEqual(sampleRanked[2].isDisqualified, true);
  assert.strictEqual(sampleRanked[2].finalGrade, 'CONTRACT_FORBIDDEN');
});

// 38. 임장 매물 월세 세액공제 중기 90% 감면 결정세액 상한 연동 검증
test('evaluateImjangProperty: 중기 90% 감면 하 반전세 월세 세액공제 실환급 및 소멸액 정확 반영', () => {
  const propMonthly = {
    slotId: 'M',
    nickname: '관악 반전세',
    neighborhoodId: 'sillim',
    propertyType: 'villa',
    officialPrice: 150000000,
    deposit: 10000000,
    monthlyRent: 600000,
    maintenanceFee: 100000,
    redFlags: [],
    qualityChecks: E.IMJANG_QUALITY_CHECKS.slice(0, 20).map((q) => q.code),
  };
  const smeRes = E.evaluateImjangProperty(propMonthly, {
    baseYear: 2026,
    age: 29,
    annualSalary: 45000000,
    mealNonTaxMonthly: 200000,
    subscriptionAnnual: 0,
    companyType: 'sme_eligible',
  });
  const largeRes = E.evaluateImjangProperty(propMonthly, {
    baseYear: 2026,
    age: 29,
    annualSalary: 45000000,
    mealNonTaxMonthly: 200000,
    subscriptionAnnual: 0,
    companyType: 'large',
  });
  assert.ok(smeRes.wastedRentCreditAnnual > 900000, '중기 감면 시 월세 세액공제 소멸 발생');
  assert.strictEqual(largeRes.wastedRentCreditAnnual, 0, '일반 과세 시 월세 세액공제 전액 환급');
  assert.ok(smeRes.monthlyTaxRefund < largeRes.monthlyTaxRefund);
});

// 39. buildBrowserImjangPrompt 유형별 포털 분기·공식 URL·비문 없음·CAPTCHA 고지 검증
test('buildBrowserImjangPrompt: /browser 접두사·유형별 공식 포털 분기·비문 없음·CAPTCHA 미우회 수칙', () => {
  const base = E.IMJANG_SAMPLE_PRESETS[0]; // officetel_kb
  const pKb = E.buildBrowserImjangPrompt(base);
  assert.ok(pKb.startsWith('/browser '));
  assert.ok(pKb.includes('https://map.kakao.com'));
  assert.ok(pKb.includes('https://rt.molit.go.kr'));
  assert.ok(pKb.includes('KB시세 90%'));
  assert.ok(pKb.includes('CAPTCHA'));

  const pBase = E.buildBrowserImjangPrompt({ ...base, propertyType: 'officetel_base' });
  assert.ok(pBase.includes('https://www.hometax.go.kr'));
  assert.ok(pBase.includes('기준시가 126%'));

  const pVilla = E.buildBrowserImjangPrompt({ ...base, propertyType: 'villa' });
  assert.ok(pVilla.includes('https://www.realtyprice.kr'));
  assert.ok(pVilla.includes('공시가격 126%'));

  const pDagagu = E.buildBrowserImjangPrompt({ ...base, propertyType: 'dagagu' });
  assert.ok(pDagagu.includes('https://www.realtyprice.kr'));
  assert.ok(pDagagu.includes('https://www.eais.go.kr'));
  assert.ok(pDagagu.includes('80%'));

  const pYouth = E.buildBrowserImjangPrompt({ ...base, propertyType: 'youth_private' });
  assert.ok(pYouth.includes('https://soco.seoul.go.kr/youth/main/main.do'));
  assert.ok(pYouth.includes('https://www.renthome.go.kr'));
  assert.ok(!pYouth.includes('확인하고,'), 'youth_private 프롬프트 비문(쉼표 끊김) 제거 확인');
});

// 40. 임장 스키마·샘플 금지 패턴 0건 및 P10 파일 디스크 실존 검증
test('임장 데이터 금지 패턴 0건 및 P10 문서 실존 검증', () => {
  const fs = require('fs');
  const path = require('path');
  const serialized = JSON.stringify({
    rf: E.IMJANG_RED_FLAGS,
    qc: E.IMJANG_QUALITY_CHECKS,
    nb: E.IMJANG_NEIGHBORHOOD_META,
    samples: E.IMJANG_SAMPLE_PRESETS,
    p10: E.PERSONA_FILES.P10,
  });
  ['vertexaisearch', 'grounding-api-redirect', '서울주택도시공사', 'http://'].forEach((bad) => {
    assert.ok(!serialized.includes(bad), `Banned substring in imjang engine: ${bad}`);
  });
  assert.ok(fs.existsSync(path.resolve(__dirname, E.PERSONA_FILES.P10)), 'P10 file must exist');
});

// 41. [P0-1] 신탁·위반·근생 3종 전달 시 REJECT+CONTRACT_FORBIDDEN+safetyScore=0 & RF-01/RF-02 단독 체크 시 safetyScore=0
test('[P0-1] 신탁·위반·근생 3종 연동 REJECT·safetyScore=0 및 RF-01/RF-02 단독 결격 정합화', () => {
  const base = { ...E.IMJANG_SAMPLE_PRESETS[0], redFlags: [] };
  const profile = { baseYear: 2026, age: 29, annualSalary: 45000000, seedMoney: 45000000 };

  ['isTrust', 'isIllegal', 'isGeunSaeng'].forEach((flag) => {
    const res = E.evaluateImjangProperty({ ...base, [flag]: true }, profile);
    assert.strictEqual(res[flag], true, `${flag} returned on result`);
    assert.strictEqual(res.safety.verdict, 'REJECT', `${flag} must trigger HUG REJECT`);
    assert.strictEqual(res.scores.safetyScore, 0, `${flag} must force safetyScore=0`);
    assert.strictEqual(res.isDisqualified, true);
    assert.strictEqual(res.finalGrade, 'CONTRACT_FORBIDDEN');
  });

  ['RF-01', 'RF-02'].forEach((rf) => {
    const res = E.evaluateImjangProperty({ ...base, redFlags: [rf] }, profile);
    assert.strictEqual(res.safety.verdict, 'SAFE_PASS');
    assert.strictEqual(res.hasRightRedFlag, true);
    assert.strictEqual(res.scores.safetyScore, 0, `${rf} must force safetyScore=0`);
    assert.strictEqual(res.isDisqualified, true);
    assert.strictEqual(res.finalGrade, 'CONTRACT_FORBIDDEN');
  });
});

// 42. [P0-3] 기본 프리셋(종잣돈 3,000만) Sample A(서울시 HF 90%)·Sample B(반전세)·youth_private(CAUTION_PASS S등급 차단)
test('[P0-3] 기본 프리셋 Sample A(서울시 HF 90% SAFE_PASS·S등급) · Sample B(반전세 모순 해소) · youth_private(S등급 차단)', () => {
  const defaultProf = {
    baseYear: 2026,
    age: 29,
    annualSalary: 45000000,
    mealNonTaxMonthly: 200000,
    seedMoney: 30000000,
    emergencyReserve: 2000000,
  };
  const resA = E.evaluateImjangProperty(E.IMJANG_SAMPLE_PRESETS[0], defaultProf);
  assert.strictEqual(resA.loanTrackType, 'seoul_interest');
  assert.strictEqual(resA.isHugCombinedLoan, false);
  assert.strictEqual(resA.safety.verdict, 'SAFE_PASS');
  assert.strictEqual(resA.safety.loanSpecialFee, 0);
  assert.strictEqual(resA.scores.safetyScore, 35);
  assert.strictEqual(resA.finalGrade, 'S_RECOMMEND');
  assert.ok(resA.hfGuaranteeFeeRef > 0, '서울시 이자지원 HF 참고 보증료 산출');
  assert.ok(resA.loanWarnings.some((w) => w.includes('HF 보증 90%')));

  // Sample B: 종잣돈 3,000만(서울시 이자지원) 및 종잣돈 4,500만(버팀목 반전세 차감) 모두 자가모순 -11점 제거
  const resB30 = E.evaluateImjangProperty(E.IMJANG_SAMPLE_PRESETS[1], defaultProf);
  assert.strictEqual(resB30.safety.verdict, 'SAFE_PASS');
  assert.strictEqual(resB30.scores.safetyScore, 35);

  const resB45 = E.evaluateImjangProperty(E.IMJANG_SAMPLE_PRESETS[1], {
    ...defaultProf,
    seedMoney: 45000000,
  });
  assert.strictEqual(resB45.loanTrackType, 'beotimmok');
  assert.strictEqual(resB45.safety.verdict, 'SAFE_PASS');
  assert.strictEqual(resB45.scores.safetyScore, 35);
  assert.ok(resB45.loanWarnings.some((w) => w.includes('24개월 월세 총액 차감')));

  // youth_private: 법인+등록임대 경고 2건 이상 + CAUTION_PASS 시 총점 85+여도 S_RECOMMEND 차단(최대 A_GOOD)
  const all25 = E.IMJANG_QUALITY_CHECKS.map((q) => q.code);
  const resYouth = E.evaluateImjangProperty(
    {
      slotId: 'Y',
      nickname: '청년안심주택 민간임대',
      neighborhoodId: 'wangsimni',
      propertyType: 'youth_private',
      officialPrice: 200000000,
      deposit: 100000000,
      monthlyRent: 0,
      maintenanceFee: 80000,
      redFlags: [],
      qualityChecks: all25,
    },
    { ...defaultProf, seedMoney: 45000000 }
  );
  assert.ok(resYouth.safety.warnings.length >= 2);
  assert.strictEqual(resYouth.safety.verdict, 'CAUTION_PASS');
  assert.ok(resYouth.totalImjangScore >= 85, '총점 85+ 구간에서 CAUTION_PASS 캡 검증');
  assert.strictEqual(resYouth.finalGrade, 'A_GOOD');
});

// 43. [P0-3] pre_hire·2026_under_1m Step 0 경고·S등급 차단·시중대출 차단 & 동적 트랙 라벨
test('[P0-3] pre_hire/1개월 미만 Step 0 경고·B_HOLD 제한·3.5억 시중대출 차단 및 동적 트랙 라벨', () => {
  const sampleA = E.IMJANG_SAMPLE_PRESETS[0];
  const profPre = {
    baseYear: 2026,
    age: 29,
    annualSalary: 45000000,
    joinTiming: 'pre_hire',
    companyType: 'sme_eligible',
    seedMoney: 45000000,
  };
  const resPreA = E.evaluateImjangProperty(sampleA, profPre);
  assert.ok(resPreA.loanWarnings.length >= 1);
  assert.ok(resPreA.loanWarnings.some((w) => w.includes('Step 0')));
  assert.strictEqual(resPreA.finalGrade, 'B_HOLD');

  const resUnder1mA = E.evaluateImjangProperty(sampleA, {
    ...profPre,
    joinTiming: '2026_under_1m',
  });
  assert.ok(resUnder1mA.loanWarnings.some((w) => w.includes('Step 0')));
  assert.strictEqual(resUnder1mA.finalGrade, 'B_HOLD');

  // pre_hire 보증금 3.5억(기금·서울시 초과): 시중은행 2억 자동 승인 차단
  const resPre35 = E.evaluateImjangProperty(
    { ...sampleA, officialPrice: 450000000, deposit: 350000000 },
    profPre
  );
  assert.strictEqual(resPre35.estimatedLoan, 0);
  assert.strictEqual(resPre35.loanTrackType, 'none');
  assert.ok(resPre35.loanWarnings.some((w) => w.includes('Step 0')));

  // 동적 라벨: large (+중기우대 미포함), midsize (+중견우대), 만 42세/9,000만 (HF 특례 미포함)
  const resLarge = E.evaluateImjangProperty(sampleA, {
    baseYear: 2026,
    age: 29,
    annualSalary: 45000000,
    companyType: 'large',
    joinTiming: '2026_hired_full',
    seedMoney: 45000000,
  });
  assert.ok(!resLarge.loanTrackName.includes('(+중기우대)'));
  assert.strictEqual(resLarge.loanTrackName, '청년전용 버팀목 (기본)');

  const resMid = E.evaluateImjangProperty(sampleA, {
    baseYear: 2026,
    age: 29,
    annualSalary: 45000000,
    companyType: 'midsize',
    joinTiming: '2026_hired_full',
    seedMoney: 45000000,
  });
  assert.ok(resMid.loanTrackName.includes('(+중견우대)'));

  const resAge42 = E.evaluateImjangProperty(
    { ...sampleA, officialPrice: 300000000, deposit: 250000000 },
    {
      baseYear: 2026,
      age: 42,
      annualSalary: 90000000,
      companyType: 'large',
      joinTiming: 'over_1y',
      seedMoney: 50000000,
    }
  );
  assert.strictEqual(resAge42.loanTrackType, 'bank_general');
  assert.ok(!resAge42.loanTrackName.includes('HF'));
});

// 44. [P0-3] 소액 월세 · #03 보증부월세대출 · 3,000만 1원 절벽 제거 · 대량 자금 부족 패널티/경고
test('[P0-3] 소액월세(0원)·#03 보증부월세(1.3%)·3,000만 1원 절벽 제거·대량 자금부족 패널티(>8) 및 S등급 차단', () => {
  const all25 = E.IMJANG_QUALITY_CHECKS.map((q) => q.code);
  const baseProf = {
    baseYear: 2026,
    age: 29,
    annualSalary: 45000000,
    seedMoney: 30000000,
    emergencyReserve: 2000000,
  };

  // 소액 월세 (보증금 <= 2,000만): 대출 0
  const resSmallWolse = E.evaluateImjangProperty(
    {
      slotId: 'S',
      neighborhoodId: 'sillim',
      propertyType: 'villa',
      officialPrice: 120000000,
      deposit: 20000000,
      monthlyRent: 550000,
      maintenanceFee: 80000,
      qualityChecks: all25,
    },
    baseProf
  );
  assert.strictEqual(resSmallWolse.estimatedLoan, 0);
  assert.strictEqual(resSmallWolse.loanTrackType, 'none');

  // #03 청년전용 보증부월세대출 (2,000만 < 보증금 <= 6,500만, 월세 <= 70만 -> LTV 70%, 최대 4,500만, 연 1.3%)
  const resBosung = E.evaluateImjangProperty(
    {
      slotId: 'BW',
      neighborhoodId: 'sillim',
      propertyType: 'villa',
      officialPrice: 120000000,
      deposit: 60000000,
      monthlyRent: 600000,
      maintenanceFee: 80000,
      qualityChecks: all25,
    },
    baseProf
  );
  assert.strictEqual(resBosung.loanTrackType, 'bosung_wolse');
  assert.strictEqual(resBosung.estimatedLoan, 42000000);
  assert.strictEqual(resBosung.loanRatePct, 1.3);
  assert.strictEqual(resBosung.isHugCombinedLoan, false);

  // 3,000만 1원 절벽 제거 (29,999,999 vs 30,000,000): 자기자본 충분 시 둘 다 0, 부족 시 연속(1원 차이)
  const highIncRich = {
    baseYear: 2026,
    age: 32,
    annualSalary: 65000000,
    joinTiming: 'over_1y',
    seedMoney: 50000000,
    emergencyReserve: 2000000,
  };
  const r29Rich = E.evaluateImjangProperty(
    { propertyType: 'villa', officialPrice: 150000000, deposit: 29999999, monthlyRent: 0 },
    highIncRich
  );
  const r30Rich = E.evaluateImjangProperty(
    { propertyType: 'villa', officialPrice: 150000000, deposit: 30000000, monthlyRent: 0 },
    highIncRich
  );
  assert.strictEqual(r29Rich.estimatedLoan, 0);
  assert.strictEqual(r30Rich.estimatedLoan, 0);

  const highIncTight = { ...highIncRich, seedMoney: 20000000, emergencyReserve: 2000000 };
  const r29Tight = E.evaluateImjangProperty(
    { propertyType: 'villa', officialPrice: 150000000, deposit: 29999999, monthlyRent: 0 },
    highIncTight
  );
  const r30Tight = E.evaluateImjangProperty(
    { propertyType: 'villa', officialPrice: 150000000, deposit: 30000000, monthlyRent: 0 },
    highIncTight
  );
  assert.ok(
    Math.abs(r30Tight.estimatedLoan - r29Tight.estimatedLoan) <= 1,
    '3,000만 경계 1원 절벽 없음 확인'
  );

  // 대량 자금 부족 (cashShortfall >= 3,000만 -> shortfallPenalty > 8, S_RECOMMEND 차단 & 경고)
  const resShort = E.evaluateImjangProperty(
    {
      slotId: 'SH',
      neighborhoodId: 'wangsimni',
      propertyType: 'officetel_kb',
      officialPrice: 350000000,
      deposit: 280000000,
      monthlyRent: 0,
      maintenanceFee: 80000,
      redFlags: [],
      qualityChecks: all25,
    },
    {
      baseYear: 2026,
      age: 29,
      annualSalary: 45000000,
      seedMoney: 40000000,
      emergencyReserve: 2000000,
    }
  );
  assert.ok(resShort.cashShortfall >= 30000000);
  assert.ok(resShort.shortfallPenalty > 8);
  assert.notStrictEqual(resShort.finalGrade, 'S_RECOMMEND');
  assert.ok(resShort.loanWarnings.some((w) => w.includes('초기 자금 부족 경고')));
});

// 45. [P0-4] compareImjangProperties에서 physicalGrade==='DROP'(64점) 매물 순위 역전 원천 차단
test('[P0-4] compareImjangProperties: physicalGrade=DROP(64점) 매물이 PASS/HOLD보다 상위에 오르지 못하도록 차단', () => {
  const all25 = E.IMJANG_QUALITY_CHECKS.map((q) => q.code);
  const prof = {
    baseYear: 2026,
    age: 29,
    annualSalary: 45000000,
    seedMoney: 45000000,
    emergencyReserve: 2000000,
  };
  // 총점은 높게 나오지만 현장품질 64점(DROP)인 매물
  const dropHighScore = {
    slotId: 'D',
    nickname: '총점 높지만 64점 DROP 매물',
    neighborhoodId: 'wangsimni',
    propertyType: 'officetel_kb',
    officialPrice: 220000000,
    deposit: 120000000,
    monthlyRent: 0,
    maintenanceFee: 50000,
    redFlags: [],
    qualityChecks: all25.slice(0, 16), // 64점 DROP
  };
  // 총점은 다소 낮지만 현장품질 68점(HOLD)인 매물
  const holdLowerScore = {
    slotId: 'H',
    nickname: '총점 낮지만 68점 HOLD 매물',
    neighborhoodId: 'yeomchang',
    propertyType: 'officetel_kb',
    officialPrice: 220000000,
    deposit: 180000000,
    monthlyRent: 450000,
    maintenanceFee: 150000,
    redFlags: [],
    qualityChecks: all25.slice(0, 17), // 68점 HOLD
  };
  const passClean = {
    slotId: 'P',
    nickname: '80점 PASS 매물',
    neighborhoodId: 'yeongdeungpo_gucheong',
    propertyType: 'officetel_kb',
    officialPrice: 220000000,
    deposit: 180000000,
    monthlyRent: 300000,
    maintenanceFee: 120000,
    redFlags: [],
    qualityChecks: all25.slice(0, 20), // 80점 PASS
  };

  const ranked = E.compareImjangProperties([dropHighScore, holdLowerScore, passClean], prof);
  assert.strictEqual(ranked[2].slotId, 'D', 'DROP 매물은 PASS·HOLD 매물보다 반드시 하위 정렬');
  assert.strictEqual(ranked[2].physicalGrade, 'DROP');
  assert.ok(ranked[0].physicalGrade !== 'DROP' && ranked[1].physicalGrade !== 'DROP');
});

// 46. [P1-1] IMJANG_NEIGHBORHOOD_META 출구·자치구 단서 정합성 & commuteScore 비용 이중반영 제거
test('[P1-1] 권역 출구·자치구 단서 교정 및 commuteScore 순수 통근 산출(low_cost 전환 시 선정릉 통근점수 불변)', () => {
  const m = E.IMJANG_NEIGHBORHOOD_META;
  assert.ok(m.sillim.exits.includes('1·2·7·8번'));
  assert.ok(m.sillim.exits.includes('서울대입구역 1·2번'));
  assert.ok(m.noryangjin.exits.includes('4·6번'));
  assert.ok(m.yeongdeungpo_gucheong.bonus.includes('환산 9,500만 미만'));
  assert.ok(m.dangsan.bonus.includes('환산 9,500만 미만'));
  assert.ok(m.seonjeongneung.bonus.includes('중복 불가'));

  const seonProp = {
    slotId: 'G',
    neighborhoodId: 'seonjeongneung',
    propertyType: 'officetel_kb',
    officialPrice: 260000000,
    deposit: 180000000,
    monthlyRent: 0,
    maintenanceFee: 100000,
    qualityChecks: E.IMJANG_QUALITY_CHECKS.slice(0, 20).map((q) => q.code),
  };
  const evalBal = E.evaluateImjangProperty(seonProp, {
    ybdWeightPct: 50,
    commutePriority: 'balanced',
  });
  const evalLowCost = E.evaluateImjangProperty(seonProp, {
    ybdWeightPct: 50,
    commutePriority: 'low_cost',
  });
  assert.strictEqual(
    evalLowCost.scores.commuteScore,
    evalBal.scores.commuteScore,
    'low_cost 전환 시 선정릉 commuteScore 불변 (비용 이중반영 제거)'
  );
  assert.ok(evalBal.scores.commuteScore >= 10, '여의도 19분·선릉 6분 선정릉 순수 통근 점수 정상 산출');
});

// 47. P11 실제 단지 21선 카탈로그 구조(7권역×3곳, S6/A8/B5/X2) 및 필터링 검증
test('REAL_COMPLEX_IMJANG_CATALOG 21선(7권역×3곳, S6/A8/B5/X2) 및 filterRealComplexCatalog 정확성', () => {
  assert.strictEqual(E.REAL_COMPLEX_IMJANG_CATALOG.length, 21);
  const all = E.filterRealComplexCatalog({});
  assert.deepStrictEqual(all.counts, { total: 21, S: 6, A: 8, B: 5, X: 2 });

  const nbCounts = {};
  E.REAL_COMPLEX_IMJANG_CATALOG.forEach((item, idx) => {
    assert.strictEqual(item.id, `CX-${String(idx + 1).padStart(2, '0')}`);
    assert.ok(E.IMJANG_NEIGHBORHOOD_META[item.neighborhoodId], `${item.id} valid neighborhoodId`);
    nbCounts[item.neighborhoodId] = (nbCounts[item.neighborhoodId] || 0) + 1;
  });
  assert.strictEqual(Object.keys(nbCounts).length, 7);
  Object.values(nbCounts).forEach((cnt) => assert.strictEqual(cnt, 3));

  assert.strictEqual(E.filterRealComplexCatalog({ verdict: 'SA' }).items.length, 14);
  assert.strictEqual(E.filterRealComplexCatalog({ verdict: 'X' }).items.length, 2);
  assert.strictEqual(E.filterRealComplexCatalog({ neighborhood: 'wangsimni' }).items.length, 3);
  const q1 = E.filterRealComplexCatalog({ query: '효성해링턴' });
  assert.strictEqual(q1.items.length, 1);
  assert.strictEqual(q1.items[0].id, 'CX-01');
  const q2 = E.filterRealComplexCatalog({ query: '사당역 코브' });
  assert.strictEqual(q2.items.length, 1);
  assert.strictEqual(q2.items[0].verdict, 'X');
});

// 48. P11 디스크 마스터 표 21개 단지 ID · 등급(S/A/B/X) 1:1 동기화 검증
test('P11 실사 리포트 제2-1장 마스터 판독표 21선 ID 및 등급 1:1 일치 검증', () => {
  const fs = require('fs');
  const path = require('path');
  const p11Path = path.resolve(__dirname, E.PERSONA_FILES.P11);
  assert.ok(fs.existsSync(p11Path), 'P11 file must exist');
  const md = fs.readFileSync(p11Path, 'utf8');
  const sec2 = md.split('### 2-1.')[1].split('### 2-2.')[0];
  const parsed = [];
  sec2.split('\n').forEach((line) => {
    if (line.startsWith('| `CX-')) {
      const parts = line
        .trim()
        .replace(/^\||\|$/g, '')
        .split('|')
        .map((s) => s.trim());
      const id = parts[0].replace(/`/g, '');
      const verdictMatch = parts[9].match(/\*\*([SABX])\*\*/);
      assert.ok(verdictMatch, `Verdict match missing on ${id}`);
      parsed.push({ id, verdict: verdictMatch[1] });
    }
  });
  assert.strictEqual(parsed.length, 21);
  parsed.forEach((row, idx) => {
    assert.strictEqual(E.REAL_COMPLEX_IMJANG_CATALOG[idx].id, row.id);
    assert.strictEqual(E.REAL_COMPLEX_IMJANG_CATALOG[idx].verdict, row.verdict);
  });
});

// 49. 21개 단지 slotPreset 전원 evaluateImjangProperty 호환성 & X 경보 즉시 계약금지 검증
test('21개 실제 단지 slotPreset evaluateImjangProperty 호환성 · X 2곳 CONTRACT_FORBIDDEN · S 6곳 정상 통과', () => {
  const prof = {
    baseYear: 2026,
    age: 29,
    annualSalary: 45000000,
    mealNonTaxMonthly: 200000,
    seedMoney: 45000000,
    emergencyReserve: 2000000,
    joinTiming: '2026_hired_full',
    companyType: 'sme_eligible',
  };
  E.REAL_COMPLEX_IMJANG_CATALOG.forEach((item) => {
    const res = E.evaluateImjangProperty(item.slotPreset, prof);
    assert.ok(Number.isFinite(res.totalImjangScore), `${item.id} finite score`);
    assert.ok(Number.isFinite(res.netMonthlyHousingCost), `${item.id} finite monthly cost`);
    if (item.verdict === 'X') {
      assert.strictEqual(res.isDisqualified, true, `${item.id} must be disqualified`);
      assert.strictEqual(res.finalGrade, 'CONTRACT_FORBIDDEN', `${item.id} must be CONTRACT_FORBIDDEN`);
    } else if (item.verdict === 'S') {
      assert.strictEqual(res.isDisqualified, false, `${item.id} S-grade preset must not be disqualified`);
    }
  });
});

// 50. 21선 카탈로그 금지 패턴 0건 & 2025.7.1 청년안심 무이자 종료 정합화 검증
test('21선 카탈로그 금지 패턴 0건 · 구 무이자 2025.7.1 신규 종료 문구 정합화 검증', () => {
  const serialized = JSON.stringify(E.REAL_COMPLEX_IMJANG_CATALOG);
  ['vertexaisearch', 'grounding-api-redirect', '서울주택도시공사', 'http://'].forEach((bad) => {
    assert.ok(!serialized.includes(bad), `Banned substring in REAL_COMPLEX_IMJANG_CATALOG: ${bad}`);
  });
  const prof = {
    baseYear: 2026,
    age: 29,
    annualSalary: 45000000,
    mealNonTaxMonthly: 200000,
    seedMoney: 50000000,
    emergencyReserve: 2000000,
    joinTiming: '2026_hired_full',
    companyType: 'sme_eligible',
  };
  const pr = E.calculatePayrollAndTax(prof);
  const el = E.evaluateEligibility(prof, pr);
  const cmp = E.compareHousingTracks(prof, pr, el);
  const tY = cmp.tracks.find((t) => t.id === 'youth_safe');
  assert.ok(tY.note.includes('2025.7.1'), 'youth_safe track must reflect 2025.7.1 zero-interest termination');
  assert.ok(el.items.find((x) => x.id === 'public_100').name.includes('25.7.1'));
});

// 51. [v3 P0-1 회귀] SH/LH 공공임대(public_rental) CX-04·07·19 보증료/환급 0원 · #03/서울이자 차단 · 버팀목 HF 80% · 프롬프트 분기
test('[v3 P0-1] public_rental(CX-04/07/19): 반환보증·환급·특약 0원, #03/서울이자 차단, 버팀목 HF 80%, SH/SOCO 프롬프트', () => {
  const pubIds = ['CX-04', 'CX-07', 'CX-19'];
  const seeds = [10000000, 15000000, 20000000, 30000000, 50000000];
  pubIds.forEach((id) => {
    const item = E.REAL_COMPLEX_IMJANG_CATALOG.find((x) => x.id === id);
    assert.strictEqual(item.slotPreset.propertyType, 'public_rental', `${id} must be public_rental`);
    const prompt = E.buildBrowserImjangPrompt(item.slotPreset);
    assert.ok(prompt.includes('https://www.i-sh.co.kr'), `${id} prompt must reference i-sh.co.kr`);
    assert.ok(prompt.includes('https://soco.seoul.go.kr/youth/main/main.do'), `${id} prompt must reference SOCO`);
    assert.ok(!prompt.includes('KB시세 90%'), `${id} prompt must not check KB시세 90%`);

    seeds.forEach((seedMoney) => {
      const res = E.evaluateImjangProperty(item.slotPreset, {
        baseYear: 2026,
        age: 29,
        annualSalary: 45000000,
        mealNonTaxMonthly: 200000,
        seedMoney,
        emergencyReserve: 2000000,
        joinTiming: '2026_hired_full',
        companyType: 'sme_eligible',
      });
      assert.strictEqual(res.safety.isPublicRental, true);
      assert.strictEqual(res.safety.verdict, 'SAFE_PASS');
      assert.strictEqual(res.safety.rawFee, 0);
      assert.strictEqual(res.safety.seoulSupportRefund, 0);
      assert.strictEqual(res.safety.loanSpecialFee, 0);
      assert.strictEqual(res.safety.totalOutOfPocketFee, 0);
      assert.strictEqual(res.loanTrackType, 'beotimmok', `${id}@${seedMoney} must use beotimmok`);
      assert.strictEqual(res.isHugCombinedLoan, false);
      assert.strictEqual(res.estimatedLoan, Math.floor(item.slotPreset.deposit * 0.8));
      assert.strictEqual(res.hfGuaranteeFeeRef, Math.floor((res.estimatedLoan * 0.8 * 0.0004 * 2) / 10) * 10);
    });
  });
});

// 52. [v3 P0-2 & IEEE-754 회귀] 법인 민간 청년안심(CX-16/17/18) #03 보증부월세 원천 차단 & 4725만×7/10 정확 정수
test('[v3 P0-2] 법인 민간 청년안심(CX-16/17/18) #03 보증부월세 배제 & IEEE-754 Math.floor((deposit*7)/10) 정밀도', () => {
  const profs = [10000000, 30000000, 50000000].map((seedMoney) => ({
    baseYear: 2026,
    age: 29,
    annualSalary: 45000000,
    mealNonTaxMonthly: 200000,
    seedMoney,
    emergencyReserve: 2000000,
    joinTiming: '2026_hired_full',
    companyType: 'sme_eligible',
  }));
  ['CX-16', 'CX-17', 'CX-18'].forEach((id) => {
    const item = E.REAL_COMPLEX_IMJANG_CATALOG.find((x) => x.id === id);
    profs.forEach((p) => {
      const res = E.evaluateImjangProperty(item.slotPreset, p);
      assert.notStrictEqual(res.loanTrackType, 'bosung_wolse', `${id} (법인 임대인) must never get #03 bosung_wolse`);
    });
  });

  // 개인 임대인 일반 빌라 보증금 4,725만 원 → #03 LTV 70% 정확히 33,075,000원 (-1원 오차 제거)
  const privRes = E.evaluateImjangProperty(
    {
      slotId: 'P',
      neighborhoodId: 'sillim',
      propertyType: 'villa',
      officialPrice: 120000000,
      deposit: 47250000,
      monthlyRent: 208000,
      maintenanceFee: 80000,
      isRegisteredLandlord: false,
      isCorpLandlord: false,
    },
    profs[1]
  );
  assert.strictEqual(privRes.loanTrackType, 'bosung_wolse');
  assert.strictEqual(privRes.estimatedLoan, 33075000, '47,250,000 * 7 / 10 must be exact 33,075,000 (no IEEE-754 -1원)');
});

// 53. [v3 P1-3 회귀] HF 대출보증료 수도권 80% 반영 & CX-01/03/10/12 P11 1원 단위 일치 검증
test('[v3 P1-3] hfGuaranteeFeeRef 수도권 80% 보증비율 반영 및 CX-01/03/10/12 P11 1원 일치 검증', () => {
  const prof30 = {
    baseYear: 2026,
    age: 29,
    annualSalary: 45000000,
    mealNonTaxMonthly: 200000,
    seedMoney: 30000000,
    emergencyReserve: 2000000,
    joinTiming: '2026_hired_full',
    companyType: 'sme_eligible',
  };
  const cx01 = E.evaluateImjangProperty(E.REAL_COMPLEX_IMJANG_CATALOG[0].slotPreset, prof30);
  assert.strictEqual(cx01.loanTrackType, 'seoul_interest');
  assert.strictEqual(cx01.hfGuaranteeFeeRef, 109440, '1.71억 × 80% × 0.04% × 2년 = 109,440원');
  assert.strictEqual(cx01.netMonthlyHousingCost, 471535, 'CX-01 서울이자 월 실질비 P11 1원 일치');

  const cx03 = E.evaluateImjangProperty(E.REAL_COMPLEX_IMJANG_CATALOG[2].slotPreset, prof30);
  assert.strictEqual(cx03.hfGuaranteeFeeRef, 128000);
  assert.strictEqual(cx03.netMonthlyHousingCost, 527000, 'CX-03 월 실질비 P11 1원 일치');

  const cx10 = E.evaluateImjangProperty(E.REAL_COMPLEX_IMJANG_CATALOG[9].slotPreset, prof30);
  assert.strictEqual(cx10.hfGuaranteeFeeRef, 128000);
  assert.strictEqual(cx10.netMonthlyHousingCost, 527407, 'CX-10 월 실질비 P11 1원 일치');

  const cx12 = E.evaluateImjangProperty(E.REAL_COMPLEX_IMJANG_CATALOG[11].slotPreset, prof30);
  assert.strictEqual(cx12.netMonthlyHousingCost, 242488, 'CX-12 월 실질비 P11 1원 일치');
});

// 54. [v3 R2 P1-3 회귀] compareHousingTracks Track ④ 연 단위 2년 비용 정밀성 & targetDeposit > 3억 독립성
test('[v3 R2 P1-3] Track ④(youth_safe) 2년 총비용 연 단위 정밀 산식 및 targetDeposit=3.2억 시 yLoan 4천만 보존', () => {
  const base2026 = {
    baseYear: 2026,
    age: 29,
    annualSalary: 45000000,
    mealNonTaxMonthly: 200000,
    subscriptionAnnual: 3000000,
    joinTiming: '2026_hired_full',
    companyType: 'sme_eligible',
    seedMoney: 50000000,
    emergencyReserve: 2000000,
    netAsset: 50000000,
    targetDeposit: 180000000,
    targetRent: 0,
  };
  const pr26 = E.calculatePayrollAndTax(base2026);
  const el26 = E.evaluateEligibility(base2026, pr26);
  const cmp26 = E.compareHousingTracks(base2026, pr26, el26);
  const tY26 = cmp26.tracks.find((t) => t.id === 'youth_safe');
  assert.strictEqual(tY26.twoYearCost, 15093780, '2026 Track ④ 정밀 2년 총비용 15,093,780원 (월 반올림 오차 0원)');

  const base2027 = { ...base2026, baseYear: 2027 };
  const pr27 = E.calculatePayrollAndTax(base2027);
  const el27 = E.evaluateEligibility(base2027, pr27);
  const cmp27 = E.compareHousingTracks(base2027, pr27, el27);
  const tY27 = cmp27.tracks.find((t) => t.id === 'youth_safe');
  assert.strictEqual(tY27.twoYearCost, 15123398, '2027 Track ④ 정밀 2년 총비용 15,123,398원');

  // targetDeposit = 3.2억 입력 시 Track ①은 FAIL이지만 Track ④(자체 8,000만)는 yLoan 4,000만 정상 유지
  const over300 = { ...base2026, targetDeposit: 320000000 };
  const prOver = E.calculatePayrollAndTax(over300);
  const elOver = E.evaluateEligibility(over300, prOver);
  const cmpOver = E.compareHousingTracks(over300, prOver, elOver);
  assert.strictEqual(cmpOver.tracks.find((t) => t.id === 'beotimmok').loan, 0);
  assert.strictEqual(
    cmpOver.tracks.find((t) => t.id === 'youth_safe').loan,
    40000000,
    'targetDeposit>3억 입력 시에도 Track ④ yLoan 4천만 오염 금지'
  );
});

// 55. [v3 R1/R5 회귀] 권역 메타 중복제외·서울대입구·왕십리 30~35분·선정릉 188→156% · #26 15% · #37 관보 확인
test('[v3 R1/R5] 자치구 중복제외 단서·왕십리 30~35분·#26 15%·#37 관보 확인·안전 infoNotes 검증', () => {
  const m = E.IMJANG_NEIGHBORHOOD_META;
  assert.ok(m.sillim.exits.includes('서울대입구역 1·2번'));
  assert.ok(m.noryangjin.bonus.includes('중복 제외'));
  assert.ok(m.wangsimni.bonus.includes('재산 1.3억↓'));
  assert.ok(m.sillim.bonus.includes('60점'));
  assert.ok(m.seonjeongneung.bonus.includes('공공임대'));

  const comm = E.recommendNeighborhoodsAndPersonas({ ybdWeightPct: 50, commutePriority: 'balanced' });
  const wang = comm.neighborhoods.find((n) => n.id === 'wangsimni');
  assert.ok(wang.transfers.includes('30~35분') && wang.transfers.includes('20~25분'));
  const seon = comm.neighborhoods.find((n) => n.id === 'seonjeongneung');
  assert.ok(seon.caution.includes('188%→156%'));

  const p26 = E.POLICY_UNIVERSE_LEDGER.find((x) => x.id === '#26');
  assert.ok(p26.name.includes('15%') && p26.detail.includes('15%'));
  const p37 = E.POLICY_UNIVERSE_LEDGER.find((x) => x.id === '#37');
  assert.ok(p37.detail.includes('관보 공포'));

  // analyzePropertySafety infoNotes 및 등록임대 경고 보강 검증
  const sCx01 = E.analyzePropertySafety(E.REAL_COMPLEX_IMJANG_CATALOG[0].slotPreset);
  assert.strictEqual(sCx01.verdict, 'SAFE_PASS');
  assert.ok(sCx01.infoNotes.some((n) => n.includes('주거용·전입신고 가능')));
  assert.ok(sCx01.infoNotes.some((n) => n.includes('경계 구간')));
  const sYouth = E.analyzePropertySafety({ propertyType: 'youth_private', officialPrice: 200000000, deposit: 90000000 });
  assert.ok(sYouth.warnings.some((w) => w.includes('제7항') && w.includes('2026.7.1')));
});

// 56. [v4] 서울 25개 전 자치구 전수 감사표(25구 · Tier S3/A5/B10/C7) 및 비서울 경계 함정(광명·성남) 검증
test('[v4] SEOUL_25_GU_AUDIT 25개 고유 자치구 (S3/A5/B10/C7) & NON_SEOUL_BORDER_TRAPS (광명·성남)', () => {
  assert.strictEqual(E.SEOUL_25_GU_AUDIT.length, 25);
  const names = new Set(E.SEOUL_25_GU_AUDIT.map((g) => g.name));
  assert.strictEqual(names.size, 25, '25 unique Seoul districts');
  const tiers = { 'Tier S': 0, 'Tier A': 0, 'Tier B': 0, 'Tier C': 0 };
  E.SEOUL_25_GU_AUDIT.forEach((g) => {
    tiers[g.tier] += 1;
  });
  assert.deepStrictEqual(tiers, { 'Tier S': 3, 'Tier A': 5, 'Tier B': 10, 'Tier C': 7 });
  assert.strictEqual(E.NON_SEOUL_BORDER_TRAPS.length, 2);
  assert.ok(E.NON_SEOUL_BORDER_TRAPS.some((t) => t.area.includes('광명')));
  assert.ok(E.NON_SEOUL_BORDER_TRAPS.some((t) => t.area.includes('성남')));
});

// 57. [v4] 7호선 6대 축 · 선릉확장 6대 축 · 선릉 0환승 직통버스 13개 & 미경유 오해 노선 배제 검증
test('[v4] LINE7(6) · SEOLLEUNG_EXT(6) 권역 & SEOLLEUNG_DIRECT_BUSES(13, 4312 포함, 242/3412 제외)', () => {
  assert.strictEqual(E.LINE7_CORRIDORS.length, 6);
  assert.strictEqual(E.SEOLLEUNG_EXT_CORRIDORS.length, 6);
  assert.strictEqual(E.SEOLLEUNG_DIRECT_BUSES.length, 13);
  const routes = new Set(E.SEOLLEUNG_DIRECT_BUSES.map((b) => b.route));
  ['360', '341', '146', '740', '472', '4312', '333', '6411', '3414', '3426', 'N13', 'N31', 'N61'].forEach((r) => {
    assert.ok(routes.has(r), `Direct bus ${r} must exist`);
  });
  ['242', '3411', '3412', '301', '350', '401', '420', '143', '3422', '4319'].forEach((bad) => {
    assert.ok(!routes.has(bad), `Non-stopping bus ${bad} must NOT be in SEOLLEUNG_DIRECT_BUSES`);
    assert.ok(E.SEOLLEUNG_NON_STOPPING_BUSES.includes(bad), `Non-stopping bus ${bad} must be documented`);
  });
});

// 58. [v4] P14 3대 공공·정책주택 5트랙 비교 데이터 (차량 4,542만↓ 완화 · 2025.7.1 무이자 종료 · SOCO 공식번호)
test('[v4] PUBLIC_HOUSING_BIG3_COMPARISON 5트랙 정합성 (4,542만 차량 허용 · 2025.7.1 무이자 종료)', () => {
  assert.strictEqual(E.PUBLIC_HOUSING_BIG3_COMPARISON.length, 5);
  const socoPriv = E.PUBLIC_HOUSING_BIG3_COMPARISON.find((x) => x.id === 'soco_private');
  const socoPub = E.PUBLIC_HOUSING_BIG3_COMPARISON.find((x) => x.id === 'soco_public');
  assert.ok(socoPriv.rentLevel.includes('2025.7.1'));
  assert.ok(socoPriv.carRule.includes('4,542만') && socoPub.carRule.includes('4,542만'));
  assert.ok(socoPriv.agency.includes('1600-3456') && socoPriv.agency.includes('02-793-0765'));
});

// 59. [v4] 통합 57개 실제 단지 카탈로그 (CX 21 + L7 18 + SL 18 = 57, S15/A25/B14/X3, 중복 0건)
test('[v4] ALL_COMPLEX_IMJANG_CATALOG 57선 (S15/A25/B14/X3) ID·단지명 중복 0건', () => {
  assert.strictEqual(E.LINE7_COMPLEX_IMJANG_CATALOG.length, 18);
  assert.strictEqual(E.SEOLLEUNG_COMPLEX_IMJANG_CATALOG.length, 18);
  assert.strictEqual(E.ALL_COMPLEX_IMJANG_CATALOG.length, 57);
  const all = E.filterRealComplexCatalog({ catalogScope: 'ALL' });
  assert.deepStrictEqual(all.counts, { total: 57, S: 15, A: 25, B: 14, X: 3 });

  const idSet = new Set(E.ALL_COMPLEX_IMJANG_CATALOG.map((x) => x.id));
  const nameSet = new Set(E.ALL_COMPLEX_IMJANG_CATALOG.map((x) => x.name));
  assert.strictEqual(idSet.size, 57, '57 unique complex IDs');
  assert.strictEqual(nameSet.size, 57, '57 unique complex names');
  E.ALL_COMPLEX_IMJANG_CATALOG.forEach((item) => {
    assert.ok(E.IMJANG_NEIGHBORHOOD_META[item.neighborhoodId], `${item.id} valid neighborhoodId`);
  });
});

// 60. [v4] P12 디스크 제3-1장 마스터 표 L7-01~18 ID·등급 1:1 동기화 검증
test('[v4] P12 디스크 제3-1장 L7-01~18 ID 및 등급(S4/A9/B5/X0) 1:1 일치 검증', () => {
  const fs = require('fs');
  const path = require('path');
  const p12Path = path.resolve(__dirname, E.PERSONA_FILES.P12);
  assert.ok(fs.existsSync(p12Path), 'P12 file must exist');
  const md = fs.readFileSync(p12Path, 'utf8');
  const sec3 = md.split('### 3-1.')[1].split('### 3-2.')[0];
  const parsed = [];
  sec3.split('\n').forEach((line) => {
    if (line.startsWith('| `L7-')) {
      const parts = line.trim().replace(/^\||\|$/g, '').split('|').map((s) => s.trim());
      const id = parts[0].replace(/`/g, '');
      const m = parts[9].match(/\*\*([SABX])\*\*/);
      assert.ok(m, `Verdict missing on ${id}`);
      parsed.push({ id, verdict: m[1] });
    }
  });
  assert.strictEqual(parsed.length, 18);
  parsed.forEach((row, idx) => {
    assert.strictEqual(E.LINE7_COMPLEX_IMJANG_CATALOG[idx].id, row.id);
    assert.strictEqual(E.LINE7_COMPLEX_IMJANG_CATALOG[idx].verdict, row.verdict);
  });
});

// 61. [v4] P13 디스크 제3-1장 마스터 표 SL-01~18 ID·등급 1:1 동기화 검증
test('[v4] P13 디스크 제3-1장 SL-01~18 ID 및 등급(S5/A8/B4/X1) 1:1 일치 검증', () => {
  const fs = require('fs');
  const path = require('path');
  const p13Path = path.resolve(__dirname, E.PERSONA_FILES.P13);
  assert.ok(fs.existsSync(p13Path), 'P13 file must exist');
  const md = fs.readFileSync(p13Path, 'utf8');
  const sec3 = md.split('### 3-1.')[1].split('### 3-2.')[0];
  const parsed = [];
  sec3.split('\n').forEach((line) => {
    if (line.startsWith('| `SL-')) {
      const parts = line.trim().replace(/^\||\|$/g, '').split('|').map((s) => s.trim());
      const id = parts[0].replace(/`/g, '');
      const m = parts[9].match(/\*\*([SABX])\*\*/);
      assert.ok(m, `Verdict missing on ${id}`);
      parsed.push({ id, verdict: m[1] });
    }
  });
  assert.strictEqual(parsed.length, 18);
  parsed.forEach((row, idx) => {
    assert.strictEqual(E.SEOLLEUNG_COMPLEX_IMJANG_CATALOG[idx].id, row.id);
    assert.strictEqual(E.SEOLLEUNG_COMPLEX_IMJANG_CATALOG[idx].verdict, row.verdict);
  });
});

// 62. [v4] filterRealComplexCatalog catalogScope & leaseFilter 조합 검증
test('[v4] filterRealComplexCatalog catalogScope(ALL/CORE21/LINE7/SEOLLEUNG) & leaseFilter(JEONSE/WOLSE/PUBLIC)', () => {
  assert.strictEqual(E.filterRealComplexCatalog({}).items.length, 21, 'Default scope remains CORE21');
  assert.strictEqual(E.filterRealComplexCatalog({ catalogScope: 'ALL' }).items.length, 57);
  assert.strictEqual(E.filterRealComplexCatalog({ catalogScope: 'LINE7' }).items.length, 18);
  assert.strictEqual(E.filterRealComplexCatalog({ catalogScope: 'SEOLLEUNG' }).items.length, 18);
  assert.strictEqual(E.filterRealComplexCatalog({ catalogScope: 'ALL', verdict: 'X' }).items.length, 3);
  assert.ok(E.filterRealComplexCatalog({ catalogScope: 'ALL', leaseFilter: 'JEONSE' }).items.length >= 15);
  assert.ok(E.filterRealComplexCatalog({ catalogScope: 'ALL', leaseFilter: 'WOLSE' }).items.length >= 40);
  assert.ok(E.filterRealComplexCatalog({ catalogScope: 'ALL', leaseFilter: 'PUBLIC' }).items.length >= 15);
});

// 63. [v4] 신규 36선 slotPreset + altSlotPreset 전수 평가 · L7-18 노원 통근점수 열위 · SL-03 CONTRACT_FORBIDDEN
test('[v4] 신규 36선(L7+SL) slotPreset & altSlotPreset 전수 평가 · L7-18<L7-04 통근 · SL-03 CONTRACT_FORBIDDEN', () => {
  const prof = {
    baseYear: 2026,
    age: 29,
    annualSalary: 45000000,
    mealNonTaxMonthly: 200000,
    seedMoney: 45000000,
    emergencyReserve: 2000000,
    joinTiming: '2026_hired_full',
    companyType: 'sme_eligible',
    ybdWeightPct: 50,
    commutePriority: 'balanced',
  };
  const new36 = E.LINE7_COMPLEX_IMJANG_CATALOG.concat(E.SEOLLEUNG_COMPLEX_IMJANG_CATALOG);
  new36.forEach((item) => {
    const rMain = E.evaluateImjangProperty(item.slotPreset, prof);
    assert.ok(Number.isFinite(rMain.totalImjangScore), `${item.id} main finite score`);
    assert.ok(Number.isFinite(rMain.netMonthlyHousingCost), `${item.id} main finite cost`);
    assert.ok(rMain.commuteWeightedMin > 0, `${item.id} real corridor commuteWeightedMin`);
    if (item.verdict === 'X') {
      assert.strictEqual(rMain.isDisqualified, true, `${item.id} X must be disqualified`);
      assert.strictEqual(rMain.finalGrade, 'CONTRACT_FORBIDDEN', `${item.id} X must be CONTRACT_FORBIDDEN`);
    } else if (item.verdict === 'S') {
      assert.strictEqual(rMain.isDisqualified, false, `${item.id} S must not be disqualified`);
    }
    if (item.altSlotPreset) {
      const rAlt = E.evaluateImjangProperty(item.altSlotPreset, prof);
      assert.ok(Number.isFinite(rAlt.totalImjangScore), `${item.id} alt finite score`);
    }
  });

  const rL704 = E.evaluateImjangProperty(E.LINE7_COMPLEX_IMJANG_CATALOG[3].slotPreset, prof);
  const rL718 = E.evaluateImjangProperty(E.LINE7_COMPLEX_IMJANG_CATALOG[17].slotPreset, prof);
  assert.ok(
    rL718.scores.commuteScore < rL704.scores.commuteScore,
    `L7-18 Nowon commuteScore(${rL718.scores.commuteScore}) must be < L7-04 Sinpung(${rL704.scores.commuteScore})`
  );
});

// 64. [v4] L7/SL 공공임대(public_rental) 0원 가드 & 일반 오피스텔 #03 반전세(5,000만→3,500만·1.3%) 검증
test('[v4] L7-01/02·SL-02/04/08 public_rental 0원 보증료 & L7-03/SL-01/06/14 #03 반전세 정밀도', () => {
  const prof = {
    baseYear: 2026,
    age: 29,
    annualSalary: 45000000,
    mealNonTaxMonthly: 200000,
    seedMoney: 30000000,
    emergencyReserve: 2000000,
    joinTiming: '2026_hired_full',
    companyType: 'sme_eligible',
  };
  ['L7-01', 'L7-02', 'SL-02', 'SL-04', 'SL-08'].forEach((id) => {
    const item = E.ALL_COMPLEX_IMJANG_CATALOG.find((x) => x.id === id);
    const r = E.evaluateImjangProperty(item.slotPreset, prof);
    assert.strictEqual(r.safety.isPublicRental, true, `${id} public_rental`);
    assert.strictEqual(r.safety.totalOutOfPocketFee, 0, `${id} 0 private HUG fee`);
    assert.strictEqual(r.safety.seoulSupportRefund, 0, `${id} 0 refund`);
  });

  ['L7-03', 'SL-01', 'SL-06', 'SL-14'].forEach((id) => {
    const item = E.ALL_COMPLEX_IMJANG_CATALOG.find((x) => x.id === id);
    const rAlt = E.evaluateImjangProperty(item.altSlotPreset, prof);
    assert.strictEqual(rAlt.loanTrackType, 'bosung_wolse', `${id} alt must use #03 bosung_wolse`);
    assert.strictEqual(rAlt.estimatedLoan, 35000000, `${id} alt 5,000만×70%=3,500만`);
    assert.strictEqual(rAlt.loanRatePct, 1.3, `${id} alt rate 1.3%`);
  });
});

// 65. [v4] web/ 코드 전반 금지 문자열(vertexaisearch·서울주택도시공사·http://·iamywl.github.io·GitHub Pages) 0건 검증
test('[v4] web/engine.js · web/app.js · web/index.html 금지 패턴 및 GitHub Pages 잔존 0건 검증', () => {
  const fs = require('fs');
  const path = require('path');
  const targets = ['engine.js', 'app.js', 'index.html'];
  const banned = ['vertexaisearch', 'grounding-api-redirect', '서울주택도시공사', 'http://', 'iamywl.github.io', 'GitHub Pages'];
  targets.forEach((fname) => {
    const src = fs.readFileSync(path.resolve(__dirname, fname), 'utf8');
    banned.forEach((bad) => {
      assert.ok(!src.includes(bad), `Banned substring "${bad}" found in web/${fname}`);
    });
  });
});

// 66. [v4] P1~P14 전수 페르소나 문서 및 APPLICATION_GUIDE.md 디스크 실존 검증
test('[v4] PERSONA_FILES 14종(P1~P14) 및 APPLICATION_GUIDE.md 디스크 실존 검증', () => {
  const fs = require('fs');
  const path = require('path');
  assert.strictEqual(Object.keys(E.PERSONA_FILES).length, 14);
  Object.entries(E.PERSONA_FILES).forEach(([k, rel]) => {
    const abs = path.resolve(__dirname, rel);
    assert.ok(fs.existsSync(abs), `${k} missing on disk: ${abs}`);
  });
  assert.ok(fs.existsSync(path.resolve(__dirname, '../APPLICATION_GUIDE.md')), 'APPLICATION_GUIDE.md must exist');
});

// 67. [v4] web/index.html 필수 DOM ID(57선 필터·25구·버스·3대 공공주택) 존재 검증
test('[v4] web/index.html 필수 DOM ID 정합성 검증', () => {
  const fs = require('fs');
  const path = require('path');
  const html = fs.readFileSync(path.resolve(__dirname, 'index.html'), 'utf8');
  [
    'cxCatalogScope',
    'cxLeaseFilter',
    'cxNeighborhood',
    'cxVerdict',
    'cxSearch',
    'big3PublicHousingTableBody',
    'seoul25GuTableBody',
    'seolleungBusTableBody',
    'borderTrapsBox',
    'nonStoppingBusNotice',
  ].forEach((id) => {
    assert.ok(html.includes(`id="${id}"`), `Missing DOM id="${id}" in web/index.html`);
  });
});

// 68. [v4] P12/P13/P14/APPLICATION_GUIDE.md 차량 4,542만↓ 완화 · #03 4,500만 · SOCO 공식번호 교차 정합성 검증
test('[v4] P12/P13/P14/APPLICATION_GUIDE.md 핵심 2026 정책 팩트 교차 정합성 검증', () => {
  const fs = require('fs');
  const path = require('path');
  const guide = fs.readFileSync(path.resolve(__dirname, '../APPLICATION_GUIDE.md'), 'utf8');
  const p14 = fs.readFileSync(path.resolve(__dirname, E.PERSONA_FILES.P14), 'utf8');
  const p12 = fs.readFileSync(path.resolve(__dirname, E.PERSONA_FILES.P12), 'utf8');
  const p13 = fs.readFileSync(path.resolve(__dirname, E.PERSONA_FILES.P13), 'utf8');
  [guide, p14, p12, p13].forEach((doc, idx) => {
    assert.ok(doc.includes('4,542만'), `Doc ${idx} must include 4,542만 car standard`);
    assert.ok(!doc.includes('www.nhis.go.kr'), `Doc ${idx} must not use NXDOMAIN nhis.go.kr`);
    assert.ok(!doc.includes('02-2133-6283'), `Doc ${idx} must not use wrong 모아주택과 phone`);
  });
  assert.ok(guide.includes('4,500만') && guide.includes('1600-3456') && guide.includes('02-793-0765'));
});

// 69. [v4.1] 개별 역 단위 commuteOverride 정밀도 & 서울시 이자지원 HF-HUG 미스매치 방어 경고 검증
test('[v4.1] 개별 단지 commuteOverride(L7-17>L7-18, SL-12/16/18) 정밀도 및 seoul_interest HF-HUG 미스매치 경고', () => {
  const prof = {
    baseYear: 2026,
    age: 29,
    annualSalary: 45000000,
    mealNonTaxMonthly: 200000,
    seedMoney: 45000000,
    emergencyReserve: 2000000,
    joinTiming: '2026_hired_full',
    companyType: 'sme_eligible',
    ybdWeightPct: 50,
    commutePriority: 'balanced',
  };
  const byId = (id) => E.ALL_COMPLEX_IMJANG_CATALOG.find((x) => x.id === id);
  const rL717 = E.evaluateImjangProperty(byId('L7-17').slotPreset, prof);
  const rL718 = E.evaluateImjangProperty(byId('L7-18').slotPreset, prof);
  const rSL12 = E.evaluateImjangProperty(byId('SL-12').slotPreset, prof);
  const rSL16 = E.evaluateImjangProperty(byId('SL-16').slotPreset, prof);
  const rSL18 = E.evaluateImjangProperty(byId('SL-18').slotPreset, prof);

  assert.strictEqual(rL717.commuteYbdMin, 46);
  assert.strictEqual(rL717.commuteGbdMin, 30);
  assert.strictEqual(rL718.commuteYbdMin, 60);
  assert.strictEqual(rL718.commuteGbdMin, 43);
  assert.ok(
    rL717.scores.commuteScore > rL718.scores.commuteScore,
    `L7-17 Sangbong (${rL717.scores.commuteScore}) must outscore L7-18 Nowon (${rL718.scores.commuteScore})`
  );
  assert.strictEqual(rSL12.commuteYbdMin, 37);
  assert.strictEqual(rSL12.commuteGbdMin, 45);
  assert.strictEqual(rSL16.commuteYbdMin, 11);
  assert.strictEqual(rSL16.commuteGbdMin, 42);
  assert.strictEqual(rSL18.commuteYbdMin, 30);
  assert.strictEqual(rSL18.commuteGbdMin, 8);

  // seoul_interest HF-HUG mismatch warning check
  const seoulProp = E.evaluateImjangProperty(byId('SL-18').slotPreset, { ...prof, seedMoney: 10000000 });
  assert.strictEqual(seoulProp.loanTrackType, 'seoul_interest');
  const joinedWarn = seoulProp.loanWarnings.join(' ');
  assert.ok(joinedWarn.includes('HF-HUG 미스매치'), 'seoul_interest must include HF-HUG mismatch warning');
  assert.ok(joinedWarn.includes('14일 전'), 'seoul_interest must require 14-day pre-check');
});

// 70. [v4.1] PUBLIC 필터 공공혼합 단지 완결성(CX-13/14, L7-04/08/10/18, SL-11) & R1 2026 정책 문구 정합 검증
test('[v4.1] PUBLIC 필터 공공혼합 단지 완결성(≥25건) 및 R1 2026 정책 문구(소득금액증명원·4구간·드림 2.2~3.5%/3,600만) 검증', () => {
  const pubItems = E.filterRealComplexCatalog({ catalogScope: 'ALL', leaseFilter: 'PUBLIC' }).items;
  const pubIds = new Set(pubItems.map((x) => x.id));
  assert.ok(pubItems.length >= 25, `Expected ≥25 PUBLIC complexes, got ${pubItems.length}`);
  ['CX-13', 'CX-14', 'L7-04', 'L7-08', 'L7-10', 'L7-18', 'SL-11'].forEach((id) => {
    assert.ok(pubIds.has(id), `PUBLIC filter must include ${id}`);
  });

  const prof = {
    baseYear: 2026,
    age: 29,
    annualSalary: 45000000,
    mealNonTaxMonthly: 200000,
    joinTiming: '2026_hired_full',
    companyType: 'sme_eligible',
    targetDeposit: 10000000,
    targetRent: 550000,
  };
  const pay = E.calculatePayrollAndTax(prof);
  const el = E.evaluateEligibility(prof, pay);
  const seoulRent = el.items.find((x) => x.id === 'seoul_rent');
  const dream = el.items.find((x) => x.id === 'dream_housing');
  const rec = E.recommendNeighborhoodsAndPersonas(prof, el);
  const sillim = rec.neighborhoods.find((n) => n.id === 'sillim');
  const ledger12 = E.POLICY_UNIVERSE_LEDGER.find((x) => x.id === '#12');

  assert.ok(seoulRent.cutoffText.includes('소득금액증명원'), 'seoul_rent cutoffText must cite 소득금액증명원');
  assert.ok(sillim.caution.includes('4구간'), 'sillim caution must cite 4구간');
  assert.ok(dream.cutoffText.includes('3,600만') && dream.cutoffText.includes('2.2~3.5%'));
  assert.ok(dream.detail.includes('3,600만') && dream.detail.includes('2.2~3.5%'));
  assert.ok(ledger12.detail.includes('2.2~3.5%') && ledger12.detail.includes('2026.10'));
});

console.log(`\nALL ${passed} TESTS PASSED!`);
