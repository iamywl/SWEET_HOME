/**
 * SWEET_HOME 청년 주거 자격 · 권리분석 · 세후 실부담 보정 정밀 연산 엔진
 * 기준일: 2026-12-20 (2026년 확정 기준 및 2027년 적용 기준 동시 지원)
 * 브라우저(window.SweetHomeEngine) 및 Node.js(module.exports) 겸용
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.SweetHomeEngine = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const CONSTANTS = {
    2026: {
      year: 2026,
      pensionRate: 0.0475, // 국민연금 근로자 4.75% (전체 9.5%)
      pensionMaxBase: 6370000,
      pensionMinBase: 400000,
      healthRate: 0.03595, // 건강보험 근로자 3.595% (전체 7.19%)
      careRateOfHealth: 0.1314, // 장기요양보험 = 건보료 × 13.14%
      empRate: 0.009, // 고용보험 근로자 0.9%
      median100: 2564238, // 2026 1인가구 기준 중위소득 100%
      median150: 3846357, // 2026 1인가구 기준 중위소득 150%
      median60: 1538543, // 2026 1인가구 기준 중위소득 60%
      seoulMonthlyHealthCap: 138780, // 2026 서울시 청년월세지원 직장가입자 건보료 상한 (단순계산 보수 기준선 138,277원)
      urban100: 3813363, // 2026 적용 전년도 도시근로자 1인가구 월평균소득 100%
      urban120: 4576036, // 1인가구 +20%p 가산 120%
      assetYouthPublic: 251000000, // 청년 매입3순위·행복주택 청년·안심 민간특공 총자산
      assetGeneral: 345000000, // 기금 버팀목·일자리연계형·일반 공공임대 순자산
      assetCar: 45420000, // 2026 공공임대 자동차 가액 상한
      rentTaxCreditCap: 10000000, // 2026 귀속 월세 세액공제 한도
      hugConversionRate: 0.065, // 2026.7.1~ HUG 전월세전환율 6.5%
      legalConversionRate: 0.0525, // 2026.11 기준금리 3.25% + 2.0%p
      defaultCofix: 3.02, // 2026.12.15 공시 11월 신잔액 COFIX
      seoulPriorityDepositMax: 165000000,
      seoulPriorityAmount: 55000000,
    },
    2027: {
      year: 2027,
      pensionRate: 0.05, // 국민연금 근로자 5.0% (전체 10.0%)
      pensionMaxBase: 6370000,
      pensionMinBase: 400000,
      healthRate: 0.03595, // 2027 동결(전체 7.19%)
      careRateOfHealth: 0.139, // 2027 장기요양 13.90%
      empRate: 0.009,
      median100: 2736042, // 2027 1인가구 기준 중위소득 100%
      median150: 4104063, // 2027 1인가구 기준 중위소득 150%
      median60: 1641625, // 2027 1인가구 기준 중위소득 60%
      seoulMonthlyHealthCap: 147540, // 2027 중위 150% 추정 직장 건보료 상한(공고 확인 필요)
      urban100: 3813363, // 2027.3월 통계청 발표 전까지 2026 기준 보수적 적용
      urban120: 4576036,
      assetYouthPublic: 251000000,
      assetGeneral: 345000000,
      assetCar: 45420000,
      rentTaxCreditCap: 14000000, // 2027.1.1 시행 월세 세액공제 한도 1,400만 원
      hugConversionRate: 0.067, // 2027.1.1~ HUG 전월세전환율 6.7%
      legalConversionRate: 0.0525,
      defaultCofix: 3.02,
      seoulPriorityDepositMax: 165000000,
      seoulPriorityAmount: 55000000,
    },
  };

  const PERSONA_FILES = {
    P1: '../personas/P01_최저주거비_공공임대_중기전용주택형.md',
    P2: '../personas/P02_자력전세독립_청년버팀목_중기우대형.md',
    P3: '../personas/P03_초역세권신축_청년안심주택_서울시이자지원형.md',
    P4: '../personas/P04_입사전후타이밍_전세임대_월세현금지원형.md',
    P5: '../personas/P05_중소기업풀패키지_절세_5년내집마련형.md',
    P6: '../personas/P06_여의도_선릉_양방향출퇴근_골든입지형.md',
    P7: '../personas/P07_입사초기공백기_단기브릿지_사택코리빙형.md',
    P8: '../personas/P08_전세사기방어_권리분석_보증법률실전형.md',
    P9: '../personas/P09_연봉인상_이직퇴사_결혼미리내집_생애변수형.md',
    P10: '../personas/P10_여의도선릉_온라인사전임장_실전동선_단지검증형.md',
    P11: '../personas/P11_여의도선릉_7대권역_실제단지21선_온라인임장_실사판독리포트.md',
    P12: '../personas/P12_서울25개자치구_7호선전구간_실제단지18선_종단임장리포트.md',
    P13: '../personas/P13_선릉0환승1환승_지하철버스전수망_전세월세_실제단지18선_확장임장리포트.md',
    P14: '../personas/P14_청년매입임대_행복주택_청년안심주택_3대공공정책주택_완전해부리포트.md',
  };

  function safeNum(v, fallback) {
    if (v === '' || v === null || v === undefined) return fallback;
    const n = Number(v);
    return Number.isFinite(n) ? n : fallback;
  }

  function floor10(val) {
    // IEEE-754 부동소수점 오차(예: 3550000 * 0.009 = 31949.999999999996) 방지 후 10원 미만 절사
    return Math.floor(Math.round(val * 10000) / 10000 / 10) * 10;
  }

  function getConst(year) {
    return CONSTANTS[safeNum(year, 2026) === 2027 ? 2027 : 2026];
  }

  function formatIncomeMarginMan(limit, actual) {
    const diff = limit - actual;
    if (diff >= 0) {
      return `소득 여유 +${(diff / 10000).toLocaleString()}만 원`;
    }
    return `소득 ${(Math.abs(diff) / 10000).toLocaleString()}만 원 초과`;
  }

  /**
   * 1. 소득 · 4대보험 · 근로소득세 · 중기 90% 감면 · 월세 세액공제 실환급 정밀 계산
   * - 소득세법 제59조: 총급여 3,300만 / 7,000만 / 1.2억 초과 근로소득세액공제 한도
   * - 소득세법 제59조의4 제9항: 4대보험 특별소득공제 적용 시 표준세액공제(13만) 중복 불가(0원)
   * - 조특법 제30조 & 시행령 제27조 제9항: 중기 90%(연 200만 한도) 감면 시 근로소득세액공제 안분 축소
   */
  function calculatePayrollAndTax(input) {
    input = input || {};
    const c = getConst(safeNum(input.baseYear, 2026));
    const annualSalary = Math.max(0, safeNum(input.annualSalary, 0));
    const annualBonus = Math.max(0, safeNum(input.annualBonus, 0));
    const mealNonTaxMonthly = Math.max(0, Math.min(200000, safeNum(input.mealNonTaxMonthly, 200000)));
    const grossAnnual = annualSalary + annualBonus;
    const grossMonthly = Math.round(grossAnnual / 12);
    const taxableAnnual = Math.max(0, grossAnnual - mealNonTaxMonthly * 12);
    const taxableMonthly = Math.round(taxableAnnual / 12);

    // 4대보험 (근로자 부담, 항목별 10원 미만 절사)
    const pensionBase =
      taxableMonthly <= 0
        ? 0
        : Math.min(c.pensionMaxBase, Math.max(c.pensionMinBase, taxableMonthly));
    const pensionMonthly = floor10(pensionBase * c.pensionRate);
    const healthMonthly = floor10(taxableMonthly * c.healthRate);
    const careMonthly = floor10(healthMonthly * c.careRateOfHealth);
    const empMonthly = floor10(taxableMonthly * c.empRate);
    const insuranceMonthly = pensionMonthly + healthMonthly + careMonthly + empMonthly;
    const insuranceAnnual = insuranceMonthly * 12;

    // 근로소득공제
    let earnedDeduction = 0;
    if (taxableAnnual <= 5000000) {
      earnedDeduction = taxableAnnual * 0.7;
    } else if (taxableAnnual <= 15000000) {
      earnedDeduction = 3500000 + (taxableAnnual - 5000000) * 0.4;
    } else if (taxableAnnual <= 45000000) {
      earnedDeduction = 7500000 + (taxableAnnual - 15000000) * 0.15;
    } else if (taxableAnnual <= 100000000) {
      earnedDeduction = 12000000 + (taxableAnnual - 45000000) * 0.05;
    } else {
      earnedDeduction = Math.min(20000000, 14750000 + (taxableAnnual - 100000000) * 0.02);
    }
    earnedDeduction = Math.floor(earnedDeduction);
    const earnedIncome = Math.max(0, taxableAnnual - earnedDeduction);

    // 소득공제: 인적공제(본인 150만) + 국민연금 + 특별소득공제(건보·장기요양·고용) + 청약소득공제
    const personalDeduction = 1500000;
    const pensionAnnual = pensionMonthly * 12;
    const specialInsuranceAnnual = (healthMonthly + careMonthly + empMonthly) * 12;
    const isHouseholder = input.isHouseholder !== false;
    const subscriptionAnnual = Math.max(0, safeNum(input.subscriptionAnnual, 0));
    const subscriptionDeduction =
      isHouseholder && taxableAnnual <= 70000000
        ? Math.floor(Math.min(subscriptionAnnual, 3000000) * 0.4)
        : 0;

    const totalIncomeDeduction =
      personalDeduction + pensionAnnual + specialInsuranceAnnual + subscriptionDeduction;
    const taxBase = Math.max(0, earnedIncome - totalIncomeDeduction);

    // 종합소득세 기본세율 산출세액
    let calculatedTax = 0;
    if (taxBase <= 14000000) {
      calculatedTax = taxBase * 0.06;
    } else if (taxBase <= 50000000) {
      calculatedTax = taxBase * 0.15 - 1260000;
    } else if (taxBase <= 88000000) {
      calculatedTax = taxBase * 0.24 - 5760000;
    } else if (taxBase <= 150000000) {
      calculatedTax = taxBase * 0.35 - 15440000;
    } else if (taxBase <= 300000000) {
      calculatedTax = taxBase * 0.38 - 19940000;
    } else {
      calculatedTax = taxBase * 0.4 - 25940000;
    }
    calculatedTax = Math.max(0, Math.floor(calculatedTax));

    // 근로소득세액공제 (소득세법 제59조: 3,300만 / 7,000만 / 1.2억 초과 한도)
    const rawEarnedCredit =
      calculatedTax <= 1300000
        ? calculatedTax * 0.55
        : 715000 + (calculatedTax - 1300000) * 0.3;
    let earnedCreditCap = 740000;
    if (taxableAnnual > 120000000) {
      earnedCreditCap = Math.max(200000, 500000 - (taxableAnnual - 120000000) * 0.5);
    } else if (taxableAnnual > 70000000) {
      earnedCreditCap = Math.max(500000, 660000 - (taxableAnnual - 70000000) * 0.5);
    } else if (taxableAnnual > 33000000) {
      earnedCreditCap = Math.max(660000, 740000 - (taxableAnnual - 33000000) * 0.008);
    }
    const normalEarnedCredit = Math.floor(Math.min(rawEarnedCredit, earnedCreditCap));

    // 중소기업 취업자 소득세 감면 90% (조특법 제30조)
    // pre_hire도 계약 예정 연봉 기반 입사 후 세후 예상액을 일관 계산(중기 감면만 끄는 하이브리드 왜곡 방지)
    const age = Math.max(0, safeNum(input.age, 29));
    const companyType = input.companyType || 'sme_eligible'; // sme_eligible | sme_excluded | midsize | large
    const joinTiming = input.joinTiming || '2026_hired_full'; // pre_hire | 2026_under_1m | 2026_hired_full | 2027_hired | over_1y
    const needs2027Extension =
      joinTiming === '2027_hired' || (joinTiming === 'pre_hire' && c.year === 2027);
    const smeTaxCutActive =
      companyType === 'sme_eligible' &&
      age <= 34 &&
      (!needs2027Extension || input.assume2027Extension !== false);

    const smeTaxReduction = smeTaxCutActive
      ? Math.min(2000000, Math.floor(calculatedTax * 0.9))
      : 0;

    // 조특법 시행령 제27조 제9항: 정수 분자 선곱셈으로 IEEE-754 -1원 오차 제거
    const adjustedEarnedCredit =
      calculatedTax > 0 && smeTaxReduction > 0
        ? Math.floor((normalEarnedCredit * (calculatedTax - smeTaxReduction)) / calculatedTax)
        : normalEarnedCredit;

    // 소득세법 제59조의4 제9항: 특별소득공제(건보·장기요양·고용) 적용자는 표준세액공제 13만 원 중복 불가
    const standardCredit = specialInsuranceAnnual > 0 ? 0 : 130000;

    const nationalTaxBeforeRent = Math.max(
      0,
      calculatedTax - smeTaxReduction - adjustedEarnedCredit - standardCredit
    );
    const localTaxBeforeRent = floor10(nationalTaxBeforeRent * 0.1);
    const totalTaxBeforeRent = nationalTaxBeforeRent + localTaxBeforeRent;

    // 월세 세액공제 실환급액 vs 미환급 소멸액
    // 2027년 청년(만 15~34세, 총급여 5,500만 초과~8,000만 이하) 17% 특례 (2029년 말까지)
    const monthlyRent = Math.max(0, safeNum(input.monthlyRent, 0));
    const annualRent = monthlyRent * 12;
    const rentCreditEligible = isHouseholder && taxableAnnual <= 80000000 && annualRent > 0;
    const isYouth2027RentSpecial =
      c.year === 2027 &&
      age >= 15 &&
      age <= 34 &&
      taxableAnnual > 55000000 &&
      taxableAnnual <= 80000000;
    const rentCreditRate = taxableAnnual <= 55000000 || isYouth2027RentSpecial ? 0.17 : 0.15;
    const rentCreditCap = c.rentTaxCreditCap;
    const nominalRentNationalCredit = rentCreditEligible
      ? Math.floor(Math.min(annualRent, rentCreditCap) * rentCreditRate)
      : 0;
    const actualRentNationalRefund = Math.min(nationalTaxBeforeRent, nominalRentNationalCredit);
    const nationalTaxAfterRent = Math.max(0, nationalTaxBeforeRent - actualRentNationalRefund);
    const localTaxAfterRent = floor10(nationalTaxAfterRent * 0.1);
    const actualRentLocalRefund = Math.max(0, localTaxBeforeRent - localTaxAfterRent);
    const actualRentTotalRefund = actualRentNationalRefund + actualRentLocalRefund;
    const nominalRentTotalCredit =
      nominalRentNationalCredit + floor10(nominalRentNationalCredit * 0.1);
    const wastedRentCredit = Math.max(0, nominalRentTotalCredit - actualRentTotalRefund);

    const netAnnualIncome = grossAnnual - insuranceAnnual - totalTaxBeforeRent;
    const netMonthlyIncome = Math.round(netAnnualIncome / 12);

    // 감면 미적용 비교 (참고용)
    const normalNationalTax = Math.max(0, calculatedTax - normalEarnedCredit - standardCredit);
    const normalTotalTax = normalNationalTax + floor10(normalNationalTax * 0.1);
    const normalNetMonthly = Math.round((grossAnnual - insuranceAnnual - normalTotalTax) / 12);

    return {
      baseYear: c.year,
      grossAnnual,
      grossMonthly,
      mealNonTaxMonthly,
      taxableAnnual,
      taxableMonthly,
      pensionMonthly,
      healthMonthly,
      careMonthly,
      empMonthly,
      insuranceMonthly,
      insuranceAnnual,
      earnedDeduction,
      earnedIncome,
      subscriptionDeduction,
      taxBase,
      calculatedTax,
      smeTaxCutActive,
      smeTaxCutWarning2027:
        companyType === 'sme_eligible' &&
        (joinTiming === '2027_hired' || (joinTiming === 'pre_hire' && c.year === 2027)),
      isPreHireEstimate: joinTiming === 'pre_hire',
      smeTaxReduction,
      normalEarnedCredit,
      adjustedEarnedCredit,
      standardCredit,
      nationalTaxBeforeRent,
      localTaxBeforeRent,
      totalTaxBeforeRent,
      rentCreditEligible,
      isYouth2027RentSpecial,
      rentCreditRate,
      rentCreditCap,
      nominalRentTotalCredit,
      actualRentTotalRefund,
      wastedRentCredit,
      netAnnualIncome,
      netMonthlyIncome,
      normalTotalTax,
      normalNetMonthly,
    };
  }

  /**
   * 2. 2026·2027 주요 주거지원 10대 프로그램 자격 & 여유마진 실시간 판정
   */
  function evaluateEligibility(input, payroll) {
    input = input || {};
    const c = getConst(safeNum(input.baseYear, 2026));
    const age = Math.max(0, safeNum(input.age, 29));
    const netAsset = Math.max(0, safeNum(input.netAsset, 0));
    const carValue = Math.max(0, safeNum(input.carValue, 0));
    const companyType = input.companyType || 'sme_eligible';
    const joinTiming = input.joinTiming || '2026_hired_full';
    const targetDeposit = Math.max(0, safeNum(input.targetDeposit, 180000000));
    const targetRent = Math.max(0, safeNum(input.targetRent, 0));
    const cofix = Math.max(0, safeNum(input.cofix, c.defaultCofix));
    const isHouseholder = input.isHouseholder !== false;

    const effectiveAnnualIncome =
      joinTiming === 'pre_hire' ? 0 : payroll.taxableAnnual;
    const effectiveMonthlyIncome =
      joinTiming === 'pre_hire' ? 0 : payroll.taxableMonthly;
    const effectiveHealthFee =
      joinTiming === 'pre_hire' ? 0 : payroll.healthMonthly;

    const results = [];

    // 1. 청년전용 버팀목 (+중소·중견기업 우대, 만 25세 미만 단독세대주 우대)
    const bAgeOk = age >= 19 && age <= 34;
    const bIncomeOk = effectiveAnnualIncome <= 50000000;
    const bAssetOk = netAsset <= c.assetGeneral;
    const bDepositOk = targetDeposit <= 300000000;
    const bIsSme =
      companyType === 'sme_eligible' ||
      companyType === 'sme_excluded' ||
      companyType === 'midsize';
    let bBaseRate = 2.9;
    if (effectiveAnnualIncome <= 20000000) bBaseRate = 2.2;
    else if (effectiveAnnualIncome <= 40000000) bBaseRate = 2.5;
    else if (effectiveAnnualIncome <= 60000000) bBaseRate = 2.9;
    else bBaseRate = 3.3;

    const bUnder25Solo = age < 25 && isHouseholder;
    const bUnder25Discount = bUnder25Solo ? 0.3 : 0;
    const bSmeDiscount = bIsSme && joinTiming !== 'pre_hire' ? 0.3 : 0;
    const bFinalRate = Number(
      Math.max(1.0, bBaseRate - bSmeDiscount - bUnder25Discount).toFixed(2)
    );
    const bMaxCap = bUnder25Solo ? 120000000 : 150000000;
    const bQualified = isHouseholder && bAgeOk && bIncomeOk && bAssetOk && bDepositOk;
    const bLoanLimit = bQualified ? Math.min(bMaxCap, Math.floor(targetDeposit * 0.8)) : 0;

    let bStatus = 'PASS';
    const bDiscountParts = [];
    if (bSmeDiscount > 0) {
      bDiscountParts.push(
        `${companyType === 'midsize' ? '중견우대' : '중기우대'} ${bSmeDiscount.toFixed(1)}%p`
      );
    }
    if (bUnder25Discount > 0) {
      bDiscountParts.push(`만 25세 미만 단독세대주 ${bUnder25Discount.toFixed(1)}%p`);
    }
    let bNote = `기본 연 ${bBaseRate.toFixed(2)}%${
      bDiscountParts.length ? ' − ' + bDiscountParts.join(' − ') : ''
    } = 연 ${bFinalRate.toFixed(2)}%, 예상 최대 한도 ${(bLoanLimit / 10000).toLocaleString()}만 원${
      bUnder25Solo ? ' (만 25세 미만 단독세대주 한도 1.2억 · 전용 60㎡ 이하)' : ''
    }.`;

    if (!bQualified) {
      bStatus = 'FAIL';
      bNote = [
        !isHouseholder ? '무주택 단독세대주/전입 예정 요건 미충족 — 부모 세대원 합가 상태' : '',
        !bAgeOk ? '만 19~34세 연령 초과(병역 연장 별도 확인)' : '',
        !bIncomeOk
          ? `연 과세소득 ${(effectiveAnnualIncome / 10000).toLocaleString()}만 > 5,000만 초과`
          : '',
        !bAssetOk
          ? `순자산 ${(netAsset / 10000).toLocaleString()}만 > 3.45억 초과`
          : '',
        !bDepositOk ? '보증금 3억 원 초과' : '',
      ]
        .filter(Boolean)
        .join(' / ');
    } else if (joinTiming === 'pre_hire' || joinTiming === '2026_under_1m') {
      bStatus = 'WARN';
      bNote +=
        ' ⚠️ 온전한 1개월 만근 급여명세서(직인) 확보 전에는 중기·중견 우대·소득 환산 접수 불가 → P7 브릿지(2~3개월) 선행 필요.';
    } else if (joinTiming === '2026_hired_full' || joinTiming === '2027_hired') {
      bNote +=
        ' (재직 1년 미만 반환채권양도 단독 시 2,000만 원 제한 주의 → HUG 안심대출/HF 보증 가심사 필수)';
    }

    results.push({
      id: 'beotimmok',
      name: '청년전용 버팀목 (+중소·중견기업 우대)',
      category: '기금 전세대출',
      status: bStatus,
      cutoffText: '만 19~34세 무주택 세대주 · 연 5,000만 · 순자산 3.45억 · 보증금 3억 이하',
      marginText: formatIncomeMarginMan(50000000, effectiveAnnualIncome),
      detail: bNote,
      personaLink: 'P2',
    });

    // 2. 서울시 청년 임차보증금 이자지원 (2026.06 완화 5,000만)
    const sAgeOk = age >= 19 && age <= 39;
    const sIncomeOk = effectiveAnnualIncome <= 50000000;
    const sHousingOk = targetDeposit <= 300000000 && targetRent <= 900000;
    const sQualified = isHouseholder && sAgeOk && sIncomeOk && sHousingOk;
    const sRate = Number(Math.max(1.0, cofix + 1.45 - 2.0).toFixed(2));
    const sLoanLimit = sQualified ? Math.min(200000000, Math.floor(targetDeposit * 0.9)) : 0;
    const sStatus = !sQualified
      ? 'FAIL'
      : joinTiming === 'pre_hire' || joinTiming === '2026_under_1m'
      ? 'WARN'
      : 'PASS';

    let sDetail;
    if (!sQualified) {
      sDetail = [
        !isHouseholder ? '무주택 단독세대주/전입 예정 요건 미충족 — 부모 세대원 합가 상태' : '',
        !sAgeOk ? '만 19~39세 연령 요건 미충족' : '',
        !sIncomeOk
          ? `연 과세소득 ${(effectiveAnnualIncome / 10000).toLocaleString()}만 > 5,000만 초과`
          : '',
        !sHousingOk ? '주택 요건(보증금 3억·월세 90만 이하) 초과' : '',
      ]
        .filter(Boolean)
        .join(' / ');
    } else {
      const timingWarn =
        joinTiming === 'pre_hire'
          ? '⚠️ 입사 전 취업준비생/무소득 트랙은 한도 제한·소득증빙 요건 유의(하나은행 사전상담 필수). '
          : joinTiming === '2026_under_1m'
          ? '⚠️ 1개월 만근 전에는 소득 환산 한도가 제한될 수 있어 하나은행 사전상담 필수. '
          : '';
      sDetail = `${timingWarn}최대 연 3.0% 이자지원(기본 2.0% + 취약계층 추가 1.0%p, 본인부담 하한 1.0%) 및 하나은행 소득구간별 개인 한도 차등 사전상담 필수. 버팀목 한도(1.5억) 초과 보증금 구간에 유리하며 청년버팀목·SH·LH 공공임대와 중복 불가(생애 1회, 6개월 변동금리).`;
    }

    results.push({
      id: 'seoul_interest',
      name: '서울시 청년 임차보증금 이자지원',
      category: '지자체 이자지원',
      status: sStatus,
      cutoffText: '만 19~39세 무주택 세대주 · 미혼 연 5,000만 이하 (2026.06 완화) · 보증금 3억/월세 90만 이하',
      marginText: sQualified
        ? `최대 ${(sLoanLimit / 10000).toLocaleString()}만 원 · 추정 연 ${sRate.toFixed(2)}% (COFIX ${cofix.toFixed(2)}%)`
        : `한도 0만 원 · ${formatIncomeMarginMan(50000000, effectiveAnnualIncome)}`,
      detail: sDetail,
      personaLink: 'P3',
    });

    // 3. 공공임대 120% 가산 트랙 (행복주택 청년 · 청년안심 공공 3순위 · 일자리연계형)
    const p120AgeYouthOk = age >= 19 && age <= 39;
    const p120IncomeOk = effectiveMonthlyIncome <= c.urban120;
    const p120AssetYouthOk = netAsset <= c.assetYouthPublic;
    const p120AssetJobOk = netAsset <= c.assetGeneral;
    const p120CarOk = carValue <= c.assetCar;
    const isSmeWorker = companyType === 'sme_eligible' || companyType === 'sme_excluded';
    const p120YouthOk = p120AgeYouthOk && p120IncomeOk && p120CarOk && p120AssetYouthOk;
    const p120JobOk =
      isSmeWorker && joinTiming !== 'pre_hire' && p120IncomeOk && p120CarOk && p120AssetJobOk;
    const p120Status = p120YouthOk ? 'PASS' : p120JobOk ? 'WARN' : 'FAIL';
    const p120Margin = c.urban120 - effectiveMonthlyIncome;

    let p120Detail;
    if (p120YouthOk) {
      p120Detail =
        isSmeWorker && joinTiming !== 'pre_hire'
          ? '행복주택(청년)·SH 청년안심 공공 3순위·일자리연계형(중기근로자) 모두 안정권 통과.'
          : '행복주택(청년)·SH 청년안심 공공 3순위 통과 (일자리연계형은 중소기업 재직자 별도 요건).';
    } else if (p120JobOk) {
      const youthBlockers = [
        !p120AgeYouthOk ? '만 19~39세 청년 연령 초과' : '',
        !p120AssetYouthOk ? `청년 총자산(2.51억) 초과(${(netAsset / 10000).toLocaleString()}만)` : '',
      ]
        .filter(Boolean)
        .join('·');
      p120Detail = `청년 행복·안심공공 불가(${youthBlockers}) → 중소기업 재직자 일자리연계형(자산 3.45억 이하)만 별도 공고 확인.`;
    } else {
      p120Detail = [
        !p120AgeYouthOk && !isSmeWorker ? '만 19~39세 연령 초과 및 중소기업 일자리연계형 비해당' : '',
        !p120AgeYouthOk && isSmeWorker && joinTiming === 'pre_hire'
          ? '만 19~39세 초과(일자리연계형은 입사 재직 후 확인)'
          : '',
        !p120IncomeOk
          ? `월 보수월액 ${effectiveMonthlyIncome.toLocaleString()}원 > ${c.urban120.toLocaleString()}원 초과`
          : '',
        !p120AssetYouthOk && !isSmeWorker
          ? `청년 자산 2.51억 초과(${(netAsset / 10000).toLocaleString()}만) 및 중소기업 일자리연계형 비해당`
          : '',
        !p120AssetYouthOk && isSmeWorker && joinTiming === 'pre_hire'
          ? `청년 자산 2.51억 초과(일자리연계형은 입사 재직 후 확인)`
          : '',
        !p120AssetJobOk ? `순자산 3.45억 초과(${(netAsset / 10000).toLocaleString()}만)` : '',
        !p120CarOk
          ? `자동차 가액 ${(carValue / 10000).toLocaleString()}만 > 4,542만 초과`
          : '',
      ]
        .filter(Boolean)
        .join(' / ');
    }

    results.push({
      id: 'public_120',
      name: '공공임대 120% 가산 (행복주택·안심공공 3순위·일자리연계형)',
      category: '공공임대 청약',
      status: p120Status,
      cutoffText: `만 19~39세 · 월 ${c.urban120.toLocaleString()}원 · 자산 2.51억(중기 일자리형 3.45억) · 차량 4,542만`,
      marginText:
        p120Margin >= 0
          ? `월 +${p120Margin.toLocaleString()}원 여유`
          : `월 ${Math.abs(p120Margin).toLocaleString()}원 초과`,
      detail: p120Detail,
      personaLink: 'P1',
    });

    // 4. 공공임대 100% 엄격 트랙 (매입·전세임대 3순위 미가산 · 민간특공 1순위 · ※ 구 안심 무이자 2025.7.1 신규 종료)
    const p100AgeOk = age >= 19 && age <= 39;
    const p100Margin = c.urban100 - effectiveMonthlyIncome;
    const p100Ok =
      p100AgeOk && p100Margin >= 0 && netAsset <= c.assetYouthPublic && carValue <= c.assetCar;
    const p100Status = !p100Ok ? 'FAIL' : p100Margin < 300000 ? 'WARN' : 'PASS';
    const p100AnnualBonusRoom = Math.max(0, p100Margin * 12);

    results.push({
      id: 'public_100',
      name: '공공임대 100% 엄격 (전세임대 3순위·민간특공 1순위 · ※ 구 무이자 25.7.1 신규종료)',
      category: '공공임대/특공',
      status: p100Status,
      cutoffText: `만 19~39세 · 월 ${c.urban100.toLocaleString()}원 이하 (가산 미적용 공고) · 자산 2.51억`,
      marginText:
        p100Margin >= 0
          ? `월 +${p100Margin.toLocaleString()}원 여유 (연 추가상여 허용 ≤ ${(p100AnnualBonusRoom / 10000).toFixed(0)}만)`
          : `월 ${Math.abs(p100Margin).toLocaleString()}원 초과`,
      detail: p100Ok
        ? p100Margin < 300000
          ? '⚠️ 경계 구간! 연장근로·상여금 합산 시 즉시 초과할 수 있으므로 비과세 식대 분리 및 입사 전 무소득 타이밍 활용 권장.'
          : '여유 통과 (입사 전 무소득 시점 신청 시 전세임대 3순위 절대 유리).'
        : [
            !p100AgeOk ? '만 19~39세 청년 연령 초과' : '',
            p100Margin < 0 ? `월 보수월액 ${c.urban100.toLocaleString()}원 초과` : '',
            netAsset > c.assetYouthPublic ? '총자산 2.51억 초과' : '',
            carValue > c.assetCar ? '자동차 4,542만 초과' : '',
          ]
            .filter(Boolean)
            .join(' / ') + ' → 120% 가산 공고 또는 일반공급으로 우회.',
      personaLink: 'P4',
    });

    // 5. 서울시 청년월세지원 (최대 240만, 생애 1회)
    const seoulRentAgeOk = age >= 19 && age <= 39;
    const seoulRentAssetOk = netAsset <= 130000000;
    const seoulRentCarOk = carValue < 25000000;
    const rentConvertedMonthly = Math.round((targetDeposit * 0.045) / 12 + targetRent);
    const seoulRentHousingOk =
      targetRent > 0 &&
      targetDeposit <= 80000000 &&
      (targetRent <= 600000 || rentConvertedMonthly <= 900000);
    const seoulRentIncomeOk =
      effectiveMonthlyIncome <= c.median150 && effectiveHealthFee <= c.seoulMonthlyHealthCap;
    const seoulRentHardOk =
      isHouseholder && seoulRentAgeOk && seoulRentIncomeOk && seoulRentAssetOk && seoulRentCarOk;
    const seoulRentMargin = c.median150 - effectiveMonthlyIncome;
    const seoulHealthMargin = c.seoulMonthlyHealthCap - effectiveHealthFee;

    let seoulRentStatus = 'PASS';
    if (!seoulRentHardOk) seoulRentStatus = 'FAIL';
    else if (!seoulRentHousingOk || seoulHealthMargin < 15000 || joinTiming === 'pre_hire') {
      seoulRentStatus = 'WARN';
    }

    let seoulRentDetail;
    if (!seoulRentHardOk) {
      seoulRentDetail = [
        !isHouseholder ? '무주택 단독세대주/전입 예정 요건 미충족 — 부모 세대원 합가 상태' : '',
        !seoulRentAgeOk ? '만 19~39세 연령 요건 미충족' : '',
        !seoulRentIncomeOk
          ? '과세소득(국세청 소득금액증명원)·건강보험 보수월액이 중위 150% 초과(비과세 식대 미분리 또는 상여 합산 주의)'
          : '',
        !seoulRentAssetOk
          ? `일반재산 총액 ${(netAsset / 10000).toLocaleString()}만 > 1억 3,000만 원 초과`
          : '',
        !seoulRentCarOk
          ? `차량 시가표준액 ${(carValue / 10000).toLocaleString()}만 ≥ 2,500만 원(2,500만 미만 요건 미충족)`
          : '',
      ]
        .filter(Boolean)
        .join(' / ');
    } else if (joinTiming === 'pre_hire') {
      seoulRentDetail =
        '⚠️ 2026 심사 기준은 국세청 소득금액증명원(원천징수영수증)이며, 입사 전 무소득·피부양자 상태에서는 부양자 건보료 확인 유의 → 입사 후 소득증빙·직장가입자 전환 확정 뒤 신청 정석(2027 공고 대기).';
    } else if (!seoulRentHousingOk) {
      seoulRentDetail = `소득·재산은 통과하나 현재 입력 주택(보증금 ${(targetDeposit / 10000).toLocaleString()}만/월세 ${(targetRent / 10000).toLocaleString()}만, 환산합산 ${rentConvertedMonthly.toLocaleString()}원)이 요건(월세>0 & 보증금 ≤8천 & 월세 ≤60만 또는 환산 ≤90만) 미충족.`;
    } else {
      seoulRentDetail = `소득·재산·주택 요건 모두 충족(환산합산 ${rentConvertedMonthly.toLocaleString()}원 ≤ 90만). 2027년 공고 신청 · 생애 1회(전세·공공임대 전환 시 즉시 중단).`;
    }

    results.push({
      id: 'seoul_rent',
      name: `서울시 청년월세지원 (${c.year} 중위 150%, 최대 240만)`,
      category: '서울시 현금지원',
      status: seoulRentStatus,
      cutoffText:
        c.year === 2026
          ? `중위 150% 월 ${c.median150.toLocaleString()}원 (국세청 소득금액증명원 기준 · 직장건보 참고 ≤ ${c.seoulMonthlyHealthCap.toLocaleString()}원) · 일반재산 ≤ 1.3억 · 차량 < 2,500만`
          : `중위 150% 월 ${c.median150.toLocaleString()}원 (추정 건보료 ≤ ${c.seoulMonthlyHealthCap.toLocaleString()}원) · 일반재산 ≤ 1.3억 · 차량 < 2,500만`,
      marginText: `소득 ${seoulRentMargin >= 0 ? '+' : '-'}${Math.abs(seoulRentMargin).toLocaleString()}원 / 건보료 ${seoulHealthMargin >= 0 ? '+' : '-'}${Math.abs(seoulHealthMargin).toLocaleString()}원`,
      detail: seoulRentDetail,
      personaLink: 'P4',
    });

    // 6. 서울시 중개보수·이사비 지원 (최대 40만)
    const movingAgeOk = age >= 19 && age <= 39;
    const txAmount = targetDeposit + targetRent * 100;
    const movingTxOk = txAmount <= 200000000;
    const movingQualified = isHouseholder && movingAgeOk && seoulRentIncomeOk && movingTxOk;
    const incomeDisplayText =
      joinTiming === 'pre_hire'
        ? '입사 전 무소득(피부양자 시 부모 건보료 확인)'
        : `과세 연 ${(effectiveAnnualIncome / 10000).toLocaleString()}만 원`;

    results.push({
      id: 'seoul_moving',
      name: '서울시 청년 부동산 중개보수·이사비 (최대 40만)',
      category: '서울시 현금지원',
      status: movingQualified ? 'WARN' : 'FAIL',
      cutoffText: '만 19~39세 무주택 세대주 · 중위 150% 이하 · 임차거래금액(보증금+월세×100) ≤ 2억 원',
      marginText: `현재 임차거래금액 ${(txAmount / 10000).toLocaleString()}만 원`,
      detail: movingQualified
        ? `자격 충족(생애 1회). 단, 취약계층·소득 낮은 순 선발이라 현재 ${incomeDisplayText} 구간은 경쟁 탈락 가능성 존재 → 브릿지 소액이사 소진 금지.`
        : [
            !isHouseholder ? '무주택 단독세대주/전입 예정 요건 미충족 — 부모 세대원 합가 상태' : '',
            !movingAgeOk ? '만 19~39세 연령 요건 미충족' : '',
            !movingTxOk
              ? `임차거래금액 ${(txAmount / 10000).toLocaleString()}만 원 > 2억 원 초과(전세 2억 초과 시 불가)`
              : '',
            !seoulRentIncomeOk ? '소득 기준 중위 150% 초과' : '',
          ]
            .filter(Boolean)
            .join(' / '),
      personaLink: 'P7',
    });

    // 7. 국토부 청년월세 지원 (상시화 · 2027 예산안 확대 추진 병기)
    const molitAgeCurrentOk = age >= 19 && age <= 34;
    const molitAge2027DraftOk = age >= 18 && age <= 37;
    const molitIncomeCurrentOk = effectiveMonthlyIncome <= c.median60;
    const molitIncome2027DraftOk = effectiveMonthlyIncome <= c.median100;
    const molitAssetOk = netAsset <= 122000000 && carValue <= c.assetCar;
    const molitHousingOk =
      targetDeposit <= 50000000 &&
      targetRent <= 700000 &&
      (targetRent > 0 || joinTiming === 'pre_hire');

    const molitCurrentQualified =
      isHouseholder && molitAgeCurrentOk && molitIncomeCurrentOk && molitAssetOk && molitHousingOk;
    const molit2027DraftQualified =
      c.year === 2027 &&
      isHouseholder &&
      molitAge2027DraftOk &&
      molitIncome2027DraftOk &&
      molitAssetOk &&
      molitHousingOk;

    const molitStatus = molitCurrentQualified || molit2027DraftQualified ? 'WARN' : 'FAIL';
    const molit2027Note =
      c.year === 2027
        ? ` [2027년 예산안 확대 추진: 중위 100%(월 ${c.median100.toLocaleString()}원)·만 18~37세 확대 검토 중 — 최종 확정 공고 확인 필요]`
        : '';

    let molitDetail;
    if (molitCurrentQualified) {
      molitDetail = `현재 과세 월 ${effectiveMonthlyIncome.toLocaleString()}원으로 청년가구 기준 충족 가능. 단, 부모 포함 원가구 소득(중위 100%) 동시 심사 필수.${molit2027Note}`;
    } else if (molit2027DraftQualified) {
      molitDetail = `현행 중위 60%(월 ${c.median60.toLocaleString()}원) 또는 만 19~34세는 초과하나, 2027년 예산안 확대 추진 기준(중위 100% 월 ${c.median100.toLocaleString()}원·만 18~37세) 해당 가능 — 원가구 심사 및 확정 공고 확인 필수.`;
    } else {
      const reasons = [
        !isHouseholder ? '무주택 단독세대주/전입 예정 요건 미충족 — 부모 세대원 합가 상태' : '',
        c.year === 2027
          ? !molitAge2027DraftOk
            ? '연령 초과(현행 19~34세 / 2027 예산안 18~37세)'
            : ''
          : !molitAgeCurrentOk
          ? '만 19~34세 연령 초과'
          : '',
        !molitIncomeCurrentOk
          ? `현재 과세 월 ${effectiveMonthlyIncome.toLocaleString()}원(연 ${(effectiveAnnualIncome / 10000).toLocaleString()}만) > 중위 60%(월 ${c.median60.toLocaleString()}원) 초과`
          : '',
        netAsset > 122000000
          ? `청년가구 재산 ${(netAsset / 10000).toLocaleString()}만 > 1억 2,200만 원 초과`
          : '',
        carValue > c.assetCar
          ? `차량 가액 ${(carValue / 10000).toLocaleString()}만 > 4,542만 원 초과`
          : '',
        !molitHousingOk
          ? `주택 요건(보증금 ≤5천·월세 ≤70만·월세 거주) 미충족`
          : '',
      ]
        .filter(Boolean)
        .join(' / ');
      molitDetail = `${reasons}.${molit2027Note}`;
    }

    results.push({
      id: 'molit_rent',
      name: '국토부 청년월세 지원 (상시화)',
      category: '국토부 현금지원',
      status: molitStatus,
      cutoffText:
        c.year === 2027
          ? `현행 중위 60%(월 ${c.median60.toLocaleString()}원·만 19~34세) / 2027 예산안 확대 추진(중위 100% 월 ${c.median100.toLocaleString()}원·만 18~37세) · 재산 1.22억 · 보증금 5천/월세 70만`
          : `만 19~34세 무주택 세대주 · 중위 60%(월 ${c.median60.toLocaleString()}원) · 재산 1.22억 · 보증금 5천/월세 70만`,
      marginText: molitCurrentQualified
        ? '현행 기준 해당 가능(원가구 중위 100% 동시 심사)'
        : molit2027DraftQualified
        ? '2027 예산안 확대 추진 기준 해당 가능(확정 공고 확인)'
        : effectiveMonthlyIncome > c.median60
        ? `현행 중위 60% 대비 월 ${(effectiveMonthlyIncome - c.median60).toLocaleString()}원 초과`
        : '주택·재산·연령·세대주 요건 미충족',
      detail: molitDetail,
      personaLink: 'P4',
    });

    // 8. HUG 전세보증금반환보증 보증료 지원 (최대 40만)
    const hugFeeAgeOk = age >= 19 && age <= 39;
    const hugFeeIncomeOk = effectiveAnnualIncome <= 50000000;
    const hugFeeDepositOk = targetDeposit <= 300000000;
    const hugFeeOk = isHouseholder && hugFeeAgeOk && hugFeeIncomeOk && hugFeeDepositOk;
    results.push({
      id: 'hug_fee_support',
      name: '서울시·국토부 HUG 반환보증료 지원 (최대 40만)',
      category: '보증료 환급',
      status: hugFeeOk ? 'PASS' : 'FAIL',
      cutoffText: '만 19~39세 무주택 세대주 · 연소득 5,000만 · 보증금 3억 이하',
      marginText: hugFeeOk
        ? '청년 60% 할인 후 납부액 전액 환급(실부담 0원 가능)'
        : [
            !isHouseholder ? '세대주 미충족' : '',
            !hugFeeAgeOk ? '연령 초과' : '',
            !hugFeeIncomeOk ? formatIncomeMarginMan(50000000, effectiveAnnualIncome) : '',
            !hugFeeDepositOk ? '보증금 3억 초과' : '',
          ]
            .filter(Boolean)
            .join(' · '),
      detail: hugFeeOk
        ? '등록임대사업자 임대주택 임차인은 환급 원천 제외(렌트홈 사전 조회 필수). 생애 1회가 아니라 동일 자치구 내 이전 시 2년간 재지원 제한.'
        : [
            !isHouseholder ? '무주택 단독세대주/전입 예정 요건 미충족 — 부모 세대원 합가 상태.' : '',
            '만 19~39세·연소득 5,000만·보증금 3억 이하 요건 미충족. (※ HUG 자체 60% 할인은 연령 무관 무주택·연 5,000만 이하 시 별도 확인)',
          ]
            .filter(Boolean)
            .join(' '),
      personaLink: 'P8',
    });

    // 9. 청년주택드림 청약통장 & 드림대출
    const dreamAgeOk = age >= 19 && age <= 34;
    const dreamIncomeOk = effectiveAnnualIncome <= 70000000;
    const dreamOk = dreamAgeOk && dreamIncomeOk;
    const dreamStatus = !dreamOk ? 'FAIL' : joinTiming === 'pre_hire' ? 'WARN' : 'PASS';
    results.push({
      id: 'dream_housing',
      name: '청년주택드림 청약통장 & 드림대출 (최대 3억)',
      category: '청약·자산형성',
      status: dreamStatus,
      cutoffText:
        '만 19~34세 · 통장 연 5,000만↓(이자 비과세는 총급여 3,600만↓ 한정) · 드림대출 미혼 연 7,000만↓(2026.10 상향 · 연 2.2~3.5%, 분양가 6억/85㎡↓)',
      marginText: formatIncomeMarginMan(70000000, effectiveAnnualIncome),
      detail: !dreamOk
        ? [
            !dreamAgeOk ? '만 19~34세 연령 초과(병역 최대 6년 연장 별도 확인)' : '',
            !dreamIncomeOk
              ? `연 과세소득 ${(effectiveAnnualIncome / 10000).toLocaleString()}만 > 7,000만 초과`
              : '',
          ]
            .filter(Boolean)
            .join(' / ')
        : joinTiming === 'pre_hire'
        ? '⚠️ 직전년도 신고소득(근로·사업·기타소득)이 없는 입사 전 무소득자는 신규 가입 제한 가능 → 입사 후 소득 발생 확인 시 즉시 가입 권장. 가입 1년+·납입 1,000만 원+ 충족 시 당첨 후 드림대출(미혼 최대 3억, 연 2.2~3.5%) 연계.'
        : '월 25만 원(연 300만 → 120만 소득공제) 납입 권장(총급여 4,260만 구간은 이자 일반과세 세후 3.807%, 3,600만↓만 비과세). 가입 1년+·납입 1,000만 원+ 충족 시 당첨 후 드림대출(미혼 최대 3억, 연 2.2~3.5% · 본 구간 약 3.35~3.50%) 연계.',
      personaLink: 'P5',
    });

    // 10. 중소기업 전용 패키지 (소득세 90% 감면 · 우대저축 · 장기근속 특공)
    let smePkgStatus = 'FAIL';
    let smePkgMargin = '대기업·공기업·공무원 비해당';
    let smePkgDetail = '중소기업 전용 혜택 제외.';

    if (companyType === 'sme_eligible') {
      if (joinTiming === 'pre_hire') {
        smePkgStatus = 'WARN';
        smePkgMargin = `입사 4대보험 취득 후 적용 예정 (예상 감면 연 ${(payroll.smeTaxReduction / 10000).toFixed(0)}만 원)`;
        smePkgDetail =
          '입사 4대보험 취득 후 적용 예정. 취업일 기준 만 34세 이하 시 5년간 소득세 90%(연 200만) + 재직자 우대 저축공제(기업 20%) + 합산 5년(동일 3년) 중기 장기근속 특공 삼중 활용 가능.';
      } else if (age > 34) {
        smePkgStatus = 'WARN';
        smePkgMargin = '만 34세 초과(소득세 감면 제외) · 우대저축·특공 확인';
        smePkgDetail =
          '만 34세 초과로 소득세 감면 제외(병역기간 최대 6년 차감 별도 확인) · 중소기업 재직자 우대 저축공제(기업 20%) 및 장기근속 특공만 별도 확인.';
      } else if (joinTiming === '2027_hired') {
        smePkgStatus = 'WARN';
        smePkgMargin = payroll.smeTaxCutActive
          ? `감면 연장 가정 시 연 ${(payroll.smeTaxReduction / 10000).toFixed(0)}만 원 + 우대저축 기업 20%`
          : '감면 미연장 보수 계산(0원) · 우대저축·특공 별도 확인';
        smePkgDetail =
          '⚠️ 2027년 입사자는 소득세 감면 연장(2029.12.31) 최종 관보 공포 조문 확인 필요(2026.12.31 이전 취득 시 5년 감면 확실).';
      } else {
        smePkgStatus = 'PASS';
        smePkgMargin = `소득세 감면 연 ${(payroll.smeTaxReduction / 10000).toFixed(0)}만 원 + 우대저축 기업 20%`;
        smePkgDetail =
          '5년간 소득세 90%(연 200만) + 재직자 우대 저축공제(월 50만+기업 10만) + 합산 5년(동일 3년) 중기 장기근속 특공 삼중 활용.';
      }
    } else if (companyType === 'sme_excluded') {
      smePkgStatus = 'WARN';
      smePkgMargin = '소득세 감면 제외 업종 (우대저축·특공 별도 확인)';
      smePkgDetail =
        '금융·보험·전문서비스 등 소득세 감면 제외 업종 → 대신 월세 세액공제(15~17%) 전액 환급 효과 극대화 가능.';
    } else if (companyType === 'midsize') {
      smePkgStatus = 'FAIL';
      smePkgMargin = '중견기업 비해당 (단, 버팀목 중견 우대 -0.3%p 가능)';
      smePkgDetail =
        '중견기업: 소득세 감면·중기 패키지 제외, 단 청년버팀목 중견 우대 -0.3%p 가능.';
    }

    results.push({
      id: 'sme_package',
      name: '중소기업 전용 패키지 (우대저축공제 · 장기근속 특공 · 소득세 감면)',
      category: '중소기업 특화',
      status: smePkgStatus,
      cutoffText: '중소기업 재직자 (소득세 감면은 만 34세 이하 & 적격 업종)',
      marginText: smePkgMargin,
      detail: smePkgDetail,
      personaLink: 'P5',
    });

    return {
      effectiveAnnualIncome,
      effectiveMonthlyIncome,
      effectiveHealthFee,
      beotimmokRate: bFinalRate,
      beotimmokLimit: bLoanLimit,
      beotimmokStatus: bStatus,
      seoulInterestRate: sRate,
      seoulInterestLimit: sLoanLimit,
      seoulInterestStatus: sStatus,
      public100Status: p100Status,
      public120Status: p120Status,
      items: results,
    };
  }

  /**
   * 3. HUG 전세보증금반환보증 · 안심대출 권리분석 & 보증료 정밀 검산 (P8 기반)
   * - HUG 2025.03.31 개편 보증료율표 (아파트 12구간 + 기타주택 12구간 + 민간안심 법인 대표요율)
   */
  function analyzePropertySafety(input) {
    input = input || {};
    const c = getConst(safeNum(input.baseYear, 2026));
    const propertyType = input.propertyType || 'villa'; // apartment | villa | officetel_kb | officetel_base | dagagu | youth_private | public_rental
    const isPublicRental = propertyType === 'public_rental';
    const officialPrice = Math.max(0, safeNum(input.officialPrice, 150000000));
    const seniorMortgage = isPublicRental ? 0 : Math.max(0, safeNum(input.seniorMortgage, 0));
    const otherSeniorDeposits =
      propertyType === 'dagagu' ? Math.max(0, safeNum(input.otherSeniorDeposits, 0)) : 0;
    const vacantOrJuniorUnits =
      propertyType === 'dagagu' ? Math.max(0, Math.floor(safeNum(input.vacantOrJuniorUnits, 0))) : 0;
    const vacantPriorityReserve = vacantOrJuniorUnits * c.seoulPriorityAmount;
    const deposit = Math.max(0, safeNum(input.deposit, 180000000));
    const monthlyRent = Math.max(0, safeNum(input.monthlyRent, 0));
    const loanAmount = Math.max(0, safeNum(input.loanAmount, 0));
    const days = Math.max(365, Math.floor(safeNum(input.days, 730)));
    const isTrust = Boolean(input.isTrust);
    const isIllegal = Boolean(input.isIllegal);
    const isGeunSaeng = Boolean(input.isGeunSaeng);
    const isRegisteredLandlord = isPublicRental ? false : Boolean(input.isRegisteredLandlord);
    const isCorpLandlord = isPublicRental ? false : Boolean(input.isCorpLandlord);
    const isHugCombinedLoan = isPublicRental ? false : input.isHugCombinedLoan !== false;

    const effectiveCorpLandlord = !isPublicRental && (isCorpLandlord || propertyType === 'youth_private');
    const effectiveRegisteredLandlord =
      !isPublicRental && (isRegisteredLandlord || propertyType === 'youth_private');

    const hugDiscountEligible =
      input.hugDiscountEligible !== undefined
        ? Boolean(input.hugDiscountEligible)
        : input.youthEligible50M !== false;
    const seoulRefundEligible =
      input.seoulRefundEligible !== undefined
        ? Boolean(input.seoulRefundEligible)
        : input.youthEligible50M !== false;

    // SH/LH 공공임대주택 전용 분기 (공공임대인 직접 임대 · 보증리스크 0원 · 민간 반환보증/40만 환급/안심특약 전부 0원)
    if (isPublicRental) {
      const publicBlockers = [];
      if (isIllegal) {
        publicBlockers.push('위반건축물 표기 확인 필요: 공고 원문·호실 일치 여부를 즉시 재확인하세요.');
      }
      if (isGeunSaeng) {
        publicBlockers.push('근린생활시설 표기 확인 필요: 공공임대 공고상 임대인 SH·LH 및 주택 호실 여부를 확인하세요.');
      }
      if (isTrust) {
        publicBlockers.push('신탁등기 표기 확인 필요: 공공임대 호실이 아닌 민간임대 호실과 혼동되지 않았는지 확인하세요.');
      }
      const publicInfoNotes = [
        'SH 서울주택도시개발공사·LH 공공임대주택: 공공주택사업자 직접 임대로 보증금 미반환 리스크 0원 · 민간 HUG 반환보증료·안심결합 특약보증료·서울시 40만 환급 모두 해당 없음(0원).',
        '공공임대 금융 유의: 서울시 청년 이자지원 및 청년전용 보증부월세대출(#03)은 공공임대 원천 취급 불가 → 청년전용 버팀목(HF 보증 80%) 또는 상호전환 제도를 활용하세요.',
      ];
      return {
        housePrice: Math.max(officialPrice, deposit),
        maxTotalCap90: deposit,
        maxSeniorCap60: 0,
        maxDagaguCap80: 0,
        totalSeniorAll: 0,
        totalClaim: deposit,
        vacantOrJuniorUnits: 0,
        vacantPriorityReserve: 0,
        convertedDepositHug: deposit,
        seniorRatioPct: 0,
        dagaguSeniorRatioPct: 0,
        debtRatioPct: 0,
        hasStructuralBlocker: publicBlockers.length > 0,
        isPublicRental: true,
        effectiveCorpLandlord: false,
        effectiveRegisteredLandlord: false,
        hugDiscountEligible: false,
        seoulRefundEligible: false,
        verdict: publicBlockers.length === 0 ? 'SAFE_PASS' : 'REJECT',
        blockers: publicBlockers,
        warnings: [],
        infoNotes: publicInfoNotes,
        maxSafeDeposit: publicBlockers.length === 0 ? deposit : 0,
        excessDeposit: 0,
        suggestedRentLegal: 0,
        suggestedRentHug: 0,
        annualRatePct: 0,
        seniorSurcharge: false,
        rawFee: 0,
        tenantFeeBeforeSupport: 0,
        landlordFeeShare: 0,
        seoulSupportRefund: 0,
        netReturnFee: 0,
        loanSpecialFee: 0,
        totalOutOfPocketFee: 0,
        days,
        priorityEligible: deposit > 0 && deposit <= c.seoulPriorityDepositMax,
        priorityAmount:
          deposit > 0 && deposit <= c.seoulPriorityDepositMax ? c.seoulPriorityAmount : 0,
        monthlyRent,
      };
    }

    // HUG 인정 주택가격
    const usesDirectPrice = propertyType === 'officetel_kb' || propertyType === 'apartment';
    const housePrice = usesDirectPrice ? officialPrice : Math.round(officialPrice * 1.4);
    const maxTotalCap90 = Math.floor(housePrice * 0.9); // 공시가 × 126% (또는 KB × 90%)
    const maxSeniorCap60 = Math.floor(housePrice * 0.6);
    const maxDagaguCap80 = Math.floor(housePrice * 0.8);

    const totalSeniorAll = seniorMortgage + otherSeniorDeposits + vacantPriorityReserve;
    const totalClaim = totalSeniorAll + deposit;
    const seniorRatioPct = housePrice > 0 ? (seniorMortgage / housePrice) * 100 : 0;
    const dagaguSeniorRatioPct = housePrice > 0 ? (totalSeniorAll / housePrice) * 100 : 0;
    const debtRatioPct = maxTotalCap90 > 0 ? (totalClaim / maxTotalCap90) * 100 : 0;

    // 반전세(보증부 월세) HUG 환산보증금 (2026년 6.5% / 2027년 6.7%)
    const convertedDepositHug =
      deposit + (monthlyRent > 0 ? Math.round((monthlyRent * 12) / c.hugConversionRate) : 0);

    const blockers = [];
    const warnings = [];
    const infoNotes = [];

    if (housePrice <= 0) {
      blockers.push('공시가격·기준시가·KB시세가 0원 이하로 입력되어 HUG 인정 주택가격 산정이 불가합니다.');
    }
    if (isIllegal) {
      blockers.push('위반건축물(불법 증축·쪼개기): 청년버팀목 및 HUG 반환보증 원천 거절 대상.');
    }
    if (isGeunSaeng) {
      blockers.push('근린생활시설(근생 원룸): 주택 미인정으로 버팀목·HUG 보증·월세 세액공제 전부 불가.');
    }
    if (isTrust) {
      blockers.push(
        '신탁등기 물건: 신탁원부(인터넷등기소 온라인 열람) 및 우선수익자 서면 동의서 없이는 불법점유 위험, 신탁 유지 시 HUG·버팀목 원칙 불가.'
      );
    }
    if (housePrice > 0 && seniorMortgage > maxSeniorCap60) {
      blockers.push(
        `선순위 근저당 60% 룰 초과: ${(seniorMortgage / 10000).toLocaleString()}만 > 한도 ${(maxSeniorCap60 / 10000).toLocaleString()}만 원 (${seniorRatioPct.toFixed(1)}%).`
      );
    }
    if (housePrice > 0 && propertyType === 'dagagu' && totalSeniorAll > maxDagaguCap80) {
      blockers.push(
        `다가구 선순위 합계 80% 룰 초과: (근저당+타세입자${vacantPriorityReserve > 0 ? `+공실·후순위 ${vacantOrJuniorUnits}호실` : ''}) ${(totalSeniorAll / 10000).toLocaleString()}만 > 한도 ${(maxDagaguCap80 / 10000).toLocaleString()}만 원 (${dagaguSeniorRatioPct.toFixed(1)}%).`
      );
    }
    if (housePrice > 0 && totalClaim > maxTotalCap90) {
      blockers.push(
        `${usesDirectPrice ? 'KB시세 90%' : '공시가 126%(90%)'} 담보인정 한도 초과: 총합 ${(totalClaim / 10000).toLocaleString()}만 > 한도 ${(maxTotalCap90 / 10000).toLocaleString()}만 원 (${((totalClaim - maxTotalCap90) / 10000).toLocaleString()}만 원 초과).`
      );
    }
    if (deposit > 700000000) {
      blockers.push('수도권 HUG 반환보증 보증금 상한(7억 원) 초과.');
    } else if (convertedDepositHug > 700000000) {
      blockers.push(
        `수도권 HUG 반전세 환산보증금 상한(7억 원) 초과: 보증금 ${(deposit / 10000).toLocaleString()}만 + 월세 환산(${c.year}년 HUG 전환율 ${(c.hugConversionRate * 100).toFixed(1)}%) = ${(convertedDepositHug / 10000).toLocaleString()}만 원 > 7억 원.`
      );
    }

    // 반전세 + 안심대출 한도 경고 및 일반 과다대출 경고 (HUG 안심대출 결합 시에만 적용)
    if (isHugCombinedLoan) {
      if (monthlyRent > 0 && loanAmount > 0 && !effectiveCorpLandlord) {
        const leaseMonths = Math.round((days / 365) * 12);
        const ansimMaxLoan = Math.floor(Math.max(0, deposit - monthlyRent * leaseMonths) * 0.8);
        if (loanAmount > ansimMaxLoan) {
          warnings.push(
            `반전세 HUG 안심대출 한도 초과 주의: 임대기간 월세 총액(${((monthlyRent * leaseMonths) / 10000).toLocaleString()}만) 차감 기준 안심대출 상한 약 ${(ansimMaxLoan / 10000).toLocaleString()}만 원(입력 ${(loanAmount / 10000).toLocaleString()}만 원).`
          );
        }
      } else if (deposit > 0 && loanAmount > Math.floor(deposit * 0.8)) {
        warnings.push(
          `대출 예정액(${(loanAmount / 10000).toLocaleString()}만)이 보증금의 80%(${(Math.floor(deposit * 0.8) / 10000).toLocaleString()}만)를 초과합니다(서울시 이자지원 90% 등 별도 보증 상품 여부 사전 확인 필수).`
        );
      }
    }

    if (effectiveCorpLandlord) {
      warnings.push(
        '법인 임대인(청년안심주택 민간임대 포함): HUG 전세금안심대출보증(결합형) 및 HUG 사전한도심사 불가 → HF 전세대출보증 + 개별 HUG 반환보증(또는 법인 의무 임대보증금보증 확인) 경로 사용.'
      );
    }
    if (propertyType === 'dagagu') {
      warnings.push(
        `다가구주택: HUG 사전한도심사 미적용 · 전입세대확인서(도로명+지번 이중 열람) 및 확정일자 부여현황·타전세계약확인서 가구수 일치 필수.${
          vacantOrJuniorUnits > 0
            ? ` (공실·후순위 ${vacantOrJuniorUnits}호실 최우선변제금 ${(vacantPriorityReserve / 10000).toLocaleString()}만 원 선순위 자동 합산 반영)`
            : ''
        }`
      );
    }
    if (effectiveRegisteredLandlord) {
      warnings.push(
        '등록임대사업자/민간 청년안심주택: 임대사업자 의무 임대보증금보증(임대인 75%·임차인 25%) 가입 여부를 렌트홈·HUG(1566-9009) 보증서 번호로 직접 조회하고 1년 단위 갱신 만료 30일 전 재확인 필수(CX-06 교훈 · 2026.7.1 부채비율 90% 전환 및 신축 PF 공동근저당 점검). 민특법 제45조 제2항·시행령 제35조 제2항 제5호에 따라 보증 미가입·미갱신 시 계약 해제·해지권 행사 및 구청 과태료 신고 가능하며, 일부보증·미가입 동의서(민특법 제49조 제3항·제7항) 서명 절대 금지. 서울시 40만 원 보증료 환급 대상에서 제외됨.'
      );
    }
    if (propertyType === 'officetel_kb' || propertyType === 'officetel_base') {
      infoNotes.push(
        '오피스텔 필수 검증: 계약서·중개대상물 확인설명서에 "주거용·전입신고 가능" 명시 필수(업무용·전입불가 특약 시 대항력·최우선변제·월세 세액공제 전부 소멸).'
      );
    }
    if (blockers.length === 0 && debtRatioPct >= 90 && debtRatioPct <= 100) {
      infoNotes.push(
        `HUG 담보인정 한도 경계 구간(부채비율 ${debtRatioPct.toFixed(1)}%): 시세 소폭 하락 시 보증 거절 위험 → 실계약 직전 KB 하위평균가/기준시가 최신 조회 및 보증금 하향 협상 필수.`
      );
    }

    // 원천 거절 사유(보증금 감액으로 해결 불가) 분리
    const hasStructuralBlocker =
      isIllegal ||
      isGeunSaeng ||
      isTrust ||
      housePrice <= 0 ||
      seniorMortgage > maxSeniorCap60 ||
      (propertyType === 'dagagu' && totalSeniorAll > maxDagaguCap80);

    // HUG 통과 최대 보증금 및 초과분 반전세 전환 역산
    const maxSafeDeposit = hasStructuralBlocker ? 0 : Math.max(0, maxTotalCap90 - totalSeniorAll);
    const excessDeposit = hasStructuralBlocker ? 0 : Math.max(0, deposit - maxSafeDeposit);
    const suggestedRentLegal = hasStructuralBlocker
      ? 0
      : Math.round((excessDeposit * c.legalConversionRate) / 12);
    const suggestedRentHug = hasStructuralBlocker
      ? 0
      : Math.round((excessDeposit * c.hugConversionRate) / 12);

    // HUG 2025.03.31 개편 공식 보증료율표 (아파트 12구간 + 기타주택 12구간 + 민간안심 법인 대표요율)
    let annualRate;
    if (propertyType === 'youth_private') {
      annualRate = 0.00269; // 법인 BBB- 90%↓ 대표 예시 요율
    } else if (propertyType === 'apartment') {
      if (deposit <= 100000000) {
        annualRate = debtRatioPct <= 70 ? 0.00097 : debtRatioPct <= 80 ? 0.00117 : 0.00137;
      } else if (deposit <= 200000000) {
        annualRate = debtRatioPct <= 70 ? 0.00102 : debtRatioPct <= 80 ? 0.00124 : 0.00146;
      } else if (deposit <= 500000000) {
        annualRate = debtRatioPct <= 70 ? 0.00107 : debtRatioPct <= 80 ? 0.00131 : 0.00154;
      } else {
        annualRate = debtRatioPct <= 70 ? 0.00113 : debtRatioPct <= 80 ? 0.00138 : 0.00164;
      }
    } else {
      if (deposit <= 100000000) {
        annualRate = debtRatioPct <= 70 ? 0.00111 : debtRatioPct <= 80 ? 0.00142 : 0.00172;
      } else if (deposit <= 200000000) {
        annualRate = debtRatioPct <= 70 ? 0.00117 : debtRatioPct <= 80 ? 0.00151 : 0.00184;
      } else if (deposit <= 500000000) {
        annualRate = debtRatioPct <= 70 ? 0.00124 : debtRatioPct <= 80 ? 0.00161 : 0.00197;
      } else {
        annualRate = debtRatioPct <= 70 ? 0.00132 : debtRatioPct <= 80 ? 0.00172 : 0.00211;
      }
    }

    // 법인·등록임대 의무보증에 개인 반환보증 선순위 10% 할증 미적용
    const seniorSurcharge =
      !effectiveRegisteredLandlord && maxTotalCap90 > 0 && totalSeniorAll > maxTotalCap90 * 0.5;
    // 윤년 등 이중 floor10 오차 방지를 위해 rawFeeExact 기반 단일 절사
    const rawFeeExact = deposit * annualRate * (days / 365) * (seniorSurcharge ? 1.1 : 1.0);
    const rawFee = floor10(rawFeeExact);
    const tenantFeeBeforeSupport = effectiveRegisteredLandlord
      ? floor10(rawFeeExact * 0.25) // 등록임대·민간안심 임차인 부담 25%
      : hugDiscountEligible
      ? floor10(rawFeeExact * 0.4) // 무주택·연소득 5,000만 이하 60% 할인 (연령 무관)
      : rawFee;
    const landlordFeeShare = effectiveRegisteredLandlord
      ? Math.max(0, rawFee - tenantFeeBeforeSupport)
      : 0;

    const seoulSupportRefund =
      !effectiveRegisteredLandlord &&
      seoulRefundEligible &&
      deposit <= 300000000 &&
      blockers.length === 0
        ? Math.min(400000, tenantFeeBeforeSupport)
        : 0;
    const netReturnFee = Math.max(0, tenantFeeBeforeSupport - seoulSupportRefund);

    // 안심대출 결합 시 대출특약보증료 (60% 할인·40만 환급 미적용, 수도권 보증비율 80%, 법인·민간안심·HF 비결합 시 0원)
    const loanSpecialFee =
      isHugCombinedLoan && !effectiveCorpLandlord && loanAmount > 0
        ? floor10(loanAmount * 0.8 * 0.00031 * (days / 365))
        : 0;

    return {
      housePrice,
      maxTotalCap90,
      maxSeniorCap60,
      maxDagaguCap80,
      totalSeniorAll,
      totalClaim,
      vacantOrJuniorUnits,
      vacantPriorityReserve,
      convertedDepositHug,
      seniorRatioPct: Number(seniorRatioPct.toFixed(2)),
      dagaguSeniorRatioPct: Number(dagaguSeniorRatioPct.toFixed(2)),
      debtRatioPct: Number(debtRatioPct.toFixed(2)),
      hasStructuralBlocker,
      isPublicRental: false,
      effectiveCorpLandlord,
      effectiveRegisteredLandlord,
      hugDiscountEligible,
      seoulRefundEligible,
      verdict: blockers.length === 0 ? (warnings.length > 0 ? 'CAUTION_PASS' : 'SAFE_PASS') : 'REJECT',
      blockers,
      warnings,
      infoNotes,
      maxSafeDeposit,
      excessDeposit,
      suggestedRentLegal,
      suggestedRentHug,
      annualRatePct: Number((annualRate * 100).toFixed(3)),
      seniorSurcharge,
      rawFee,
      tenantFeeBeforeSupport,
      landlordFeeShare,
      seoulSupportRefund,
      netReturnFee,
      loanSpecialFee,
      totalOutOfPocketFee: netReturnFee + loanSpecialFee,
      days,
      priorityEligible: deposit > 0 && deposit <= c.seoulPriorityDepositMax,
      priorityAmount: deposit > 0 && deposit <= c.seoulPriorityDepositMax ? c.seoulPriorityAmount : 0,
      monthlyRent,
    };
  }

  /**
   * 4. 주요 주거 트랙 6종 월 실질 부담 · 초기 현금 · 비상금 검증 · 법인 사택 절감 비교
   */
  function compareHousingTracks(input, payroll, eligibility) {
    input = input || {};
    const c = getConst(safeNum(input.baseYear, 2026));
    const seedMoney = Math.max(0, safeNum(input.seedMoney, 30000000));
    const emergencyReserve = Math.max(0, safeNum(input.emergencyReserve, 2000000));
    const usableSeed = Math.max(0, seedMoney - emergencyReserve);
    const deposit = Math.max(0, safeNum(input.targetDeposit, 180000000));
    const rent = Math.max(0, safeNum(input.targetRent, 0));
    const oppRate = 0.03; // 자기자본 연 3.0% 기회비용

    const byId = Object.fromEntries((eligibility.items || []).map((x) => [x.id, x]));
    const tracks = [];

    // 1) 청년전용 버팀목 전세 (P2)
    const bEligible = byId.beotimmok
      ? byId.beotimmok.status !== 'FAIL'
      : safeNum(eligibility.beotimmokLimit, 0) > 0;
    const bLoan = bEligible
      ? Math.min(safeNum(eligibility.beotimmokLimit, 0), Math.floor(deposit * 0.8))
      : 0;
    const bEquity = Math.max(0, deposit - bLoan);
    const bInitCash = bEquity + 1000000; // 중개비·이사·인지세 버퍼
    const bAnnualInt = bLoan * (eligibility.beotimmokRate / 100);
    const bMonthlyInt = Math.round(bAnnualInt / 12);
    const bOpp = Math.round((bEquity * oppRate) / 12);
    const bMonthlyCash = bMonthlyInt + rent + 100000; // 반전세 시 월세 포함 + 관리비 10만 가정
    const bTwoYearCost = Math.round((bAnnualInt + (rent + 100000) * 12) * 2 + 1000000);
    tracks.push({
      id: 'beotimmok',
      name: '① 청년버팀목 전세 (P2)',
      persona: 'P2',
      eligible: bEligible,
      deposit,
      loan: bLoan,
      initCash: bInitCash,
      cashShortfall: Math.max(0, bInitCash - usableSeed),
      monthlyCash: bMonthlyCash,
      monthlyNetWithOpp: bMonthlyCash + bOpp,
      twoYearCost: bTwoYearCost,
      note: bEligible
        ? `연 ${eligibility.beotimmokRate.toFixed(2)}% · 대출 ${(bLoan / 10000).toLocaleString()}만 + 자기자본 ${(bEquity / 10000).toLocaleString()}만${rent > 0 ? ` + 월세 ${(rent / 10000).toLocaleString()}만` : ''} + 관리비 10만(가정)`
        : `자격 미충족(버팀목 대출 0원 · 전액 자기자본 필요) · ${byId.beotimmok ? byId.beotimmok.detail : '요건 미충족'}`,
    });

    // 2) 서울시 청년 임차보증금 이자지원 (P3)
    const sEligible = byId.seoul_interest
      ? byId.seoul_interest.status !== 'FAIL'
      : safeNum(eligibility.seoulInterestLimit, 0) > 0;
    const sLoan = sEligible
      ? Math.min(safeNum(eligibility.seoulInterestLimit, 0), Math.floor(deposit * 0.9))
      : 0;
    const sEquity = Math.max(0, deposit - sLoan);
    const sInitCash = sEquity + 1000000;
    const sAnnualInt = sLoan * (eligibility.seoulInterestRate / 100);
    const sMonthlyInt = Math.round(sAnnualInt / 12);
    const sOpp = Math.round((sEquity * oppRate) / 12);
    const sMonthlyCash = sMonthlyInt + rent + 120000;
    const sTwoYearCost = Math.round((sAnnualInt + (rent + 120000) * 12) * 2 + 1000000);
    tracks.push({
      id: 'seoul_interest',
      name: '② 서울시 이자지원 전세 (P3)',
      persona: 'P3',
      eligible: sEligible,
      deposit,
      loan: sLoan,
      initCash: sInitCash,
      cashShortfall: Math.max(0, sInitCash - usableSeed),
      monthlyCash: sMonthlyCash,
      monthlyNetWithOpp: sMonthlyCash + sOpp,
      twoYearCost: sTwoYearCost,
      note: sEligible
        ? `추정 연 ${eligibility.seoulInterestRate.toFixed(2)}%(변동) · 대출 ${(sLoan / 10000).toLocaleString()}만 + 자기자본 ${(sEquity / 10000).toLocaleString()}만${rent > 0 ? ` + 월세 ${(rent / 10000).toLocaleString()}만` : ''} · 보증금 1.875억 초과 구간 유리`
        : `자격 미충족(이자지원 대출 0원) · ${byId.seoul_interest ? byId.seoul_interest.detail : '요건 미충족'}`,
    });

    // 3) 일반 원룸 월세 (1,000만 / 입력 월세 또는 60만 독립 시뮬) + 세액공제 실환급 반영 (P4/P5)
    const wDeposit = 10000000;
    const wRent = rent > 0 ? rent : 600000;
    const wolsePayroll =
      rent > 0 ? payroll : calculatePayrollAndTax({ ...input, monthlyRent: wRent });
    const wInitCash = wDeposit + 600000;
    const wMonthlyTaxRefund = Math.round(wolsePayroll.actualRentTotalRefund / 12);
    const wMonthlyCash = wRent + 80000;
    const wMonthlyNet = Math.max(0, wMonthlyCash - wMonthlyTaxRefund);
    const wAnnualNet = Math.max(0, wMonthlyCash * 12 - wolsePayroll.actualRentTotalRefund);
    const wTwoYearCost = Math.round(wAnnualNet * 2 + 600000);
    tracks.push({
      id: 'normal_wolse',
      name: '③ 일반 월세 + 세액공제 실환급 (P4·P5)',
      persona: 'P4',
      eligible: true,
      deposit: wDeposit,
      loan: 0,
      initCash: wInitCash,
      cashShortfall: Math.max(0, wInitCash - usableSeed),
      monthlyCash: wMonthlyCash,
      monthlyNetWithOpp: wMonthlyNet + Math.round((wDeposit * oppRate) / 12),
      twoYearCost: wTwoYearCost,
      note: `월세 ${(wRent / 10000).toLocaleString()}만+관리 8만 − 세액공제 실환급 연 ${wolsePayroll.actualRentTotalRefund.toLocaleString()}원(월 ${wMonthlyTaxRefund.toLocaleString()}원 · 명목 대비 연 ${wolsePayroll.wastedRentCredit.toLocaleString()}원 소멸)`,
    });

    // 4) 청년안심주택 특공 + 소액 버팀목 50% (P3·P11 — ※ 구 보증금 무이자 0%는 2025.7.1 신규 종료)
    const yEligible = byId.public_100 ? byId.public_100.status !== 'FAIL' : true;
    const yPublic120Ok = byId.public_120 ? byId.public_120.status !== 'FAIL' : false;
    const yDeposit = 80000000;
    const yRent = 450000;
    // Track ④는 자체 보증금 8,000만 기준이므로 사용자 입력 targetDeposit(>3억)으로 오염되지 않도록 별도 버팀목 자격 판정
    const yAge = Math.max(0, safeNum(input.age, 29));
    const yNetAsset = Math.max(0, safeNum(input.netAsset, 30000000));
    const yBeotimmokEligible =
      input.isHouseholder !== false &&
      yAge >= 19 &&
      yAge <= 34 &&
      eligibility.effectiveAnnualIncome <= 50000000 &&
      yNetAsset <= c.assetGeneral;
    const yLoan = yEligible && yBeotimmokEligible ? 40000000 : 0; // 자본 50% + 소액 버팀목 50%
    const yEquity = yDeposit - yLoan;
    const yInitCash = yEquity + 500000;
    const yAnnualInt = yLoan * (eligibility.beotimmokRate / 100);
    const yMonthlyInt = Math.round(yAnnualInt / 12);
    const yWolsePayroll = calculatePayrollAndTax({ ...input, monthlyRent: yRent });
    const yMonthlyTaxRefund = Math.round(yWolsePayroll.actualRentTotalRefund / 12);
    const yMonthlyCash = yMonthlyInt + yRent + 95000;
    const yMonthlyNet = Math.max(0, yMonthlyCash - yMonthlyTaxRefund);
    const yAnnualNet = Math.max(
      0,
      yAnnualInt + (yRent + 95000) * 12 - yWolsePayroll.actualRentTotalRefund
    );
    const yTwoYearCost = Math.round(yAnnualNet * 2 + 500000);
    tracks.push({
      id: 'youth_safe',
      name: '④ 청년안심주택 특공 + 소액 버팀목 50% (P3·P11)',
      persona: 'P3',
      eligible: yEligible,
      deposit: yDeposit,
      loan: yLoan,
      initCash: yInitCash,
      cashShortfall: Math.max(0, yInitCash - usableSeed),
      monthlyCash: yMonthlyCash,
      monthlyNetWithOpp: yMonthlyNet + Math.round((yEquity * oppRate) / 12),
      twoYearCost: yTwoYearCost,
      note: yEligible
        ? `예시 8,000만/45만+공용 9.5만(보증료 별도) · ※ 구 보증금 무이자(0%)는 2025.7.1 신규 종료(boardId=6253) → 자본 ${(yEquity / 10000).toLocaleString()}만+소액 버팀목 ${(yLoan / 10000).toLocaleString()}만(${eligibility.beotimmokRate.toFixed(2)}%)·세액환급 반영`
        : `자격 미충족(공공임대 100% 기준 초과 → 특공 1순위 불가${yPublic120Ok ? ', 단 120% 통과로 민간특공 2·3순위(110~120%) 별도 확인 가능' : ', 일반공급/민간임대 별도 확인'} · 구 무이자 2025.7.1 신규 종료)`,
    });

    // 5) 공공임대 청년 매입임대 3순위 (P1)
    const pEligible = byId.public_120 ? byId.public_120.status !== 'FAIL' : true;
    const pDeposit = 2000000;
    const pInitCash = pDeposit + 500000;
    const pMonthlyCash = 350000 + 60000;
    tracks.push({
      id: 'public_buy',
      name: '⑤ 청년 매입임대 3순위 (P1)',
      persona: 'P1',
      eligible: pEligible,
      deposit: pDeposit,
      loan: 0,
      initCash: pInitCash,
      cashShortfall: Math.max(0, pInitCash - usableSeed),
      monthlyCash: pMonthlyCash,
      monthlyNetWithOpp: pMonthlyCash + Math.round((pDeposit * oppRate) / 12),
      twoYearCost: Math.round(pMonthlyCash * 24 + 500000),
      note: pEligible
        ? '예시 200만/35만+관리 6만(시세 50%) · 초기현금 최소 · 당첨 대기 중 P7 브릿지 병행'
        : '자격 미충족(공공임대 120% 소득·연령·자산 기준 초과)',
    });

    // 6) 중소기업 법인 임차 사택 비과세 (P7)
    const corpSupportMonthly = 600000;
    const corpTaxableSim = calculatePayrollAndTax({
      ...input,
      annualBonus: Math.max(0, safeNum(input.annualBonus, 0)) + corpSupportMonthly * 12,
    });
    const employeeTaxInsSavedAnnual =
      (corpTaxableSim.insuranceAnnual - payroll.insuranceAnnual) +
      (corpTaxableSim.totalTaxBeforeRent - payroll.totalTaxBeforeRent);

    function calcEmployer4InsMonthly(taxableMonthlyVal) {
      const pBase =
        taxableMonthlyVal <= 0
          ? 0
          : Math.min(c.pensionMaxBase, Math.max(c.pensionMinBase, taxableMonthlyVal));
      const pension = floor10(pBase * c.pensionRate);
      const health = floor10(taxableMonthlyVal * c.healthRate);
      const care = floor10(health * c.careRateOfHealth);
      const emp = floor10(taxableMonthlyVal * 0.0115); // 사업주 고용보험(0.9%+0.25% 안고·직능, 우선지원대상기업)
      const industrial = floor10(taxableMonthlyVal * 0.0065); // 산재보험 사무·IT 평균 예시 0.65%
      return pension + health + care + emp + industrial;
    }

    const employer4InsSavedMonthly = Math.max(
      0,
      calcEmployer4InsMonthly(corpTaxableSim.taxableMonthly) -
        calcEmployer4InsMonthly(payroll.taxableMonthly)
    );
    const employerSavedAnnual = employer4InsSavedMonthly * 12 + corpSupportMonthly; // 1년+ 퇴직충당금 1개월분 포함
    const combinedSavedAnnual = employeeTaxInsSavedAnnual + employerSavedAnnual;

    tracks.push({
      id: 'corp_housing',
      name: '⑥ 법인 임차 사택 비과세 (P7)',
      persona: 'P7',
      eligible: true,
      deposit: 0,
      loan: 0,
      initCash: 100000,
      cashShortfall: Math.max(0, 100000 - usableSeed),
      monthlyCash: 80000, // 본인 관리비만 부담 가정
      monthlyNetWithOpp: 80000,
      twoYearCost: Math.round(80000 * 24 + 100000),
      note: `기존 연봉 외 월 60만 추가 복지 전제(산재 0.65% 예시): 근로자 ${employeeTaxInsSavedAnnual.toLocaleString()}원 + 회사 ${employerSavedAnnual.toLocaleString()}원 = 합산 연 ${combinedSavedAnnual.toLocaleString()}원 절감`,
      corpWinWin: {
        employeeSavedAnnual: employeeTaxInsSavedAnnual,
        employerSavedAnnual,
        combinedSavedAnnual,
      },
    });

    return {
      seedMoney,
      emergencyReserve,
      usableSeed,
      tracks,
    };
  }

  /**
   * 5. 여의도 × 선릉 출퇴근 비중 & 혼잡도 선호 기반 7대 권역 및 페르소나 추천 (P6·P9 기반)
   */
  const NEIGHBORHOODS = [
    {
      id: 'dangsan',
      name: '당산 · 선유도 (영등포구)',
      lines: '2호선 · 9호선 급행',
      ybdMin: 5,
      gbdMin: 29,
      ybdTransfers: 0,
      gbdTransfers: 1,
      ybdCongestion: 3.0,
      gbdCongestion: 4.0,
      congestionScore: 3.5,
      costScore: 3.0,
      transfers: '여의도 0회(9급 5분) / 선릉 1회(9급→선정릉 29분) 또는 2호선 0회(37분)',
      marketRent: '월 65~110만 / 전세 1.5~2.6억',
      caution:
        '당산역 9급 상선 혼잡 높음(여의도는 1정거장 단기). 포레나당산은 9호선 당산역이 아닌 영등포구청역 단지.',
      bestPersonas: ['P2', 'P3', 'P5', 'P6'],
    },
    {
      id: 'noryangjin',
      name: '노량진 · 상도 · 사당 (동작구)',
      lines: '1호선 · 4호선 · 9호선 급행',
      ybdMin: 5,
      gbdMin: 22,
      ybdTransfers: 0,
      gbdTransfers: 1,
      ybdCongestion: 4.5,
      gbdCongestion: 5.0,
      congestionScore: 4.8,
      costScore: 2.5,
      transfers: '여의도 0회(9급 5분) / 선릉 1회(9급→선정릉·도보/분당 22분)',
      marketRent: '월 50~85만 / 전세 1.2~2.5억',
      caution:
        '양방향 중앙 거점 최단급(노량진·동작). 단, 선릉행은 9급 최혼잡 구간(노량진 187%·동작 190%) 직접 탑승. 노량진 한강더퍼스트·더써밋 추가모집 모니터링 및 동작구(사당역 코브 등) 민간 청년안심주택 보증·경매 주의.',
      bestPersonas: ['P3', 'P6', 'P7', 'P1'],
    },
    {
      id: 'yeomchang',
      name: '염창 · 등촌 · 가양 (강서구)',
      lines: '9호선 급행 · 일반',
      ybdMin: 9,
      gbdMin: 31,
      ybdTransfers: 0,
      gbdTransfers: 1,
      ybdCongestion: 5.0,
      gbdCongestion: 5.0,
      congestionScore: 5.0,
      costScore: 2.0,
      transfers: '여의도 0회(9급 9분) / 선릉 1회(9급→선정릉 31분)',
      marketRent: '월 55~80만 / 전세 1.2~2.0억',
      caution:
        '버팀목 1.5억(보증금 1.8~2.0억) 주거용 오피스텔 가성비 우수. 출근 9급 극혼잡 → 등촌 일반열차 우회 및 강서구(등촌·화곡 등) 비아파트 126% 룰 정밀 검증 필수.',
      bestPersonas: ['P2', 'P3', 'P8', 'P6'],
    },
    {
      id: 'yeongdeungpo_gucheong',
      name: '영등포구청 · 문래 (영등포구)',
      lines: '2호선 · 5호선',
      ybdMin: 7,
      gbdMin: 33,
      ybdTransfers: 0,
      gbdTransfers: 0,
      ybdCongestion: 2.0,
      gbdCongestion: 2.5,
      congestionScore: 2.2,
      costScore: 3.0,
      transfers:
        '영등포구청역 기준 여의도 5호선 0회(7분) / 선릉 2호선 0회(32~36분 · 문래역은 여의도 1환승 11~13분 / 선릉 2호선 0회 32~36분)',
      marketRent: '월 55~110만 / 전세 1.6~2.8억',
      caution:
        '5호선 쾌적·인프라 우수. 영등포구청역 포레나당산(공공 87·민간 409) 재공급 주목.',
      bestPersonas: ['P2', 'P3', 'P6'],
    },
    {
      id: 'wangsimni',
      name: '왕십리 · 행당 (성동구)',
      lines: '2호선 · 5호선 · 수인분당선',
      ybdMin: 30,
      gbdMin: 12,
      ybdTransfers: 0,
      gbdTransfers: 0,
      ybdCongestion: 1.8,
      gbdCongestion: 1.2,
      congestionScore: 1.5,
      costScore: 3.5,
      transfers:
        '왕십리역 기준 양방향 무환승(여의도 5호선 30~35분 / 선릉 수인분당선 11~12분 · 행당역은 선릉 1환승 20~25분)',
      marketRent: '월 55~120만 / 전세 1.8~3.0억',
      caution:
        '9호선 지옥철 완전 회피 + 수인분당선 대부분 왕십리 시발. 청년안심 청아진·라봄성동 공고 모니터링.',
      bestPersonas: ['P5', 'P6', 'P3', 'P9'],
    },
    {
      id: 'sillim',
      name: '신림 · 봉천 · 벤처 (관악구)',
      lines: '2호선 · 신림선',
      ybdMin: 24,
      gbdMin: 20,
      ybdTransfers: 1.5,
      gbdTransfers: 0,
      ybdCongestion: 3.5,
      gbdCongestion: 3.5,
      congestionScore: 3.5,
      costScore: 1.0,
      transfers:
        '선릉 2호선 0회(20분) / 여의도 신림선→샛강·9일반 1~2회(※ 봉천·낙성대는 신림선 미정차로 여의도 2환승 28~35분)',
      marketRent: '월 45~65만 / 전세 1.0~1.8억',
      caution:
        '샛강역 9호선 급행 미정차(일반 전용) · 봉천·낙성대 신림선 미정차 주의. 서울 최상위 가성비·매입임대·월세지원(4구간 15%)·원룸텔 브릿지 유리(다가구·빌라 P8 126% 점검 필수).',
      bestPersonas: ['P1', 'P4', 'P7', 'P8'],
    },
    {
      id: 'seonjeongneung',
      name: '선정릉 · 선릉 · 역삼 (강남구)',
      lines: '9호선 급행 · 수인분당선',
      ybdMin: 19,
      gbdMin: 6,
      ybdTransfers: 0,
      gbdTransfers: 0,
      ybdCongestion: 3.5,
      gbdCongestion: 2.0,
      congestionScore: 3.0,
      costScore: 5.0,
      transfers: '선릉 1정거장(2분) 또는 도보 10~18분 / 여의도 9호선 0회(19분)',
      marketRent:
        '일반 월 90~150만+ / 전세 2.5~3.5억+ (공공임대 월 30.9만 vs 강남 민간 특공 월 70~110만 추정)',
      caution:
        '일반 시세는 예산 초과 · 9호선 하선 개편 전 추정 192.5%→172.1%, 2026.11.16 개편 후 4일 실측 188%→156%(잠정) 주의. 삼성동 마에스트로 등 공공임대(월 30.9만)와 강남 민간 특공(월 70~110만 추정·소득 100% 경계)은 부담 격차가 크므로 공고별 구분 필수.',
      bestPersonas: ['P3', 'P6'],
    },
  ];

  function recommendNeighborhoodsAndPersonas(input, eligibility) {
    input = input || {};
    const c = getConst(safeNum(input.baseYear, 2026));
    const ybdWeightPct = Math.max(0, Math.min(100, safeNum(input.ybdWeightPct, 50)));
    const ybdW = ybdWeightPct / 100;
    const gbdW = 1 - ybdW;
    const priority = input.commutePriority || 'balanced'; // balanced | no_congestion | low_cost
    const seedMoney = Math.max(0, safeNum(input.seedMoney, 30000000));
    const targetDeposit = Math.max(0, safeNum(input.targetDeposit, 180000000));
    const joinTiming = input.joinTiming || '2026_hired_full';
    const cofix = Math.max(0, safeNum(input.cofix, c.defaultCofix));

    const seoulRateDynamic =
      eligibility && Number.isFinite(eligibility.seoulInterestRate)
        ? eligibility.seoulInterestRate
        : Number(Math.max(1.0, cofix + 1.45 - 2.0).toFixed(2));
    const beotimmokRateDynamic =
      eligibility && Number.isFinite(eligibility.beotimmokRate)
        ? eligibility.beotimmokRate
        : 2.6;

    let effectiveAnnualIncome;
    if (eligibility && Number.isFinite(eligibility.effectiveAnnualIncome)) {
      effectiveAnnualIncome = eligibility.effectiveAnnualIncome;
    } else if (joinTiming === 'pre_hire') {
      effectiveAnnualIncome = 0;
    } else {
      const gross =
        Math.max(0, safeNum(input.annualSalary, 0)) +
        Math.max(0, safeNum(input.annualBonus, 0));
      const meal = Math.max(0, Math.min(200000, safeNum(input.mealNonTaxMonthly, 200000)));
      effectiveAnnualIncome = Math.max(0, gross - meal * 12);
    }

    const incomeOver50M = effectiveAnnualIncome > 50000000;
    const beotimmokEligible = eligibility
      ? eligibility.beotimmokStatus !== 'FAIL'
      : !incomeOver50M;

    const ranked = NEIGHBORHOODS.map((n) => {
      const weightedMin = Number((n.ybdMin * ybdW + n.gbdMin * gbdW).toFixed(1));
      const weightedCongestion = n.ybdCongestion * ybdW + n.gbdCongestion * gbdW;
      const weightedTransfers = n.ybdTransfers * ybdW + n.gbdTransfers * gbdW;
      let rawPenalty;
      if (priority === 'no_congestion') {
        rawPenalty =
          weightedMin * 0.85 +
          weightedCongestion * 6.5 +
          weightedTransfers * 6.0 +
          n.costScore * 2.0;
      } else if (priority === 'low_cost') {
        rawPenalty = weightedMin * 0.75 + weightedCongestion * 1.0 + n.costScore * 7.5;
      } else {
        rawPenalty =
          weightedMin +
          weightedCongestion * 2.2 +
          weightedTransfers * 2.0 +
          n.costScore * 4.5;
      }
      rawPenalty = Number(rawPenalty.toFixed(3));
      const score = Math.max(10, Math.round(100 - rawPenalty * 1.15));
      return { ...n, weightedMin, rawPenalty, score };
    }).sort((a, b) => a.rawPenalty - b.rawPenalty || a.weightedMin - b.weightedMin);

    // 추천 페르소나 우선순위
    const personaRecs = [];
    const pushed = new Set();
    function addRec(id, badge, reason) {
      if (pushed.has(id)) return;
      pushed.add(id);
      personaRecs.push({ id, badge, reason, file: PERSONA_FILES[id] });
    }

    if (incomeOver50M) {
      // 연 5,000만 초과 시 P9 최우선 승격 및 P2 제외
      addRec(
        'P9',
        '최우선 전환 · 연 5,000만 초과',
        `과세소득 ${(effectiveAnnualIncome / 10000).toLocaleString()}만 원으로 청년버팀목·서울시 이자지원(연 5,000만) 기준 초과 → 연봉인상·이직 손익분기·시중 전세대출·결혼/미리내집 전략 최우선 적용.`
      );
      if (joinTiming === 'pre_hire' || joinTiming === '2026_under_1m') {
        addRec(
          'P7',
          '입사 초기 병행',
          '입사 초기 만근 전 공백기 브릿지(원룸텔·법인사택 비과세) 점검.'
        );
      }
      addRec(
        'P5',
        '절세·자산형성',
        '청년주택드림 청약(연 7,000만 이하)·중기 패키지(해당 시)·장기근속 특공으로 5년 내집마련 자금 가속.'
      );
      addRec(
        'P8',
        '계약 전 필수',
        '전세·반전세·민간 청년안심주택 계약 전 126%·60%·다가구·신탁·임대보증금보증 검증 매뉴얼.'
      );
    } else {
      if (joinTiming === 'pre_hire' || joinTiming === '2026_under_1m') {
        addRec(
          'P7',
          '최우선 선행',
          '입사 전~재직 1개월 미만 구간: 만근 급여명세서·공공임대 입주 전 2~6개월 브릿지(원룸텔·법인사택)와 생애1회 지원 보존 필수.'
        );
      }

      if (seedMoney < 15000000) {
        addRec(
          'P4',
          '종잣돈 1,500만 미만',
          '입사 전 무소득 타이밍 전세임대 1.2억 + 입사 후 서울시 월세(240만)·이사비(40만) 조합 최적.'
        );
        addRec(
          'P1',
          '최저 주거비 병행',
          'SH/LH 청년 매입임대 3순위·행복주택·일자리연계형 매 회차 청약으로 월 30~41만 원 압축.'
        );
      } else if (targetDeposit > 187500000) {
        addRec(
          'P3',
          '보증금 1.875억 초과 최적',
          `청년안심주택(소액 버팀목·서울시 이자지원 — ※ 구 무이자 25.7.1 신규종료) 또는 서울시 이자지원(최대 2억·90%·추정 연 ${seoulRateDynamic.toFixed(2)}%, COFIX ${cofix.toFixed(2)}%)으로 버팀목 한도(1.5억) 초과 신축 역세권 진입 최적.`
        );
        if (beotimmokEligible && seedMoney >= 36000000) {
          addRec(
            'P2',
            '버팀목 비교 대안',
            `청년전용 버팀목(연 ${beotimmokRateDynamic.toFixed(2)}%, 최대 1.5억) 활용 시 추가 자기자본 필요 — 보증금 1.8~2.0억 구간으로 하향 시 고정 저금리 유리.`
          );
        }
        addRec(
          'P5',
          '5년 내집마련',
          '중기 90% 감면·우대저축공제·드림청약(월 25만)·중기 장기근속 특공으로 5년 자금 구축.'
        );
      } else if (seedMoney < 36000000) {
        addRec(
          'P3',
          '종잣돈 1,500~3,600만',
          `청년안심주택(소액 버팀목·서울시 이자지원 — ※ 구 무이자 25.7.1 신규종료) 또는 서울시 이자지원(최대 2억·90%·추정 연 ${seoulRateDynamic.toFixed(2)}%, COFIX ${cofix.toFixed(2)}%)으로 신축 역세권 진입 최적.`
        );
        addRec(
          'P1',
          '공공임대 병행',
          '보증금 3,700~5,500만 원대 청년안심 공공·행복주택·매입임대 청약 병행.'
        );
      } else if (seedMoney < 45000000) {
        if (beotimmokEligible) {
          addRec(
            'P2',
            '종잣돈 3,600만 이상 · 버팀목 진입권',
            `청년전용 버팀목(연 ${beotimmokRateDynamic.toFixed(2)}%, 최대 1.5억)으로 1.8억 전세 자기자본(20%=3,600만) 즉시 진입 가능 + HUG 보증료 40만 환급.`
          );
        }
        addRec(
          'P3',
          '신축·이자지원 병행',
          `청년안심주택(소액 버팀목·서울시 이자지원 — ※ 구 무이자 25.7.1 신규종료) 또는 서울시 이자지원(최대 2억·90%·추정 연 ${seoulRateDynamic.toFixed(2)}%, COFIX ${cofix.toFixed(2)}%) 비교 선택.`
        );
        addRec(
          'P1',
          '공공임대 병행',
          '보증금 3,700~5,500만 원대 청년안심 공공·행복주택 보증금 조달 가능권.'
        );
      } else {
        if (beotimmokEligible) {
          addRec(
            'P2',
            '종잣돈 4,500만 이상',
            `청년전용 버팀목(연 ${beotimmokRateDynamic.toFixed(2)}%, 최대 1.5억)으로 1.8억~2.0억 전세 즉시 독립 + HUG 보증료 40만 환급.`
          );
        } else {
          addRec(
            'P3',
            '버팀목 외 대안',
            `청년안심주택 또는 서울시 이자지원(추정 연 ${seoulRateDynamic.toFixed(2)}%, COFIX ${cofix.toFixed(2)}%)·일반 전세대출 조합 검토.`
          );
        }
        addRec(
          'P5',
          '5년 내집마련',
          '중기 90% 감면·우대저축공제·드림청약(월 25만)·중기 장기근속 특공으로 5년 1.8~2.1억 구축.'
        );
      }

      addRec(
        'P8',
        '계약 전 필수',
        '전세·반전세·민간 청년안심주택 계약 전 126%·60%·다가구·신탁·임대보증금보증 검증 매뉴얼.'
      );
      addRec(
        'P9',
        '1~5년 차 대비',
        '연봉 5,000만 돌파 연장·중기 퇴사/이직 손익분기(5,278~5,796만)·결혼 미리내집 전환 로드맵.'
      );
    }

    return { neighborhoods: ranked, personaRecs };
  }

  /**
   * 6. 대한민국 청년 주거·금융·세제 정책 전수 커버리지 완결성 증명 원장 (2차 적대적 재감사 111건)
   * 원문: COVERAGE_COMPLETENESS_PROOF.md (기준일 2026-12-20, 5대 계층 × 6대 수단 = 30셀)
   */
  const COVERAGE_PROOF_META = {
    baseDate: '2026-12-20',
    totalPolicies: 111,
    counts: {
      S: 28,
      DELTA: 41,
      DELTA_NEW: 33,
      DELTA_UP: 8,
      E: 42,
      eligiblePool: 69,
    },
    pass1Total: 92,
    pass1EligibleFound: 58,
    structuralZeroCount: 9,
    recall: {
      personasP1P9Pct: 40.58,
      repoBeforePct: 52.17,
      pass1SoloPct: 84.06,
      pass2ClosedPct: 100.0,
    },
    layers: {
      L1: 'L1 중앙부처·기금·3대세법',
      L2: 'L2 주거·서민 공기업·보증',
      L3: 'L3 서울특별시',
      L4: 'L4 8대 통근권 자치구',
      L5: 'L5 근로자·중기·장학기관',
    },
    instruments: {
      I1: 'I1 현물·공급',
      I2: 'I2 융자·이자',
      I3: 'I3 보증·환급',
      I4: 'I4 현금·자산·교통',
      I5: 'I5 조세·비과세',
      I6: 'I6 법률·안전·인프라',
    },
    structuralZeroReasons: {
      'L2:I4': '공기업 정관·고유업무 범위(현금 복지바우처 미발행)',
      'L2:I5': '헌법 제59조 조세법률주의(세법 감면 국회 전속)',
      'L2:I6': '공기업 정관·고유업무 범위(자치구 방범인프라 미발행)',
      'L3:I5': '헌법 제59조 조세법률주의(지자체 독자 세법 감면 불가)',
      'L4:I3': '기초자치단체 전세·반환보증 발행 권한 부재',
      'L4:I5': '헌법 제59조 조세법률주의(기초지자체 세법 감면 불가)',
      'L5:I1': '근로·장학 유관기관 법정 직무 범위(주택 현물공급 미수행)',
      'L5:I3': '근로·장학 유관기관 법정 직무 범위(전세보증 발행 불가)',
      'L5:I6': '근로·장학 유관기관 법정 직무 범위(주거 방범인프라 미수행)',
    },
    residualBoundaries: [
      {
        code: 'ε1',
        title: '사내 비공개 복지 (기업 취업규칙·복리후생 내규)',
        cause: '개별 중소기업의 사택·주택자금 저리대여·사내/공동근로복지기금·식대 분리 여부는 외부 공공 원장에 미등재',
        protocol: '입사 첫 주 필수 행정 3문항(식대 분리·중소기업확인서/업종·취업규칙) → 수습 종료 3개월 후 협약·건의 3문항(사택/복지기금·우대저축공제·복지플랫폼) 2단계 HR 체크리스트로 폐쇄',
      },
      {
        code: 'ε2',
        title: '기준일(2026-12-20) 이후 하위 시행령·추경·신규 공고',
        cause: '2026-12-02 국회 통과 세법 하위 시행령 세부기준, 2027 본예산(더드림집+ 관리비 월 8만)·8대 자치구 2027 정원·공고는 미래 사건',
        protocol: 'SH·LH·청약홈 SMS/알림톡 + 서울주거포털·씽글벙글 서울·거주 구청 카카오톡 채널 Push 구독 + HUG 든든전세 격주 5분 점검 + 연 4회 시즌 캘린더로 폐쇄',
      },
      {
        code: 'ε3',
        title: '민간 시중·인터넷은행 한시 특판 및 카드 제휴 프로모션',
        cause: '카카오·케이·토스·시중은행의 한시 가산금리 할인·보증료 대납 및 K-패스 제휴카드 할인은 수시 개폐',
        protocol: '대출 실행 D-45 시점 은행연합회 소비자포털·금융비교 플랫폼 + 주거래·인터넷은행 3사 가심사 비교로 폐쇄',
      },
    ],
  };

  const POLICY_UNIVERSE_LEDGER = [
    {
      "id": "#01",
      "num": 1,
      "layer": "L1",
      "instrument": "I2",
      "name": "청년전용 버팀목전세자금 (+중소기업 우대 0.3%p)",
      "status": "S",
      "statusLabel": "[S]",
      "tier": null,
      "detail": "연소득 5,000만·순자산 3.45억 이하, 만 19~34세, 한도 1.5억(80%), 연 2.6%(2.9%-0.3%p) → 여유 통과",
      "docLinks": [
        {
          "label": "P2",
          "href": "../personas/P02_자력전세독립_청년버팀목_중기우대형.md"
        },
        {
          "label": "R01",
          "href": "../research/01_전세대출.md"
        }
      ],
      "portalUrl": "https://nhuf.molit.go.kr/FP/FP05/FP0502/FP05020301.jsp",
      "portalLabel": "주택도시기금"
    },
    {
      "id": "#02",
      "num": 2,
      "layer": "L1",
      "instrument": "I2",
      "name": "버팀목전세자금 (일반형)",
      "status": "S",
      "statusLabel": "[S]",
      "tier": null,
      "detail": "연소득 5,000만·순자산 3.45억 이하, 만 34세 초과 후 후속 활용 가능 → 적격(후속)",
      "docLinks": [
        {
          "label": "R01",
          "href": "../research/01_전세대출.md"
        }
      ],
      "portalUrl": "https://nhuf.molit.go.kr/FP/FP05/FP0501/FP0501.jsp",
      "portalLabel": "주택도시기금"
    },
    {
      "id": "#03",
      "num": 3,
      "layer": "L1",
      "instrument": "I2",
      "name": "청년전용 보증부월세대출",
      "status": "DELTA_UP",
      "statusLabel": "[Δ-보강]",
      "tier": "Tier 2",
      "detail": "연소득 5,000만·순자산 3.45억↓, 전용 60㎡↓·보증금 6,500만·월세 70만↓. 보증금 4,500만(연 1.3%, LTV 70%↓) + 월세 1,200만(연 0~1.0%, 합계 80%↓; 1년 미만 재직자 2,000만↓ 제한 가능) → 적격 (P1~P9 누락)",
      "docLinks": [
        {
          "label": "R03",
          "href": "../research/03_월세지원.md"
        }
      ],
      "portalUrl": "https://nhuf.molit.go.kr/FP/FP05/FP0502/FP05020701.jsp",
      "portalLabel": "주택도시기금"
    },
    {
      "id": "#04",
      "num": 4,
      "layer": "L1",
      "instrument": "I2",
      "name": "주거안정월세대출 (일반형 / 우대형 분기)",
      "status": "DELTA_UP",
      "statusLabel": "[Δ-보강]",
      "tier": "Tier 2",
      "detail": "2026 라이브 기준 최대 1,440만 원(월 60만×24개월). 우대형 사회초년생(연 4,000만↓)은 소거, 일반형(연 5,000만↓·연 1.8%)은 통과",
      "docLinks": [
        {
          "label": "P4",
          "href": "../personas/P04_입사전후타이밍_전세임대_월세현금지원형.md"
        }
      ],
      "portalUrl": "https://nhuf.molit.go.kr/FP/FP05/FP0502/FP05020201.jsp",
      "portalLabel": "주택도시기금"
    },
    {
      "id": "#05",
      "num": 5,
      "layer": "L1",
      "instrument": "I2",
      "name": "중소기업취업청년 전월세보증금대출 (중기청 100%)",
      "status": "E",
      "statusLabel": "[E]",
      "tier": null,
      "detail": "폐지·통합: nhuf.molit.go.kr 개인상품 목록에서 공식 삭제. 청년버팀목 중기 우대(0.3%p)로 통합",
      "docLinks": [
        {
          "label": "P2",
          "href": "../personas/P02_자력전세독립_청년버팀목_중기우대형.md"
        },
        {
          "label": "R01",
          "href": "../research/01_전세대출.md"
        }
      ],
      "portalUrl": "https://nhuf.molit.go.kr/FP/FP05/FP0501/FP0501.jsp",
      "portalLabel": "주택도시기금"
    },
    {
      "id": "#06",
      "num": 6,
      "layer": "L1",
      "instrument": "I2",
      "name": "신혼부부전용 전세자금대출",
      "status": "E",
      "statusLabel": "[E]",
      "tier": null,
      "detail": "생애요건(미혼): 혼인 7년 이내·결혼예정자 전용. 현재 프로필 소거 (향후 결혼 시 P9 전환)",
      "docLinks": [
        {
          "label": "P9",
          "href": "../personas/P09_연봉인상_이직퇴사_결혼미리내집_생애변수형.md"
        },
        {
          "label": "R08",
          "href": "../research/08_총비용_세금_생애시나리오.md"
        }
      ],
      "portalUrl": "https://nhuf.molit.go.kr/FP/FP05/FP0501/FP0501.jsp",
      "portalLabel": "주택도시기금"
    },
    {
      "id": "#07",
      "num": 7,
      "layer": "L1",
      "instrument": "I2",
      "name": "신생아 특례 버팀목대출",
      "status": "E",
      "statusLabel": "[E]",
      "tier": null,
      "detail": "생애요건(무자녀): 대출접수일 기준 2년 내 출산·입양 가구 전용. 현재 프로필 소거 (P9 연계)",
      "docLinks": [
        {
          "label": "P9",
          "href": "../personas/P09_연봉인상_이직퇴사_결혼미리내집_생애변수형.md"
        },
        {
          "label": "R08",
          "href": "../research/08_총비용_세금_생애시나리오.md"
        }
      ],
      "portalUrl": "https://nhuf.molit.go.kr/FP/FP05/FP0501/FP0501.jsp",
      "portalLabel": "주택도시기금"
    },
    {
      "id": "#08",
      "num": 8,
      "layer": "L1",
      "instrument": "I2",
      "name": "주거취약계층 이주지원 버팀목전세자금",
      "status": "E",
      "statusLabel": "[E]",
      "tier": null,
      "detail": "특수요건: 쪽방·고시원·반지하 등 비정상거처 3개월 이상 거주 후 공공·민간 이주 대상자 전용",
      "docLinks": [],
      "portalUrl": "https://nhuf.molit.go.kr/FP/FP05/FP0501/FP0501.jsp",
      "portalLabel": "주택도시기금"
    },
    {
      "id": "#09",
      "num": 9,
      "layer": "L1",
      "instrument": "I2",
      "name": "전세피해 임차인 버팀목 3종 (신규·대환·최우선변제금)",
      "status": "E",
      "statusLabel": "[E]",
      "tier": null,
      "detail": "비상전용: 전세사기피해자 결정·임차권등기 피해 임차인 전용. 현재 비피해자 소거 (사고 시 P8 연계)",
      "docLinks": [
        {
          "label": "P8",
          "href": "../personas/P08_전세사기방어_권리분석_보증법률실전형.md"
        },
        {
          "label": "R06",
          "href": "../research/06_계약실무_대출심사.md"
        }
      ],
      "portalUrl": "https://nhuf.molit.go.kr/FP/FP05/FP0501/FP0501.jsp",
      "portalLabel": "주택도시기금"
    },
    {
      "id": "#10",
      "num": 10,
      "layer": "L1",
      "instrument": "I2",
      "name": "갱신만료 임차인 지원 버팀목전세자금",
      "status": "E",
      "statusLabel": "[E]",
      "tier": null,
      "detail": "특수요건: 계약갱신청구권 사용 후 만료·5% 초과 증액 갱신 임차인 전용. 신규 독립 해당 없음",
      "docLinks": [],
      "portalUrl": "https://nhuf.molit.go.kr/FP/FP05/FP0501/FP0501.jsp",
      "portalLabel": "주택도시기금"
    },
    {
      "id": "#11",
      "num": 11,
      "layer": "L1",
      "instrument": "I2",
      "name": "뉴:홈 전용 버팀목 대출 (6년 분양전환)",
      "status": "E",
      "statusLabel": "[E]",
      "tier": null,
      "detail": "기한도과: nhuf.molit.go.kr 원문상 2026.8.25 이전 입주자모집공고 사업장 한정. 신규 청약자 소거",
      "docLinks": [],
      "portalUrl": "https://nhuf.molit.go.kr/FP/FP05/FP0501/FP0501.jsp",
      "portalLabel": "주택도시기금"
    },
    {
      "id": "#12",
      "num": 12,
      "layer": "L1",
      "instrument": "I2",
      "name": "청년 주택드림 디딤돌 대출",
      "status": "S",
      "statusLabel": "[S]",
      "tier": null,
      "detail": "미혼 연소득 7,000만 이하(2026.10 상향), 드림청약통장 1년·1,000만 납입 후 분양 당첨 연계(최대 3억·연 2.2~3.5%, 본 구간 3.35~3.50%) → 적격",
      "docLinks": [
        {
          "label": "P5",
          "href": "../personas/P05_중소기업풀패키지_절세_5년내집마련형.md"
        },
        {
          "label": "R04",
          "href": "../research/04_내집마련.md"
        }
      ],
      "portalUrl": "https://nhuf.molit.go.kr/FP/FP05/FP0501/FP0501.jsp",
      "portalLabel": "주택도시기금"
    },
    {
      "id": "#13",
      "num": 13,
      "layer": "L1",
      "instrument": "I2",
      "name": "내집마련 디딤돌대출 (만 30세 단독세대주)",
      "status": "S",
      "statusLabel": "[S]",
      "tier": null,
      "detail": "연소득 6,000만(생애최초 7,000만)·순자산 5.11억 이하. 만 30세 미만 단독 제외 → 2027년 생일 만 30세 해금",
      "docLinks": [
        {
          "label": "P5",
          "href": "../personas/P05_중소기업풀패키지_절세_5년내집마련형.md"
        },
        {
          "label": "R04",
          "href": "../research/04_내집마련.md"
        }
      ],
      "portalUrl": "https://nhuf.molit.go.kr/FP/FP05/FP0503/FP05030101.jsp",
      "portalLabel": "주택도시기금"
    },
    {
      "id": "#14",
      "num": 14,
      "layer": "L1",
      "instrument": "I2",
      "name": "오피스텔구입자금대출",
      "status": "E",
      "statusLabel": "[E]",
      "tier": null,
      "detail": "연령·실효제약 (2차 재분류): nhuf.molit.go.kr 라이브 원문 기준 일반 한도 7,000만 원(다자녀 7,500만)·연 3.1%, 전용 60㎡ 이하 · 매매가 1억 5,000만 원 이하 한정 + 만 30세 미만 단독 제외(2026.12 불가) & 서울 1.5억↓ 물량 사실상 부재 (#18과 동일 기준 소거)",
      "docLinks": [],
      "portalUrl": "https://nhuf.molit.go.kr/FP/FP05/FP0503/FP05030501.jsp",
      "portalLabel": "주택도시기금"
    },
    {
      "id": "#15",
      "num": 15,
      "layer": "L1",
      "instrument": "I2",
      "name": "신혼부부전용 구입자금 & 신혼희망타운 전용 대출",
      "status": "E",
      "statusLabel": "[E]",
      "tier": null,
      "detail": "생애요건(미혼): 혼인 7년 이내 신혼부부·예비신혼부부·한부모 전용",
      "docLinks": [
        {
          "label": "P9",
          "href": "../personas/P09_연봉인상_이직퇴사_결혼미리내집_생애변수형.md"
        }
      ],
      "portalUrl": "https://nhuf.molit.go.kr/FP/FP05/FP0501/FP0501.jsp",
      "portalLabel": "주택도시기금"
    },
    {
      "id": "#16",
      "num": 16,
      "layer": "L1",
      "instrument": "I2",
      "name": "신생아 특례 디딤돌대출",
      "status": "E",
      "statusLabel": "[E]",
      "tier": null,
      "detail": "생애요건(무자녀): 2년 내 출산·입양 가구 전용 (출산 시 P9 연계)",
      "docLinks": [
        {
          "label": "P9",
          "href": "../personas/P09_연봉인상_이직퇴사_결혼미리내집_생애변수형.md"
        },
        {
          "label": "R04",
          "href": "../research/04_내집마련.md"
        }
      ],
      "portalUrl": "https://nhuf.molit.go.kr/FP/FP05/FP0501/FP0501.jsp",
      "portalLabel": "주택도시기금"
    },
    {
      "id": "#17",
      "num": 17,
      "layer": "L1",
      "instrument": "I2",
      "name": "전세사기피해자 전용 디딤돌 대출",
      "status": "E",
      "statusLabel": "[E]",
      "tier": null,
      "detail": "비상전용: 전세사기피해자의 피해주택 경락·신규 구입 전용",
      "docLinks": [],
      "portalUrl": "https://nhuf.molit.go.kr/FP/FP05/FP0501/FP0501.jsp",
      "portalLabel": "주택도시기금"
    },
    {
      "id": "#18",
      "num": 18,
      "layer": "L1",
      "instrument": "I2",
      "name": "수익공유형 · 손익공유형 모기지",
      "status": "E",
      "statusLabel": "[E]",
      "tier": null,
      "detail": "연령·실효제약: 만 30세 미만 단독세대주 제외(2026.12 현재 불가) 및 서울 6억 이하 아파트 물량 극소",
      "docLinks": [],
      "portalUrl": "https://nhuf.molit.go.kr/FP/FP05/FP0501/FP0501.jsp",
      "portalLabel": "주택도시기금"
    },
    {
      "id": "#19",
      "num": 19,
      "layer": "L1",
      "instrument": "I2",
      "name": "뉴:홈 전용 디딤돌 대출 (토지임대부 분양주택)",
      "status": "E",
      "statusLabel": "[E]",
      "tier": null,
      "detail": "기한도과: nhuf.molit.go.kr 원문상 2026.8.25 이전 입주자모집공고 사업장 한정. 신규 청약자 소거",
      "docLinks": [],
      "portalUrl": "https://nhuf.molit.go.kr/FP/FP05/FP0501/FP0501.jsp",
      "portalLabel": "주택도시기금"
    },
    {
      "id": "#20",
      "num": 20,
      "layer": "L1",
      "instrument": "I2",
      "name": "기타 기금 4종 (재해주택복구·부도임대 경락/퇴거·사업자대환)",
      "status": "E",
      "statusLabel": "[E]",
      "tier": null,
      "detail": "특수요건: 자연재해 피해자·부도공공임대 임차인·분양전 사업자대출 대환 대상자 전용",
      "docLinks": [],
      "portalUrl": "https://nhuf.molit.go.kr/FP/FP05/FP0501/FP0501.jsp",
      "portalLabel": "주택도시기금"
    },
    {
      "id": "#21",
      "num": 21,
      "layer": "L1",
      "instrument": "I1",
      "name": "뉴:홈 공공분양 (청년 특별공급·나눔/선택/일반형)",
      "status": "S",
      "statusLabel": "[S]",
      "tier": null,
      "detail": "만 19~39세 미혼 무주택 청년, 소득 140% 이하 → 적격 (5년 내집마련 핵심)",
      "docLinks": [
        {
          "label": "P5",
          "href": "../personas/P05_중소기업풀패키지_절세_5년내집마련형.md"
        },
        {
          "label": "R04",
          "href": "../research/04_내집마련.md"
        }
      ],
      "portalUrl": "https://www.applyhome.co.kr",
      "portalLabel": "청약홈"
    },
    {
      "id": "#22",
      "num": 22,
      "layer": "L1",
      "instrument": "I1",
      "name": "중소기업 장기근속자 주택 우선공급 (중기부 산학인)",
      "status": "S",
      "statusLabel": "[S]",
      "tier": null,
      "detail": "중소기업 5년 이상(동일기업 3년) 재직 무주택 근로자 민영·국민주택 특별공급 → 적격(장기트랙)",
      "docLinks": [
        {
          "label": "P5",
          "href": "../personas/P05_중소기업풀패키지_절세_5년내집마련형.md"
        },
        {
          "label": "P9",
          "href": "../personas/P09_연봉인상_이직퇴사_결혼미리내집_생애변수형.md"
        }
      ],
      "portalUrl": "https://www.smes.go.kr/sanhakin",
      "portalLabel": "중기부 산학인"
    },
    {
      "id": "#23",
      "num": 23,
      "layer": "L1",
      "instrument": "I1",
      "name": "공공지원 민간임대주택 청년 특별공급",
      "status": "DELTA_NEW",
      "statusLabel": "[Δ-신규]",
      "tier": "Tier 2",
      "detail": "만 19~39세 미혼 무주택 청년, 본인 소득 140% 이하(2026 1인 5,338,708원), 시세 85% 이하 → 적격",
      "docLinks": [],
      "portalUrl": "https://www.applyhome.co.kr",
      "portalLabel": "청약홈"
    },
    {
      "id": "#24",
      "num": 24,
      "layer": "L1",
      "instrument": "I1",
      "name": "민영주택 생애최초 1인가구 특별공급 (「주택공급에 관한 규칙」 §43)",
      "status": "DELTA_NEW",
      "statusLabel": "[Δ-신규]",
      "tier": "Tier 3",
      "detail": "2차 신규: 미혼 1인가구 전용 60㎡ 이하, 소득 160% 이하(6,101,381원)(초과 시 부동산 자산 추첨), 소득세 통산 5년 납부(감면 0원 연도 포함) 충족 시 해금 → 조건부 적격(중장기 출구)",
      "docLinks": [],
      "portalUrl": "https://www.applyhome.co.kr",
      "portalLabel": "청약홈"
    },
    {
      "id": "#25",
      "num": 25,
      "layer": "L1",
      "instrument": "I4",
      "name": "청년 주택드림 청약통장 (가입 및 우대금리 4.5%)",
      "status": "S",
      "statusLabel": "[S]",
      "tier": null,
      "detail": "2026.11.30 확대 시행 연소득 7,000만 원 이하 가입 통과 (월 최대 100만 납입) → 적격",
      "docLinks": [
        {
          "label": "P5",
          "href": "../personas/P05_중소기업풀패키지_절세_5년내집마련형.md"
        },
        {
          "label": "R04",
          "href": "../research/04_내집마련.md"
        }
      ],
      "portalUrl": "https://nhuf.molit.go.kr/FP/FP05/FP0501/FP0501.jsp",
      "portalLabel": "주택도시기금"
    },
    {
      "id": "#26",
      "num": 26,
      "layer": "L1",
      "instrument": "I4",
      "name": "청년미래적금 (2026.06 출시 · 2027 예산 중기 우대형 15% 확정)",
      "status": "S",
      "statusLabel": "[S]",
      "tier": null,
      "detail": "3년 만기·월 최대 50만 납입·이자비과세. 2026.12.2 국회 확정 2027 예산(1.4조): 일반형 소득요건 폐지(정부기여금 6%, 월 3만·3년 108만), 중소기업 신규취업자 우대형(29개월 유지)은 12%→15% 상향(기존 가입자 소급 · 월 7.5만·3년 270만, 지방 중기 25% 신설) → 적격(핵심)",
      "docLinks": [
        {
          "label": "P1",
          "href": "../personas/P01_최저주거비_공공임대_중기전용주택형.md"
        },
        {
          "label": "P5",
          "href": "../personas/P05_중소기업풀패키지_절세_5년내집마련형.md"
        },
        {
          "label": "R04",
          "href": "../research/04_내집마련.md"
        }
      ],
      "portalUrl": "https://www.kinfa.or.kr",
      "portalLabel": "서민금융진흥원"
    },
    {
      "id": "#27",
      "num": 27,
      "layer": "L1",
      "instrument": "I4",
      "name": "청년도약계좌",
      "status": "E",
      "statusLabel": "[E]",
      "tier": null,
      "detail": "제도종료: 2025년 12월 신규 가입 종료 (#26 청년미래적금으로 전환)",
      "docLinks": [
        {
          "label": "P5",
          "href": "../personas/P05_중소기업풀패키지_절세_5년내집마련형.md"
        },
        {
          "label": "R04",
          "href": "../research/04_내집마련.md"
        }
      ],
      "portalUrl": "https://www.kinfa.or.kr",
      "portalLabel": "서민금융진흥원"
    },
    {
      "id": "#28",
      "num": 28,
      "layer": "L1",
      "instrument": "I4",
      "name": "국토부 청년월세 지원사업 (2026 상시화 전환)",
      "status": "E",
      "statusLabel": "[E]",
      "tier": null,
      "detail": "소득초과: 2026년 계속사업(상시화) 전환, 월 20만×최장 24개월. 청년가구 중위 60% 이하(1,538,543원) & 원가구 중위 100% 이하(만 30세 미만·생계분리 미인정 시) 동시 충족 → 과세 355만으로 원천 초과",
      "docLinks": [
        {
          "label": "P4",
          "href": "../personas/P04_입사전후타이밍_전세임대_월세현금지원형.md"
        },
        {
          "label": "R03",
          "href": "../research/03_월세지원.md"
        }
      ],
      "portalUrl": "https://www.bokjiro.go.kr",
      "portalLabel": "복지로"
    },
    {
      "id": "#29",
      "num": 29,
      "layer": "L1",
      "instrument": "I4",
      "name": "국토부 주거급여 & 청년 주거급여 분리지급",
      "status": "E",
      "statusLabel": "[E]",
      "tier": null,
      "detail": "소득초과: 기준 중위소득 48% 이하(2026 1인 1,230,834원) · 분리지급은 부모 수급자 전제",
      "docLinks": [
        {
          "label": "P4",
          "href": "../personas/P04_입사전후타이밍_전세임대_월세현금지원형.md"
        },
        {
          "label": "R07",
          "href": "../research/07_대안주거_추가지원.md"
        }
      ],
      "portalUrl": "https://www.bokjiro.go.kr",
      "portalLabel": "복지로"
    },
    {
      "id": "#30",
      "num": 30,
      "layer": "L1",
      "instrument": "I4",
      "name": "보건복지부 청년내일저축계좌",
      "status": "E",
      "statusLabel": "[E]",
      "tier": null,
      "detail": "소득초과: 2026년부터 중위 50~100% 신규 모집 중단, 중위 50% 이하(1,282,119원) 한정",
      "docLinks": [
        {
          "label": "R04",
          "href": "../research/04_내집마련.md"
        }
      ],
      "portalUrl": "https://www.bokjiro.go.kr",
      "portalLabel": "복지로"
    },
    {
      "id": "#31",
      "num": 31,
      "layer": "L1",
      "instrument": "I4",
      "name": "고용부 국민취업지원제도 구직촉진수당 & 장병내일준비적금",
      "status": "E",
      "statusLabel": "[E]",
      "tier": null,
      "detail": "신분불일치: 미취업 구직자·현역 군복무자 전용. 중소기업 정규직 재직자 소거",
      "docLinks": [],
      "portalUrl": "https://www.work24.go.kr",
      "portalLabel": "고용24"
    },
    {
      "id": "#32",
      "num": 32,
      "layer": "L1",
      "instrument": "I4",
      "name": "고용부 청년일자리도약장려금 (2026 비수도권 청년 인센티브 / 수도권 기업지원)",
      "status": "E",
      "statusLabel": "[E]",
      "tier": null,
      "detail": "지역불일치 (2차 신규): 2026년 수도권·비수도권 2트랙 전면 개편으로 구 유형Ⅱ(빈일자리 청년 480만)의 청년 본인 근속인센티브(480만~720만)는 비수도권 전용화. 서울/수도권 중소기업은 취업애로청년 채용 시 기업에만 720만 지원(청년 본인 직접 지원 없음)",
      "docLinks": [],
      "portalUrl": "https://www.work24.go.kr",
      "portalLabel": "고용24"
    },
    {
      "id": "#33",
      "num": 33,
      "layer": "L1",
      "instrument": "I4",
      "name": "국세청 근로장려금 (EITC, 「조세특례제한법」 §100의3)",
      "status": "E",
      "statusLabel": "[E]",
      "tier": null,
      "detail": "소득초과 (2차 신규): 2026년 단독가구 연 총소득 2,200만 원 미만(2027년 귀속 상향 추진안 2,600만 원 미만 적용 시에도 연 1,660만~1,900만 원 초과). 과세 4,260만/세전 4,500만으로 원천 초과",
      "docLinks": [],
      "portalUrl": "https://www.hometax.go.kr",
      "portalLabel": "국세청 홈택스"
    },
    {
      "id": "#34",
      "num": 34,
      "layer": "L1",
      "instrument": "I4",
      "name": "국토부 K-패스 (청년 30% 환급 + 2026 모두의 카드 정액패스)",
      "status": "DELTA_NEW",
      "statusLabel": "[Δ-신규]",
      "tier": "Tier 1",
      "detail": "만 19~34세 30% 정률 vs 모두의 카드 수도권 청년 일반형 월 55,000원(1회 3,000원 미만 초과분 전액 환급)·플러스형 월 90,000원 중 매월 최적 자동적용 → 적격 (따릉이 미사용 시 전 구간 기후동행카드 동등 이상 우위!)",
      "docLinks": [],
      "portalUrl": "https://korea-pass.kr",
      "portalLabel": "K-패스"
    },
    {
      "id": "#35",
      "num": 35,
      "layer": "L1",
      "instrument": "I3",
      "name": "금융위 청년 주거지원 3종 세트 (2027.1 청년 전월세결합보증)",
      "status": "S",
      "statusLabel": "[S]",
      "tier": null,
      "detail": "2027.1 시행 예정 청년 전월세 보증·금융 패키지 → 적격(2027 시행)",
      "docLinks": [
        {
          "label": "P2",
          "href": "../personas/P02_자력전세독립_청년버팀목_중기우대형.md"
        },
        {
          "label": "R01",
          "href": "../research/01_전세대출.md"
        }
      ],
      "portalUrl": "https://www.khug.or.kr/jeonse/",
      "portalLabel": "HUG 안심전세포털"
    },
    {
      "id": "#36",
      "num": 36,
      "layer": "L1",
      "instrument": "I6",
      "name": "주택임대차분쟁조정위원회 (무료 상담·조정)",
      "status": "DELTA_NEW",
      "statusLabel": "[Δ-신규]",
      "tier": "Tier 2",
      "detail": "소송 전 법정 무료 상담·저비용 조정(1644-5599/132). 단, 「주택임대차보호법」 §21 임의절차(임대인 거부 시 각하·14일 미수락 불성립) 한계 유의 → 적격",
      "docLinks": [],
      "portalUrl": "https://www.hldcc.or.kr",
      "portalLabel": "분쟁조정위원회"
    },
    {
      "id": "#37",
      "num": 37,
      "layer": "L1",
      "instrument": "I5",
      "name": "중소기업 취업자 소득세 감면 90% (「조세특례제한법」 §30)",
      "status": "S",
      "statusLabel": "[S]",
      "tier": null,
      "detail": "2026-12-02 국회 본회의 통과(일몰기한 2029년 12월 31일까지 3년 연장안) — 2026.12.31 이전 취업·취득 시 현행법 5년 감면 확정, 2027년 입사자는 최종 관보 공포 조문 확인 필요. 청년(15~34세) 5년간 근로소득세 90% 감면(연 200만 한도). 금융·보험 등 제외 업종 확인 필수",
      "docLinks": [
        {
          "label": "P5",
          "href": "../personas/P05_중소기업풀패키지_절세_5년내집마련형.md"
        },
        {
          "label": "R03",
          "href": "../research/03_월세지원.md"
        },
        {
          "label": "R08",
          "href": "../research/08_총비용_세금_생애시나리오.md"
        }
      ],
      "portalUrl": "https://www.hometax.go.kr",
      "portalLabel": "국세청 홈택스"
    },
    {
      "id": "#38",
      "num": 38,
      "layer": "L1",
      "instrument": "I5",
      "name": "월세액 세액공제 17% (「조세특례제한법」 §95의2)",
      "status": "S",
      "statusLabel": "[S]",
      "tier": null,
      "detail": "2026-12-02 국회 본회의 통과: 2027.1.1 이후 지급분부터 연 한도 1,000만 → 1,400만 원 상향(17% 시 최대 238만 원) + 만 15~34세 청년 총급여 8,000만↓까지 2029.12.31까지 17% 우대 확정! (중기 90% 감면 시 결정세액 상한 주의)",
      "docLinks": [
        {
          "label": "P3",
          "href": "../personas/P03_초역세권신축_청년안심주택_서울시이자지원형.md"
        },
        {
          "label": "P5",
          "href": "../personas/P05_중소기업풀패키지_절세_5년내집마련형.md"
        },
        {
          "label": "R03",
          "href": "../research/03_월세지원.md"
        },
        {
          "label": "R08",
          "href": "../research/08_총비용_세금_생애시나리오.md"
        }
      ],
      "portalUrl": "https://www.hometax.go.kr",
      "portalLabel": "국세청 홈택스"
    },
    {
      "id": "#39",
      "num": 39,
      "layer": "L1",
      "instrument": "I5",
      "name": "주택임차차입금 원리금상환액 소득공제 (「소득세법」 §52④)",
      "status": "S",
      "statusLabel": "[S]",
      "tier": null,
      "detail": "무주택 세대주·전용 85㎡ 이하, 원리금 상환액의 40%(청약저축 공제 합산 연 400만 한도) → 적격",
      "docLinks": [
        {
          "label": "P2",
          "href": "../personas/P02_자력전세독립_청년버팀목_중기우대형.md"
        },
        {
          "label": "R08",
          "href": "../research/08_총비용_세금_생애시나리오.md"
        }
      ],
      "portalUrl": "https://www.hometax.go.kr",
      "portalLabel": "국세청 홈택스"
    },
    {
      "id": "#40",
      "num": 40,
      "layer": "L1",
      "instrument": "I5",
      "name": "중소기업 사택 제공 & 회사 주택자금 대여 비과세 (「소득세법 시행령」 §17의4)",
      "status": "S",
      "statusLabel": "[S]",
      "tier": null,
      "detail": "중소기업 일반 종업원의 사택 이익 및 주택 구입·임차 자금 저리/무이자 대여 이익 근로소득 비과세 → 적격(회사제도)",
      "docLinks": [
        {
          "label": "P7",
          "href": "../personas/P07_입사초기공백기_단기브릿지_사택코리빙형.md"
        },
        {
          "label": "R07",
          "href": "../research/07_대안주거_추가지원.md"
        }
      ],
      "portalUrl": "https://www.hometax.go.kr",
      "portalLabel": "국세청 홈택스"
    },
    {
      "id": "#41",
      "num": 41,
      "layer": "L1",
      "instrument": "I5",
      "name": "생애최초 주택 구입 취득세 감면 (「지방세특례제한법」 §36의3)",
      "status": "DELTA_NEW",
      "statusLabel": "[Δ-신규]",
      "tier": "Tier 3",
      "detail": "2028.12.31까지, 소득 무관·12억↓ 주택: 본세 일반 200만 / 소형 비아파트(60㎡↓·수도권 6억↓) 300만 + 「지방세법」 §151①1호다목 지방교육세(10%) 비례감면 → 실질 최대 220만/330만 원 (추징 3요건·85㎡ 초과 농특세 0.2% 주의)",
      "docLinks": [],
      "portalUrl": "https://www.wetax.go.kr",
      "portalLabel": "위택스"
    },
    {
      "id": "#42",
      "num": 42,
      "layer": "L1",
      "instrument": "I5",
      "name": "출산·양육 주택 구입 취득세 감면 (「지방세특례제한법」 §36의5)",
      "status": "E",
      "statusLabel": "[E]",
      "tier": null,
      "detail": "생애요건(무자녀): 2024~2028 출산 부모 12억 이하 주택 최대 500만 원 감면. 현재 무자녀 소거",
      "docLinks": [],
      "portalUrl": "https://www.wetax.go.kr",
      "portalLabel": "위택스"
    },
    {
      "id": "#43",
      "num": 43,
      "layer": "L1",
      "instrument": "I5",
      "name": "주택청약종합저축 납입액 소득공제 (「조세특례제한법」 §87②)",
      "status": "DELTA_NEW",
      "statusLabel": "[Δ-신규]",
      "tier": "Tier 1",
      "detail": "무주택 세대주·총급여 7,000만 원 이하, 연 납입 300만 한도의 40%(최대 120만 소득공제). 중기 90% 감면 5년간 실질 절세는 약 1.4만~15.4만 원(월세·전세공제 병행 시 0원) → 적격",
      "docLinks": [
        {
          "label": "P7",
          "href": "../personas/P07_입사초기공백기_단기브릿지_사택코리빙형.md"
        }
      ],
      "portalUrl": "https://www.hometax.go.kr",
      "portalLabel": "국세청 홈택스"
    },
    {
      "id": "#44",
      "num": 44,
      "layer": "L1",
      "instrument": "I5",
      "name": "청년주택드림 청약통장 이자소득 비과세 (「조세특례제한법」 §87③)",
      "status": "E",
      "statusLabel": "[E]",
      "tier": null,
      "detail": "소득초과: 직전 과세기간 총급여 3,600만 원 이하 한정(이자 500만 비과세). (단, 입사 직전년도 무소득/3,600만 이하 해 가입 시 예외 적용)",
      "docLinks": [
        {
          "label": "R08",
          "href": "../research/08_총비용_세금_생애시나리오.md"
        }
      ],
      "portalUrl": "https://www.hometax.go.kr",
      "portalLabel": "국세청 홈택스"
    },
    {
      "id": "#45",
      "num": 45,
      "layer": "L1",
      "instrument": "I5",
      "name": "서민형 ISA 개인종합자산관리계좌 비과세 특례 (「조세특례제한법」 §91의18)",
      "status": "DELTA_NEW",
      "statusLabel": "[Δ-신규]",
      "tier": "Tier 1",
      "detail": "2차 신규: 직전 과세기간 총급여 5,000만 원 이하 근로자 비과세 한도 400만 원(일반형 200만의 2배) + 초과 순이익 9.9% 분리과세. 과세 4,260만/세전 4,500만 여유 통과 → 적격(즉시 실행)",
      "docLinks": [],
      "portalUrl": "https://www.hometax.go.kr",
      "portalLabel": "국세청 홈택스"
    },
    {
      "id": "#46",
      "num": 46,
      "layer": "L1",
      "instrument": "I5",
      "name": "청년형 장기집합투자증권저축(청년형 장기펀드, 「조세특례제한법」 §91의20)",
      "status": "E",
      "statusLabel": "[E]",
      "tier": null,
      "detail": "제도일몰 (2차 신규): 총급여 5,000만↓ 40% 소득공제였으나 2025년 12월 31일 최종 일몰(신규 가입 종료)",
      "docLinks": [],
      "portalUrl": "https://www.hometax.go.kr",
      "portalLabel": "국세청 홈택스"
    },
    {
      "id": "#47",
      "num": 47,
      "layer": "L1",
      "instrument": "I5",
      "name": "장기주택저당차입금 이자상환액 소득공제 (「소득세법」 §52⑤·⑥)",
      "status": "DELTA_NEW",
      "statusLabel": "[Δ-신규]",
      "tier": "Tier 3",
      "detail": "취득 시 기준시가 6억 이하 주택·소유권이전등기일 3개월 이내 차입 주담대 이자 연 600만~최대 2,000만 원 소득공제(§52⑥ 통합한도 적용) → 적격(매수 시)",
      "docLinks": [
        {
          "label": "R08",
          "href": "../research/08_총비용_세금_생애시나리오.md"
        }
      ],
      "portalUrl": "https://www.hometax.go.kr",
      "portalLabel": "국세청 홈택스"
    },
    {
      "id": "#48",
      "num": 48,
      "layer": "L1",
      "instrument": "I5",
      "name": "1세대 1주택 양도소득세 비과세 (「소득세법」 §89)",
      "status": "DELTA_NEW",
      "statusLabel": "[Δ-신규]",
      "tier": "Tier 3",
      "detail": "실거래가 12억 원 이하 1세대 1주택 2년 보유(조정대상지역 취득 시 2년 거주) 양도차익 비과세 → 적격(장기 출구)",
      "docLinks": [],
      "portalUrl": "https://www.hometax.go.kr",
      "portalLabel": "국세청 홈택스"
    },
    {
      "id": "#49",
      "num": 49,
      "layer": "L2",
      "instrument": "I3",
      "name": "HUG 전세보증금반환보증 & 전세금안심대출보증",
      "status": "S",
      "statusLabel": "[S]",
      "tier": null,
      "detail": "청년(연 5,000만↓) 보증료 60% 할인·결합형, 공시가 126%·선순위 60% 룰 적용 → 적격",
      "docLinks": [
        {
          "label": "P2",
          "href": "../personas/P02_자력전세독립_청년버팀목_중기우대형.md"
        },
        {
          "label": "P8",
          "href": "../personas/P08_전세사기방어_권리분석_보증법률실전형.md"
        },
        {
          "label": "R01",
          "href": "../research/01_전세대출.md"
        }
      ],
      "portalUrl": "https://www.khug.or.kr/jeonse/",
      "portalLabel": "HUG 안심전세포털"
    },
    {
      "id": "#50",
      "num": 50,
      "layer": "L2",
      "instrument": "I3",
      "name": "HF 무주택 청년 특례전세자금보증 (구 청년 맞춤형 전월세보증)",
      "status": "DELTA_NEW",
      "statusLabel": "[Δ-신규]",
      "tier": "Tier 1",
      "detail": "2026.10 만 39세 이하 확대, 연소득 7,000만↓, 수도권 보증금 7억↓, 한도 2억(90%), 최저보증료율 연 0.02% 적용. ※ 대출상환 신용보증일 뿐 반환보증 아님(#51 또는 #49 별도 가입 필수!) → 적격",
      "docLinks": [],
      "portalUrl": "https://www.hf.go.kr",
      "portalLabel": "한국주택금융공사 HF"
    },
    {
      "id": "#51",
      "num": 51,
      "layer": "L2",
      "instrument": "I3",
      "name": "HF 전세지킴보증 (전세보증금반환보증)",
      "status": "DELTA_NEW",
      "statusLabel": "[Δ-신규]",
      "tier": "Tier 1",
      "detail": "2차 신규: HF 전세자금보증 이용(또는 동시 신청) 세대주 대상, 수도권 7억↓, LTV 90%↓(공시가 126% 룰 등), 보증료율 70%↓ 연 0.04% / 70~80% 연 0.11% / 80~90% 연 0.18%(#50 필수 짝꿍) → 적격",
      "docLinks": [],
      "portalUrl": "https://www.hf.go.kr",
      "portalLabel": "한국주택금융공사 HF"
    },
    {
      "id": "#52",
      "num": 52,
      "layer": "L2",
      "instrument": "I3",
      "name": "SGI서울보증 전세대출보증 & 전세금보장신용보험",
      "status": "DELTA_NEW",
      "statusLabel": "[Δ-신규]",
      "tier": "Tier 2",
      "detail": "소득·무주택 요건 없음, 대출보증 최대 5억(보증비율 90%, 수도권·리스크 구간 80%), 반환보험 2025.4 인상 요율(아파트 연 0.229% · 비아파트 연 0.260%, LTV 할인/할증). ※ (선순위+보증금)÷산정가액 ≤ 100% 사전 확인 필수! → 적격",
      "docLinks": [
        {
          "label": "P2",
          "href": "../personas/P02_자력전세독립_청년버팀목_중기우대형.md"
        },
        {
          "label": "R01",
          "href": "../research/01_전세대출.md"
        }
      ],
      "portalUrl": "https://www.sgic.co.kr",
      "portalLabel": "SGI서울보증"
    },
    {
      "id": "#53",
      "num": 53,
      "layer": "L2",
      "instrument": "I2",
      "name": "HF 보금자리론 (아낌e·u-보금자리론)",
      "status": "S",
      "statusLabel": "[S]",
      "tier": null,
      "detail": "부부합산 연소득 7,000만 이하, 6억 이하 주택 장기 고정금리 주담대 → 적격(향후 매수)",
      "docLinks": [
        {
          "label": "P5",
          "href": "../personas/P05_중소기업풀패키지_절세_5년내집마련형.md"
        },
        {
          "label": "R04",
          "href": "../research/04_내집마련.md"
        }
      ],
      "portalUrl": "https://www.hf.go.kr",
      "portalLabel": "한국주택금융공사 HF"
    },
    {
      "id": "#54",
      "num": 54,
      "layer": "L2",
      "instrument": "I2",
      "name": "서민금융진흥원 햇살론 유스 (Youth)",
      "status": "E",
      "statusLabel": "[E]",
      "tier": null,
      "detail": "소득초과 (2차 신규): 만 19~34세 연소득 3,500만 원 이하 대학생·취준생·중기 1년 이하 사회초년생(최대 1,200만·연 4.0%). 과세 4,260만/세전 4,500만으로 초과",
      "docLinks": [],
      "portalUrl": "https://www.kinfa.or.kr",
      "portalLabel": "서민금융진흥원"
    },
    {
      "id": "#55",
      "num": 55,
      "layer": "L2",
      "instrument": "I2",
      "name": "서민금융진흥원 햇살론 일반보증 (2026 근로자햇살론+햇살론뱅크 통합)",
      "status": "E",
      "statusLabel": "[E]",
      "tier": null,
      "detail": "소득·신용 미달 (2차 신규): ① 연 3,500만↓(신용무관) 또는 ② 연 4,500만↓+개인신용평점 하위 20%(KCB 700↓/NICE 749↓), 최대 1,500만·연 10%↓. 정상신용 직장인 소거 (※ 신용하위 20% 해당 시 예외 가능; 햇살론 특례보증은 연 3,500만↓+하위 20%로 이중 초과)",
      "docLinks": [],
      "portalUrl": "https://www.kinfa.or.kr",
      "portalLabel": "서민금융진흥원"
    },
    {
      "id": "#56",
      "num": 56,
      "layer": "L2",
      "instrument": "I1",
      "name": "SH 서울주택도시개발공사 · LH 청년 매입임대주택",
      "status": "S",
      "statusLabel": "[S]",
      "tier": null,
      "detail": "3순위 본인 소득 1인가구 120%(+20%p 가산) = 4,576,036원 이하, 총자산 2.51억↓, 시세 50%·최장 10년 → 여유 통과",
      "docLinks": [
        {
          "label": "P1",
          "href": "../personas/P01_최저주거비_공공임대_중기전용주택형.md"
        },
        {
          "label": "R02",
          "href": "../research/02_공공임대.md"
        },
        {
          "label": "R07",
          "href": "../research/07_대안주거_추가지원.md"
        }
      ],
      "portalUrl": "https://www.i-sh.co.kr",
      "portalLabel": "SH 서울주택도시개발공사"
    },
    {
      "id": "#57",
      "num": 57,
      "layer": "L2",
      "instrument": "I1",
      "name": "SH 서울주택도시개발공사 · LH 행복주택 (청년계층)",
      "status": "S",
      "statusLabel": "[S]",
      "tier": null,
      "detail": "본인 소득 1인가구 120%(4,576,036원) 이하, 총자산 2.51억↓, 최장 10년 → 여유 통과",
      "docLinks": [
        {
          "label": "P1",
          "href": "../personas/P01_최저주거비_공공임대_중기전용주택형.md"
        },
        {
          "label": "R02",
          "href": "../research/02_공공임대.md"
        }
      ],
      "portalUrl": "https://www.i-sh.co.kr",
      "portalLabel": "SH 서울주택도시개발공사"
    },
    {
      "id": "#58",
      "num": 58,
      "layer": "L2",
      "instrument": "I1",
      "name": "LH · SH 서울주택도시개발공사 일자리연계형 지원주택 (중소기업 전용)",
      "status": "S",
      "statusLabel": "[S]",
      "tier": null,
      "detail": "중소기업 근로자 전용·우선공급, 소득 120%(4,576,036원)·총자산 3.45억↓ → 여유 통과",
      "docLinks": [
        {
          "label": "P1",
          "href": "../personas/P01_최저주거비_공공임대_중기전용주택형.md"
        }
      ],
      "portalUrl": "https://apply.lh.or.kr",
      "portalLabel": "LH 청약플러스"
    },
    {
      "id": "#59",
      "num": 59,
      "layer": "L2",
      "instrument": "I1",
      "name": "SH 서울주택도시개발공사 · LH 청년 전세임대주택",
      "status": "S",
      "statusLabel": "[S]",
      "tier": null,
      "detail": "3순위 미가산 100%(3,813,363원) 경계 통과(과세 355만·세전 375만), 최대 1.2억 지원 → 조건부 통과",
      "docLinks": [
        {
          "label": "P4",
          "href": "../personas/P04_입사전후타이밍_전세임대_월세현금지원형.md"
        },
        {
          "label": "R02",
          "href": "../research/02_공공임대.md"
        }
      ],
      "portalUrl": "https://www.i-sh.co.kr",
      "portalLabel": "SH 서울주택도시개발공사"
    },
    {
      "id": "#60",
      "num": 60,
      "layer": "L2",
      "instrument": "I1",
      "name": "LH · SH 서울주택도시개발공사 통합공공임대주택",
      "status": "S",
      "statusLabel": "[S]",
      "tier": null,
      "detail": "기준 중위소득 150% 이하(1인가구 +20%p 가산 170% = 약 435.9만 적용) → 여유 통과",
      "docLinks": [
        {
          "label": "P1",
          "href": "../personas/P01_최저주거비_공공임대_중기전용주택형.md"
        }
      ],
      "portalUrl": "https://apply.lh.or.kr",
      "portalLabel": "LH 청약플러스"
    },
    {
      "id": "#61",
      "num": 61,
      "layer": "L2",
      "instrument": "I1",
      "name": "LH · SH 서울주택도시개발공사 기숙사형 청년주택",
      "status": "S",
      "statusLabel": "[S]",
      "tier": null,
      "detail": "3순위 만 19~39세 청년(본인 소득 100% 이하). LH 서울(영등포·강남 포함) 보증금 60만·시세 40% → 조건부 적격",
      "docLinks": [
        {
          "label": "P7",
          "href": "../personas/P07_입사초기공백기_단기브릿지_사택코리빙형.md"
        },
        {
          "label": "R07",
          "href": "../research/07_대안주거_추가지원.md"
        }
      ],
      "portalUrl": "https://apply.lh.or.kr",
      "portalLabel": "LH 청약플러스"
    },
    {
      "id": "#62",
      "num": 62,
      "layer": "L2",
      "instrument": "I1",
      "name": "HUG 든든전세주택",
      "status": "DELTA_UP",
      "statusLabel": "[Δ-보강]",
      "tier": "Tier 2",
      "detail": "소득·자산 기준 전혀 없음, 무주택세대구성원(단독세대주 필수), 무작위 추첨, 시세 90%↓ 전세·최장 8년(공공임대인 반환보증 불필요 / 로또 경쟁률·경락 구축 하자·잔금일정 유의) → 적격 (P1~P9 누락)",
      "docLinks": [
        {
          "label": "R07",
          "href": "../research/07_대안주거_추가지원.md"
        }
      ],
      "portalUrl": "https://www.khug.or.kr/jeonse/",
      "portalLabel": "HUG 안심전세포털"
    },
    {
      "id": "#63",
      "num": 63,
      "layer": "L2",
      "instrument": "I1",
      "name": "LH 신축매입 든든전세주택",
      "status": "DELTA_NEW",
      "statusLabel": "[Δ-신규]",
      "tier": "Tier 2",
      "detail": "소득·자산 기준 없음, 무주택세대구성원, 시세 90%↓ 최장 8년. 단, 신생아·자녀 수 배점제라 미혼 1인은 당첨 열위(자격 통과)",
      "docLinks": [
        {
          "label": "R07",
          "href": "../research/07_대안주거_추가지원.md"
        }
      ],
      "portalUrl": "https://apply.lh.or.kr",
      "portalLabel": "LH 청약플러스"
    },
    {
      "id": "#64",
      "num": 64,
      "layer": "L2",
      "instrument": "I1",
      "name": "LH 전세임대형 든든주택",
      "status": "E",
      "statusLabel": "[E]",
      "tier": null,
      "detail": "생애요건: 1·2순위 신생아·다자녀·(예비)신혼부부 중심 공급. 미혼 1인 대상 외/사실상 배제",
      "docLinks": [
        {
          "label": "R07",
          "href": "../research/07_대안주거_추가지원.md"
        }
      ],
      "portalUrl": "https://apply.lh.or.kr",
      "portalLabel": "LH 청약플러스"
    },
    {
      "id": "#65",
      "num": 65,
      "layer": "L2",
      "instrument": "I1",
      "name": "SH 서울주택도시개발공사 보증금지원형 장기안심주택 (청년 특공)",
      "status": "DELTA_UP",
      "statusLabel": "[Δ-보강]",
      "tier": "Tier 2",
      "detail": "보증금 4.9억↓, 1.5억 초과 40%(최대 7,000만) / 1.5억 이하 50%(최대 6,000만) 무이자·10년. ※ SH SGI 보증은 지원금만 보호·본인부담금 미보호(개인 SGI 별도·가계약 특약 필수) & 집주인 동의 난이도 유의 → 적격",
      "docLinks": [
        {
          "label": "R02",
          "href": "../research/02_공공임대.md"
        },
        {
          "label": "P3",
          "href": "../personas/P03_초역세권신축_청년안심주택_서울시이자지원형.md"
        }
      ],
      "portalUrl": "https://www.i-sh.co.kr",
      "portalLabel": "SH 서울주택도시개발공사"
    },
    {
      "id": "#66",
      "num": 66,
      "layer": "L2",
      "instrument": "I1",
      "name": "SH 서울주택도시개발공사 특화형 매입임대주택 (청년형, 구 사회적주택)",
      "status": "DELTA_UP",
      "statusLabel": "[Δ-보강]",
      "tier": "Tier 2",
      "detail": "세대 소득 1인가구 120%(4,576,036원)·총자산 3.45억↓, 운영기관 평가 선정(전대차 보증금 대출 불가 주의) → 적격 (P1~P9 누락)",
      "docLinks": [
        {
          "label": "R07",
          "href": "../research/07_대안주거_추가지원.md"
        }
      ],
      "portalUrl": "https://www.i-sh.co.kr",
      "portalLabel": "SH 서울주택도시개발공사"
    },
    {
      "id": "#67",
      "num": 67,
      "layer": "L2",
      "instrument": "I1",
      "name": "SH 서울주택도시개발공사 · LH 국민임대주택",
      "status": "E",
      "statusLabel": "[E]",
      "tier": null,
      "detail": "소득초과: 2026 1인가구 70%+20%p 가산 = 90%(3,432,027원 이하)(50㎡ 미만 우선 70%=2,669,354원). 과세 355만/세전 375만 모두 초과",
      "docLinks": [
        {
          "label": "P4",
          "href": "../personas/P04_입사전후타이밍_전세임대_월세현금지원형.md"
        },
        {
          "label": "R02",
          "href": "../research/02_공공임대.md"
        }
      ],
      "portalUrl": "https://www.i-sh.co.kr",
      "portalLabel": "SH 서울주택도시개발공사"
    },
    {
      "id": "#68",
      "num": 68,
      "layer": "L2",
      "instrument": "I1",
      "name": "SH 서울주택도시개발공사 · LH 영구임대주택",
      "status": "E",
      "statusLabel": "[E]",
      "tier": null,
      "detail": "소득초과: 생계·의료급여 수급자 및 1인가구 50%+20%p = 70%(2,669,354원 이하)(우선 90%=3,432,027원). 전면 초과",
      "docLinks": [],
      "portalUrl": "https://www.i-sh.co.kr",
      "portalLabel": "SH 서울주택도시개발공사"
    },
    {
      "id": "#69",
      "num": 69,
      "layer": "L2",
      "instrument": "I1",
      "name": "SH 서울주택도시개발공사 장기전세주택(시프트) & 미리내집(장기전세Ⅱ)",
      "status": "E",
      "statusLabel": "[E]",
      "tier": null,
      "detail": "생애요건(미혼): 미리내집은 신혼·예비신혼 전용, 일반 장기전세는 2~4인 대형·고가 전세 중심 (결혼 시 P9 연계)",
      "docLinks": [
        {
          "label": "P9",
          "href": "../personas/P09_연봉인상_이직퇴사_결혼미리내집_생애변수형.md"
        },
        {
          "label": "R02",
          "href": "../research/02_공공임대.md"
        }
      ],
      "portalUrl": "https://www.i-sh.co.kr",
      "portalLabel": "SH 서울주택도시개발공사"
    },
    {
      "id": "#70",
      "num": 70,
      "layer": "L3",
      "instrument": "I1",
      "name": "서울시 청년안심주택 (공공/민간 특공·일반 · ※ 구 무이자 25.7.1 신규종료)",
      "status": "S",
      "statusLabel": "[S]",
      "tier": null,
      "detail": "입주: 공공 3순위(457.6만) 여유, 민간 특공 1순위(381.3만) 경계·3순위(457.6만) 여유 → 적격 (※ 보증금 무이자 최대 4,500만 지원은 SOCO boardId=6253 공지에 따라 2025.7.1 신규 신청 공식 종료·기존 수혜자 연장만 유지)",
      "docLinks": [
        {
          "label": "P3",
          "href": "../personas/P03_초역세권신축_청년안심주택_서울시이자지원형.md"
        },
        {
          "label": "R02",
          "href": "../research/02_공공임대.md"
        }
      ],
      "portalUrl": "https://soco.seoul.go.kr/youth/main/main.do",
      "portalLabel": "청년안심주택 SOCO"
    },
    {
      "id": "#71",
      "num": 71,
      "layer": "L3",
      "instrument": "I2",
      "name": "서울시 청년 임차보증금 이자지원",
      "status": "S",
      "statusLabel": "[S]",
      "tier": null,
      "detail": "2026.06.05 완화 미혼 연소득 5,000만 원 이하, 최대 2억(90%), 시 지원 2~3%p(실금리 약 2.47%). (버팀목·장기안심·자치구 이자지원과 중복 불가) → 적격",
      "docLinks": [
        {
          "label": "P3",
          "href": "../personas/P03_초역세권신축_청년안심주택_서울시이자지원형.md"
        },
        {
          "label": "R01",
          "href": "../research/01_전세대출.md"
        }
      ],
      "portalUrl": "https://housing.seoul.go.kr",
      "portalLabel": "서울주거포털"
    },
    {
      "id": "#72",
      "num": 72,
      "layer": "L3",
      "instrument": "I2",
      "name": "서울시 신혼부부 임차보증금 이자지원",
      "status": "E",
      "statusLabel": "[E]",
      "tier": null,
      "detail": "생애요건(미혼, 2차 신규): 혼인 7년↓·예비신혼(6개월 내), 부부합산 1.3억↓·보증금 7억↓·최대 3억(90%)·연 3.0~4.5% 지원(최장 10~12년). 현재 미혼 소거 (결혼 시 P9 해금)",
      "docLinks": [],
      "portalUrl": "https://housing.seoul.go.kr",
      "portalLabel": "서울주거포털"
    },
    {
      "id": "#73",
      "num": 73,
      "layer": "L3",
      "instrument": "I4",
      "name": "서울시 청년월세지원",
      "status": "S",
      "statusLabel": "[S]",
      "tier": null,
      "detail": "기준 중위소득 150%(2026 3,846,357원 / 2027 4,104,063원), 월 20만×12개월(생애 1회) → 조건부 통과(2027 공고 대기)",
      "docLinks": [
        {
          "label": "P4",
          "href": "../personas/P04_입사전후타이밍_전세임대_월세현금지원형.md"
        },
        {
          "label": "R03",
          "href": "../research/03_월세지원.md"
        }
      ],
      "portalUrl": "https://housing.seoul.go.kr",
      "portalLabel": "서울주거포털"
    },
    {
      "id": "#74",
      "num": 74,
      "layer": "L3",
      "instrument": "I4",
      "name": "서울시 청년 부동산 중개보수 및 이사비 지원",
      "status": "S",
      "statusLabel": "[S]",
      "tier": null,
      "detail": "기준 중위소득 150% 이하, 거래가 2억 이하, 실비 최대 40만 원(생애 1회, 저소득순) → 조건부 통과",
      "docLinks": [
        {
          "label": "P4",
          "href": "../personas/P04_입사전후타이밍_전세임대_월세현금지원형.md"
        },
        {
          "label": "R03",
          "href": "../research/03_월세지원.md"
        },
        {
          "label": "R07",
          "href": "../research/07_대안주거_추가지원.md"
        }
      ],
      "portalUrl": "https://youth.seoul.go.kr",
      "portalLabel": "청년몽땅정보통"
    },
    {
      "id": "#75",
      "num": 75,
      "layer": "L3",
      "instrument": "I3",
      "name": "서울시·국토부 전세보증금반환보증 보증료 지원",
      "status": "S",
      "statusLabel": "[S]",
      "tier": null,
      "detail": "청년 연소득 5,000만↓·보증금 3억↓, 납부 보증료 최대 40만 원 전액 환급(동일 자치구 2년 제한) → 적격",
      "docLinks": [
        {
          "label": "P2",
          "href": "../personas/P02_자력전세독립_청년버팀목_중기우대형.md"
        },
        {
          "label": "P8",
          "href": "../personas/P08_전세사기방어_권리분석_보증법률실전형.md"
        },
        {
          "label": "R06",
          "href": "../research/06_계약실무_대출심사.md"
        }
      ],
      "portalUrl": "https://housing.seoul.go.kr",
      "portalLabel": "서울주거포털"
    },
    {
      "id": "#76",
      "num": 76,
      "layer": "L3",
      "instrument": "I1",
      "name": "서울 사회주택 & 공동체주택",
      "status": "DELTA_UP",
      "statusLabel": "[Δ-보강]",
      "tier": "Tier 2",
      "detail": "소득 120% 이하(431.8만~457.6만)·2026 청년 총자산 2.51억↓(일부 공고 2.54억 병기 확인), 시세 80%·최장 10년. ※ 토지임대부 보증보험 사각지대·민간 운영사 파산/경매 리스크 주의(4대 사전 확인 필수!) → 조건부 적격",
      "docLinks": [
        {
          "label": "R07",
          "href": "../research/07_대안주거_추가지원.md"
        }
      ],
      "portalUrl": "https://housing.seoul.go.kr",
      "portalLabel": "서울주거포털"
    },
    {
      "id": "#77",
      "num": 77,
      "layer": "L3",
      "instrument": "I4",
      "name": "서울시 더드림집+ 신규 2종 (관리비 월 8만 & 청년동행 임대인)",
      "status": "DELTA_UP",
      "statusLabel": "[Δ-보강]",
      "tier": "Tier 2",
      "detail": "청년월세 미선정자 관리비 월 8만 원(2027 하반기 본사업 추진 계획 — 본예산·세부공고 미확정, 타 공공 월세 현금지원 중복 불가) + 청년동행 임대인(2027.02 종료 임박, 안전주택 보증 아님) → 조건부 (P1~P9 누락)",
      "docLinks": [
        {
          "label": "R07",
          "href": "../research/07_대안주거_추가지원.md"
        }
      ],
      "portalUrl": "https://housing.seoul.go.kr",
      "portalLabel": "서울주거포털"
    },
    {
      "id": "#78",
      "num": 78,
      "layer": "L3",
      "instrument": "I4",
      "name": "서울시 기후동행카드 청년권",
      "status": "S",
      "statusLabel": "[S]",
      "tier": null,
      "detail": "만 19~39세 월 55,000원(따릉이 포함 58,000원) 서울 대중교통 무제한 (따릉이 정기 이용·선불 선호·만 35~39세 구간 우위) → 적격",
      "docLinks": [
        {
          "label": "P5",
          "href": "../personas/P05_중소기업풀패키지_절세_5년내집마련형.md"
        }
      ],
      "portalUrl": "https://youth.seoul.go.kr",
      "portalLabel": "청년몽땅정보통"
    },
    {
      "id": "#79",
      "num": 79,
      "layer": "L3",
      "instrument": "I4",
      "name": "서울시 학자금대출 이자지원",
      "status": "DELTA_NEW",
      "statusLabel": "[Δ-신규]",
      "tier": "Tier 2",
      "detail": "서울 거주 대학(원) 재학·휴학·졸업 후 5년 이내 청년, 소득 1~7분위 해당 반기 이자 전액(8분위+ 심의) → 조건부 적격(학자금 보유 시)",
      "docLinks": [],
      "portalUrl": "https://youth.seoul.go.kr",
      "portalLabel": "청년몽땅정보통"
    },
    {
      "id": "#80",
      "num": 80,
      "layer": "L3",
      "instrument": "I6",
      "name": "서울시 1인가구 전월세 안심계약 도움서비스 & 전월세 종합지원센터",
      "status": "DELTA_UP",
      "statusLabel": "[Δ-보강]",
      "tier": "Tier 1",
      "detail": "주거안심매니저(공인중개사) 무료 권리분석·집보기 동행(25개 구청 거점 운영, L3 단일 귀속으로 L4 중복 제거) + 전월세 종합지원센터(02-2133-1200) 무료 법률상담 → 적격",
      "docLinks": [
        {
          "label": "P8",
          "href": "../personas/P08_전세사기방어_권리분석_보증법률실전형.md"
        }
      ],
      "portalUrl": "https://1in.seoul.go.kr",
      "portalLabel": "씽글벙글 서울"
    },
    {
      "id": "#81",
      "num": 81,
      "layer": "L3",
      "instrument": "I6",
      "name": "서울시 서울영테크 (청년 1:1 재무상담·금융교육)",
      "status": "DELTA_NEW",
      "statusLabel": "[Δ-신규]",
      "tier": "Tier 1",
      "detail": "2차 신규: 서울 거주 만 19~39세(제대군인 42세) 청년 소득 무관 무료 1:1 맞춤형 재무상담(부채·저축·주거자금 설계)·금융교육(청년몽땅정보통 상시 접수) → 적격",
      "docLinks": [],
      "portalUrl": "https://youth.seoul.go.kr",
      "portalLabel": "청년몽땅정보통"
    },
    {
      "id": "#82",
      "num": 82,
      "layer": "L3",
      "instrument": "I4",
      "name": "서울시 희망두배 청년통장",
      "status": "E",
      "statusLabel": "[E]",
      "tier": null,
      "detail": "소득초과: 본인 근로소득 세전 월평균 255만 원 이하 한정(월 15만 1:1 매칭). 세전 375만으로 초과",
      "docLinks": [
        {
          "label": "R07",
          "href": "../research/07_대안주거_추가지원.md"
        }
      ],
      "portalUrl": "https://youth.seoul.go.kr",
      "portalLabel": "청년몽땅정보통"
    },
    {
      "id": "#83",
      "num": 83,
      "layer": "L3",
      "instrument": "I4",
      "name": "서울시 청년수당",
      "status": "E",
      "statusLabel": "[E]",
      "tier": null,
      "detail": "신분불일치: 미취업 또는 주 30시간 이하·3개월 이하 단기근로 청년 전용. 정규직 신입 소거",
      "docLinks": [
        {
          "label": "R07",
          "href": "../research/07_대안주거_추가지원.md"
        }
      ],
      "portalUrl": "https://youth.seoul.go.kr",
      "portalLabel": "청년몽땅정보통"
    },
    {
      "id": "#84",
      "num": 84,
      "layer": "L3",
      "instrument": "I4",
      "name": "서울형 주택바우처",
      "status": "E",
      "statusLabel": "[E]",
      "tier": null,
      "detail": "소득초과: 기준 중위소득 60% 이하(2026 1인 1,538,543원) 민간 월세 가구(월 12만) 한정. 전면 초과",
      "docLinks": [],
      "portalUrl": "https://housing.seoul.go.kr",
      "portalLabel": "서울주거포털"
    },
    {
      "id": "#85",
      "num": 85,
      "layer": "L3",
      "instrument": "I4",
      "name": "서울시 디딤돌소득 (구 서울형 안심소득)",
      "status": "E",
      "statusLabel": "[E]",
      "tier": null,
      "detail": "소득초과 (2차 신규): 기준 중위소득 85% 이하(2026 1인 2,179,602원)(본사업 100% 확대 추진 시 2,564,238원) 대상 차액 50% 현금 보장. 전면 초과",
      "docLinks": [],
      "portalUrl": "https://youth.seoul.go.kr",
      "portalLabel": "청년몽땅정보통"
    },
    {
      "id": "#86",
      "num": 86,
      "layer": "L3",
      "instrument": "I1",
      "name": "서울시 이공계 인재 성장주택",
      "status": "E",
      "statusLabel": "[E]",
      "tier": null,
      "detail": "신분불일치: 서울 소재 대학 이공계 전일제(미취업) 대학원생·박사후 연구원 전용",
      "docLinks": [
        {
          "label": "R07",
          "href": "../research/07_대안주거_추가지원.md"
        }
      ],
      "portalUrl": "https://housing.seoul.go.kr",
      "portalLabel": "서울주거포털"
    },
    {
      "id": "#87",
      "num": 87,
      "layer": "L4",
      "instrument": "I2",
      "name": "[강남구] 청년 전월세 보증금 대출이자 지원사업",
      "status": "DELTA_NEW",
      "statusLabel": "[Δ-신규]",
      "tier": "Tier 2",
      "detail": "2차 신규: 강남구 만 19~39세 무주택 단독세대주, 연소득 6,000만↓, 60㎡↓ 또는 보증금 3억↓ 주택·오피스텔. 연 2% 이내 최장 3년: 4,000만↓ 연 200만 / 4,000~6,000만↓ 연 최대 180만(프로필 구간!). 기금·서울시 중복 불가(시중은행·HF 특례 시 활용) → 적격(강남 전입 시)",
      "docLinks": [],
      "portalUrl": "https://www.gangnam.go.kr",
      "portalLabel": "강남구청"
    },
    {
      "id": "#88",
      "num": 88,
      "layer": "L4",
      "instrument": "I2",
      "name": "[서초구] 청년 전월세 보증금 대출이자 지원사업",
      "status": "DELTA_NEW",
      "statusLabel": "[Δ-신규]",
      "tier": "Tier 2",
      "detail": "2차 신규: 서초구 만 19~39세 무주택 청년, 연소득 6,000만↓, 60㎡↓ 또는 보증금 3억↓ 주택·오피스텔. 대출잔액 연 2% 이내 연 최대 100만 원(최장 3년). 기금·서울시 중복 불가 → 적격(서초 전입 시)",
      "docLinks": [],
      "portalUrl": "https://www.seocho.go.kr",
      "portalLabel": "서초구청"
    },
    {
      "id": "#89",
      "num": 89,
      "layer": "L4",
      "instrument": "I2",
      "name": "[동작구] 청년·신혼부부 월세 및 전세보증금 대출이자 지원사업 (택1)",
      "status": "DELTA_NEW",
      "statusLabel": "[Δ-신규]",
      "tier": "Tier 2",
      "detail": "2차 신규: 동작구 만 19~39세 무주택 1인가구(60㎡↓), 별도 중위소득 제한 없이 전산 무작위 추첨(2026 총 320명: 월세 220·전세이자 100). ① 전세이자 최대 150만 일시금(잔액 2%) 또는 ② 월세 월 20만×10개월(200만) 택1(중복 불가, MECE 단일셀 I2 귀속) → 적격(동작 전입 시)",
      "docLinks": [],
      "portalUrl": "https://www.dongjak.go.kr",
      "portalLabel": "동작구청"
    },
    {
      "id": "#90",
      "num": 90,
      "layer": "L4",
      "instrument": "I4",
      "name": "[성동구] 성동형 청년월세 지원사업",
      "status": "DELTA_NEW",
      "statusLabel": "[Δ-신규]",
      "tier": "Tier 2",
      "detail": "2차 신규: 성동구 만 19~39세 1인가구 무주택 청년, 중위 150%↓(3,846,357원↓), 보증금 8,000만↓·월세 70만↓(환산합계 100만↓)·일반재산 1.3억↓. 월 최대 20만×12개월(240만, 생애 1회). 타 공공 월세 중복 불가 → 조건부 적격(성동 전입 시)",
      "docLinks": [],
      "portalUrl": "https://www.sd.go.kr",
      "portalLabel": "성동구청"
    },
    {
      "id": "#91",
      "num": 91,
      "layer": "L4",
      "instrument": "I4",
      "name": "[관악구] 관악형 청년월세 지원사업",
      "status": "DELTA_NEW",
      "statusLabel": "[Δ-신규]",
      "tier": "Tier 2",
      "detail": "2차 신규: 관악구 만 19~39세 무주택 청년 1인가구, 중위 150%↓. 월 최대 20만×12개월(240만, 생애 1회, 2026 50명[청년 45·신혼 5]). 타 공공 월세 중복 불가 → 조건부 적격(관악 전입 시)",
      "docLinks": [],
      "portalUrl": "https://www.gwanak.go.kr",
      "portalLabel": "관악구청"
    },
    {
      "id": "#92",
      "num": 92,
      "layer": "L4",
      "instrument": "I4",
      "name": "[관악구] 청년 주거환경개선비 지원사업",
      "status": "DELTA_NEW",
      "statusLabel": "[Δ-신규]",
      "tier": "Tier 2",
      "detail": "2차 신규: 관악구 전입·관내 이사 만 19~39세 무주택 청년 세대주, 중위 150%↓(2026 100명 내외). 입주·이사·거주·에어컨 청소 및 방역·소독 실비(자부담 10% 제외 최대 20만 원) → 조건부 적격(관악 전입 시)",
      "docLinks": [],
      "portalUrl": "https://www.gwanak.go.kr",
      "portalLabel": "관악구청"
    },
    {
      "id": "#93",
      "num": 93,
      "layer": "L4",
      "instrument": "I4",
      "name": "[영등포구] 청년 임차인 중개보수 감면 사업",
      "status": "DELTA_NEW",
      "statusLabel": "[Δ-신규]",
      "tier": "Tier 2",
      "detail": "2차 신규: 영등포구 거주·전입 예정 만 19~29세 한정(1997년생 2027년 생일 전까지 유효!), 환산보증금 9,500만 원 미만 구 지정 참여 중개사무소 계약 시 중개보수 20% 감면(한도 20만/30만) → 시한부 적격(영등포 계약 시)",
      "docLinks": [],
      "portalUrl": "https://www.ydp.go.kr",
      "portalLabel": "영등포구청"
    },
    {
      "id": "#94",
      "num": 94,
      "layer": "L4",
      "instrument": "I1",
      "name": "[동작구] 청년 맞춤형 공공주택 '만원주택'",
      "status": "E",
      "statusLabel": "[E]",
      "tier": null,
      "detail": "소득초과: 월 임대료 1만 원 공공주택이나 1인가구 +20%p 가산 기준 도시근로자 90%(3,432,027원 이하) 적용(2차 정정). 과세 355만/세전 375만 모두 초과",
      "docLinks": [],
      "portalUrl": "https://www.dongjak.go.kr",
      "portalLabel": "동작구청"
    },
    {
      "id": "#95",
      "num": 95,
      "layer": "L4",
      "instrument": "I6",
      "name": "[영등포구] 1인가구 안심장비(안심홈세트) · 무료법률상담",
      "status": "DELTA_NEW",
      "statusLabel": "[Δ-신규]",
      "tier": "Tier 2",
      "detail": "여의도 직주근접 1위(당산·영등포구청·양평). 구 거주 1인가구 방범장비 상·하반기 무료 지원 + 무료법률상담 (비아파트·보증금 공고 요건 확인; 안심계약은 L3 #80 거점 연계) → 조건부 적격",
      "docLinks": [],
      "portalUrl": "https://www.ydp.go.kr",
      "portalLabel": "영등포구청"
    },
    {
      "id": "#96",
      "num": 96,
      "layer": "L4",
      "instrument": "I6",
      "name": "[강남구] 1인가구 커뮤니티센터 STAY.G(역삼) · 안심홈세트",
      "status": "DELTA_NEW",
      "statusLabel": "[Δ-신규]",
      "tier": "Tier 2",
      "detail": "선릉 직주근접(역삼·선정릉). STAY.G는 강남 거주자뿐 아니라 강남구(선릉) 소재 직장인도 G멤버 무료 가입·이용 가능(일부 특화강좌 소액 재료비 예외) + 구 거주자 안심홈세트(5월경) → 적격",
      "docLinks": [],
      "portalUrl": "https://www.gangnam.go.kr",
      "portalLabel": "강남구청"
    },
    {
      "id": "#97",
      "num": 97,
      "layer": "L4",
      "instrument": "I6",
      "name": "[동작구] 1인가구 안심홈세트 · 무료법률상담",
      "status": "DELTA_NEW",
      "statusLabel": "[Δ-신규]",
      "tier": "Tier 2",
      "detail": "여의도·선릉 물리 최단축(노량진·상도·흑석). 1인가구 방범장비(비아파트 등 요건 확인)·무료법률상담 (토요 안심계약은 L3 #80 거점 연계) → 조건부 적격",
      "docLinks": [],
      "portalUrl": "https://www.dongjak.go.kr",
      "portalLabel": "동작구청"
    },
    {
      "id": "#98",
      "num": 98,
      "layer": "L4",
      "instrument": "I6",
      "name": "[관악구] 1인가구 안심장비(안심홈세트) · 무료법률상담",
      "status": "DELTA_NEW",
      "statusLabel": "[Δ-신규]",
      "tier": "Tier 2",
      "detail": "서울 최저 주거비·청년 1인가구 최다 밀집구(신림·봉천·낙성대). 상·하반기 방범장비(비아파트 등 요건 확인) 및 무료법률상담 → 조건부 적격",
      "docLinks": [],
      "portalUrl": "https://www.gwanak.go.kr",
      "portalLabel": "관악구청"
    },
    {
      "id": "#99",
      "num": 99,
      "layer": "L4",
      "instrument": "I6",
      "name": "[강서구] 1인가구 안심홈세트 · 무료법률상담",
      "status": "DELTA_NEW",
      "statusLabel": "[Δ-신규]",
      "tier": "Tier 2",
      "detail": "9호선 급행 버팀목 1위(염창·등촌·가양). 1인가구 방범장비 지원·무료법률상담 (계약 전 L3 #80 권리분석 병행 필수) → 조건부 적격",
      "docLinks": [],
      "portalUrl": "https://www.gangseo.seoul.kr",
      "portalLabel": "강서구청"
    },
    {
      "id": "#100",
      "num": 100,
      "layer": "L4",
      "instrument": "I6",
      "name": "[강서구] 전세사기 피해자 종합지원 (소송경비 100만·이사비 100만·전세피해 청년 월세 실비 월 20만×12개월)",
      "status": "E",
      "statusLabel": "[E]",
      "tier": null,
      "detail": "비상전용 (2차 보완): 국토부 전세사기피해자 결정·HUG 피해확인서 발급 강서구 임차인 전용(소송경비 100만·이사비 100만 + 만 19~39세 민간 월세 실비 월 최대 20만×12개월, ~2027.7.25). 비피해자 소거",
      "docLinks": [],
      "portalUrl": "https://www.gangseo.seoul.kr",
      "portalLabel": "강서구청"
    },
    {
      "id": "#101",
      "num": 101,
      "layer": "L4",
      "instrument": "I6",
      "name": "[성동구] '성동 웰컴 이사지원(이음이사)' · 1인가구 안심홈세트",
      "status": "DELTA_NEW",
      "statusLabel": "[Δ-신규]",
      "tier": "Tier 2",
      "detail": "왕십리 양방향 무환승(행당역은 5호선 단독역→왕십리 1회 환승). 서울 타구→성동·관내 이동 한정(비서울 전입 제외)·연 70명 조기마감·1층→1층 소량이사(20박스↓) 무료 + 안심홈세트 → 조건부 적격",
      "docLinks": [],
      "portalUrl": "https://www.sd.go.kr",
      "portalLabel": "성동구청"
    },
    {
      "id": "#102",
      "num": 102,
      "layer": "L4",
      "instrument": "I6",
      "name": "[마포구] '마포 안심장비 지원사업' · 무료법률상담",
      "status": "DELTA_NEW",
      "statusLabel": "[Δ-신규]",
      "tier": "Tier 2",
      "detail": "5호선 마포역→여의도역 2정거장(여의나루 1정거장)·공덕역 3정거장. 비아파트·보증금 2.5억↓ 등 구 공고 요건 충족 1인가구 CCTV·스마트초인종·잠금장치 지원 → 조건부 적격",
      "docLinks": [],
      "portalUrl": "https://www.mapo.go.kr",
      "portalLabel": "마포구청"
    },
    {
      "id": "#103",
      "num": 103,
      "layer": "L4",
      "instrument": "I6",
      "name": "[서초구] '서리풀 보디가드' (1인가구 홈방범)",
      "status": "DELTA_NEW",
      "statusLabel": "[Δ-신규]",
      "tier": "Tier 2",
      "detail": "9호선 신논현·사평·고속터미널축. 비아파트·비오피스텔 한정(전용 33㎡↓·보증금 2.5억↓ 등 구 요건 충족 시) 도어카메라 설치 및 이용료 최대 2년 한정 지원 → 조건부 적격",
      "docLinks": [],
      "portalUrl": "https://www.seocho.go.kr",
      "portalLabel": "서초구청"
    },
    {
      "id": "#104",
      "num": 104,
      "layer": "L5",
      "instrument": "I4",
      "name": "중소기업 재직자 우대 저축공제 (중진공)",
      "status": "S",
      "statusLabel": "[S]",
      "tier": null,
      "detail": "월 10~50만 3년/5년 저축 시 기업 20% 매칭 + 은행 우대금리 + 청년 기업기여금 소득세 90% 감면(조특법 §29의6) → 적격(회사협약)",
      "docLinks": [
        {
          "label": "P5",
          "href": "../personas/P05_중소기업풀패키지_절세_5년내집마련형.md"
        },
        {
          "label": "R07",
          "href": "../research/07_대안주거_추가지원.md"
        }
      ],
      "portalUrl": "https://www.sbcplan.or.kr",
      "portalLabel": "중진공 내일채움공제"
    },
    {
      "id": "#105",
      "num": 105,
      "layer": "L5",
      "instrument": "I4",
      "name": "고용부·중기부 청년내일채움공제",
      "status": "E",
      "statusLabel": "[E]",
      "tier": null,
      "detail": "제도폐지 (2차 신규): 중소기업 신규 청년 목돈마련 사업이었으나 신규 가입 전면 폐지(종료). #104 중진공 재직자 우대 저축공제로 대체",
      "docLinks": [],
      "portalUrl": "https://www.sbcplan.or.kr",
      "portalLabel": "중진공 내일채움공제"
    },
    {
      "id": "#106",
      "num": 106,
      "layer": "L5",
      "instrument": "I4",
      "name": "중소기업 복지플랫폼 (중기부·대한상의·베네피아 제휴)",
      "status": "DELTA_NEW",
      "statusLabel": "[Δ-신규]",
      "tier": "Tier 2",
      "detail": "중소기업 임직원 무료 B2B 복지몰(welfare.korcham.net). 자비 제휴 할인 폐쇄몰(복지포인트 미출연 시 오픈마켓 최저가 비교 필수), 수습 종료 후 HR 무료가입 건의 → 적격(회사 가입 시)",
      "docLinks": [],
      "portalUrl": "https://welfare.korcham.net",
      "portalLabel": "중소기업 복지플랫폼"
    },
    {
      "id": "#107",
      "num": 107,
      "layer": "L5",
      "instrument": "I5",
      "name": "사내근로복지기금 주택자금 보조·대부 비과세 특례",
      "status": "DELTA_NEW",
      "statusLabel": "[Δ-신규]",
      "tier": "Tier 2",
      "detail": "소득세·4대보험 비과세 + 증여세 비과세(「상증세법 시행령」 §35④제6호: 총연면적 85㎡↓ 취득 5%·임차 10% 이하 / 「상증세법」 §41의4·시행령 §31의4: 저리대부 이익 연 1,000만 미만). 영세·100인 미만 미설치율 높음·근속 1년 미만 제외·공동근로복지기금 확인 → 조건부 적격",
      "docLinks": [
        {
          "label": "R07",
          "href": "../research/07_대안주거_추가지원.md"
        }
      ],
      "portalUrl": "https://www.comwel.or.kr",
      "portalLabel": "근로복지공단"
    },
    {
      "id": "#108",
      "num": 108,
      "layer": "L5",
      "instrument": "I2",
      "name": "근로복지공단 근로자생활안정자금 융자 (연 1.5%)",
      "status": "E",
      "statusLabel": "[E]",
      "tier": null,
      "detail": "소득초과: 2026년 3인가구 기준 중위소득(5,359,036원)의 1/2 = 월평균소득 268만 원 이하 한정. 과세 355만/세전 375만 초과 (별도 이차보전 트랙 공고 시 확인)",
      "docLinks": [],
      "portalUrl": "https://www.comwel.or.kr",
      "portalLabel": "근로복지공단"
    },
    {
      "id": "#109",
      "num": 109,
      "layer": "L5",
      "instrument": "I2",
      "name": "한국장학재단 취업 후 상환 학자금대출(ICL) 의무상환 & 1.7% 저리 유지",
      "status": "DELTA_NEW",
      "statusLabel": "[Δ-신규]",
      "tier": "Tier 1",
      "detail": "2026 상환기준소득 총급여 3,037만(소득금액 2,056만) · 연 1.7%. 학부 20%(연 208만~248.8만) / 대학원 25%(연 260만~311만) 원천공제 + 익년 7월 개시 시차(2026.12 입사자는 2028년 7월 본격 공제) → 조건부 적격",
      "docLinks": [],
      "portalUrl": "https://www.kosaf.go.kr",
      "portalLabel": "한국장학재단"
    },
    {
      "id": "#110",
      "num": 110,
      "layer": "L5",
      "instrument": "I4",
      "name": "한국장학재단 주거안정장학금(월 20만) & 연합/행복기숙사",
      "status": "E",
      "statusLabel": "[E]",
      "tier": null,
      "detail": "신분불일치: 기초·차상위 원거리 대학 학부 재학생 전용(대학원생·직장인 제외)",
      "docLinks": [],
      "portalUrl": "https://www.kosaf.go.kr",
      "portalLabel": "한국장학재단"
    },
    {
      "id": "#111",
      "num": 111,
      "layer": "L5",
      "instrument": "I4",
      "name": "지자체 중소기업 근로자 기숙사 임차비 지원사업",
      "status": "E",
      "statusLabel": "[E]",
      "tier": null,
      "detail": "지역불일치: 김포·화성·경산·세종 등 비서울 지자체 사업주 대상. 서울시·서울 자치구 일반 내국인 사업 미확인",
      "docLinks": [
        {
          "label": "P7",
          "href": "../personas/P07_입사초기공백기_단기브릿지_사택코리빙형.md"
        },
        {
          "label": "R07",
          "href": "../research/07_대안주거_추가지원.md"
        }
      ],
      "portalUrl": "https://www.bizinfo.go.kr",
      "portalLabel": "기업마당"
    }
  ];

  function summarizePolicyLedger(list) {
    const rows = Array.isArray(list) ? list : POLICY_UNIVERSE_LEDGER;
    const layerKeys = ['L1', 'L2', 'L3', 'L4', 'L5'];
    const instKeys = ['I1', 'I2', 'I3', 'I4', 'I5', 'I6'];
    const byLayer = {};
    const byInstrument = {};
    const matrix = {};

    layerKeys.forEach((l) => {
      byLayer[l] = { total: 0, S: 0, DELTA: 0, DELTA_NEW: 0, DELTA_UP: 0, E: 0 };
      matrix[l] = {};
      instKeys.forEach((i) => {
        matrix[l][i] = { total: 0, S: 0, DELTA: 0, DELTA_NEW: 0, DELTA_UP: 0, E: 0 };
      });
    });
    instKeys.forEach((i) => {
      byInstrument[i] = { total: 0, S: 0, DELTA: 0, DELTA_NEW: 0, DELTA_UP: 0, E: 0 };
    });

    const totals = { total: 0, S: 0, DELTA: 0, DELTA_NEW: 0, DELTA_UP: 0, E: 0, eligiblePool: 0 };

    rows.forEach((r) => {
      totals.total += 1;
      const isS = r.status === 'S';
      const isNew = r.status === 'DELTA_NEW';
      const isUp = r.status === 'DELTA_UP';
      const isDelta = isNew || isUp;
      const isE = r.status === 'E';

      if (isS) { totals.S += 1; totals.eligiblePool += 1; }
      if (isNew) { totals.DELTA_NEW += 1; totals.DELTA += 1; totals.eligiblePool += 1; }
      if (isUp) { totals.DELTA_UP += 1; totals.DELTA += 1; totals.eligiblePool += 1; }
      if (isE) { totals.E += 1; }

      const targets = [byLayer[r.layer], byInstrument[r.instrument], matrix[r.layer] && matrix[r.layer][r.instrument]];
      targets.forEach((bucket) => {
        if (!bucket) return;
        bucket.total += 1;
        if (isS) bucket.S += 1;
        if (isNew) { bucket.DELTA_NEW += 1; bucket.DELTA += 1; }
        if (isUp) { bucket.DELTA_UP += 1; bucket.DELTA += 1; }
        if (isE) bucket.E += 1;
      });
    });

    return { totals, byLayer, byInstrument, matrix };
  }

  function filterPolicyLedger(layerOrOpts, status, query, instrument) {
    let opts;
    if (layerOrOpts && typeof layerOrOpts === 'object') {
      opts = layerOrOpts;
    } else {
      opts = {
        layer: layerOrOpts || 'ALL',
        status: status || 'ALL',
        query: query || '',
        instrument: instrument || 'ALL',
        tier: 'ALL',
      };
    }

    const layer = opts.layer || 'ALL';
    const inst = opts.instrument || 'ALL';
    const st = opts.status || 'ALL';
    const tier = opts.tier || 'ALL';
    const q = String(opts.query || '').trim().toLowerCase();

    const items = POLICY_UNIVERSE_LEDGER.filter((item) => {
      if (layer !== 'ALL' && item.layer !== layer) return false;
      if (inst !== 'ALL' && item.instrument !== inst) return false;
      if (st === 'ELIGIBLE') {
        if (item.status === 'E') return false;
      } else if (st === 'DELTA') {
        if (item.status !== 'DELTA_NEW' && item.status !== 'DELTA_UP') return false;
      } else if (st !== 'ALL' && item.status !== st) {
        return false;
      }
      if (tier !== 'ALL' && item.tier !== tier) return false;
      if (q) {
        const hay = [
          item.id,
          item.layer,
          item.instrument,
          item.name,
          item.statusLabel,
          item.tier || '',
          item.detail,
          item.portalLabel || '',
          (item.docLinks || []).map((d) => d.label).join(' '),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return {
      items,
      summary: summarizePolicyLedger(items),
    };
  }

  /**
   * 7. 현장 임장 30대 체크리스트(RF-01~05 + CK-01~25) · 매물 A/B/C 종합 비교 · /browser 가상임장 프롬프트 엔진
   * P10(personas/P10_여의도선릉_온라인사전임장_실전동선_단지검증형.md) §4-3 스키마와 1:1 정합
   */
  const IMJANG_RED_FLAGS = [
    {
      code: 'RF-01',
      tag: '용도·위반·호수',
      label: '건축물대장 근생·사무소·고시원(대출불가)·위반건축물 표기, 전입불가 요구, 현관문 호수≠현황도, 또는 오피스텔 주거용 미표기',
    },
    {
      code: 'RF-02',
      tag: '권리·126%·사기',
      label: '등기부 말소사항 포함 압류·가압류·임차권등기·신탁(원칙 회피), 대지권 불일치, 타세대 전입, 126%/60%/다가구 80% 초과, 악성임대인·동시진행 의심',
    },
    {
      code: 'RF-03',
      tag: '침수 위험',
      label: '도림천·안양천 등 침수이력 저지대 반지하/지하층이거나 1층 침수흔적·차수판(물막이판) 부재',
    },
    {
      code: 'RF-04',
      tag: '중대 하자',
      label: '천장·외벽·창틀 주변 광범위한 누수 얼룩·검은 곰팡이·심한 하수구/곰팡이 악취',
    },
    {
      code: 'RF-05',
      tag: '계약·보증 거부',
      label: '본계약 필수 보호 특약 5종, 임대인 미납세금·4대보험 열람, 또는 민간임대 HUG 임대보증서 사본(만료일 일치) 제시 거부',
    },
  ];

  const IMJANG_QUALITY_CHECKS = [
    { code: 'CK-01', group: '수압·배수', points: 4, label: '세면대·샤워기·싱크대 3곳 동시 개방 + 변기 물 내릴 때 수압 급락 없음' },
    { code: 'CK-02', group: '수압·배수', points: 4, label: '욕실·싱크대·세탁실 배수 속도 정상 및 역류·고임·배수 트랩 악취 없음' },
    { code: 'CK-03', group: '수압·배수', points: 4, label: '온수 전환 15초 이내 및 온도 안정(보일러 제조 연식 10년 이내 권장)' },
    { code: 'CK-04', group: '결로·곰팡이·누수', points: 4, label: '붙박이장·신발장·싱크대 하부장·외벽 구석 벽지 습기·들뜸·곰팡이 없음' },
    { code: 'CK-05', group: '결로·곰팡이·누수', points: 4, label: '창문 실리콘·샷시 틈새·천장 모서리 누수 얼룩·부분 도배 덧바름 없음' },
    { code: 'CK-06', group: '결로·곰팡이·누수', points: 4, label: '화장실 타일 줄눈·천장 점검구 배관 누수 없음 및 환풍기 흡입력 정상' },
    { code: 'CK-07', group: '방음·진동', points: 4, label: '옆집 경계벽 노크 시 석고 가벽(통울림) 아닌 콘크리트·조적 벽체 확인' },
    { code: 'CK-08', group: '방음·진동', points: 4, label: '창문 개폐 전·후 지상철·고가·공항대로/경인로·상권 소음 차단 양호' },
    { code: 'CK-09', group: '방음·진동', points: 4, label: '현관문 밀폐력(복도 발소리·엘리베이터 소음 차단) 및 층간소음 특이사항 없음' },
    { code: 'CK-10', group: '창호·채광·보일러', points: 4, label: '이중창(페어유리) 설치 및 창틀 잠금장치·방풍 모헤어 양호(외풍 없음)' },
    { code: 'CK-11', group: '창호·채광·보일러', points: 4, label: '주간 직사광선·채광량 양호(앞 건물 이격거리 2m 이상·사생활 보호)' },
    { code: 'CK-12', group: '창호·채광·보일러', points: 4, label: '보일러실·분배기 녹/누수 없음 및 바닥 고른 발열·가스 경보기 정상' },
    { code: 'CK-13', group: '환기·악취', points: 4, label: '주방 후드·욕실 환풍기 작동 시 담배·음식 냄새 역류 없음' },
    { code: 'CK-14', group: '환기·악취', points: 4, label: '창문 개방 면적·맞통풍 구조 충분해 실내 습도·공기 순환 양호' },
    { code: 'CK-15', group: '관리비·계량기', points: 4, label: '복도·외벽 전기·가스·수도 개별 계량기 호실별 분리 설치 확인' },
    { code: 'CK-16', group: '관리비·계량기', points: 4, label: '최근 2개월 실제 관리비 고지서 확인(월세 쪼개기·과다 공용관리비 없음)' },
    { code: 'CK-17', group: '관리비·계량기', points: 4, label: '실내 휴대폰 5G/LTE 통화 감도 및 초고속 인터넷 단자 정상' },
    { code: 'CK-18', group: '옵션·방충', points: 4, label: '에어컨(내부 곰팡이·냉방)·세탁기·냉장고·인덕션 작동 및 청소 상태 양호' },
    { code: 'CK-19', group: '옵션·방충', points: 4, label: '방충망 찢어짐·틈새 없음 및 주방·욕실 배수구 해충 흔적 없음' },
    { code: 'CK-20', group: '보안·CCTV', points: 4, label: '공동현관 도어락/로비폰 정상 작동 및 무인택배함·관리실 유무 양호' },
    { code: 'CK-21', group: '보안·CCTV', points: 4, label: '출입구·엘리베이터·복도·주차장 CCTV 사각지대 없이 설치·점등' },
    { code: 'CK-22', group: '보안·CCTV', points: 4, label: '세대 현관 이중잠금·외시경 정상 및 저층(1~3층) 방범창·배관 덮개 설치' },
    { code: 'CK-23', group: '귀갓길·경사', points: 4, label: '지하철역 출구→현관 실측 도보 10분 이내 및 평지~완만 경사' },
    { code: 'CK-24', group: '귀갓길·경사', points: 4, label: '일몰 후 야간 귀갓길 가로등·CCTV·편의점 확보 및 유흥골목 회피' },
    { code: 'CK-25', group: '생활 인프라', points: 4, label: '도보 5분 내 편의점·마트·코인빨래방·청결한 분리수거장·병원/약국 확보' },
  ];

  const IMJANG_NEIGHBORHOOD_META = {
    dangsan: {
      name: '당산 · 선유도',
      district: '영등포구',
      exits: '당산역 3~5·11·12번 출구 (2·9급행)',
      bonus: '영등포구 만 29세 중개보수 20% 감면(#93, 환산 9,500만 미만·SH/1억+ 비적용·27 생일 전 한정) · 안심홈세트(#95)',
    },
    yeongdeungpo_gucheong: {
      name: '영등포구청 · 문래',
      district: '영등포구',
      exits: '영등포구청역 4·6번 출구 (2·5호선 · 포레나당산 6번 출구)',
      bonus: '영등포구 만 29세 중개보수 20% 감면(#93, 환산 9,500만 미만·SH/1억+ 비적용·27 생일 전 한정) · 안심홈세트(#95)',
    },
    noryangjin: {
      name: '노량진 · 상도 · 사당',
      district: '동작구',
      exits: '노량진역 4·6번 출구 (1·9급행 · 더써밋/한강 방면 평지; 1번 지상철길·본동 언덕/3번 학원가 구분)',
      bonus: '동작구 소득무관 추첨 월세 200만/전세이자 150만 택1(#89, 공공임대·서울이자 중복 제외 확인) · 안심홈세트(#97)',
    },
    yeomchang: {
      name: '염창 · 등촌 · 가양',
      district: '강서구',
      exits: '염창역 1·2번 출구 (9급행 · 강서구 염창동 평지; 3·4번은 양천구 목2동)',
      bonus: '강서구 1인가구 안심홈세트(#99) · 9호선 버팀목 오피스텔 핵심축',
    },
    wangsimni: {
      name: '왕십리 · 행당',
      district: '성동구',
      exits: '왕십리역 1·2·6번 출구 (양방향 100% 무환승; 행당역은 5호선 단독 1환승)',
      bonus: '성동형 청년월세 240만(#90, 재산 1.3억↓·청년안심/서울이자 중복 제외 확인) · 성동 웰컴 이음이사(#101, 서울 내 이동)',
    },
    sillim: {
      name: '신림 · 봉천 · 벤처',
      district: '관악구',
      exits: '신림역 1·2·7·8번(도림천 평지·유흥골목 회피) · 서울대입구역 1·2번(BX201, 봉천역 아님) · 샛강 9일반 전용',
      bonus: '관악형 청년월세 240만(#91, 60점 배점 열위) · 주거환경개선비 20만(#92, 중위 150%↓·자부담 10%) · 관악 중개감면(7,500만↓) · 안심장비(#98)',
    },
    seonjeongneung: {
      name: '선정릉 · 선릉 · 역삼',
      district: '강남구',
      exits: '선정릉역 1·2번 · 선릉역 10번 출구 (9급행·수인분당)',
      bonus: '강남구 대출이자 연 180만(#87, 시중 일반대출 한정 · 공공임대·기금·서울시 중복 불가) · 강남 직장인 STAY.G 무료(#96)',
    },
    l7_guro_geumcheon: {
      name: '7호선 ① 구로 · 금천 (천왕 · 가산)',
      district: '구로구·금천구',
      exits: '천왕역 2번 · 가산디지털단지 6·9·10번 (1·7호선 · 에스컬레이터 출구)',
      bonus: 'SH·LH G밸리 공공임대 집중 · 1인가구 안심장비 · 광명 철산·광명사거리 비서울 경계 회피 필수',
    },
    l7_sinpung_boramae: {
      name: '7호선 ② 신풍 · 보라매 · 신대방삼거리',
      district: '영등포구·동작구',
      exits: '신풍역 2번(지하직결) · 보라매역 2·3번(신림선 3분 환승) · 신대방삼거리역 2번',
      bonus: '영등포 #93(9,500만 미만) · 동작 #89 추첨(공공·청년안심·서울이자 중복 제외) · 보라매→샛강 9분',
    },
    l7_dongjak_central: {
      name: '7호선 ③ 장승배기 · 상도 · 이수',
      district: '동작구·서초구',
      exits: '장승배기역 4번 · 이수역 1·7번 평지 (4·7호선 · 상도 휴엔하임은 장승배기 1분)',
      bonus: '동작 #89(공공·서울이자 중복 제외) · 서초 #88 시중대출 한정(연 100만) · 사당 코브 민간 X 회피',
    },
    l7_seocho_gangnam: {
      name: '7호선 ④ 고속터미널 · 반포 · 논현 · 강남구청',
      district: '서초구·강남구',
      exits: '반포/고터 · 신논현 3번(논현 3번 13분) · 강남구청 2번(지하직결 · 선릉 2정거장)',
      bonus: '서초 #88 / 강남 #87 제1금융 시중대출 한정 · 강남 직장인 STAY.G 무료',
    },
    l7_gwangjin_east: {
      name: '7호선 ⑤ 건대입구 · 군자 · 자양',
      district: '광진구',
      exits: '건대입구 5·6번(자양측 평지 · 1·2번 유흥 회피) · 군자 1번(5호선 여의도 직통)',
      bonus: '광진형 청년월세 240만(중위 150%↓·8천/60만↓·재산 1.3억↓·공공/청년안심/서울이자 중복 불가)',
    },
    l7_jungnang_nowon: {
      name: '7호선 ⑥ 사가정 · 상봉 · 노원 (동북 마지노선)',
      district: '중랑구·노원구',
      exits: '상봉역 2·4번 평지(7·경의·경춘) · 노원역 3번(여의도 D2D 72~78분 컷오프 실증)',
      bonus: '중랑구 안심장비(2.5억↓) · 상봉 SH 382세대 대단지 · 태릉입구~도봉산은 여의도 62~82분 컷오프',
    },
    sl_songpa_munjeong: {
      name: '선릉확장 ① 송파 · 잠실 · 문정',
      district: '송파구',
      exits: '문정역 도보 2분 · 장지역 8분 · 잠실새내 4번 (2·8호선 · 360 버스 0환승)',
      bonus: '송파구 2026 신설 전세사기피해자 지원(50만) · 안심홈(4억↓) · 잠실 센트럴파크 민간(SL-03) X 격리',
    },
    sl_gangdong_cheonho: {
      name: '선릉확장 ② 강동 천호 · 길동',
      district: '강동구',
      exits: '천호역 3~5분(5·8호선 · 여의도 0환승) · 길동역 1번 · 341 버스 선릉 0환승',
      bonus: '강동구 안심홈세트(환산 5억 이하 서울 최고 한도) · 5호선 여의도 무환승 + 341 선릉 직통',
    },
    sl_guui_dongdaemun: {
      name: '선릉확장 ③ 구의 · 장한평 · 청량리',
      district: '광진구·동대문구',
      exits: '구의역 1번(2호선 선릉 15분 0환승) · 장한평역 3·4번(5호선 여의도 0환승) · 청량리(분당 평일 ~9회)',
      bonus: '광진형 월세 240만(중복 제외) · 동대문 안심홈(2.5억↓) · 동대문 주간 선릉 직통버스 부재(심야 N13)',
    },
    sl_mapo_seodaemun_ep: {
      name: '선릉확장 ④ 공덕 · 충정로 · 불광',
      district: '마포구·서대문구·은평구',
      exits: '공덕역 5분(740 0환승) · 충정로역 1~2분(2·5호선 양방향 0환승 · 472) · 불광역 3~5분',
      bonus: '은평형 월세 120만(재산 1억↓·중복 제외) · 서대문 2027 중개조례(중위 120%↓ 초과 탈락) · 마포 #102',
    },
    sl_yongsan_jung_seongbuk: {
      name: '선릉확장 ⑤ 삼각지 · 충무로 · 미아사거리',
      district: '용산구·중구·성북구',
      exits: '삼각지역 1~3분(740 0환승) · 충무로/을지로4가 7~9분(2·5호선 0환승) · 미아사거리 2번',
      bonus: '중구 내편청년 중개·이사비 최대 40만(임대차 6억↓·서울 40만 중복 불가) · 용산 안심홈(3억↓)',
    },
    sl_yangcheon_gudi_seocho: {
      name: '선릉확장 ⑥ 오목교 · 구로디지털 · 서초역',
      district: '양천구·관악구·서초구',
      exits: '오목교역 4~7분(5호선 여의도 10분) · 구로디지털 6번(2호선 선릉 24분) · 서초역 3·4번(선릉 7분)',
      bonus: '양천 안심홈(3.5억↓) · 관악 주거개선비 20만(#92, 자부담 10%) · 서초 #88 시중대출 한정',
    },
  };

  const LINE7_CORRIDORS = [
    { id: 'l7_guro_geumcheon', name: '7호선 ① 구로 · 금천 (천왕·가산)', lines: '1·7호선', ybdMin: 26, gbdMin: 38, ybdCongestion: 3.4, gbdCongestion: 3.6, ybdTransfers: 1, gbdTransfers: 1 },
    { id: 'l7_sinpung_boramae', name: '7호선 ② 신풍 · 보라매 · 신대방삼거리', lines: '7·신림선', ybdMin: 20, gbdMin: 35, ybdCongestion: 2.3, gbdCongestion: 2.8, ybdTransfers: 1, gbdTransfers: 1 },
    { id: 'l7_dongjak_central', name: '7호선 ③ 장승배기 · 상도 · 이수', lines: '4·7호선', ybdMin: 22, gbdMin: 28, ybdCongestion: 2.6, gbdCongestion: 2.7, ybdTransfers: 1, gbdTransfers: 1 },
    { id: 'l7_seocho_gangnam', name: '7호선 ④ 고터 · 반포 · 논현 · 강남구청', lines: '3·7·9급·분당', ybdMin: 20, gbdMin: 15, ybdCongestion: 3.0, gbdCongestion: 2.2, ybdTransfers: 1, gbdTransfers: 0.5 },
    { id: 'l7_gwangjin_east', name: '7호선 ⑤ 건대입구 · 군자 · 자양', lines: '2·5·7호선', ybdMin: 36, gbdMin: 19, ybdCongestion: 2.4, gbdCongestion: 3.2, ybdTransfers: 0.5, gbdTransfers: 0.5 },
    { id: 'l7_jungnang_nowon', name: '7호선 ⑥ 사가정 · 상봉 · 노원', lines: '4·7·경의·경춘', ybdMin: 56, gbdMin: 40, ybdCongestion: 3.2, gbdCongestion: 3.5, ybdTransfers: 1, gbdTransfers: 1 },
  ];

  const SEOLLEUNG_EXT_CORRIDORS = [
    { id: 'sl_songpa_munjeong', name: '선릉확장 ① 송파 · 잠실 · 문정', lines: '2·8·9급·360', ybdMin: 36, gbdMin: 20, ybdCongestion: 3.1, gbdCongestion: 2.4, ybdTransfers: 1, gbdTransfers: 0.5 },
    { id: 'sl_gangdong_cheonho', name: '선릉확장 ② 강동 천호 · 길동', lines: '5·8호선·341', ybdMin: 38, gbdMin: 25, ybdCongestion: 2.5, gbdCongestion: 2.8, ybdTransfers: 0, gbdTransfers: 1 },
    { id: 'sl_guui_dongdaemun', name: '선릉확장 ③ 구의 · 장한평 · 청량리', lines: '2·5·경의·분당', ybdMin: 35, gbdMin: 21, ybdCongestion: 2.4, gbdCongestion: 2.5, ybdTransfers: 0.5, gbdTransfers: 0.5 },
    { id: 'sl_mapo_seodaemun_ep', name: '선릉확장 ④ 공덕 · 충정로 · 불광', lines: '2·3·5·6·740·472', ybdMin: 18, gbdMin: 37, ybdCongestion: 2.2, gbdCongestion: 2.7, ybdTransfers: 0.5, gbdTransfers: 0.5 },
    { id: 'sl_yongsan_jung_seongbuk', name: '선릉확장 ⑤ 삼각지 · 충무로 · 미아사거리', lines: '2·3·4·5·6·740·472', ybdMin: 24, gbdMin: 29, ybdCongestion: 2.4, gbdCongestion: 2.6, ybdTransfers: 0.5, gbdTransfers: 1 },
    { id: 'sl_yangcheon_gudi_seocho', name: '선릉확장 ⑥ 오목교 · 구디 · 서초역', lines: '2·5호선·740·6411', ybdMin: 19, gbdMin: 24, ybdCongestion: 2.4, gbdCongestion: 2.5, ybdTransfers: 0.5, gbdTransfers: 0.5 },
  ];

  const SEOUL_25_GU_AUDIT = [
    { name: '영등포구', region: '서남', hasLine7: true, keyRoute: '당산(2·9급)·영등포구청(2·5)·신풍(7)', ybdMinRange: '12~24분', gbdMinRange: '35~46분', marketWolse: '79만(확정·4위) / OT 65~85만', marketJeonse: '2.22억 / OT 2.0~2.6억', districtPolicy: '만 29세 중개 20% 감면(#93, 9,500만 미만·27 생일 전) · 안심홈(#95)', tier: 'Tier S' },
    { name: '동작구', region: '서남', hasLine7: true, keyRoute: '노량진(1·9급)·보라매·장승배기·이수(4·7)', ybdMinRange: '12~34분', gbdMinRange: '28~44분', marketWolse: '65~72만 / OT 65~78만', marketJeonse: '2.20억 / OT 1.9~2.5억', districtPolicy: '소득무관 추첨 월세 200만/전세이자 150만(#89, 중복제외) · 안심홈(#97)', tier: 'Tier S' },
    { name: '성동구', region: '동북', hasLine7: false, keyRoute: '왕십리(2·5·분당 0환승)·성수·옥수', ybdMinRange: '38~45분', gbdMinRange: '18~24분', marketWolse: '75만(확정·공동7위) / OT 70~85만', marketJeonse: '2.05~2.25억 / OT 2.1~2.6억', districtPolicy: '성동형 청년월세 240만(#90, 재산 1.3억↓·중복제외) · 웰컴 이음이사(#101)', tier: 'Tier S' },
    { name: '광진구', region: '동북', hasLine7: true, keyRoute: '건대입구(2·7)·구의(2)·군자(5·7)·146버스', ybdMinRange: '40~49분', gbdMinRange: '24~31분', marketWolse: '77만(확정·공동5위) / OT 65~80만', marketJeonse: '2.33억(3위) / OT 2.0~2.6억', districtPolicy: '광진형 청년월세 240만(신규발굴 · 중위 150%↓·8천/60만↓·중복제외) · 안심홈', tier: 'Tier A' },
    { name: '강서구', region: '서남', hasLine7: false, keyRoute: '염창·등촌·가양(9급/일반 · 선정릉 1환승)', ybdMinRange: '17~22분', gbdMinRange: '38~43분', marketWolse: '73~74만(확정·10위) / OT 55~72만', marketJeonse: '1.85~2.10억 / OT 1.8~2.4억', districtPolicy: '1인가구 안심홈세트(#99) · 전세사기 피해 지원(#100 비상용)', tier: 'Tier A' },
    { name: '관악구', region: '서남', hasLine7: false, keyRoute: '신림(2·신림)·서울대입구·봉천(2호선 0환승)', ybdMinRange: '30~42분', gbdMinRange: '26~31분', marketWolse: '60~70만 / OT 55~68만', marketJeonse: '1.76억 / OT 1.7~2.2억', districtPolicy: '관악형 월세 240만(#91) · 주거개선 20만(#92, 자부담 10%) · 중개감면(7,500만↓)', tier: 'Tier A' },
    { name: '강남구', region: '동남', hasLine7: true, keyRoute: '선릉(2·분당)·선정릉(9급)·강남구청(7·분당)·논현', ybdMinRange: '26~35분', gbdMinRange: '8~20분', marketWolse: '97만(확정·1위) / OT 80~100만+', marketJeonse: '2.54억(2위) / OT 2.2~3.0억+', districtPolicy: '청년 전세이자 연 180만(#87, 제1금융 시중대출 한정) · STAY.G 무료(#96)', tier: 'Tier A' },
    { name: '서초구', region: '동남', hasLine7: true, keyRoute: '고속터미널(3·7·9급)·반포·내방(7)·서초·교대(2)', ybdMinRange: '20~31분', gbdMinRange: '16~31분', marketWolse: '77만(26.11 90만) / OT 75~95만', marketJeonse: '2.67억(1위) / OT 2.3~3.0억', districtPolicy: '서초형 전세이자 연 100만(#88, 시중대출 한정) · 서리풀 보디가드(#103)', tier: 'Tier A' },
    { name: '구로구', region: '서남', hasLine7: true, keyRoute: '대림·구로디지털(2호선 0환승)·천왕·온수(7)', ybdMinRange: '29~45분', gbdMinRange: '34~56분', marketWolse: '58~68만 / OT 55~70만', marketJeonse: '1.59억 / OT 1.6~2.2억', districtPolicy: '자체 미혼 월세·이자 없음(신혼 한정) · 안심장비(2.5억↓) · 구로주거상담소', tier: 'Tier B' },
    { name: '금천구', region: '서남', hasLine7: true, keyRoute: '가산디지털단지(1·7호선 · 대림 2호선 환승)', ybdMinRange: '30~35분', gbdMinRange: '45~48분', marketWolse: '83만(3위·신축비중) / OT 58~72만', marketJeonse: '1.82억 / OT 1.7~2.2억', districtPolicy: 'SH·LH G밸리 청년 공공/매입 집중 공급 · 1인가구 안심장비', tier: 'Tier B' },
    { name: '중랑구', region: '동북', hasLine7: true, keyRoute: '사가정·면목·상봉(7호선) · 146버스 0환승', ybdMinRange: '53~59분', gbdMinRange: '37~40분', marketWolse: '68~78만 / OT 55~70만', marketJeonse: '1.70~2.05억 / OT 1.7~2.2억', districtPolicy: '안심장비(환산 2.5억↓) · 상봉 청년안심 대단지 집중(선릉 마지노선)', tier: 'Tier B' },
    { name: '송파구', region: '동남', hasLine7: false, keyRoute: '잠실·잠실새내(2호선 0환승)·문정(8)·360버스', ybdMinRange: '38~48분', gbdMinRange: '14~26분', marketWolse: '65~74만 / OT 65~85만', marketJeonse: '2.05~2.25억 / OT 2.0~2.6억', districtPolicy: '2026 신설 전세사기피해자 지원(50만) · 안심홈(4억↓)', tier: 'Tier B' },
    { name: '강동구', region: '동남', hasLine7: false, keyRoute: '천호(5·8)·길동(5)·중앙보훈병원(9급)·341버스', ybdMinRange: '40~48분', gbdMinRange: '28~36분', marketWolse: '65~73만 / OT 60~75만', marketJeonse: '2.30억(공동4위) / OT 1.9~2.5억', districtPolicy: '주거안전 취약계층 안심홈세트(환산 5억 이하 서울 최고 한도)', tier: 'Tier B' },
    { name: '동대문구', region: '동북', hasLine7: false, keyRoute: '답십리·장한평(5호선)·청량리(분당 평일 ~9회)', ybdMinRange: '37~42분', gbdMinRange: '25~33분', marketWolse: '70만(11위) / OT 60~75만', marketJeonse: '1.95~2.15억 / OT 1.8~2.3억', districtPolicy: '안심홈세트(주택가액 2.5억↓) · 주간 선릉 직통버스 부재(심야 N13)', tier: 'Tier B' },
    { name: '마포구', region: '서북', hasLine7: false, keyRoute: '합정·홍대(2호선 0환승)·공덕(5·6)·740버스', ybdMinRange: '14~22분', gbdMinRange: '38~48분', marketWolse: '75만(공동7위) / OT 70~85만', marketJeonse: '2.24억(7위) / OT 2.1~2.7억', districtPolicy: '마포구 1인가구 안심장비(#102) · 서울시 공통 사업 연계', tier: 'Tier B' },
    { name: '양천구', region: '서남', hasLine7: false, keyRoute: '오목교·목동·신정(5호선 여의도 0환승·6411)', ybdMinRange: '18~24분', gbdMinRange: '44~50분', marketWolse: '74만(9위) / OT 60~75만', marketJeonse: '1.90~2.15억 / OT 1.8~2.3억', districtPolicy: '안심홈세트(환산 3.5억↓) · 여의도 20분 초강세/선릉 45분+ 경계', tier: 'Tier B' },
    { name: '용산구', region: '도심', hasLine7: false, keyRoute: '삼각지·신용산(4·6·740)·한남(472 0환승)', ybdMinRange: '24~32분', gbdMinRange: '30~38분', marketWolse: '93만(확정·2위) / OT 75~95만', marketJeonse: '2.29억(6위) / OT 2.2~2.8억', districtPolicy: '1인가구 안심홈세트(환산 3억↓) · 고시세로 청년안심 한정 적합', tier: 'Tier B' },
    { name: '중구', region: '도심', hasLine7: false, keyRoute: '신당·을지로·시청(2호선 0환승)·충무로(3·4)', ybdMinRange: '28~34분', gbdMinRange: '31~38분', marketWolse: '68~75만 / OT 70~90만', marketJeonse: '2.31억(공동4위) / OT 2.1~2.7억', districtPolicy: '내편청년 중구 중개·이사비 최대 40만(신규발굴 · 임대차 6억↓!) · 안심홈', tier: 'Tier B' },
    { name: '종로구', region: '도심', hasLine7: false, keyRoute: '종로3가(1·3·5)·종각·동묘앞 (2호선 1환승)', ybdMinRange: '28~35분', gbdMinRange: '38~46분', marketWolse: '65~73만 / OT 65~85만', marketJeonse: '1.60~2.05억 / OT 1.9~2.5억', districtPolicy: '1인가구 안심홈세트(중위 150%↓) · 신축 소형 공급 희소', tier: 'Tier C' },
    { name: '서대문구', region: '서북', hasLine7: false, keyRoute: '신촌·이대·충정로(2호선 0환승)·740/472버스', ybdMinRange: '25~33분', gbdMinRange: '44~52분', marketWolse: '52~65만 / OT 58~72만', marketJeonse: '1.45~1.85억 / OT 1.7~2.2억', districtPolicy: '2027.1.1 중개보수 조례(중위 120%↓ → 본 프로필 월 355만 초과 탈락!) · 안심장비', tier: 'Tier C' },
    { name: '은평구', region: '서북', hasLine7: false, keyRoute: '불광·연신내(3·6)·DMC(740버스 · 472 미경유)', ybdMinRange: '36~48분', gbdMinRange: '52~64분', marketWolse: '58~68만 / OT 55~65만', marketJeonse: '1.70억 / OT 1.6~2.1억', districtPolicy: '은평형 청년월세 120만(신규발굴 · 재산 1억↓·중복제외) · 선릉 D2D 초과 컷오프', tier: 'Tier C' },
    { name: '성북구', region: '동북', hasLine7: false, keyRoute: '성신여대(4)·안암·보문(6)·길음 (1환승)', ybdMinRange: '42~52분', gbdMinRange: '40~49분', marketWolse: '60~71만 / OT 55~70만', marketJeonse: '1.55~1.95억 / OT 1.6~2.1억', districtPolicy: '도전숙(직주혼합) · 전세사기피해자 지원 · 안심장비(2.5억↓)', tier: 'Tier C' },
    { name: '노원구', region: '동북', hasLine7: true, keyRoute: '태릉입구·하계·노원(4·7호선) · 146버스', ybdMinRange: '62~78분+', gbdMinRange: '46~60분', marketWolse: '46만(확정·최저권) / OT 50~62만', marketJeonse: '1.22억(최저권) / OT 1.4~1.9억', districtPolicy: '안심홈세트 · 여의도 D2D 62~78분+ 명백 통근 컷오프(L7-18 실증)', tier: 'Tier C' },
    { name: '강북구', region: '동북', hasLine7: false, keyRoute: '미아사거리·수유(4호선 1환승)·우이신설', ybdMinRange: '55~66분', gbdMinRange: '48~58분', marketWolse: '59만(하위권) / OT 50~62만', marketJeonse: '1.23억(최저권) / OT 1.3~1.8억', districtPolicy: '강북구 안심꾸러미 · 양방향 50~66분 통근 한계 초과 컷오프', tier: 'Tier C' },
    { name: '도봉구', region: '동북', hasLine7: true, keyRoute: '도봉산(1·7호선)·창동·쌍문(4호선 1환승)', ybdMinRange: '76~82분', gbdMinRange: '58~64분', marketWolse: '48~52만(하위권) / OT 48~60만', marketJeonse: '1.44억(하위권) / OT 1.4~1.9억', districtPolicy: '안심장비 · 서울 최북단 양방향 왕복 2.5시간+ 완전 컷오프', tier: 'Tier C' },
  ];

  const NON_SEOUL_BORDER_TRAPS = [
    {
      id: 'gwangmyeong_line7',
      area: '7호선 철산역 · 광명사거리역 (경기도 광명시)',
      excludedBenefits: '서울시 이자지원(연 최대 400만) · 서울시 청년월세(240만) · 서울시 이사비(40만) · 1인가구 안심계약 동행 · 기후동행카드 광명버스 불가',
      annualLossSummary: '서울 대비 연 최대 330~400만 원 손실 (광명 자체 이자지원 연 60~70만·버팀목 중복불가 / 중앙 기금 버팀목·HUG 40만 환급만 동일 · 교통비는 K-패스/The 경기패스 환급 대체)',
    },
    {
      id: 'seongnam_bundang_line8',
      area: '수인분당선 복정역 2번 출구(복정동)·가천대~모란 & 8호선 남위례~모란 (경기도 성남시)',
      excludedBenefits: '서울시 이자지원·월세·이사비·SH 공공·안심계약 전액 불가 (복정역 역사만 송파구 장지동, 2번 출구 원룸촌은 경기도 성남시 수정구 복정동!)',
      annualLossSummary: '행정구역 미확인 계약 시 서울시·SH 모든 혜택 박탈 (중앙 기금 버팀목·#03만 가능; 8호선 장자호수공원~별내는 구리·남양주 비서울)',
    },
  ];

  const SEOLLEUNG_DIRECT_BUSES = [
    { route: '360', type: '간선', axis: '테헤란로 (23-259/23-218)', bidirectional: true, corridor: '복정·문정·송파·석촌·잠실·선릉·강남·고터·동작·노량진·여의도', interval: '5~8분', note: '진짜 여의도↔선릉↔송파 단일 0환승 황금버스 (사당·교대 미경유)' },
    { route: '341', type: '간선', axis: '테헤란로 (23-259/23-218)', bidirectional: true, corridor: '강동공영·길동·강동역·천호역·잠실·삼성·선릉·강남·양재', interval: '8~12분', note: '강동→선릉 유일 주간 0환승 (천호/길동 35~45분)' },
    { route: '146', type: '간선', axis: '테헤란로 (23-259/23-218)', bidirectional: true, corridor: '상계·노원·하계·태릉·군자교·화양(건대)·청담·삼성·선릉·강남', interval: '5~12분', note: '동북부 7호선 축 버스 대안 (건대→선릉 25~35분)' },
    { route: '740', type: '간선', axis: '테헤란로 (23-259/23-218)', bidirectional: true, corridor: 'DMC·신촌·공덕·삼각지(전쟁기념관)·반포IC·서초·교대·강남·선릉·삼성', interval: '6~12분', note: '여의도·고터 미경유! 공덕·삼각지·서초↔선릉 0환승' },
    { route: '472', type: '간선', axis: '선릉로 (23-276/23-214)', bidirectional: true, corridor: '개포·한티·선릉·선정릉·강남구청·한남·을지로입구·충정로·이대·신촌', interval: '6~10분', note: '은평 미경유! 충정로·을지로·한남↔선릉 0환승' },
    { route: '4312', type: '지선', axis: '선릉로 (23-276/23-214)', bidirectional: true, corridor: '개포·양재·강남·신사·강남구청·선릉·한티·대치·헬리오·가락시장', interval: '7~13분', note: '구 4412 · 송파 가락·강남 서측↔선릉로 양방향 직통' },
    { route: '333', type: '간선', axis: '테헤란로 (23-259)', bidirectional: false, corridor: '복정·위례·문정·가락·수서·한티→선릉역→삼성·잠실→올림픽공원', interval: '9~13분', note: '편도 주의! 출근(올림픽공원행)만 정차 · 퇴근(복정행) 선릉 미경유' },
    { route: '6411', type: '지선', axis: '선릉로 (23-276 회차)', bidirectional: false, corridor: '양천 신정·구로·신도림·대림·신풍·노량진·고터·선정릉→선릉 7번 회차', interval: '9~14분', note: '양천·구로·노량진→선릉 0환승 회차(45~65분)' },
    { route: '3414', type: '지선', axis: '선릉로 (23-276/23-214)', bidirectional: true, corridor: '오금·방이·잠실·삼성·청담·선릉·개포', interval: '6~15분', note: '방이·잠실↔선릉 0환승(30~40분)' },
    { route: '3426', type: '지선', axis: '선릉로 (23-276/23-214)', bidirectional: true, corridor: '장지·수서·개포·한티·선릉·청담', interval: '6~15분', note: '수서·장지↔선릉 0환승(25~35분)' },
    { route: 'N13', type: '심야', axis: '테헤란로 (23-259/23-218)', bidirectional: true, corridor: '청량리·동대문·약수↔선릉↔잠실·복정', interval: '15~38분', note: '동대문(청량리)↔선릉 유일 직통(심야 전용)' },
    { route: 'N31', type: '심야', axis: '테헤란로 (23-259/23-218)', bidirectional: true, corridor: '강동·천호↔선릉↔종로', interval: '15~38분', note: '강동·종로 심야 0환승 귀가 보험' },
    { route: 'N61', type: '심야', axis: '테헤란로 (23-259/23-218)', bidirectional: true, corridor: '신림·사당↔선릉↔건대·상계', interval: '15~38분', note: '관악·광진·노원 심야 0환승 귀가 보험' },
  ];

  const SEOLLEUNG_NON_STOPPING_BUSES = ['242', '3411', '3412', '301', '350', '401', '420', '143', '3422', '4319'];

  const PUBLIC_HOUSING_BIG3_COMPARISON = [
    {
      id: 'maeip_general',
      name: '① 청년 매입임대 (일반형 · LH/SH)',
      agency: 'LH 청약플러스 · SH 서울주택도시개발공사',
      incomeAssetRule: '3순위 본인 도시근로자 120%(457.6만↓) · 자산 2.51억↓ · 차량 4,542만↓',
      rentLevel: '시세 40~50% (보증 100~200만 + 월세 20~45만 · 전환 6%)',
      maxStay: '최장 10년 (2년 × 5회)',
      keyCheatCode: 'LH·SH 동시 지원 가능 · 타지역 전입/청약통장 가점 챙기기 · 일부 SH 등기우편 서류 필수',
      carRule: '차량가액 4,542만 원 이하 허용 (단, 개별 단지 특화 규정은 공고 확인)',
    },
    {
      id: 'maeip_special',
      name: '② 청년 매입임대 (특화형 · 테마/사회주택)',
      agency: 'LH·SH 위탁운영사(나눔하우징 등)',
      incomeAssetRule: '3순위 120%(457.6만↓) · 자산 2.51억↓ (직장인·창업·문화 테마별 정성평가)',
      rentLevel: '시세 40~50% (예: L7-02 에스키스 가산 780~1,290/21~34만 무대출)',
      maxStay: '최장 10년 (운영사별 갱신)',
      keyCheatCode: '추첨 배제 → 자기소개서·커뮤니티 활동계획서·면접(정성평가)으로 3순위 단번 역전!',
      carRule: '기본 4,542만↓이나 L7-02 에스키스 가산 등 일부 단지는 무차량(차량 소유 불가) 특화 규정 적용',
    },
    {
      id: 'haengbok',
      name: '③ 행복주택 (청년 계층 · SH/LH)',
      agency: 'SH 서울주택도시개발공사 · LH 청약플러스',
      incomeAssetRule: '본인 100%(381.3만↓ · 가구원수 가산 적용 시 120% 457.6만↓) · 자산 2.51억↓ · 차량 4,542만↓',
      rentLevel: '시세 68~72% (보증 4,000~9,000만 / 월 15~35만 · SH 6% 상호전환)',
      maxStay: '최장 10년 (2024.11 개정: 기존 6년→10년 확대)',
      keyCheatCode: '여의도(영등포구)·선릉(강남구) 직장 소재지 우선공급 1순위! SH 상호전환은 기본계약서+추가납부고지서로 버팀목 선심사→수정계약서 사후제출',
      carRule: '차량가액 4,542만 원 이하 허용 (입주 후 주차등록 확인)',
    },
    {
      id: 'soco_public',
      name: '④ 청년안심주택 (공공임대 · SH 서울주택도시개발공사)',
      agency: 'SH 서울주택도시개발공사 (i-sh.co.kr)',
      incomeAssetRule: '3순위 120%(457.6만↓) · 자산 2.51억↓ · 차량 4,542만↓ (2023.6 전면 금지 폐지)',
      rentLevel: '시세 30~50% (보증 2,600~8,800만 / 월 9~31만 · 버팀목 HF 80%)',
      maxStay: '최장 10년 (입주 후 무주택·소득/자산 유지)',
      keyCheatCode: 'SH 직접 임대 → 민간 보증사고 0% 안전(X 경보 단지도 SH 공공 호실은 경매 제외) · 연 3~4회 정기공고+재공급 병행',
      carRule: '2023.6 규제 완화로 4,542만 원 이하 차량·이륜차 허용 (단, 주차장 협소·월 7~16만 유료주차 확인 필수)',
    },
    {
      id: 'soco_private',
      name: '⑤ 청년안심주택 (민간임대 · 특공/일공 · SOCO)',
      agency: '서울시 SOCO (soco.seoul.go.kr · ☎ 1600-3456 / 02-793-0765)',
      incomeAssetRule: '특공 1순위 100%(381.3만↓ 초경계)·2순위 110%·3순위 120%(자산 2.51억↓) / 일공 소득·자산 무관(단 서울이자 연 5천↓ 별도)',
      rentLevel: '특공 시세 75% / 일공 시세 85% (※ 보증금 무이자 0%는 2025.7.1 신규 신청 종료!)',
      maxStay: '최장 8~10년 (※ 1세대 2020~2021 입주 단지는 2028~2029 8년 임대의무 만료 시 ① 연 5% 상한 해제 ② 등록말소 시 보증료 75% 사업자 분담 소멸 가능 ③ 우선 분양전환권 없음 ④ SH 공공 호실만 최장 10년 안전 분리 유의)',
      keyCheatCode: '선착순 공실 수시모집(단지별 홈페이지)으로 즉시입주 가능 · 일부보증 동의서 100% 거부 + 1년 HUG 갱신(1566-9009) 필수 확인',
      carRule: '2023.6 규제 완화로 4,542만 원 이하 차량·이륜차 허용 (단, 주차면수 제한·유료주차비 확인 필수)',
    },
  ];

  const IMJANG_SAMPLE_PRESETS = [
    {
      slotId: 'A',
      nickname: '염창역 1·2번 출구 오피스텔 A',
      neighborhoodId: 'yeomchang',
      locationMemo: '염창역 1번 출구 도보 6분 · 염창동 한강변 평지 · KB시세 확인',
      propertyType: 'officetel_kb',
      officialPrice: 220000000,
      seniorMortgage: 0,
      otherSeniorDeposits: 0,
      vacantOrJuniorUnits: 0,
      deposit: 180000000,
      monthlyRent: 0,
      maintenanceFee: 100000,
      isTrust: false,
      isIllegal: false,
      isGeunSaeng: false,
      isRegisteredLandlord: false,
      isCorpLandlord: false,
      redFlags: [],
      qualityChecks: [
        'CK-01', 'CK-02', 'CK-03', 'CK-04', 'CK-05', 'CK-06', 'CK-07', 'CK-08',
        'CK-09', 'CK-10', 'CK-11', 'CK-12', 'CK-13', 'CK-15', 'CK-16', 'CK-17',
        'CK-18', 'CK-19', 'CK-20', 'CK-21', 'CK-23', 'CK-24', 'CK-25',
      ],
    },
    {
      slotId: 'B',
      nickname: '영등포구청역 6번 출구 신축 반전세 B',
      neighborhoodId: 'yeongdeungpo_gucheong',
      locationMemo: '영등포구청역 6번 출구 도보 5분 · 주거용 오피스텔 기준시가 1.6억',
      propertyType: 'officetel_base',
      officialPrice: 160000000,
      seniorMortgage: 0,
      otherSeniorDeposits: 0,
      vacantOrJuniorUnits: 0,
      deposit: 120000000,
      monthlyRent: 350000,
      maintenanceFee: 120000,
      isTrust: false,
      isIllegal: false,
      isGeunSaeng: false,
      isRegisteredLandlord: false,
      isCorpLandlord: false,
      redFlags: [],
      qualityChecks: [
        'CK-01', 'CK-02', 'CK-03', 'CK-04', 'CK-05', 'CK-06', 'CK-07', 'CK-09',
        'CK-10', 'CK-11', 'CK-12', 'CK-15', 'CK-16', 'CK-17', 'CK-20', 'CK-21',
        'CK-23', 'CK-24', 'CK-25',
      ],
    },
    {
      slotId: 'C',
      nickname: '신림역 다가구 위험매물 비교용 C',
      neighborhoodId: 'sillim',
      locationMemo: '신림역 도보 8분 · 다가구 10가구(타세입자 7.2억 + 공실 3가구)',
      propertyType: 'dagagu',
      officialPrice: 1100000000,
      seniorMortgage: 350000000,
      otherSeniorDeposits: 720000000,
      vacantOrJuniorUnits: 3,
      deposit: 120000000,
      monthlyRent: 100000,
      maintenanceFee: 80000,
      isTrust: false,
      isIllegal: false,
      isGeunSaeng: false,
      isRegisteredLandlord: false,
      isCorpLandlord: false,
      redFlags: ['RF-02'],
      qualityChecks: [
        'CK-01', 'CK-02', 'CK-03', 'CK-04', 'CK-09', 'CK-10', 'CK-15', 'CK-17',
        'CK-20', 'CK-21', 'CK-23', 'CK-24', 'CK-25',
      ],
    },
  ];

  function getBeotimmokTrackLabel(prof) {
    const parts = [];
    const companyType = prof.companyType || 'sme_eligible';
    const joinTiming = prof.joinTiming || '2026_hired_full';
    const age = Math.max(0, safeNum(prof.age, 29));
    if (joinTiming !== 'pre_hire') {
      if (companyType === 'sme_eligible' || companyType === 'sme_excluded') {
        parts.push('+중기우대');
      } else if (companyType === 'midsize') {
        parts.push('+중견우대');
      }
    }
    if (age < 25 && prof.isHouseholder !== false) {
      parts.push('+만25세미만우대');
    }
    return parts.length > 0
      ? `청년전용 버팀목 (${parts.join(' · ')})`
      : '청년전용 버팀목 (기본)';
  }

  function evaluateImjangProperty(propInput, profileInput) {
    propInput = propInput || {};
    const prof = Object.assign(
      {
        baseYear: 2026,
        age: 29,
        annualSalary: 45000000,
        annualBonus: 0,
        mealNonTaxMonthly: 200000,
        subscriptionAnnual: 3000000,
        joinTiming: '2026_hired_full',
        companyType: 'sme_eligible',
        assume2027Extension: true,
        seedMoney: 30000000,
        emergencyReserve: 2000000,
        netAsset: 30000000,
        carValue: 0,
        cofix: 3.02,
        isHouseholder: true,
        ybdWeightPct: 50,
        commutePriority: 'balanced',
      },
      profileInput || {}
    );

    const deposit = Math.max(0, safeNum(propInput.deposit, 0));
    const monthlyRent = Math.max(0, safeNum(propInput.monthlyRent, 0));
    const maintenanceFee = Math.max(0, safeNum(propInput.maintenanceFee, 0));
    const officialPrice = Math.max(0, safeNum(propInput.officialPrice, 0));
    const seniorMortgage = Math.max(0, safeNum(propInput.seniorMortgage, 0));
    const otherSeniorDeposits = Math.max(0, safeNum(propInput.otherSeniorDeposits, 0));
    const vacantOrJuniorUnits = Math.max(0, Math.floor(safeNum(propInput.vacantOrJuniorUnits, 0)));
    const propertyType = propInput.propertyType || 'villa';
    const isTrust = Boolean(propInput.isTrust);
    const isIllegal = Boolean(propInput.isIllegal);
    const isGeunSaeng = Boolean(propInput.isGeunSaeng);
    const isRegisteredLandlord = Boolean(propInput.isRegisteredLandlord);
    const isCorpLandlord = Boolean(propInput.isCorpLandlord);
    const isPublicRental = propertyType === 'public_rental';
    const isCorpOrYouthPrivate = !isPublicRental && (isCorpLandlord || propertyType === 'youth_private');
    const neighborhoodId = IMJANG_NEIGHBORHOOD_META[propInput.neighborhoodId]
      ? propInput.neighborhoodId
      : 'dangsan';

    const profileForThisProp = Object.assign({}, prof, {
      targetDeposit: deposit,
      targetRent: monthlyRent,
      monthlyRent,
    });
    const payroll = calculatePayrollAndTax(profileForThisProp);
    const eligibility = evaluateEligibility(profileForThisProp, payroll);
    const commute = recommendNeighborhoodsAndPersonas(profileForThisProp, eligibility);

    const usableSeed = Math.max(
      0,
      Math.max(0, safeNum(prof.seedMoney, 0)) - Math.max(0, safeNum(prof.emergencyReserve, 0))
    );
    const cofix = Math.max(0, safeNum(prof.cofix, 3.02));
    const age = Math.max(0, safeNum(prof.age, 29));

    // 매물 보증금·월세·자격에 맞는 최적 대출 트랙 자동 산정
    let estimatedLoan = 0;
    let loanRatePct = 0;
    let loanTrackType = 'none';
    let isHugCombinedLoan = false;
    let loanTrackName = '자기자본 충당 (대출 미사용)';
    const loanWarnings = [];
    let hfGuaranteeFeeRef = 0;

    const canBeotimmok =
      eligibility.beotimmokStatus !== 'FAIL' && eligibility.beotimmokLimit > 0;
    const canSeoul =
      eligibility.seoulInterestStatus !== 'FAIL' && eligibility.seoulInterestLimit > 0;

    if (deposit === 0) {
      estimatedLoan = 0;
      loanRatePct = 0;
      loanTrackType = 'none';
      isHugCombinedLoan = false;
      loanTrackName = '보증금 없음 (무보증)';
    } else if (isPublicRental) {
      // SH/LH 공공임대: 서울시 이자지원 및 #03 보증부월세대출 원천 취급 불가 → 청년버팀목(HF 80%) 전용 배정
      if (canBeotimmok) {
        estimatedLoan = eligibility.beotimmokLimit;
        loanRatePct = eligibility.beotimmokRate;
        loanTrackType = 'beotimmok';
        isHugCombinedLoan = false;
        loanTrackName = `${getBeotimmokTrackLabel(prof)} · SH/LH 공공 HF 80%`;
      } else {
        estimatedLoan = 0;
        loanRatePct = 0;
        loanTrackType = 'none';
        isHugCombinedLoan = false;
        loanTrackName = '자기자본 충당 (공공임대 · 버팀목 자격 미충족 / 서울이자·#03 불가)';
      }
      loanWarnings.push(
        'SH·LH 공공임대주택 규정: 공공임대인 직접 임대로 민간 HUG 반환보증료·안심특약·서울시 40만 환급은 모두 0원입니다. 단, 서울시 이자지원 및 청년전용 보증부월세대출(#03)은 공공임대 원천 취급 불가(청년버팀목 HF 80% 또는 상호전환만 가능).'
      );
    } else if (monthlyRent > 0 && deposit <= 20000000) {
      estimatedLoan = 0;
      loanRatePct = 0;
      loanTrackType = 'none';
      isHugCombinedLoan = false;
      loanTrackName = '자기자본 충당 (소액 월세 · 대출 미사용)';
    } else if (
      monthlyRent > 0 &&
      deposit > 20000000 &&
      deposit <= 65000000 &&
      monthlyRent <= 700000 &&
      canBeotimmok &&
      !isCorpOrYouthPrivate &&
      !isPublicRental
    ) {
      estimatedLoan = Math.min(45000000, Math.floor((deposit * 7) / 10));
      loanRatePct = 1.3;
      loanTrackType = 'bosung_wolse';
      isHugCombinedLoan = false;
      loanTrackName = '청년전용 보증부월세대출 (#03 · LTV 70%, 연 1.3%)';
      loanWarnings.push(
        '청년전용 보증부월세대출(#03): 개인 임대인 일반 민간주택·전용 60㎡ 이하 한정(공공임대·법인 임대인 취급 불가), 보증금 최대 4,500만 원(연 1.3%) + 월세 최대 1,200만 원(연 0~1.0%) — 전용면적·HUG 안심대출보증 요건 사전 확인 필수.'
      );
    } else if (canBeotimmok || canSeoul) {
      const ansimMaxLoan = Math.floor(Math.max(0, deposit - monthlyRent * 24) * 0.8);
      const bLoanEffective =
        monthlyRent > 0 && !isCorpOrYouthPrivate
          ? Math.min(eligibility.beotimmokLimit, ansimMaxLoan)
          : eligibility.beotimmokLimit;
      const bAnsimCapped =
        monthlyRent > 0 && !isCorpOrYouthPrivate && bLoanEffective < eligibility.beotimmokLimit;

      if (canBeotimmok && canSeoul) {
        const bSelfNeed = Math.max(0, deposit - bLoanEffective);
        if (
          (bSelfNeed > usableSeed || bLoanEffective === 0) &&
          eligibility.seoulInterestLimit > bLoanEffective
        ) {
          estimatedLoan = eligibility.seoulInterestLimit;
          loanRatePct = eligibility.seoulInterestRate;
          loanTrackType = 'seoul_interest';
          isHugCombinedLoan = false;
          loanTrackName = '서울시 청년 이자지원 (한도 우위 · HF 90%)';
        } else if (bLoanEffective > 0) {
          estimatedLoan = bLoanEffective;
          loanRatePct = eligibility.beotimmokRate;
          loanTrackType = 'beotimmok';
          isHugCombinedLoan = !isCorpOrYouthPrivate;
          loanTrackName = getBeotimmokTrackLabel(prof);
          if (bAnsimCapped) {
            loanWarnings.push(
              '반전세 HUG 안심대출 결합 시 24개월 월세 총액 차감 상한을 반영했습니다(HF 보증 별도 가심사 가능).'
            );
          }
        } else {
          estimatedLoan = 0;
          loanRatePct = 0;
          loanTrackType = 'none';
          isHugCombinedLoan = false;
          loanTrackName = '자기자본 충당 (반전세 안심한도 미달)';
          loanWarnings.push(
            '반전세 24개월 월세 총액 차감 후 HUG 안심대출 결합 한도가 0원입니다(HF 보증 별도 가심사 또는 월세 조정 검토).'
          );
        }
      } else if (canBeotimmok) {
        if (bLoanEffective > 0) {
          estimatedLoan = bLoanEffective;
          loanRatePct = eligibility.beotimmokRate;
          loanTrackType = 'beotimmok';
          isHugCombinedLoan = !isCorpOrYouthPrivate;
          loanTrackName = getBeotimmokTrackLabel(prof);
          if (bAnsimCapped) {
            loanWarnings.push(
              '반전세 HUG 안심대출 결합 시 24개월 월세 총액 차감 상한을 반영했습니다(HF 보증 별도 가심사 가능).'
            );
          }
        } else {
          estimatedLoan = 0;
          loanRatePct = 0;
          loanTrackType = 'none';
          isHugCombinedLoan = false;
          loanTrackName = '자기자본 충당 (반전세 안심한도 미달)';
          loanWarnings.push(
            '반전세 24개월 월세 총액 차감 후 HUG 안심대출 결합 한도가 0원입니다(HF 보증 별도 가심사 또는 월세 조정 검토).'
          );
        }
      } else {
        estimatedLoan = eligibility.seoulInterestLimit;
        loanRatePct = eligibility.seoulInterestRate;
        loanTrackType = 'seoul_interest';
        isHugCombinedLoan = false;
        loanTrackName = '서울시 청년 임차보증금 이자지원 (HF 90%)';
      }
    } else if (prof.joinTiming === 'pre_hire') {
      estimatedLoan = 0;
      loanRatePct = 0;
      loanTrackType = 'none';
      isHugCombinedLoan = false;
      loanTrackName = '자기자본 충당 (입사 전 무소득 · 시중대출 불가)';
      loanWarnings.push(
        '입사 전 무소득 상태에서는 시중은행·HF 전세대출 승인이 불가합니다 — P7 단기 브릿지 선행 후 1개월 만근 급여명세서를 확보해 재진입하세요.'
      );
    } else if (prof.isHouseholder !== false && deposit > usableSeed && deposit > 20000000) {
      estimatedLoan = Math.min(200000000, Math.floor(deposit * 0.8));
      loanRatePct = Number((cofix + 1.1).toFixed(2));
      isHugCombinedLoan = false;
      const isHfYouthSpecial =
        age >= 19 &&
        age <= 39 &&
        eligibility.effectiveAnnualIncome <= 70000000 &&
        deposit <= 700000000;
      loanTrackType = isHfYouthSpecial ? 'bank_hf' : 'bank_general';
      loanTrackName = isHfYouthSpecial
        ? 'HF 무주택 청년 특례전세자금보증 (#50 · 추정)'
        : '시중은행 일반 전세대출 (추정)';
    }

    // Step 0 재직 1개월 미만 / 1년 미만 / HF 참고 보증료 경고
    if (prof.joinTiming === 'pre_hire' || prof.joinTiming === '2026_under_1m') {
      loanWarnings.push(
        '⚠️ [Step 0 · 재직 1개월 만근 전 대출 접수 불가] 온전한 1개월 만근 급여명세서(직인)·직장가입자 자격득실 확보 전에는 버팀목·서울시 이자지원·전세대출 즉시 접수 불가 — P7 단기 브릿지 선행 및 재직 1년 미만 2,000만 원 제한 돌파 가심사 필수.'
      );
    } else if (
      (prof.joinTiming === '2026_hired_full' || prof.joinTiming === '2027_hired') &&
      estimatedLoan > 20000000
    ) {
      loanWarnings.push(
        '재직 1년 미만 가심사 필수: 반환채권양도 단독 시 대출한도가 2,000만 원 이하로 제한될 수 있으므로 HUG 안심대출/HF 보증 가심사로 전액 한도 사전 확정 필요(계약금 5% 선납·잔금 4~6주).'
      );
    }

    if (loanTrackType === 'seoul_interest' && estimatedLoan > 0) {
      hfGuaranteeFeeRef = floor10(estimatedLoan * 0.8 * 0.0004 * 2);
      loanWarnings.push(
        `서울시 이자지원(하나은행·HF 보증 90%): 버팀목·공공임대·자치구 이자지원과 중복 불가, 생애 1회·6개월 COFIX 변동금리. HUG 특약보증료는 0원이며 별도 HF 대출보증료(수도권 보증비율 80%·연 0.04% 기준 2년 약 ${hfGuaranteeFeeRef.toLocaleString('ko-KR')}원 비환급) 반영. ⚠️ [HF-HUG 미스매치 방어] HF 신용보증 통과와 별개로 임대차 개시 14일 전 HUG 안심전세App 개별 반환보증 사전한도심사 필수 + '보증 가입 불가 시 계약무효·전액반환' 및 '잔금 익일 24시 권리변동 금지' 특약 명시.`
      );
    } else if (loanTrackType === 'beotimmok' && !isHugCombinedLoan && estimatedLoan > 0) {
      hfGuaranteeFeeRef = floor10(estimatedLoan * 0.8 * 0.0004 * 2);
      loanWarnings.push(
        `버팀목 HF 보증 경로(${isPublicRental ? 'SH·LH 공공임대' : '법인·민간 청년안심'}): HUG 안심결합 특약보증료는 0원이며 HF 대출보증료(수도권 80%·연 0.04% 기준 2년 약 ${hfGuaranteeFeeRef.toLocaleString('ko-KR')}원)를 월 실질비에 반영했습니다.`
      );
    } else if (loanTrackType === 'bank_hf' && estimatedLoan > 0) {
      hfGuaranteeFeeRef = floor10(estimatedLoan * 0.8 * 0.0002 * 2);
      loanWarnings.push(
        `HF 무주택 청년 특례(#50): 대출상환 신용보증(수도권 80%·연 0.02%대, 2년 약 ${hfGuaranteeFeeRef.toLocaleString('ko-KR')}원)이며 보증금 반환보증이 아니므로 HUG 반환보증(#49) 또는 HF 전세지킴보증(#51) 별도 가입 필수.`
      );
    }

    const hugDiscountEligible =
      prof.isHouseholder !== false && eligibility.effectiveAnnualIncome <= 50000000;
    const seoulRefundEligible = hugDiscountEligible && age >= 19 && age <= 39;

    const safety = analyzePropertySafety({
      baseYear: prof.baseYear,
      propertyType,
      officialPrice,
      seniorMortgage,
      otherSeniorDeposits,
      vacantOrJuniorUnits,
      deposit,
      loanAmount: estimatedLoan,
      days: 730,
      monthlyRent,
      isTrust,
      isIllegal,
      isGeunSaeng,
      isRegisteredLandlord,
      isCorpLandlord,
      isHugCombinedLoan,
      hugDiscountEligible,
      seoulRefundEligible,
      youthEligible50M: seoulRefundEligible,
    });

    // 레드플래그 & 현장 25항목(4점×25=100점) 채점
    const validRedCodes = new Set(IMJANG_RED_FLAGS.map((r) => r.code));
    const validQualityCodes = new Set(IMJANG_QUALITY_CHECKS.map((q) => q.code));
    const redFlags = Array.from(
      new Set((Array.isArray(propInput.redFlags) ? propInput.redFlags : []).filter((c) => validRedCodes.has(c)))
    );
    const qualityChecks = Array.from(
      new Set((Array.isArray(propInput.qualityChecks) ? propInput.qualityChecks : []).filter((c) => validQualityCodes.has(c)))
    );

    const redFlagCount = redFlags.length;
    const hasRightRedFlag = redFlags.includes('RF-01') || redFlags.includes('RF-02');
    const physicalCheckedCount = qualityChecks.length;
    const physicalScore100 = physicalCheckedCount * 4; // 0..100 (4의 배수 엄격 일치)

    let physicalGrade = 'HOLD';
    if (redFlagCount > 0 || physicalScore100 <= 64) physicalGrade = 'DROP';
    else if (physicalScore100 >= 80) physicalGrade = 'PASS';

    // 월 실질 주거비 및 초기 자금 과부족 산출 (반환보증/특약 + HF 대출보증료 포함 24개월 환산)
    const monthlyInterest = Math.round((estimatedLoan * (loanRatePct / 100)) / 12);
    const monthlyTaxRefund = Math.round(payroll.actualRentTotalRefund / 12);
    const monthlyFeeAmortized = Math.round((safety.totalOutOfPocketFee + hfGuaranteeFeeRef) / 24);
    const grossMonthlyCashOut = monthlyInterest + monthlyRent + maintenanceFee;
    const netMonthlyHousingCost = Math.max(
      0,
      grossMonthlyCashOut + monthlyFeeAmortized - monthlyTaxRefund
    );
    const requiredInitCash =
      Math.max(0, deposit - estimatedLoan) + safety.totalOutOfPocketFee + hfGuaranteeFeeRef + 600000;
    const cashShortfall = Math.max(0, requiredInitCash - usableSeed);

    if (cashShortfall >= 30000000) {
      loanWarnings.push(
        `초기 자금 부족 경고: 가용 종잣돈 대비 ${Math.round(cashShortfall / 10000).toLocaleString('ko-KR')}만 원 부족 — 보증금 하향·반전세 전환 또는 자금 조달 계획 보강 필수.`
      );
    }

    // 100점 종합 스코어: 권리안전(35) + 가성비(25) + 현장품질(25) + 통근(15)
    const safetyScore =
      safety.verdict === 'REJECT' || hasRightRedFlag
        ? 0
        : safety.verdict === 'SAFE_PASS'
        ? 35
        : 24;
    const rawCostScore = Math.max(
      0,
      Math.min(25, Math.round((25 * (1200000 - netMonthlyHousingCost)) / 800000))
    );
    const shortfallPenalty =
      cashShortfall > 0
        ? Math.min(
            18,
            cashShortfall <= 20000000
              ? Math.ceil(cashShortfall / 5000000) * 2
              : 8 + Math.ceil((cashShortfall - 20000000) / 10000000) * 2
          )
        : 0;
    const costScore = Math.max(0, rawCostScore - shortfallPenalty);
    const physicalScore = Math.round(physicalScore100 * 0.25);

    const nbEntry =
      commute.neighborhoods.find((n) => n.id === neighborhoodId) ||
      LINE7_CORRIDORS.find((n) => n.id === neighborhoodId) ||
      SEOLLEUNG_EXT_CORRIDORS.find((n) => n.id === neighborhoodId) ||
      commute.neighborhoods[0];
    const ybdW = Math.max(0, Math.min(100, safeNum(prof.ybdWeightPct, 50))) / 100;
    const gbdW = 1 - ybdW;
    const co = propInput.commuteOverride;
    const hasCommuteOverride = !!(
      co &&
      Number.isFinite(co.ybdMin) &&
      Number.isFinite(co.gbdMin)
    );
    const effYbdMin = hasCommuteOverride ? co.ybdMin : nbEntry ? nbEntry.ybdMin : 20;
    const effGbdMin = hasCommuteOverride ? co.gbdMin : nbEntry ? nbEntry.gbdMin : 20;
    const wMin = effYbdMin * ybdW + effGbdMin * gbdW;
    const wCong = nbEntry ? nbEntry.ybdCongestion * ybdW + nbEntry.gbdCongestion * gbdW : 3.0;
    const wTrans = nbEntry ? nbEntry.ybdTransfers * ybdW + nbEntry.gbdTransfers * gbdW : 0.5;
    const prio = prof.commutePriority || 'balanced';
    const pureCommutePenalty =
      prio === 'no_congestion'
        ? wMin * 0.85 + wCong * 6.0 + wTrans * 5.0
        : wMin * 1.0 + wCong * 2.2 + wTrans * 2.5;
    const commuteScore = Math.max(
      0,
      Math.min(15, Math.round(15 - Math.max(0, pureCommutePenalty - 12) * 0.28))
    );
    const totalImjangScore = safetyScore + costScore + physicalScore + commuteScore;

    const GRADE_LABELS = {
      CONTRACT_FORBIDDEN: '계약 금지 (즉시 탈락)',
      S_RECOMMEND: 'S등급 · 강력 추천',
      A_GOOD: 'A등급 · 유력 후보',
      B_HOLD: 'B등급 · 조건부 협상',
      C_WEAK: '재검토 · 비추천',
    };
    const GRADE_RANK = { C_WEAK: 1, B_HOLD: 2, A_GOOD: 3, S_RECOMMEND: 4 };

    const isDisqualified = safety.verdict === 'REJECT' || redFlagCount > 0;
    let finalGrade = 'C_WEAK';
    if (isDisqualified) {
      finalGrade = 'CONTRACT_FORBIDDEN';
    } else {
      if (totalImjangScore >= 85 && physicalGrade === 'PASS') finalGrade = 'S_RECOMMEND';
      else if (totalImjangScore >= 70 && physicalGrade !== 'DROP') finalGrade = 'A_GOOD';
      else if (totalImjangScore >= 55 && physicalGrade !== 'DROP') finalGrade = 'B_HOLD';
      else finalGrade = 'C_WEAK';

      if (
        (safety.verdict === 'CAUTION_PASS' || cashShortfall >= 30000000) &&
        GRADE_RANK[finalGrade] > GRADE_RANK.A_GOOD
      ) {
        finalGrade = 'A_GOOD';
      }
      if (
        (((prof.joinTiming === 'pre_hire' || prof.joinTiming === '2026_under_1m') &&
          estimatedLoan > 0) ||
          cashShortfall >= 50000000) &&
        GRADE_RANK[finalGrade] > GRADE_RANK.B_HOLD
      ) {
        finalGrade = 'B_HOLD';
      }
    }
    const finalGradeLabel = GRADE_LABELS[finalGrade];

    return {
      slotId: propInput.slotId || 'A',
      nickname: propInput.nickname || '후보 매물',
      neighborhoodId,
      neighborhoodMeta: IMJANG_NEIGHBORHOOD_META[neighborhoodId] || IMJANG_NEIGHBORHOOD_META.dangsan,
      locationMemo: propInput.locationMemo || '',
      propertyType,
      isTrust,
      isIllegal,
      isGeunSaeng,
      deposit,
      monthlyRent,
      maintenanceFee,
      officialPrice,
      seniorMortgage,
      otherSeniorDeposits,
      vacantOrJuniorUnits,
      safety,
      estimatedLoan,
      loanRatePct,
      loanTrackType,
      loanTrackName,
      isHugCombinedLoan,
      loanWarnings,
      hfGuaranteeFeeRef,
      monthlyInterest,
      monthlyTaxRefund,
      wastedRentCreditAnnual: payroll.wastedRentCredit,
      monthlyFeeAmortized,
      grossMonthlyCashOut,
      netMonthlyHousingCost,
      requiredInitCash,
      usableSeed,
      cashShortfall,
      shortfallPenalty,
      redFlags,
      redFlagCount,
      hasRightRedFlag,
      qualityChecks,
      physicalCheckedCount,
      physicalScore100,
      physicalGrade,
      commuteWeightedMin: hasCommuteOverride
        ? Math.round(wMin)
        : nbEntry
        ? nbEntry.weightedMin !== undefined
          ? nbEntry.weightedMin
          : Math.round(wMin)
        : 0,
      commuteYbdMin: hasCommuteOverride ? effYbdMin : nbEntry ? nbEntry.ybdMin : 0,
      commuteGbdMin: hasCommuteOverride ? effGbdMin : nbEntry ? nbEntry.gbdMin : 0,
      scores: {
        safetyScore,
        costScore,
        shortfallPenalty,
        physicalScore,
        commuteScore,
        totalImjangScore,
      },
      totalImjangScore,
      isDisqualified,
      finalGrade,
      finalGradeLabel,
    };
  }

  function compareImjangProperties(properties, profileInput) {
    const list = Array.isArray(properties) ? properties : [];
    const evaluated = list.map((p, idx) => ({
      evalRes: evaluateImjangProperty(p, profileInput),
      origIndex: idx,
    }));

    evaluated.sort((a, b) => {
      if (a.evalRes.isDisqualified !== b.evalRes.isDisqualified) {
        return a.evalRes.isDisqualified ? 1 : -1;
      }
      const aDrop = a.evalRes.physicalGrade === 'DROP';
      const bDrop = b.evalRes.physicalGrade === 'DROP';
      if (aDrop !== bDrop) {
        return aDrop ? 1 : -1;
      }
      if (b.evalRes.totalImjangScore !== a.evalRes.totalImjangScore) {
        return b.evalRes.totalImjangScore - a.evalRes.totalImjangScore;
      }
      if (a.evalRes.netMonthlyHousingCost !== b.evalRes.netMonthlyHousingCost) {
        return a.evalRes.netMonthlyHousingCost - b.evalRes.netMonthlyHousingCost;
      }
      if (a.evalRes.cashShortfall !== b.evalRes.cashShortfall) {
        return a.evalRes.cashShortfall - b.evalRes.cashShortfall;
      }
      return a.origIndex - b.origIndex;
    });

    return evaluated.map((entry, i) => Object.assign({}, entry.evalRes, { rank: i + 1 }));
  }

  function buildBrowserImjangPrompt(propInput) {
    propInput = propInput || {};
    const meta =
      IMJANG_NEIGHBORHOOD_META[propInput.neighborhoodId] || IMJANG_NEIGHBORHOOD_META.dangsan;
    const label = propInput.nickname || `${meta.name} 후보 매물`;
    const memo = propInput.locationMemo ? ` (${propInput.locationMemo})` : '';
    const depMan = Math.round(Math.max(0, safeNum(propInput.deposit, 0)) / 10000);
    const rentMan = Math.round(Math.max(0, safeNum(propInput.monthlyRent, 0)) / 10000);
    const maintMan = Math.round(Math.max(0, safeNum(propInput.maintenanceFee, 0)) / 10000);
    const pType = propInput.propertyType || 'villa';

    let step3;
    if (pType === 'public_rental') {
      step3 =
        '③ SH 서울주택도시개발공사(https://www.i-sh.co.kr) 및 서울시 청년안심주택 SOCO(https://soco.seoul.go.kr/youth/main/main.do) 모집공고문에서 임대인 SH·LH 공공임대 여부·공공임대 호실·보증금/월세 확정표와 상호전환 조건을 점검해줘.';
    } else if (pType === 'officetel_base') {
      step3 =
        '③ 국세청 홈택스(https://www.hometax.go.kr)에서 오피스텔 기준시가를 조회해 기준시가 126% 통과 여부를 점검해줘.';
    } else if (pType === 'officetel_kb' || pType === 'apartment') {
      step3 =
        '③ KB시세 하위평균가 및 국토부 실거래가(https://rt.molit.go.kr) 기준 KB시세 90% 담보인정 한도 통과 여부를 점검해줘.';
    } else if (pType === 'dagagu') {
      step3 =
        '③ 부동산공시가격 알리미(https://www.realtyprice.kr) 개별단독주택 공시가격 126% 및 세움터(https://www.eais.go.kr) 다가구 가구수·선순위 80% 룰 통과 여부를 점검해줘.';
    } else {
      step3 =
        '③ 부동산공시가격 알리미(https://www.realtyprice.kr) 기준 공시가격 126% 통과 여부를 점검해줘.';
    }

    const extraPortal =
      pType === 'youth_private'
        ? ' ④ 서울시 청년안심주택 SOCO(https://soco.seoul.go.kr/youth/main/main.do) 및 국토부 렌트홈(https://www.renthome.go.kr)에서 해당 단지의 공공/민간 구분과 HUG 의무 임대보증금보증 가입 이력을 함께 확인해줘.'
        : '';

    return `/browser "${label}${memo}" 온라인 가상 임장을 진행해줘. 조건: 보증금 ${depMan.toLocaleString('ko-KR')}만 원 / 월세 ${rentMan.toLocaleString('ko-KR')}만 원 / 관리비 ${maintMan.toLocaleString('ko-KR')}만 원, 권역: ${meta.name}(${meta.district}, ${meta.exits}). ① 카카오맵(https://map.kakao.com) 로드뷰로 역 출구→단지 경사도·밤길 가로등·유흥가/철길 소음 여부를 확인·캡처하고, ② 국토부 실거래가 공개시스템(https://rt.molit.go.kr)에서 최근 6개월 동일 동·유형 전월세 실거래가 시세를 대조하며, ${step3}${extraPortal} (※ 로봇 방지 CAPTCHA가 나타나면 우회하지 말고 멈춰서 사용자에게 알려줘.)`;
  }

  /**
   * 7-2. P11 AI 자율 온라인 임장 7대 권역 실제 단지 21선 마스터 카탈로그 (CX-01 ~ CX-21)
   * personas/P11_여의도선릉_7대권역_실제단지21선_온라인임장_실사판독리포트.md 제2장 1:1 동기화
   */
  const ALL_25_CK = IMJANG_QUALITY_CHECKS.map((q) => q.code);
  const CK_S_23 = ALL_25_CK.slice(0, 23); // 92점 PASS
  const CK_A_21 = ALL_25_CK.slice(0, 21); // 84점 PASS
  const CK_B_18 = ALL_25_CK.slice(0, 18); // 72점 HOLD
  const CK_X_14 = ALL_25_CK.slice(0, 14); // 56점 DROP

  const REAL_COMPLEX_IMJANG_CATALOG = [
    {
      id: 'CX-01',
      neighborhoodId: 'dangsan',
      neighborhoodLabel: '① 당산·선유도',
      name: '당산역 효성해링턴 타워',
      typeLabel: '주거용 오피스텔',
      address: '영등포구 당산로 205 (당산동5가 9-3)',
      exitInfo: '2·9급 당산역 11번 도보 1~2분 (선유도역 아님)',
      builtAndUnits: '2015년 · 총 734실',
      rentSummary: '23㎡ 전세 1.9억 [2026 참고범위] (공용관리 11.5만)',
      optimalTrack: '버팀목 1.5억(2.60%) / 대안: 서울이자 1.71억(2.47%)',
      initCashWon: 40000000,
      monthlyCostWon: 443100,
      rirPct: 13.4,
      verdict: 'S',
      verdictBadge: 'S (자력 1픽)',
      hugRiskNote: 'KB 하위평균가 최소 2.11억↑ 필수(1.8억↓ 협상 권장) · 주거용/전입 명시',
      pinpointCheck: 'KB 90%·선순위 60%·2015년식 보일러/에어컨·당산로/2호선 고가 방음',
      slotPreset: {
        nickname: '[CX-01] 당산역 효성해링턴 타워 (23㎡ 전세 1.9억)',
        neighborhoodId: 'dangsan',
        locationMemo: '2·9급 당산역 11번 도보 1~2분 · 734실 대단지 (KB 2.15억 가정)',
        propertyType: 'officetel_kb',
        officialPrice: 215000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 190000000,
        monthlyRent: 0,
        maintenanceFee: 115000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: false,
        isCorpLandlord: false,
        redFlags: [],
        qualityChecks: CK_S_23,
      },
    },
    {
      id: 'CX-02',
      neighborhoodId: 'dangsan',
      neighborhoodLabel: '① 당산·선유도',
      name: '당산역 데시앙 루브',
      typeLabel: '주거용 오피스텔',
      address: '영등포구 당산로 203 (당산동5가 8)',
      exitInfo: '2·9급 당산역 11번 약 100~130m (도보 1~2분)',
      builtAndUnits: '2014.01 · 총 350실',
      rentSummary: '25~28㎡ 전세 2.0억 [2026 참고범위] (공용관리 15만)',
      optimalTrack: '버팀목 1.5억(2.60%, 부대 포함 5,182만 → 1.95억↓ 협상)',
      initCashWon: 50000000,
      monthlyCostWon: 478100,
      rirPct: 14.5,
      verdict: 'A',
      verdictBadge: 'A (우수 추천)',
      hugRiskNote: 'KB 하위평균가 최소 2.22억↑ 필수 · 2.0억 초과 시 HUG 요율 상승',
      pinpointCheck: 'KB 90%·2014년식 보일러/결로·공용관리 15만 실고지서 확인',
      slotPreset: {
        nickname: '[CX-02] 당산역 데시앙 루브 (26㎡ 전세 2.0억)',
        neighborhoodId: 'dangsan',
        locationMemo: '2·9급 당산역 11번 100~130m · 350실 (KB 2.25억 가정)',
        propertyType: 'officetel_kb',
        officialPrice: 225000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 200000000,
        monthlyRent: 0,
        maintenanceFee: 150000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: false,
        isCorpLandlord: false,
        redFlags: [],
        qualityChecks: CK_A_21,
      },
    },
    {
      id: 'CX-03',
      neighborhoodId: 'dangsan',
      neighborhoodLabel: '① 당산·선유도',
      name: '선유도 더채움',
      typeLabel: '단지형 오피스텔',
      address: '영등포구 양평로28길 5 (양평동6가 2-3·2-4)',
      exitInfo: '9호선 선유도역 1번 도보 3~5분',
      builtAndUnits: '2022.04 · 3동 총 143실',
      rentSummary: '21.9㎡ 전세 2.3억 [2026 참고범위] (28㎡ 3.2~3.6억 역전세 경고)',
      optimalTrack: '서울이자 2.0억(2.47%, 부대 포함 총 약 3,208만 유보)',
      initCashWon: 30000000,
      monthlyCostWon: 527000,
      rirPct: 16.0,
      verdict: 'A',
      verdictBadge: 'A (신축 1.5룸)',
      hugRiskNote: '21.9㎡ 기준시가 1.83억↑(126%) 필수 · HF–HUG 미스매치 차단 특약',
      pinpointCheck: '21.9㎡ 126%·복층 위반건축물 없음·양평동6가 차수판 실물',
      slotPreset: {
        nickname: '[CX-03] 선유도 더채움 (21.9㎡ 전세 2.3억)',
        neighborhoodId: 'dangsan',
        locationMemo: '9호선 선유도역 1번 도보 3~5분 · 2022 신축 143실 (기준시가 1.9억 가정)',
        propertyType: 'officetel_base',
        officialPrice: 190000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 230000000,
        monthlyRent: 0,
        maintenanceFee: 110000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: false,
        isCorpLandlord: false,
        redFlags: [],
        qualityChecks: CK_A_21,
      },
    },
    {
      id: 'CX-04',
      neighborhoodId: 'yeongdeungpo_gucheong',
      neighborhoodLabel: '② 영등포구청·문래',
      name: '영등포구청역 포레나당산',
      typeLabel: '청년안심주택 (SH 공공 87·민간 409)',
      address: '영등포구 당산로 83 (당산동2가 45-5)',
      exitInfo: '2·5호선 영등포구청역 6번 146m (도보 2분)',
      builtAndUnits: '2022.12 · 총 496세대',
      rentSummary: 'SH 공공 17㎡ 4,725만/20.8만 [공고확정] (민간 7,962/37만: 60.0만)',
      optimalTrack: 'SH 공공 + 버팀목 80%(3,780만·2.60%)',
      initCashWon: 9450000,
      monthlyCostWon: 367435,
      rirPct: 11.1,
      verdict: 'S',
      verdictBadge: 'S (SH 공공 1픽)',
      hugRiskNote: 'SH 서울주택도시개발공사 공공임대 안전(0원) / 민간 409세대 대규모 근저당 대출한도 주의',
      pinpointCheck: '공고상 임대인 SH 여부 1초 확인·민간 409세대는 대규모 근저당 한도 및 HUG 조회',
      slotPreset: {
        nickname: '[CX-04] 영등포구청역 포레나당산 (SH 공공 17㎡)',
        neighborhoodId: 'yeongdeungpo_gucheong',
        locationMemo: '영등포구청역 6번 146m · SH 서울주택도시개발공사 공공임대 87세대(보증리스크 0원) · ※ 민간 409세대는 대규모 근저당 한도 주의',
        propertyType: 'public_rental',
        officialPrice: 180000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 47250000,
        monthlyRent: 208000,
        maintenanceFee: 90000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: false,
        isCorpLandlord: false,
        redFlags: [],
        qualityChecks: CK_S_23,
      },
    },
    {
      id: 'CX-05',
      neighborhoodId: 'yeongdeungpo_gucheong',
      neighborhoodLabel: '② 영등포구청·문래',
      name: '문래 롯데캐슬',
      typeLabel: '공공지원민간임대 복합',
      address: '영등포구 선유로9길 30 (문래동6가 21)',
      exitInfo: '2호선 도림천역 도보 8~10분 (문래 10~12분)',
      builtAndUnits: '2020.04 · 737세대 (OT 238)',
      rentSummary: 'OT 23~24㎡ 반전세 1억/40만 [공고범위 예시] (엘리스 확인)',
      optimalTrack: '버팀목 HF 80%(8,000만 · 대기업 법인임대)',
      initCashWon: 20000000,
      monthlyCostWon: 677598,
      rirPct: 20.5,
      verdict: 'B',
      verdictBadge: 'B (역 이격·환승)',
      hugRiskNote: '롯데건설·엘리스 운영 안정 · 단 도림천→신도림 40~45분 · 분양전환 미보장',
      pinpointCheck: '도림천/문래/양평 실측 도보·엘리스 전환율표·HUG 보증서 확인',
      slotPreset: {
        nickname: '[CX-05] 문래 롯데캐슬 (OT 23㎡ 반전세 1억/40만)',
        neighborhoodId: 'yeongdeungpo_gucheong',
        locationMemo: '2호선 도림천역 도보 8~10분 · 롯데건설 공공지원민간임대',
        propertyType: 'youth_private',
        officialPrice: 220000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 100000000,
        monthlyRent: 400000,
        maintenanceFee: 110000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: true,
        isCorpLandlord: true,
        redFlags: [],
        qualityChecks: CK_B_18,
      },
    },
    {
      id: 'CX-06',
      neighborhoodId: 'yeongdeungpo_gucheong',
      neighborhoodLabel: '② 영등포구청·문래',
      name: '도림브라보 (민간임대분 경보)',
      typeLabel: '청년안심주택 (공공 18·민간 81)',
      address: '영등포구 도신로 59 (도림동 250-20)',
      exitInfo: '1·2호선 신도림역 2번 약 900~910m (11~15분)',
      builtAndUnits: '2021.11 · 총 99세대',
      rentSummary: '민간 41세대 HUG 갱신 거절·과태료 3천만·경매 개시',
      optimalTrack: '민간 100% 계약 금지(X) · SH 공공 18세대만 안전 분리',
      initCashWon: 0,
      monthlyCostWon: 0,
      rirPct: 0,
      verdict: 'X',
      verdictBadge: 'X (민간 사고 경보)',
      hugRiskNote: '가입 후 HUG 갱신 거절형 실증 사고 단지 (서울시 26.03.19·11.12 확인)',
      pinpointCheck: '민간 매물 발견 시 1초 즉시 패스 · 타 단지 1년 갱신 확인 교본',
      slotPreset: {
        nickname: '[CX-06] 도림브라보 민간임대분 (X · HUG 갱신 거절 경보)',
        neighborhoodId: 'yeongdeungpo_gucheong',
        locationMemo: '영등포구 도신로 59 · 민간 41세대 HUG 미갱신·경매 개시 실증 경보',
        propertyType: 'youth_private',
        officialPrice: 140000000,
        seniorMortgage: 120000000,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 80000000,
        monthlyRent: 400000,
        maintenanceFee: 100000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: true,
        isCorpLandlord: true,
        redFlags: ['RF-02', 'RF-05'],
        qualityChecks: CK_X_14,
      },
    },
    {
      id: 'CX-07',
      neighborhoodId: 'noryangjin',
      neighborhoodLabel: '③ 노량진·상도·사당',
      name: '노량진역 더써밋타워',
      typeLabel: '청년안심주택 (SH 공공 40·민간 259)',
      address: '동작구 장승배기로 174 (노량진동 54-1)',
      exitInfo: '1·9급 노량진역 4번 바로 앞 (도보 1분)',
      builtAndUnits: '2024.04 · 총 299세대',
      rentSummary: 'SH 공공 18㎡ 5,275만/23.3만 [공고확정] (소액버팀목 1천: 33.1만)',
      optimalTrack: 'SH 공공 + 버팀목 80%(4,220만·2.60%)',
      initCashWon: 10550000,
      monthlyCostWon: 402085,
      rirPct: 12.2,
      verdict: 'S',
      verdictBadge: 'S (SH 최단 공공)',
      hugRiskNote: 'SH 서울주택도시개발공사 공공 안전(0원) / 9급 최혼잡(노량진 187%) 주의',
      pinpointCheck: '1호선 지상철·장승배기로 소음 실측 · 민간은 HUG 보증서 유선 확인',
      slotPreset: {
        nickname: '[CX-07] 노량진역 더써밋타워 (SH 공공 18㎡)',
        neighborhoodId: 'noryangjin',
        locationMemo: '노량진역 4번 바로 앞 · SH 서울주택도시개발공사 공공임대 (보증리스크 0원)',
        propertyType: 'public_rental',
        officialPrice: 190000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 52750000,
        monthlyRent: 233000,
        maintenanceFee: 90000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: false,
        isCorpLandlord: false,
        redFlags: [],
        qualityChecks: CK_S_23,
      },
    },
    {
      id: 'CX-08',
      neighborhoodId: 'noryangjin',
      neighborhoodLabel: '③ 노량진·상도·사당',
      name: '노량진역 한강더퍼스트타워',
      typeLabel: '청년안심주택 (공공 72·민간 188)',
      address: '동작구 노량진로10길 15 (노량진동 39-20)',
      exitInfo: '1·9급 노량진역 6번 약 180m (도보 1~2분)',
      builtAndUnits: '2026.10 신축 · 총 260세대',
      rentSummary: '민간 일반 18㎡ 9,700만/56만 [공고확정] (공공 72세대 재공급 대기)',
      optimalTrack: '서울이자 90%(8,730만·2.47%) · 동작 #89 중복제외 확인',
      initCashWon: 9700000,
      monthlyCostWon: 833984,
      rirPct: 25.3,
      verdict: 'A',
      verdictBadge: 'A (26 초신축)',
      hugRiskNote: '2026.10 준공 직후 보존등기·신축 PF 근저당·HUG 보증서 완료 필수 확인',
      pinpointCheck: '소유권보존등기·PF 근저당·가압류 0건·1호선 북측 소음 대조',
      slotPreset: {
        nickname: '[CX-08] 노량진역 한강더퍼스트 (민간 일반 18㎡)',
        neighborhoodId: 'noryangjin',
        locationMemo: '노량진역 6번 180m · 2026.10 초신축 청년안심주택',
        propertyType: 'youth_private',
        officialPrice: 200000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 97000000,
        monthlyRent: 560000,
        maintenanceFee: 100000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: true,
        isCorpLandlord: true,
        redFlags: [],
        qualityChecks: CK_A_21,
      },
    },
    {
      id: 'CX-09',
      neighborhoodId: 'noryangjin',
      neighborhoodLabel: '③ 노량진·상도·사당',
      name: '사당역 코브(COVE) (민간임대분 경보)',
      typeLabel: '청년안심주택 (공공 24·민간 128)',
      address: '동작구 남부순환로269길 8 (사당동 1044-1)',
      exitInfo: '2·4호선 사당역 7번 약 250~266m (도보 3~4분)',
      builtAndUnits: '2024년 · 총 152세대',
      rentSummary: '민간 85세대(104억) 강제경매·80명 사기피해·선지급 10명',
      optimalTrack: '민간 100% 계약 금지(X) · SH 공공 24세대만 안전 분리',
      initCashWon: 0,
      monthlyCostWon: 0,
      rirPct: 0,
      verdict: 'X',
      verdictBadge: 'X (강제경매 경보)',
      hugRiskNote: '당초 보증 미가입·선순위 근저당·가압류 강제경매 실증 사고 (서울시 26.11.12)',
      pinpointCheck: '민간 호실 어떤 할인 조건에도 100% 즉시 제외 · 일부보증 동의서 금지',
      slotPreset: {
        nickname: '[CX-09] 사당역 코브 민간임대분 (X · 104억 강제경매 경보)',
        neighborhoodId: 'noryangjin',
        locationMemo: '동작구 사당동 1044-1 · 민간 85세대 104억 강제경매 실증 사고 단지',
        propertyType: 'youth_private',
        officialPrice: 150000000,
        seniorMortgage: 140000000,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 90000000,
        monthlyRent: 450000,
        maintenanceFee: 100000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: true,
        isCorpLandlord: true,
        redFlags: ['RF-02', 'RF-05'],
        qualityChecks: CK_X_14,
      },
    },
    {
      id: 'CX-10',
      neighborhoodId: 'yeomchang',
      neighborhoodLabel: '④ 염창·등촌·가양',
      name: '염창역 한강 투웨니퍼스트',
      typeLabel: '투룸형 오피스텔',
      address: '강서구 공항대로81길 36 (염창동 261)',
      exitInfo: '9급 염창역 1번 도보 3~5분 (강서 염창 평지)',
      builtAndUnits: '2022년 · 3동 총 156실',
      rentSummary: '28~29㎡ 전세 2.6억 [2026 참고범위] (공용관리 11만)',
      optimalTrack: '서울이자 2.0억(2.47%, 자본 6,000만 + 40만 초과 9,760원)',
      initCashWon: 60000000,
      monthlyCostWon: 527407,
      rirPct: 16.0,
      verdict: 'B',
      verdictBadge: 'B (자본 6천 제약)',
      hugRiskNote: 'KB 90%·기준시가 126%·선순위 60%·신탁 검증 필수 · 초기현금 6천 부담',
      pinpointCheck: 'KB 90%/126%·신탁/체납 0건·출근 07:45~08:15 염창 급행 체감',
      slotPreset: {
        nickname: '[CX-10] 염창역 한강 투웨니퍼스트 (28㎡ 전세 2.6억)',
        neighborhoodId: 'yeomchang',
        locationMemo: '9급 염창역 1번 도보 3~5분 · 강서 염창 평지 투룸 (KB 2.95억 가정)',
        propertyType: 'officetel_kb',
        officialPrice: 295000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 260000000,
        monthlyRent: 0,
        maintenanceFee: 110000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: false,
        isCorpLandlord: false,
        redFlags: [],
        qualityChecks: CK_B_18,
      },
    },
    {
      id: 'CX-11',
      neighborhoodId: 'yeomchang',
      neighborhoodLabel: '④ 염창·등촌·가양',
      name: '등촌역 아르체움',
      typeLabel: '청년안심주택 (공공 52·민간 104)',
      address: '강서구 공항대로 555 (염창동 275)',
      exitInfo: '9일반 등촌역 3번 바로 앞 (도보 1분)',
      builtAndUnits: '2025년 신축 · 총 156세대',
      rentSummary: '특공 20㎡ 8,400만/44만 [공고확정] (공용 7.5만 · 일반 9,900/54만)',
      optimalTrack: '자본 50%+소액버팀목 4,200만(59.8만) / 서울이자 7,560만(66.4만)',
      initCashWon: 42000000,
      monthlyCostWon: 598355,
      rirPct: 18.1,
      verdict: 'A',
      verdictBadge: 'A (25 신축 특공)',
      hugRiskNote: '공공비율 33% 우수 · 공항대로 8~10차로 정면 방음 & 민간 HUG 1년 갱신 확인',
      pinpointCheck: '공항대로 정면 이중창 방음·HUG 보증서 만기 유선 조회·일부보증 거부',
      slotPreset: {
        nickname: '[CX-11] 등촌역 아르체움 (특공 20㎡ 8,400/44만)',
        neighborhoodId: 'yeomchang',
        locationMemo: '9일반 등촌역 3번 도보 1분 · 2025 신축 청년안심주택',
        propertyType: 'youth_private',
        officialPrice: 190000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 84000000,
        monthlyRent: 440000,
        maintenanceFee: 75000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: true,
        isCorpLandlord: true,
        redFlags: [],
        qualityChecks: CK_A_21,
      },
    },
    {
      id: 'CX-12',
      neighborhoodId: 'yeomchang',
      neighborhoodLabel: '④ 염창·등촌·가양',
      name: '동양트레벨스카이',
      typeLabel: '주거용 오피스텔 (지역난방)',
      address: '강서구 양천로57길 9-19 (가양동 1479-8)',
      exitInfo: '9급 가양역 1번 약 400~460m (도보 5~7분)',
      builtAndUnits: '2003.12 · 총 221실',
      rentSummary: '전세 9,000만 [2026 참고범위] (버팀목 7,200만) / 브릿지 500/55만(총 631만)',
      optimalTrack: '전세 9천 버팀목 80%(월 24.2만) / 무대출 브릿지(월 62.2만)',
      initCashWon: 18000000,
      monthlyCostWon: 242488,
      rirPct: 7.3,
      verdict: 'A',
      verdictBadge: 'A (최저 RIR 7.3%)',
      hugRiskNote: '매매 1.0~1.1억 대비 KB 하위평균가 90%(0.90~0.99억) 엄수 필수',
      pinpointCheck: 'KB 90% 통과선·2003년식 지역난방 온수 분배기/구동기/샷시 외풍 점검',
      slotPreset: {
        nickname: '[CX-12] 동양트레벨스카이 (가양 전세 9,000만 · RIR 7.3%)',
        neighborhoodId: 'yeomchang',
        locationMemo: '9급 가양역 1번 400~460m · 지역난방 221실 (KB 1.05억 가정)',
        propertyType: 'officetel_kb',
        officialPrice: 105000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 90000000,
        monthlyRent: 0,
        maintenanceFee: 85000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: false,
        isCorpLandlord: false,
        redFlags: [],
        qualityChecks: CK_A_21,
      },
    },
    {
      id: 'CX-13',
      neighborhoodId: 'wangsimni',
      neighborhoodLabel: '⑤ 왕십리·행당',
      name: '왕십리역 라봄성동',
      typeLabel: '청년안심주택 (공공 165·민간 181)',
      address: '성동구 마조로 66 (마장동 836)',
      exitInfo: '2·5·분당 왕십리역 6번 약 450m (도보 6분)',
      builtAndUnits: '2025.08 · 총 346세대',
      rentSummary: '특공 19㎡ 50% 9,600만/41만 [공고확정] (일반 50% 1.14억/49만: 79.7만 A)',
      optimalTrack: '서울이자 90%(특공 8,640만·68.2만) + 공공 165세대 병행',
      initCashWon: 9600000,
      monthlyCostWon: 682051,
      rirPct: 20.7,
      verdict: 'S',
      verdictBadge: 'S (공공·특공)',
      hugRiskNote: '공공비율 47.7%(165세대) 최상 · 양방향 100% 무환승(9호선 0%)',
      pinpointCheck: '왕십리 6번↔5호선/분당선 승강장 실측 · 마장 방향 환기/냄새 체크',
      slotPreset: {
        nickname: '[CX-13] 왕십리역 라봄성동 (특공 19㎡ 9,600/41만)',
        neighborhoodId: 'wangsimni',
        locationMemo: '왕십리역 6번 450m · 2025.08 신축 · 공공비율 47.7% 양방향 무환승',
        propertyType: 'youth_private',
        officialPrice: 210000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 96000000,
        monthlyRent: 410000,
        maintenanceFee: 100000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: true,
        isCorpLandlord: true,
        redFlags: [],
        qualityChecks: CK_S_23,
      },
    },
    {
      id: 'CX-14',
      neighborhoodId: 'wangsimni',
      neighborhoodLabel: '⑤ 왕십리·행당',
      name: '왕십리역 청아진',
      typeLabel: '청년안심주택 (공공 133·민간 133)',
      address: '성동구 무학로6길 41 (홍익동 150)',
      exitInfo: '2·5·분당 왕십리역 1·2번 도보 약 7분 (450m)',
      builtAndUnits: '2026년 신축 · 총 266세대',
      rentSummary: '18㎡ 특공 7,000만/47만 [공고확정] · 일반 8,000만/53만 (공고 8.43만·보수 9.5만)',
      optimalTrack: '자본 50%+소액버팀목 3,500만(63.2만) / 서울이자 6,300만(68.7만)',
      initCashWon: 35000000,
      monthlyCostWon: 632216,
      rirPct: 19.2,
      verdict: 'S',
      verdictBadge: 'S (26 신축 특공)',
      hugRiskNote: '공공 50%(133세대)·26 신축 PF 근저당/등기 및 성동월세 중복제외 사전확인',
      pinpointCheck: '18㎡ 원룸 3m 줄자 실측·신축 보존등기/HUG 보증서·야간 귀갓길 조도',
      slotPreset: {
        nickname: '[CX-14] 왕십리역 청아진 (26 신축 특공 18㎡ 7,000/47만)',
        neighborhoodId: 'wangsimni',
        locationMemo: '왕십리역 1·2번 450m · 2026 초신축 공공 50% 양방향 무환승',
        propertyType: 'youth_private',
        officialPrice: 190000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 70000000,
        monthlyRent: 470000,
        maintenanceFee: 95000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: true,
        isCorpLandlord: true,
        redFlags: [],
        qualityChecks: CK_S_23,
      },
    },
    {
      id: 'CX-15',
      neighborhoodId: 'wangsimni',
      neighborhoodLabel: '⑤ 왕십리·행당',
      name: '왕십리역 요진 와이하우스',
      typeLabel: '복층 오피스텔',
      address: '성동구 고산자로 277 (도선동 2)',
      exitInfo: '2·5·분당 왕십리역 2번 약 300m (도보 4분)',
      builtAndUnits: '2022.06 · 총 112실',
      rentSummary: '29㎡ 전세 3.0~3.3억 [2026 참고범위](3.1억+ 시 3억 캡 이탈) / 반전세 1억/95만(월 90 캡 이탈)',
      optimalTrack: '버팀목 HF 80%(8,000만 · 월 123.2만 RIR 37.3% 고비용)',
      initCashWon: 20000000,
      monthlyCostWon: 1231993,
      rirPct: 37.3,
      verdict: 'B',
      verdictBadge: 'B (정책캡 이탈)',
      hugRiskNote: '전세 3.1억+ 버팀목·서울이자 불가 · 반전세 95만 서울이자 불가 · 복층 위반 확인',
      pinpointCheck: '전세 3.0억↓ 협상 가능 여부·3.6m 복층 위반건축물·냉난방비 실고지서',
      slotPreset: {
        nickname: '[CX-15] 왕십리역 요진 와이하우스 (반전세 1억/95만)',
        neighborhoodId: 'wangsimni',
        locationMemo: '왕십리역 2번 300m · 29㎡ 복층 (정책캡 이탈·RIR 37.3% 비교군)',
        propertyType: 'officetel_kb',
        officialPrice: 350000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 100000000,
        monthlyRent: 950000,
        maintenanceFee: 120000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: false,
        isCorpLandlord: false,
        redFlags: [],
        qualityChecks: CK_B_18,
      },
    },
    {
      id: 'CX-16',
      neighborhoodId: 'sillim',
      neighborhoodLabel: '⑥ 신림·봉천·벤처',
      name: '신림역 최강타워',
      typeLabel: '청년안심주택 (공공 79·민간 220)',
      address: '관악구 남부순환로180길 6 (신림동 1745)',
      exitInfo: '2·신림선 신림역 1번 도보 1~2분 (도림천 평지)',
      builtAndUnits: '2023.07 · 총 299세대',
      rentSummary: '17~18㎡ 5,500만/38만 [공고범위 예시] (공용 9만 · 관악 주거개선비 20만 연계)',
      optimalTrack: '서울이자 90%(4,950만·2.47%, 2년+ 장기거주 확정 시)',
      initCashWon: 5500000,
      monthlyCostWon: 562817,
      rirPct: 17.1,
      verdict: 'A',
      verdictBadge: 'A (1천 구간 5:5)',
      hugRiskNote: '신림 1번 평지(3~6번 유흥 회피) · 도림천 차수판 및 민간 HUG 보증서 확인',
      pinpointCheck: '1층·지하주차장 차수판 실물·HUG 보증서 만기 유선 조회·남부순환로 방음',
      slotPreset: {
        nickname: '[CX-16] 신림역 최강타워 (18㎡ 5,500/38만)',
        neighborhoodId: 'sillim',
        locationMemo: '2·신림선 신림역 1번 1~2분 평지 · 2023.07 신축 청년안심',
        propertyType: 'youth_private',
        officialPrice: 170000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 55000000,
        monthlyRent: 380000,
        maintenanceFee: 90000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: true,
        isCorpLandlord: true,
        redFlags: [],
        qualityChecks: CK_A_21,
      },
    },
    {
      id: 'CX-17',
      neighborhoodId: 'sillim',
      neighborhoodLabel: '⑥ 신림·봉천·벤처',
      name: '센터스퀘어 서울대점',
      typeLabel: '청년안심주택 (공공 89·민간 324)',
      address: '관악구 신림로 99 (신림동 1747)',
      exitInfo: '신림선 서울대벤처타운역 2번 도보 5~7분',
      builtAndUnits: '2024.08 · 총 413세대',
      rentSummary: '민간 22~28형 6,500만/70만 [공고확정] (공용 10만 · 월 91.2만 부담)',
      optimalTrack: '서울이자 90%(5,850만) — SH 공공 89세대만 선별 공략 권장',
      initCashWon: 6500000,
      monthlyCostWon: 912143,
      rirPct: 27.6,
      verdict: 'B',
      verdictBadge: 'B (환승·월세 부담)',
      hugRiskNote: '선릉 2호선 환승 + 샛강 9일반 전용 통근 피로 · 민간 월세 70만 열위',
      pinpointCheck: '출근 신림선 3량 혼잡도·신림역 2호선 환승시간·HUG 보증서 확인',
      slotPreset: {
        nickname: '[CX-17] 센터스퀘어 서울대점 (민간 6,500/70만)',
        neighborhoodId: 'sillim',
        locationMemo: '신림선 서울대벤처타운역 2번 5~7분 · 선릉 2호선 환승 필요',
        propertyType: 'youth_private',
        officialPrice: 185000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 65000000,
        monthlyRent: 700000,
        maintenanceFee: 100000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: true,
        isCorpLandlord: true,
        redFlags: [],
        qualityChecks: CK_B_18,
      },
    },
    {
      id: 'CX-18',
      neighborhoodId: 'sillim',
      neighborhoodLabel: '⑥ 신림·봉천·벤처',
      name: 'BX201 (서울대청년안심)',
      typeLabel: '청년안심주택 (공공 31·민간 170)',
      address: '관악구 남부순환로224길 25 (봉천동 854-3)',
      exitInfo: '★ 2호선 서울대입구역 1·2번 도보 1~2분 (봉천역 아님!)',
      builtAndUnits: '2022.05 · 총 201세대',
      rentSummary: '15형 5,500만/35만 [공고범위 예시] (수시 추가모집 · 공용 8.5만)',
      optimalTrack: '2년+ 장기거주 확정 시 서울이자 90%(4,950만 · 단기 브릿지 투입 금지)',
      initCashWon: 5500000,
      monthlyCostWon: 527817,
      rirPct: 16.0,
      verdict: 'A',
      verdictBadge: 'A (선릉 18분 초역세)',
      hugRiskNote: '선릉 2호선 직통 17~19분 최강 · 단기 SH 청약 병행 시 생애 1회 카드 보존',
      pinpointCheck: '15형 원룸 3m 실측·야간 상권 방음·민간 HUG 보증서 만기 유선 조회',
      slotPreset: {
        nickname: '[CX-18] BX201 서울대청년안심 (15㎡ 5,500/35만)',
        neighborhoodId: 'sillim',
        locationMemo: '2호선 서울대입구역 1·2번 도보 1~2분 (법정동 봉천동 팩트 교정)',
        propertyType: 'youth_private',
        officialPrice: 165000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 55000000,
        monthlyRent: 350000,
        maintenanceFee: 85000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: true,
        isCorpLandlord: true,
        redFlags: [],
        qualityChecks: CK_A_21,
      },
    },
    {
      id: 'CX-19',
      neighborhoodId: 'seonjeongneung',
      neighborhoodLabel: '⑦ 선정릉·선릉·역삼',
      name: '삼성동 마에스트로',
      typeLabel: '청년안심주택 (SH 공공 82·민간 217)',
      address: '강남구 선릉로94길 15 (삼성동 140-32)',
      exitInfo: '2·분당 선릉역 10번 도보 2분 (8번 약 200m)',
      builtAndUnits: '2023년 · 총 299세대',
      rentSummary: 'SH 공공 20㎡ 8,868만/30.9만 [공고확정] (민간 60% 1.44억/41~43.4만: 78.5~80.9만)',
      optimalTrack: 'SH 공공 + 버팀목 80%(7,094만: 56.1만 / 소액 4천: 49.3만)',
      initCashWon: 17740000,
      monthlyCostWon: 561122,
      rirPct: 17.0,
      verdict: 'S',
      verdictBadge: 'S (강남 SH 최강)',
      hugRiskNote: 'SH 서울주택도시개발공사 공공 안전(0원) · 강남 #87 제외 · STAY.G 무료',
      pinpointCheck: '공고상 임대인 SH 여부·선정릉 9급 도보 10분 동선·민간 HUG 유선 확인',
      slotPreset: {
        nickname: '[CX-19] 삼성동 마에스트로 (SH 공공 20㎡ · 선릉 2분)',
        neighborhoodId: 'seonjeongneung',
        locationMemo: '선릉역 10번 도보 2분 · SH 서울주택도시개발공사 공공임대 (보증리스크 0원)',
        propertyType: 'public_rental',
        officialPrice: 280000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 88680000,
        monthlyRent: 309000,
        maintenanceFee: 110000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: false,
        isCorpLandlord: false,
        redFlags: [],
        qualityChecks: CK_S_23,
      },
    },
    {
      id: 'CX-20',
      neighborhoodId: 'seonjeongneung',
      neighborhoodLabel: '⑦ 선정릉·선릉·역삼',
      name: '선정릉역 모아엘가 퍼스트홈',
      typeLabel: '청년안심주택 (공공 38·민간 245)',
      address: '강남구 봉은사로 333 (논현동 278-4)',
      exitInfo: '9급·분당 선정릉역 1번 도보 2분 (1·2번 평지)',
      builtAndUnits: '2023.01.13 사용승인 · 총 283세대',
      rentSummary: '14A 일반 50% 6,700만/31만 [공고확정] (상위평형 예시 1억/55만: 84.0만)',
      optimalTrack: '서울이자 90%(14A 6,030만: 51.6만 / 상위 9,000만: 84.0만)',
      initCashWon: 6700000,
      monthlyCostWon: 516008,
      rirPct: 15.6,
      verdict: 'A',
      verdictBadge: 'A (강남 양방향 최강)',
      hugRiskNote: '여의도 9급 16~18분·선릉 도보 10분 · 14㎡ 극소형 주의 · 강남 #87은 일반대출 한정',
      pinpointCheck: '14㎡ vs 상위평형 수납 실측·봉은사로 저층 방음·민간 HUG 보증서 조회',
      slotPreset: {
        nickname: '[CX-20] 선정릉역 모아엘가 퍼스트홈 (14A 6,700/31만)',
        neighborhoodId: 'seonjeongneung',
        locationMemo: '선정릉역 1번 도보 2분 · 2023.01.13 사용승인 · 여의도 9급 17분',
        propertyType: 'youth_private',
        officialPrice: 220000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 67000000,
        monthlyRent: 310000,
        maintenanceFee: 90000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: true,
        isCorpLandlord: true,
        redFlags: [],
        qualityChecks: CK_A_21,
      },
    },
    {
      id: 'CX-21',
      neighborhoodId: 'seonjeongneung',
      neighborhoodLabel: '⑦ 선정릉·선릉·역삼',
      name: '역삼역 센트럴푸르지오시티',
      typeLabel: '대단지 오피스텔 (강남 한계 비교군)',
      address: '강남구 언주로85길 32 (역삼동 719-24)',
      exitInfo: '2호선 역삼역 1번 도보 6~9분 (선릉 12~15분)',
      builtAndUnits: '2019.04 · 총 736실',
      rentSummary: '17㎡ 월세 1,000/100만 [2026 참고범위](공용 15만) · 전세 1.9억(KB 90% 초과 위험)',
      optimalTrack: '현금 월세(월 113.7만 · RIR 34.4%) — 타 권역+STAY.G 대비 월 69만 열위',
      initCashWon: 10000000,
      monthlyCostWon: 1136527,
      rirPct: 34.4,
      verdict: 'B',
      verdictBadge: 'B (RIR 34.4% 한계)',
      hugRiskNote: '전세 1.9억 KB 90% 초과 HUG 거절 위험 · 업무용/전입불가 시 대항력·세액공제 소멸',
      pinpointCheck: '전세 시 KB 90%(1.75억↓) 대조·주거용 전입 명시·타 권역과 월 저축액 비교',
      slotPreset: {
        nickname: '[CX-21] 역삼역 센트럴푸르지오시티 (17㎡ 월세 1,000/100만)',
        neighborhoodId: 'seonjeongneung',
        locationMemo: '역삼역 1번 도보 6~9분 · 강남 일반 오피스텔 고비용 한계 비교군',
        propertyType: 'officetel_kb',
        officialPrice: 200000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 10000000,
        monthlyRent: 1000000,
        maintenanceFee: 150000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: false,
        isCorpLandlord: false,
        redFlags: [],
        qualityChecks: CK_B_18,
      },
    },
  ];

  /**
   * 7-3. P12 7호선 전 구간(온수~도봉산) 전세·월세 실제 단지 18선 (L7-01 ~ L7-18)
   * personas/P12_서울25개자치구_7호선전구간_실제단지18선_종단임장리포트.md 제3-1장 1:1 동기화
   */
  const LINE7_COMPLEX_IMJANG_CATALOG = [
    {
      id: 'L7-01',
      catalogGroup: 'LINE7',
      leaseModes: ['PUBLIC', 'WOLSE', 'JEONSE'],
      neighborhoodId: 'l7_guro_geumcheon',
      neighborhoodLabel: '7호선 ① 구로·금천',
      name: '천왕이펜하우스 7단지',
      typeLabel: 'SH 공공 행복주택',
      address: '구로구 천왕로 21 (천왕동 274)',
      exitInfo: '7호선 천왕역 2번 도보 13분 (약 800m)',
      builtAndUnits: '2017.02 · SH 374세대(100% 공공)',
      rentSummary: '기본 29㎡ 4,500/17만 [공고확정] / SH 6% 증액 6,500/7만',
      optimalTrack: 'SH 공공 버팀목 HF 80% (3,600만 / 증액 5,200만)',
      initCashWon: 9000000,
      monthlyCostWon: 335487,
      rirPct: 10.2,
      verdict: 'A',
      verdictBadge: 'A (여의도·공공)',
      hugRiskNote: 'SH 서울주택도시개발공사 공공 안전(0원) · 천왕 도보 13분 반영 선릉 D2D 63~66분',
      pinpointCheck: 'SH 공가 일정·전환한도 · 천왕 2번 실측 도보 13분 · 선릉 비중 30%↓ 적합',
      slotPreset: {
        nickname: '[L7-01] 천왕이펜하우스 7단지 (SH 29㎡ 4,500/17만)',
        neighborhoodId: 'l7_guro_geumcheon',
        commuteOverride: { ybdMin: 35, gbdMin: 46 },
        locationMemo: '7호선 천왕역 2번 도보 13분 · SH 공공 행복주택 374세대',
        propertyType: 'public_rental',
        officialPrice: 200000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 45000000,
        monthlyRent: 170000,
        maintenanceFee: 100000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: false,
        isCorpLandlord: false,
        redFlags: [],
        qualityChecks: CK_A_21,
      },
      altLabel: '증액',
      altSlotPreset: {
        nickname: '[L7-01] 천왕이펜하우스 7단지 (SH 6% 증액 6,500/7만)',
        neighborhoodId: 'l7_guro_geumcheon',
        commuteOverride: { ybdMin: 35, gbdMin: 46 },
        locationMemo: '7호선 천왕역 2번 도보 13분 · SH 6% 보증증액 전환 예시',
        propertyType: 'public_rental',
        officialPrice: 200000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 65000000,
        monthlyRent: 70000,
        maintenanceFee: 100000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: false,
        isCorpLandlord: false,
        redFlags: [],
        qualityChecks: CK_A_21,
      },
    },
    {
      id: 'L7-02',
      catalogGroup: 'LINE7',
      leaseModes: ['PUBLIC', 'WOLSE'],
      neighborhoodId: 'l7_guro_geumcheon',
      neighborhoodLabel: '7호선 ① 구로·금천',
      name: '에스키스 가산',
      typeLabel: 'LH 청년 특화 매입임대',
      address: '금천구 벚꽃로56길 190 (가산동 139-8)',
      exitInfo: '1·7호선 가산디지털단지 6·9·10번 도보 6~7분 평지',
      builtAndUnits: '2017 리모델 · LH 181호(100% 공공)',
      rentSummary: '기본 1,000/27만 · 최대보증 1,290/21만 [공고확정]',
      optimalTrack: 'LH 공공 무대출 현금 (1,000만 / 1,290만)',
      initCashWon: 10000000,
      monthlyCostWon: 331527,
      rirPct: 10.0,
      verdict: 'S',
      verdictBadge: 'S (무대출 LH)',
      hugRiskNote: 'LH 공공 안전(0원) · 차량 소유자 신청 원천 불가(특화형 규정) · 3순위 120%',
      pinpointCheck: '무차량 요건 확인 · 자소서/면접 정성평가 · 가산 08:00 출근 혼잡 147% 체감',
      slotPreset: {
        nickname: '[L7-02] 에스키스 가산 (LH 공공 1,000/27만)',
        neighborhoodId: 'l7_guro_geumcheon',
        locationMemo: '1·7호선 가산디지털단지 6·9·10번 6~7분 · LH 특화 매입임대(무차량)',
        propertyType: 'public_rental',
        officialPrice: 150000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 10000000,
        monthlyRent: 270000,
        maintenanceFee: 75000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: false,
        isCorpLandlord: false,
        redFlags: [],
        qualityChecks: CK_S_23,
      },
      altLabel: '고보증',
      altSlotPreset: {
        nickname: '[L7-02] 에스키스 가산 (LH 최대보증 1,290/21만)',
        neighborhoodId: 'l7_guro_geumcheon',
        locationMemo: '1·7호선 가산디지털단지 6·9·10번 6~7분 · LH 최대보증 전환형',
        propertyType: 'public_rental',
        officialPrice: 150000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 12900000,
        monthlyRent: 210000,
        maintenanceFee: 75000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: false,
        isCorpLandlord: false,
        redFlags: [],
        qualityChecks: CK_S_23,
      },
    },
    {
      id: 'L7-03',
      catalogGroup: 'LINE7',
      leaseModes: ['WOLSE', 'JEONSE'],
      neighborhoodId: 'l7_guro_geumcheon',
      neighborhoodLabel: '7호선 ① 구로·금천',
      name: '가산 센트럴 푸르지오 시티',
      typeLabel: '일반 대단지 오피스텔',
      address: '금천구 디지털로10길 69 (가산동 233-5)',
      exitInfo: '1·7호선 가산디지털단지 9·3·4번 도보 10~12분 평지',
      builtAndUnits: '2020.07 · 총 1,454실(민간)',
      rentSummary: '월세 1,000/60만 · 반전 #03 5,000/35만 · 안전전세 1.05억 [참고범위]',
      optimalTrack: '저보증 월세 무대출 / 반전 #03(3,500만·1.3%) / 안전전세 1.05억 버팀목',
      initCashWon: 10000000,
      monthlyCostWon: 671527,
      rirPct: 20.3,
      verdict: 'A',
      verdictBadge: 'A (월세·#03)',
      hugRiskNote: '시세 전세 1.2~1.3억은 KB하위 90%(1.053억) 초과 불가! 월세·#03 반전세 안전',
      pinpointCheck: 'KB하위 90%(1.053억) 대조 · 주거용 전입 명시 · 2020 근저당 구법 최우선변제 점검',
      slotPreset: {
        nickname: '[L7-03] 가산 센트럴 푸르지오 (월세 1,000/60만)',
        neighborhoodId: 'l7_guro_geumcheon',
        locationMemo: '가산디지털단지 9번 10~12분 · 1,454실 대단지 안전 저보증 월세',
        propertyType: 'officetel_kb',
        officialPrice: 117000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 10000000,
        monthlyRent: 600000,
        maintenanceFee: 85000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: false,
        isCorpLandlord: false,
        redFlags: [],
        qualityChecks: CK_A_21,
      },
      altLabel: '반전#03',
      altSlotPreset: {
        nickname: '[L7-03] 가산 센트럴 푸르지오 (반전 #03 5,000/35만)',
        neighborhoodId: 'l7_guro_geumcheon',
        locationMemo: '가산디지털단지 9번 · 개인임대 #03 보증부월세(3,500만·1.3%) 대안',
        propertyType: 'officetel_kb',
        officialPrice: 117000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 50000000,
        monthlyRent: 350000,
        maintenanceFee: 85000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: false,
        isCorpLandlord: false,
        redFlags: [],
        qualityChecks: CK_A_21,
      },
    },
    {
      id: 'L7-04',
      catalogGroup: 'LINE7',
      leaseModes: ['JEONSE', 'WOLSE', 'PUBLIC'],
      neighborhoodId: 'l7_sinpung_boramae',
      neighborhoodLabel: '7호선 ② 신풍·보라매',
      name: '신풍역 비스타동원',
      typeLabel: '청년안심주택',
      address: '영등포구 신풍로 28 (신길동 3608 외)',
      exitInfo: '7호선 신풍역 2번 도보 0분 지하직결 평지',
      builtAndUnits: '2024.08 · 576세대(공공 70·민간 506)',
      rentSummary: '특공 100% 전세 1.3억/0원 · 일공 1.6억/0원 · 30% 4,800/48만 [공고확정]',
      optimalTrack: '특공 100% 서울이자 90%(1.17억) / 버팀목 HF 80%(1.04억) · 구 무이자 25.7.1 종료',
      initCashWon: 13000000,
      monthlyCostWon: 321230,
      rirPct: 9.7,
      verdict: 'S',
      verdictBadge: 'S (7호선 1픽)',
      hugRiskNote: '보증사고 0건·HUG 의무가입 · 30% 저보증 시 일부보증 동의서 거부 · 차량 4,542만↓ 허용(주차 확인)',
      pinpointCheck: '특공 1순위 381.3만 경계 · 15A 수납 실측 · HUG 1년 갱신(1566-9009) 확인',
      slotPreset: {
        nickname: '[L7-04] 신풍역 비스타동원 (특공 100% 1.3억/0원)',
        neighborhoodId: 'l7_sinpung_boramae',
        locationMemo: '7호선 신풍역 2번 0분 지하직결 · 576세대 특공 전세형',
        propertyType: 'youth_private',
        officialPrice: 200000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 130000000,
        monthlyRent: 0,
        maintenanceFee: 70000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: true,
        isCorpLandlord: true,
        redFlags: [],
        qualityChecks: CK_S_23,
      },
      altLabel: '월세30%',
      altSlotPreset: {
        nickname: '[L7-04] 신풍역 비스타동원 (일공 30% 4,800/48만)',
        neighborhoodId: 'l7_sinpung_boramae',
        locationMemo: '7호선 신풍역 2번 0분 지하직결 · 일공 저보증 월세형',
        propertyType: 'youth_private',
        officialPrice: 200000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 48000000,
        monthlyRent: 480000,
        maintenanceFee: 70000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: true,
        isCorpLandlord: true,
        redFlags: [],
        qualityChecks: CK_S_23,
      },
    },
    {
      id: 'L7-05',
      catalogGroup: 'LINE7',
      leaseModes: ['JEONSE', 'WOLSE'],
      neighborhoodId: 'l7_sinpung_boramae',
      neighborhoodLabel: '7호선 ② 신풍·보라매',
      name: '동작 보라매역 프리센트',
      typeLabel: '일반 신축 오피+공동',
      address: '동작구 여의대방로 128 (신대방동 377-1 외)',
      exitInfo: '7·신림 보라매역 2·3번 도보 1~3분 평지',
      builtAndUnits: '2026 하반기 · 188세대(OT 64·APT 124)',
      rentSummary: '순수전세 2.8~3.1억 / 반전세 5,000/135만 [2026 참고범위]',
      optimalTrack: '전세 2.8억 서울이자 2.0억(자본 8,000만) / 반전세 현금(RIR 44.1%)',
      initCashWon: 80000000,
      monthlyCostWon: 537000,
      rirPct: 16.3,
      verdict: 'B',
      verdictBadge: 'B (자본 8천)',
      hugRiskNote: '2026 첫입주 미등기 대출불가 · 감정가·분양대출 말소·HF-HUG 미스매치 주의 · 월세 90만 캡 초과',
      pinpointCheck: '공동/OT 용도 분리 · 분양신탁 말소 특약 · 자본 8,000만+부대 238만 감당 여부',
      slotPreset: {
        nickname: '[L7-05] 보라매역 프리센트 (신축 전세 2.8억)',
        neighborhoodId: 'l7_sinpung_boramae',
        locationMemo: '7·신림 보라매역 2·3번 1~3분 · 2026 신축 고자본 비교군',
        propertyType: 'officetel_kb',
        officialPrice: 360000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 280000000,
        monthlyRent: 0,
        maintenanceFee: 120000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: false,
        isCorpLandlord: false,
        redFlags: [],
        qualityChecks: CK_B_18,
      },
      altLabel: '반전세',
      altSlotPreset: {
        nickname: '[L7-05] 보라매역 프리센트 (반전세 5,000/135만)',
        neighborhoodId: 'l7_sinpung_boramae',
        locationMemo: '보라매역 2·3번 · 서울이자 월세 90만 초과 고월세 비교군',
        propertyType: 'officetel_kb',
        officialPrice: 360000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 50000000,
        monthlyRent: 1350000,
        maintenanceFee: 120000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: false,
        isCorpLandlord: false,
        redFlags: [],
        qualityChecks: CK_B_18,
      },
    },
    {
      id: 'L7-06',
      catalogGroup: 'LINE7',
      leaseModes: ['WOLSE', 'PUBLIC'],
      neighborhoodId: 'l7_sinpung_boramae',
      neighborhoodLabel: '7호선 ② 신풍·보라매',
      name: '신대방삼거리역 골드타워',
      typeLabel: '청년안심주택',
      address: '동작구 보라매로 105 (신대방동 351-5)',
      exitInfo: '7호선 신대방삼거리역 2번 도보 1분 완전 평지',
      builtAndUnits: '2025.03 · 330세대(공공 164·민간 166)',
      rentSummary: '특공 4,800/31만 · 일공 7,800/27만 · 30% 4,300/43만 + SH 164세대 [공고확정]',
      optimalTrack: '특공 서울이자 90%(4,320만) / 버팀목 HF 80%(생애 1회 보존) + SH 공공 병행',
      initCashWon: 4800000,
      monthlyCostWon: 464289,
      rirPct: 14.1,
      verdict: 'S',
      verdictBadge: 'S (공공 50%)',
      hugRiskNote: '공공비율 49.7% 최상·HUG 의무가입 · 저보증 일부보증 동의서 거부 · 동작 #89 중복 제외',
      pinpointCheck: '4,800만 소액은 생애 1회 서울이자 대신 버팀목 대안 비교 · SH 164세대 정기청약',
      slotPreset: {
        nickname: '[L7-06] 신대방삼거리 골드타워 (특공 4,800/31만)',
        neighborhoodId: 'l7_sinpung_boramae',
        locationMemo: '7호선 신대방삼거리 2번 도보 1분 · 공공 49.7% 2025 신축',
        propertyType: 'youth_private',
        officialPrice: 180000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 48000000,
        monthlyRent: 310000,
        maintenanceFee: 75000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: true,
        isCorpLandlord: true,
        redFlags: [],
        qualityChecks: CK_S_23,
      },
      altLabel: '일공고보',
      altSlotPreset: {
        nickname: '[L7-06] 신대방삼거리 골드타워 (일공 7,800/27만)',
        neighborhoodId: 'l7_sinpung_boramae',
        locationMemo: '7호선 신대방삼거리 2번 1분 · 일공 고보증형',
        propertyType: 'youth_private',
        officialPrice: 180000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 78000000,
        monthlyRent: 270000,
        maintenanceFee: 75000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: true,
        isCorpLandlord: true,
        redFlags: [],
        qualityChecks: CK_S_23,
      },
    },
    {
      id: 'L7-07',
      catalogGroup: 'LINE7',
      leaseModes: ['WOLSE', 'JEONSE'],
      neighborhoodId: 'l7_dongjak_central',
      neighborhoodLabel: '7호선 ③ 동작 중앙',
      name: '상도 휴엔하임',
      typeLabel: '일반 도시형생활주택',
      address: '동작구 상도로15길 131 (상도동 363-164)',
      exitInfo: '7호선 장승배기역 4번 도보 30초~1분 평지 (상도역 아님)',
      builtAndUnits: '2016.02 · 총 298세대(민간)',
      rentSummary: '월세 1,000/63만 · 전세 1.2~1.3억(1.15~1.20억 협상 필수) [2026 참고범위]',
      optimalTrack: '저보증 월세 무대출(1,000/63만) / 126% 충족 협상 전세 버팀목',
      initCashWon: 10000000,
      monthlyCostWon: 716527,
      rirPct: 21.7,
      verdict: 'A',
      verdictBadge: 'A (장승배기 1분)',
      hugRiskNote: '전세가율 82.8~89.7%·KB 90%/공시가 126% 경계! 저보증 월세 안전·전세는 1.2억↓ 협상',
      pinpointCheck: '상도역 아닌 장승배기 4번 1분 · 14.7㎡ 극소형 수납 · realtyprice.kr 126% 조회',
      slotPreset: {
        nickname: '[L7-07] 상도 휴엔하임 (장승배기 월세 1,000/63만)',
        neighborhoodId: 'l7_dongjak_central',
        locationMemo: '7호선 장승배기역 4번 1분 평지 · 298세대 안전 저보증 월세',
        propertyType: 'villa',
        officialPrice: 105000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 10000000,
        monthlyRent: 630000,
        maintenanceFee: 100000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: false,
        isCorpLandlord: false,
        redFlags: [],
        qualityChecks: CK_A_21,
      },
      altLabel: '협상전세',
      altSlotPreset: {
        nickname: '[L7-07] 상도 휴엔하임 (협상 전세 1.2억)',
        neighborhoodId: 'l7_dongjak_central',
        locationMemo: '장승배기 4번 1분 · 공시가 126% 통과 협상 전세',
        propertyType: 'villa',
        officialPrice: 105000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 120000000,
        monthlyRent: 0,
        maintenanceFee: 100000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: false,
        isCorpLandlord: false,
        redFlags: [],
        qualityChecks: CK_A_21,
      },
    },
    {
      id: 'L7-08',
      catalogGroup: 'LINE7',
      leaseModes: ['WOLSE', 'PUBLIC'],
      neighborhoodId: 'l7_dongjak_central',
      neighborhoodLabel: '7호선 ③ 동작 중앙',
      name: '이수역 스타팰리스',
      typeLabel: '청년안심주택',
      address: '동작구 동작대로17길 5 (사당동 1008-1)',
      exitInfo: '4·7호선 이수역 7번 도보 2분 평지 (약 120m)',
      builtAndUnits: '2026.02 · 162세대(공공 64·민간 98)',
      rentSummary: '특공 8,500/37만 · 일공 50% 1.08억/42만 · 30% 6,500/59만 [26.03 공고확정]',
      optimalTrack: '특공 서울이자 90%(7,650만) / 일공 50%(9,720만)',
      initCashWon: 8500000,
      monthlyCostWon: 625793,
      rirPct: 19.0,
      verdict: 'A',
      verdictBadge: 'A (26 신축)',
      hugRiskNote: '전 세대 HUG 보증가입 확인 · 신축 PF 근저당 확인 · 동작 #89 중복 원칙 배제',
      pinpointCheck: '사당역 코브(CX-09 X경보)와 혼동 금지 · 1년 보증 갱신(1566-9009) 확인',
      slotPreset: {
        nickname: '[L7-08] 이수역 스타팰리스 (특공 8,500/37만)',
        neighborhoodId: 'l7_dongjak_central',
        locationMemo: '4·7호선 이수역 7번 도보 2분 · 2026.02 신축 청년안심',
        propertyType: 'youth_private',
        officialPrice: 210000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 85000000,
        monthlyRent: 370000,
        maintenanceFee: 105000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: true,
        isCorpLandlord: true,
        redFlags: [],
        qualityChecks: CK_A_21,
      },
      altLabel: '일공50%',
      altSlotPreset: {
        nickname: '[L7-08] 이수역 스타팰리스 (일공 50% 1.08억/42만)',
        neighborhoodId: 'l7_dongjak_central',
        locationMemo: '4·7호선 이수역 7번 2분 · 일반공급 50% 고보증형',
        propertyType: 'youth_private',
        officialPrice: 210000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 108000000,
        monthlyRent: 420000,
        maintenanceFee: 105000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: true,
        isCorpLandlord: true,
        redFlags: [],
        qualityChecks: CK_A_21,
      },
    },
    {
      id: 'L7-09',
      catalogGroup: 'LINE7',
      leaseModes: ['WOLSE', 'PUBLIC'],
      neighborhoodId: 'l7_dongjak_central',
      neighborhoodLabel: '7호선 ③ 동작 중앙',
      name: '총신대입구(이수)역 브릭스 방배',
      typeLabel: '청년안심주택 (서초)',
      address: '서초구 동작대로 148 (방배동 1955)',
      exitInfo: '4·7호선 이수역 1번 도보 2분 평지 (120~150m)',
      builtAndUnits: '2026하/27.01 · 144세대(공공 65·민간 79)',
      rentSummary: '특공 1.57억/44만 · 일공 고보증 2.08억/37만 · 저보증 1.49억/62만 [26.12 공고확정]',
      optimalTrack: '특공 서울이자 90%(1.413억) / 고보증 버팀목 1.5억 + SH 65세대',
      initCashWon: 15700000,
      monthlyCostWon: 812936,
      rirPct: 24.6,
      verdict: 'A',
      verdictBadge: 'A (27 신축)',
      hugRiskNote: '서초 공공비율 45.1% · 신축 보존등기·입주 전 HUG 보증증권·PF 가심사 필수 · 서초 #88 불가',
      pinpointCheck: '계약 후 보증비율 변경 불가 유의 · SH 공공 65세대 동시 지원',
      slotPreset: {
        nickname: '[L7-09] 이수역 브릭스 방배 (특공 1.57억/44만)',
        neighborhoodId: 'l7_dongjak_central',
        locationMemo: '4·7호선 이수역 1번 도보 2분 · 2027.01 입주 서초 초신축',
        propertyType: 'youth_private',
        officialPrice: 280000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 157000000,
        monthlyRent: 440000,
        maintenanceFee: 83000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: true,
        isCorpLandlord: true,
        redFlags: [],
        qualityChecks: CK_A_21,
      },
      altLabel: '고보증',
      altSlotPreset: {
        nickname: '[L7-09] 이수역 브릭스 방배 (일공 고보증 2.08억/37만)',
        neighborhoodId: 'l7_dongjak_central',
        locationMemo: '이수역 1번 2분 · 일공 고보증형',
        propertyType: 'youth_private',
        officialPrice: 280000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 208000000,
        monthlyRent: 370000,
        maintenanceFee: 83000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: true,
        isCorpLandlord: true,
        redFlags: [],
        qualityChecks: CK_A_21,
      },
    },
    {
      id: 'L7-10',
      catalogGroup: 'LINE7',
      leaseModes: ['WOLSE', 'PUBLIC'],
      neighborhoodId: 'l7_seocho_gangnam',
      neighborhoodLabel: '7호선 ④ 서초·강남',
      name: '신논현역 리스트 강남',
      typeLabel: '청년안심주택',
      address: '강남구 봉은사로 125 (논현동 202-7)',
      exitInfo: '7호선 논현 3번 13분 (9·신분당 신논현 3번 3~5분 평지)',
      builtAndUnits: '2022.04 · 297세대(공공 86·민간 211)',
      rentSummary: '50% 8,600/41만 · 30% 4,500/52만 [공고확정]',
      optimalTrack: '50% 서울이자 90%(7,740만) / 30% 저보증(4,050만)',
      initCashWon: 8600000,
      monthlyCostWon: 652725,
      rirPct: 19.8,
      verdict: 'A',
      verdictBadge: 'A (강남 코어)',
      hugRiskNote: '전 세대 HUG 가입·1년 갱신 확인 · 30% 일부보증 거부 · 강남 #87 제외(STAY.G 무료)',
      pinpointCheck: '14㎡ 극소형 수납 실측 · 2026.7.1 부채비율 90% 전환 확인',
      slotPreset: {
        nickname: '[L7-10] 신논현역 리스트 강남 (50% 8,600/41만)',
        neighborhoodId: 'l7_seocho_gangnam',
        locationMemo: '신논현 3번 3~5분(7 논현 13분) · 297세대 강남 코어 청년안심',
        propertyType: 'youth_private',
        officialPrice: 220000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 86000000,
        monthlyRent: 410000,
        maintenanceFee: 90000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: true,
        isCorpLandlord: true,
        redFlags: [],
        qualityChecks: CK_A_21,
      },
      altLabel: '저보30%',
      altSlotPreset: {
        nickname: '[L7-10] 신논현역 리스트 강남 (30% 4,500/52만)',
        neighborhoodId: 'l7_seocho_gangnam',
        locationMemo: '신논현 3번 3~5분 · 30% 저보증형',
        propertyType: 'youth_private',
        officialPrice: 220000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 45000000,
        monthlyRent: 520000,
        maintenanceFee: 90000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: true,
        isCorpLandlord: true,
        redFlags: [],
        qualityChecks: CK_A_21,
      },
    },
    {
      id: 'L7-11',
      catalogGroup: 'LINE7',
      leaseModes: ['PUBLIC', 'WOLSE'],
      neighborhoodId: 'l7_seocho_gangnam',
      neighborhoodLabel: '7호선 ④ 서초·강남',
      name: '반포센트럴자이 (SH 행복주택)',
      typeLabel: 'SH 재건축 매입 공공',
      address: '서초구 반포대로 310-6 (잠원동 162)',
      exitInfo: '3·7·9급 고속터미널·반포역 도보 3~8분 평지',
      builtAndUnits: '2020.04 · 757 중 SH 53세대',
      rentSummary: '기본 59.97㎡ 2.288억/89.7만 · 3억컷 2.998억/54.2만 [SH 공고확정]',
      optimalTrack: 'SH 공공 버팀목 HF 1.5억 (※ 최대 3.185억은 버팀목 3억 상한 초과!)',
      initCashWon: 78800000,
      monthlyCostWon: 1412527,
      rirPct: 42.8,
      verdict: 'B',
      verdictBadge: 'B (로또·고비용)',
      hugRiskNote: 'SH 서울주택도시개발공사 공공 안전(0원) · 59㎡ 자본 7,880만~1.5억·1인 배정 극소',
      pinpointCheck: '3억컷 100만단위 +7,100만(2.998억) 한계 확인 · 결혼 후 P9 신혼/맞벌이 적합',
      slotPreset: {
        nickname: '[L7-11] 반포센트럴자이 SH (59㎡ 2.288억/89.7만)',
        neighborhoodId: 'l7_seocho_gangnam',
        locationMemo: '3·7·9급 고터·반포 3~8분 · SH 재건축 매입 59㎡ 비교군',
        propertyType: 'public_rental',
        officialPrice: 500000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 228800000,
        monthlyRent: 897000,
        maintenanceFee: 200000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: false,
        isCorpLandlord: false,
        redFlags: [],
        qualityChecks: CK_B_18,
      },
      altLabel: '3억컷증액',
      altSlotPreset: {
        nickname: '[L7-11] 반포센트럴자이 SH (3억컷 2.998억/54.2만)',
        neighborhoodId: 'l7_seocho_gangnam',
        locationMemo: '고터·반포 3~8분 · 버팀목 3억 상한 내 100만 단위 최대 증액',
        propertyType: 'public_rental',
        officialPrice: 500000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 299800000,
        monthlyRent: 542000,
        maintenanceFee: 200000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: false,
        isCorpLandlord: false,
        redFlags: [],
        qualityChecks: CK_B_18,
      },
    },
    {
      id: 'L7-12',
      catalogGroup: 'LINE7',
      leaseModes: ['JEONSE', 'WOLSE'],
      neighborhoodId: 'l7_seocho_gangnam',
      neighborhoodLabel: '7호선 ④ 서초·강남',
      name: '강남구청역 SK허브블루',
      typeLabel: '일반 오피스텔',
      address: '강남구 학동로 342 (논현동 241-3)',
      exitInfo: '7·분당 강남구청역 2번 도보 0분 지하직결 평지',
      builtAndUnits: '2005.10 · 총 235실(민간)',
      rentSummary: '순수전세 2.8~3.0억 / 일반월세 1,000/140만 [2026 참고범위]',
      optimalTrack: '전세 2.8억 서울이자 2.0억(자본 8,000만) / 월세 현금(RIR 46.4%)',
      initCashWon: 80000000,
      monthlyCostWon: 562000,
      rirPct: 17.0,
      verdict: 'B',
      verdictBadge: 'B (자본 8천)',
      hugRiskNote: '전세가율 61~71%·KB하위 90% 3.51억 양호 · 자본 8천·HF-HUG 미스매치·월세 90만 캡 초과',
      pinpointCheck: '2005년식 냉난방 관리비 실물(개별 포함 20만+) · 자본 부족 시 L7-10/L7-14 우회',
      slotPreset: {
        nickname: '[L7-12] 강남구청 SK허브블루 (전세 2.8억)',
        neighborhoodId: 'l7_seocho_gangnam',
        locationMemo: '7·분당 강남구청역 2번 0분 직결 · 선릉 6~8분 강남 전세 벤치마크',
        propertyType: 'officetel_kb',
        officialPrice: 390000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 280000000,
        monthlyRent: 0,
        maintenanceFee: 145000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: false,
        isCorpLandlord: false,
        redFlags: [],
        qualityChecks: CK_B_18,
      },
      altLabel: '일반월세',
      altSlotPreset: {
        nickname: '[L7-12] 강남구청 SK허브블루 (월세 1,000/140만)',
        neighborhoodId: 'l7_seocho_gangnam',
        locationMemo: '강남구청 2번 0분 · 일반월세 RIR 46.4% 비교군',
        propertyType: 'officetel_kb',
        officialPrice: 390000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 10000000,
        monthlyRent: 1400000,
        maintenanceFee: 145000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: false,
        isCorpLandlord: false,
        redFlags: [],
        qualityChecks: CK_B_18,
      },
    },
    {
      id: 'L7-13',
      catalogGroup: 'LINE7',
      leaseModes: ['WOLSE', 'PUBLIC'],
      neighborhoodId: 'l7_gwangjin_east',
      neighborhoodLabel: '7호선 ⑤ 광진 동부',
      name: '건대입구역 더포디엄 830',
      typeLabel: '청년안심주택',
      address: '광진구 아차산로 212 (자양동 8-8 외)',
      exitInfo: '2·7호선 건대입구역 6번 도보 3분 평지 (자양측 분리)',
      builtAndUnits: '2025.02 · 480세대(공공 167·민간 313)',
      rentSummary: '특공 40% 7,600/51만 · 30% 5,700/60만 · 일공 8,500/67만 [공고확정]',
      optimalTrack: '특공 40% 서울이자 90%(6,840만) / SH 167세대 동시 지원',
      initCashWon: 7600000,
      monthlyCostWon: 763400,
      rirPct: 23.1,
      verdict: 'A',
      verdictBadge: 'A (보증해소)',
      hugRiskNote: '2025.06.25 HUG 가입 완료 해소 · 1년 단위 갱신·호실 보증증권 실물 재확인 필수 · 광진월세 배제',
      pinpointCheck: '평일 입주지원센터(02-6239-0330)·HUG(1566-9009) 보증증권 확인 · 아차산로 저층 소음',
      slotPreset: {
        nickname: '[L7-13] 건대 더포디엄 830 (특공 40% 7,600/51만)',
        neighborhoodId: 'l7_gwangjin_east',
        locationMemo: '2·7호선 건대입구 6번 3분 · 2025 신축(25.06.25 보증해소)',
        propertyType: 'youth_private',
        officialPrice: 230000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 76000000,
        monthlyRent: 510000,
        maintenanceFee: 120000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: true,
        isCorpLandlord: true,
        redFlags: [],
        qualityChecks: CK_A_21,
      },
      altLabel: '특공30%',
      altSlotPreset: {
        nickname: '[L7-13] 건대 더포디엄 830 (특공 30% 5,700/60만)',
        neighborhoodId: 'l7_gwangjin_east',
        locationMemo: '건대입구 6번 3분 · 특공 30% 저보증형',
        propertyType: 'youth_private',
        officialPrice: 230000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 57000000,
        monthlyRent: 600000,
        maintenanceFee: 120000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: true,
        isCorpLandlord: true,
        redFlags: [],
        qualityChecks: CK_A_21,
      },
    },
    {
      id: 'L7-14',
      catalogGroup: 'LINE7',
      leaseModes: ['WOLSE', 'PUBLIC'],
      neighborhoodId: 'l7_gwangjin_east',
      neighborhoodLabel: '7호선 ⑤ 광진 동부',
      name: '리마크빌 군자',
      typeLabel: 'KT에스테이트 청년안심',
      address: '광진구 천호대로 517 (중곡동 637-5)',
      exitInfo: '5·7호선 군자역 1번 도보 5분 평지 (약 300m)',
      builtAndUnits: '2022.08 · 299세대(공공 84·민간 215)',
      rentSummary: '특공 40% 5,900/35만 · 일공 40% 7,000/42만 · 30% 5,300/49만 [공고확정]',
      optimalTrack: '특공 서울이자 90%(5,310만) / 소액버팀목 50%(2,950만 · 생애 1회 보존)',
      initCashWon: 5900000,
      monthlyCostWon: 545547,
      rirPct: 16.5,
      verdict: 'S',
      verdictBadge: 'S (동부 1픽)',
      hugRiskNote: 'KT에스테이트 전문운영·HUG 의무가입 · 여의도 5호선 무환승 + 선릉 21분 최강',
      pinpointCheck: '30% 저보증 일부보증 동의서 거부 · 16.32㎡ 실측 · 08:00 7호선 하행 혼잡 체감',
      slotPreset: {
        nickname: '[L7-14] 리마크빌 군자 (특공 40% 5,900/35만)',
        neighborhoodId: 'l7_gwangjin_east',
        locationMemo: '5·7호선 군자역 1번 5분 · 여의도 5호선 직통·선릉 21분 KT 운영',
        propertyType: 'youth_private',
        officialPrice: 200000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 59000000,
        monthlyRent: 350000,
        maintenanceFee: 95000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: true,
        isCorpLandlord: true,
        redFlags: [],
        qualityChecks: CK_S_23,
      },
      altLabel: '일공40%',
      altSlotPreset: {
        nickname: '[L7-14] 리마크빌 군자 (일공 40% 7,000/42만)',
        neighborhoodId: 'l7_gwangjin_east',
        locationMemo: '군자역 1번 5분 · 일반공급 40%형',
        propertyType: 'youth_private',
        officialPrice: 200000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 70000000,
        monthlyRent: 420000,
        maintenanceFee: 95000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: true,
        isCorpLandlord: true,
        redFlags: [],
        qualityChecks: CK_S_23,
      },
    },
    {
      id: 'L7-15',
      catalogGroup: 'LINE7',
      leaseModes: ['JEONSE', 'WOLSE'],
      neighborhoodId: 'l7_gwangjin_east',
      neighborhoodLabel: '7호선 ⑤ 광진 동부',
      name: '건대입구역자이엘라',
      typeLabel: '일반 복층 오피스텔',
      address: '광진구 능동로 87 (자양동 2-2)',
      exitInfo: '2·7호선 건대입구역 5번 도보 1~2분 평지 (80~100m)',
      builtAndUnits: '2022.10 · 총 315실(전 세대 복층)',
      rentSummary: '순수전세 2.58억 / 일반월세 1,000/120만 [2026 참고범위]',
      optimalTrack: '전세 2.58억 서울이자 2.0억(자본 5,800만) / 월세 현금(RIR 39.0%)',
      initCashWon: 58000000,
      monthlyCostWon: 517275,
      rirPct: 15.7,
      verdict: 'B',
      verdictBadge: 'B (자본 5.8천)',
      hugRiskNote: 'KB 90% 여유폭 1,425만 경계 · 자본 5,800만·복층 냉난방비·월세 90만 캡 초과',
      pinpointCheck: '선순위 근저당 0건·위반건축물 없음·HF-HUG 사전심사 · 동하절기 공과금 실물',
      slotPreset: {
        nickname: '[L7-15] 건대입구역자이엘라 (복층 전세 2.58억)',
        neighborhoodId: 'l7_gwangjin_east',
        locationMemo: '2·7호선 건대입구 5번 1~2분 · 복층 오피스텔 전세 비교군',
        propertyType: 'officetel_kb',
        officialPrice: 315000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 258000000,
        monthlyRent: 0,
        maintenanceFee: 100000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: false,
        isCorpLandlord: false,
        redFlags: [],
        qualityChecks: CK_B_18,
      },
      altLabel: '일반월세',
      altSlotPreset: {
        nickname: '[L7-15] 건대입구역자이엘라 (복층 월세 1,000/120만)',
        neighborhoodId: 'l7_gwangjin_east',
        locationMemo: '건대입구 5번 1~2분 · 일반월세 RIR 39% 비교군',
        propertyType: 'officetel_kb',
        officialPrice: 315000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 10000000,
        monthlyRent: 1200000,
        maintenanceFee: 100000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: false,
        isCorpLandlord: false,
        redFlags: [],
        qualityChecks: CK_B_18,
      },
    },
    {
      id: 'L7-16',
      catalogGroup: 'LINE7',
      leaseModes: ['WOLSE', 'PUBLIC'],
      neighborhoodId: 'l7_jungnang_nowon',
      neighborhoodLabel: '7호선 ⑥ 중랑·노원',
      name: '세이지움 상봉',
      typeLabel: '중랑 대단지 청년안심',
      address: '중랑구 봉우재로 101 (상봉동 503)',
      exitInfo: '7·경의·경춘 상봉역 4번 도보 1~3분 평지',
      builtAndUnits: '2025.12입주 · 782세대(공공 382·민간 400)',
      rentSummary: '민간 8,500/50만 · 30% 5,000/60만 / SH 382세대 참고 4,000/19만 [공고확정]',
      optimalTrack: '민간 표준 서울이자 90%(7,650만) / SH 382세대 버팀목 3,200만',
      initCashWon: 8500000,
      monthlyCostWon: 725793,
      rirPct: 22.0,
      verdict: 'A',
      verdictBadge: 'A (공공 382)',
      hugRiskNote: '호실별 전부보증 완료 · 공공 382세대 최대 · 여의도 D2D 54~59분 마지노선',
      pinpointCheck: '30% 저보증 일부보증 거부 · 2026.12 1년 갱신 및 PF 근저당 가심사',
      slotPreset: {
        nickname: '[L7-16] 세이지움 상봉 (민간 8,500/50만)',
        neighborhoodId: 'l7_jungnang_nowon',
        commuteOverride: { ybdMin: 46, gbdMin: 30 },
        locationMemo: '7호선 상봉역 4번 1~3분 · 782세대 중랑 최대 청년안심',
        propertyType: 'youth_private',
        officialPrice: 200000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 85000000,
        monthlyRent: 500000,
        maintenanceFee: 75000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: true,
        isCorpLandlord: true,
        redFlags: [],
        qualityChecks: CK_A_21,
      },
      altLabel: 'SH공공',
      altSlotPreset: {
        nickname: '[L7-16] 세이지움 상봉 (SH 382세대 참고 4,000/19만)',
        neighborhoodId: 'l7_jungnang_nowon',
        commuteOverride: { ybdMin: 46, gbdMin: 30 },
        locationMemo: '상봉역 4번 1~3분 · SH 공공 382세대 참고형',
        propertyType: 'public_rental',
        officialPrice: 200000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 40000000,
        monthlyRent: 190000,
        maintenanceFee: 75000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: false,
        isCorpLandlord: false,
        redFlags: [],
        qualityChecks: CK_A_21,
      },
    },
    {
      id: 'L7-17',
      catalogGroup: 'LINE7',
      leaseModes: ['JEONSE', 'WOLSE'],
      neighborhoodId: 'l7_jungnang_nowon',
      neighborhoodLabel: '7호선 ⑥ 중랑·노원',
      name: '상봉 베스트원',
      typeLabel: '일반 도시형·오피스텔',
      address: '중랑구 망우로 304 (상봉동 101-19)',
      exitInfo: '7·경의·경춘 상봉역 2번 도보 1~2분 평지',
      builtAndUnits: '2019.05 · 총 114세대(민간)',
      rentSummary: '순수전세 1.835억 실거래 / 월세 2,000/80만(18㎡ 1,000/75만) [2026 참고범위]',
      optimalTrack: '전세 1.835억 버팀목 80%(1.468억) / 서울이자 90%(1.6515억)',
      initCashWon: 36700000,
      monthlyCostWon: 421101,
      rirPct: 12.8,
      verdict: 'A',
      verdictBadge: 'A (1.8억 전세)',
      hugRiskNote: '전세가율 61~74% · 최소 공시가 1.456억↑ 필수 · 여의도 D2D 53~57분 마지노선',
      pinpointCheck: '도생/OT 용도·전입 가능 확인 · 망우로 이중창 방음 · 주차 협소(0.6대)',
      slotPreset: {
        nickname: '[L7-17] 상봉 베스트원 (전세 1.835억)',
        neighborhoodId: 'l7_jungnang_nowon',
        commuteOverride: { ybdMin: 46, gbdMin: 30 },
        locationMemo: '7호선 상봉역 2번 1~2분 · 1.8억대 자력 버팀목 전세 가성비',
        propertyType: 'officetel_kb',
        officialPrice: 247000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 183500000,
        monthlyRent: 0,
        maintenanceFee: 100000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: false,
        isCorpLandlord: false,
        redFlags: [],
        qualityChecks: CK_A_21,
      },
      altLabel: '일반월세',
      altSlotPreset: {
        nickname: '[L7-17] 상봉 베스트원 (월세 1,000/75만)',
        neighborhoodId: 'l7_jungnang_nowon',
        commuteOverride: { ybdMin: 46, gbdMin: 30 },
        locationMemo: '상봉역 2번 1~2분 · 18㎡ 일반월세 비교군',
        propertyType: 'officetel_kb',
        officialPrice: 247000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 10000000,
        monthlyRent: 750000,
        maintenanceFee: 100000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: false,
        isCorpLandlord: false,
        redFlags: [],
        qualityChecks: CK_A_21,
      },
    },
    {
      id: 'L7-18',
      catalogGroup: 'LINE7',
      leaseModes: ['WOLSE', 'PUBLIC'],
      neighborhoodId: 'l7_jungnang_nowon',
      neighborhoodLabel: '7호선 ⑥ 중랑·노원',
      name: '해링턴플레이스 노원 센트럴',
      typeLabel: '노원 통근한계 실증 청년안심',
      address: '노원구 노원로 495 (상계동 690)',
      exitInfo: '4·7호선 노원역 3번 도보 6~10분 (여의도 D2D 72~78분+)',
      builtAndUnits: '2025.09 · 299세대(공공 88·민간 150·분양 61)',
      rentSummary: '특공 40% 6,500/39만 · 일공 40% 7,300/44만 · 20% 3,600/58만 [25.12 공고확정]',
      optimalTrack: '특공 40% 서울이자 90%(5,850만) · 여의도 왕복 2.5시간 컷오프 실증',
      initCashWon: 6500000,
      monthlyCostWon: 587143,
      rirPct: 17.8,
      verdict: 'B',
      verdictBadge: 'B (노원 컷오프)',
      hugRiskNote: '군자(L7-14 54.6만)보다 월 +4.2만 비싸면서 여의도 +28분 손해 · PF 근저당/가압류 확인',
      pinpointCheck: '20% 저보증 일부보증 거부 · 2026.09 1년 갱신 확인 · 상봉 이북 통근 컷오프 실증',
      slotPreset: {
        nickname: '[L7-18] 해링턴플레이스 노원 (특공 6,500/39만)',
        neighborhoodId: 'l7_jungnang_nowon',
        commuteOverride: { ybdMin: 60, gbdMin: 43 },
        locationMemo: '7호선 노원역 3번 8분 · 여의도 D2D 72~78분 통근한계 실증',
        propertyType: 'youth_private',
        officialPrice: 200000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 65000000,
        monthlyRent: 390000,
        maintenanceFee: 85000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: true,
        isCorpLandlord: true,
        redFlags: [],
        qualityChecks: CK_B_18,
      },
      altLabel: '일공20%',
      altSlotPreset: {
        nickname: '[L7-18] 해링턴플레이스 노원 (일공 20% 3,600/58만)',
        neighborhoodId: 'l7_jungnang_nowon',
        commuteOverride: { ybdMin: 60, gbdMin: 43 },
        locationMemo: '노원역 3번 8분 · 일공 20% 저보증형',
        propertyType: 'youth_private',
        officialPrice: 200000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 36000000,
        monthlyRent: 580000,
        maintenanceFee: 85000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: true,
        isCorpLandlord: true,
        redFlags: [],
        qualityChecks: CK_B_18,
      },
    },
  ];

  /**
   * 7-4. P13 선릉 0·1환승 확장 6대 광역권 전세·월세 실제 단지 18선 (SL-01 ~ SL-18)
   * personas/P13_선릉0환승1환승_지하철버스전수망_전세월세_실제단지18선_확장임장리포트.md 제3-1장 1:1 동기화
   */
  const SEOLLEUNG_COMPLEX_IMJANG_CATALOG = [
    {
      id: 'SL-01',
      catalogGroup: 'SEOLLEUNG',
      leaseModes: ['JEONSE', 'WOLSE'],
      neighborhoodId: 'sl_songpa_munjeong',
      neighborhoodLabel: '선릉 ① 송파·문정',
      name: '송파푸르지오시티',
      typeLabel: '대단지 주거용 오피스텔',
      address: '송파구 새말로 62 (문정동 620)',
      exitInfo: '8호선 장지 8분·문정 11분 · 360 버스 선릉 0환승',
      builtAndUnits: '2013.07 · 총 1,249실(민간)',
      rentSummary: '전세 2.0억(KB≥2.22억) · 반전 #03 5,000/60만 · 월세 1,000/100만 [참고범위]',
      optimalTrack: '전세 2.0억 서울이자 90%(1.8억) / 버팀목 1.5억 / 반전 #03(3,500만)',
      initCashWon: 20000000,
      monthlyCostWon: 475300,
      rirPct: 14.4,
      verdict: 'A',
      verdictBadge: 'A (송파 전세)',
      hugRiskNote: 'KB하위 90%(≥2.22억) 통과 호실 한정 · HF-HUG 미스매치 사전심사 · 전입불가 호실 배제',
      pinpointCheck: '360번 여의도·선릉 0환승 정류장 확인 · 송파구 안심홈세트(4억↓) 연계',
      slotPreset: {
        nickname: '[SL-01] 송파푸르지오시티 (전세 2.0억)',
        neighborhoodId: 'sl_songpa_munjeong',
        locationMemo: '8호선 장지 8분·360 선릉 0환승 · 1,249실 대단지(KB 2.25억 가정)',
        propertyType: 'officetel_kb',
        officialPrice: 225000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 200000000,
        monthlyRent: 0,
        maintenanceFee: 100000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: false,
        isCorpLandlord: false,
        redFlags: [],
        qualityChecks: CK_A_21,
      },
      altLabel: '반전#03',
      altSlotPreset: {
        nickname: '[SL-01] 송파푸르지오시티 (반전 #03 5,000/60만)',
        neighborhoodId: 'sl_songpa_munjeong',
        locationMemo: '장지 8분·360 0환승 · 개인임대 #03 보증부월세(3,500만·1.3%)',
        propertyType: 'officetel_kb',
        officialPrice: 225000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 50000000,
        monthlyRent: 600000,
        maintenanceFee: 100000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: false,
        isCorpLandlord: false,
        redFlags: [],
        qualityChecks: CK_A_21,
      },
    },
    {
      id: 'SL-02',
      catalogGroup: 'SEOLLEUNG',
      leaseModes: ['PUBLIC', 'WOLSE'],
      neighborhoodId: 'sl_songpa_munjeong',
      neighborhoodLabel: '선릉 ① 송파·문정',
      name: '문정역 마에스트로',
      typeLabel: '청년안심주택',
      address: '송파구 새말로 102 (문정동 55-6)',
      exitInfo: '8호선 문정역 도보 2분 · 360 선릉 0환승',
      builtAndUnits: '2024.02 · 438세대(공공 153·민간 285)',
      rentSummary: 'SH 16A 8,300/25만 · 민간최대 1.37억/15만 · 저보증 5,100/52만 [공고확정]',
      optimalTrack: 'SH 공공 버팀목 HF 80%(6,640만) / 민간최대 서울이자 90%(1.233억)',
      initCashWon: 16600000,
      monthlyCostWon: 482164,
      rirPct: 14.6,
      verdict: 'S',
      verdictBadge: 'S (송파 1픽)',
      hugRiskNote: 'SH 공공 안전(0원) · 민간 HUG 전부보증·1년 갱신 확인 · 333번 편도(출근만) 주의',
      pinpointCheck: '문정 법조단지 평지·치안 우수 · 퇴근은 360번 또는 8호선 이용',
      slotPreset: {
        nickname: '[SL-02] 문정역 마에스트로 (SH 공공 8,300/25만)',
        neighborhoodId: 'sl_songpa_munjeong',
        locationMemo: '8호선 문정역 2분·360 0환승 · SH 공공 153세대',
        propertyType: 'public_rental',
        officialPrice: 230000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 83000000,
        monthlyRent: 250000,
        maintenanceFee: 100000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: false,
        isCorpLandlord: false,
        redFlags: [],
        qualityChecks: CK_S_23,
      },
      altLabel: '민간최대',
      altSlotPreset: {
        nickname: '[SL-02] 문정역 마에스트로 (민간최대 1.37억/15만)',
        neighborhoodId: 'sl_songpa_munjeong',
        locationMemo: '문정역 2분 · 민간 최대보증 전환형',
        propertyType: 'youth_private',
        officialPrice: 230000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 137000000,
        monthlyRent: 150000,
        maintenanceFee: 100000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: true,
        isCorpLandlord: true,
        redFlags: [],
        qualityChecks: CK_S_23,
      },
    },
    {
      id: 'SL-03',
      catalogGroup: 'SEOLLEUNG',
      leaseModes: ['WOLSE', 'PUBLIC'],
      neighborhoodId: 'sl_songpa_munjeong',
      neighborhoodLabel: '선릉 ① 송파·잠실',
      name: '잠실 센트럴파크 (민간 경매 경보)',
      typeLabel: '청년안심 — 강제경매 경보',
      address: '송파구 백제고분로7길 42 (잠실동 187-10)',
      exitInfo: '2호선 잠실새내역 4번 도보 3~5분 (선릉 0환승 5~7분)',
      builtAndUnits: '2023.08 · 217세대(공공 71·민간 146)',
      rentSummary: '민간 142세대 약 238억 강제경매(2025타경51068) / SH 71세대 7,700/33만 안전분리',
      optimalTrack: '민간 100% 계약금지(X) · SH 공공 71세대만 버팀목 HF 80% 분리',
      initCashWon: 0,
      monthlyCostWon: 0,
      rirPct: 0,
      verdict: 'X',
      verdictBadge: 'X (238억 경매)',
      hugRiskNote: '민간 최고위험(HUG 미가입·약 238억 강제경매·2차 27.02.01·후순위 배제) · SH 71세대만 안전',
      pinpointCheck: '민간임대분 100% 계약 금지(RF-02) · SH 공공도 동일 건물 관리단 공용부 점검 필수',
      slotPreset: {
        nickname: '[SL-03] 잠실 센트럴파크 민간분 (계약금지 X · 238억 경매)',
        neighborhoodId: 'sl_songpa_munjeong',
        locationMemo: '2호선 잠실새내 4번 · 민간 142세대 강제경매(2025타경51068) 절대 금지',
        propertyType: 'youth_private',
        officialPrice: 200000000,
        seniorMortgage: 180000000,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 120000000,
        monthlyRent: 450000,
        maintenanceFee: 100000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: true,
        isCorpLandlord: true,
        redFlags: ['RF-02'],
        qualityChecks: CK_X_14,
      },
      altLabel: 'SH분리',
      altSlotPreset: {
        nickname: '[SL-03] 잠실 센트럴파크 (SH 공공 71세대 안전 분리 7,700/33만)',
        neighborhoodId: 'sl_songpa_munjeong',
        locationMemo: '잠실새내 4번 · 경매 제외 SH 공공 71세대(공용부 점검 필요)',
        propertyType: 'public_rental',
        officialPrice: 200000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 77000000,
        monthlyRent: 330000,
        maintenanceFee: 100000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: false,
        isCorpLandlord: false,
        redFlags: [],
        qualityChecks: CK_B_18,
      },
    },
    {
      id: 'SL-04',
      catalogGroup: 'SEOLLEUNG',
      leaseModes: ['PUBLIC', 'WOLSE'],
      neighborhoodId: 'sl_gangdong_cheonho',
      neighborhoodLabel: '선릉 ② 강동 천호',
      name: '천호역 효성해링턴 타워',
      typeLabel: '대규모 청년안심주택',
      address: '강동구 올림픽로 610 (성내동 87-1)',
      exitInfo: '5·8호선 천호역 도보 3분 · 341 선릉 0환승 · 여의도 5호선 0환승',
      builtAndUnits: '2023.07 · 900세대(공공 264·민간 636)',
      rentSummary: 'SH 16B 4,357/19.2만 · 특공 5,350/37만 · 일공 5,990/41만 [공고확정]',
      optimalTrack: 'SH 공공 버팀목 HF 80%(3,485.6만) / 특공 서울이자 90%(4,815만)',
      initCashWon: 8714000,
      monthlyCostWon: 344977,
      rirPct: 10.5,
      verdict: 'S',
      verdictBadge: 'S (900세대)',
      hugRiskNote: 'SH 공공 안전(0원)·민간 636세대 HUG 의무가입 · 강동 안심홈(환산 5억↓)',
      pinpointCheck: 'SH 공공 264세대 최우선 청약 · 5·8호선 더블역세+현대백화점/이마트 인프라',
      slotPreset: {
        nickname: '[SL-04] 천호 효성해링턴 (SH 16B 4,357/19.2만)',
        neighborhoodId: 'sl_gangdong_cheonho',
        locationMemo: '5·8호선 천호역 3분·341 0환승 · 900세대 대규모 SH 공공',
        propertyType: 'public_rental',
        officialPrice: 200000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 43570000,
        monthlyRent: 192000,
        maintenanceFee: 90000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: false,
        isCorpLandlord: false,
        redFlags: [],
        qualityChecks: CK_S_23,
      },
      altLabel: '특공40%',
      altSlotPreset: {
        nickname: '[SL-04] 천호 효성해링턴 (민간 특공 5,350/37만)',
        neighborhoodId: 'sl_gangdong_cheonho',
        locationMemo: '천호역 3분 · 민간 특공 40%형',
        propertyType: 'youth_private',
        officialPrice: 200000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 53500000,
        monthlyRent: 370000,
        maintenanceFee: 90000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: true,
        isCorpLandlord: true,
        redFlags: [],
        qualityChecks: CK_S_23,
      },
    },
    {
      id: 'SL-05',
      catalogGroup: 'SEOLLEUNG',
      leaseModes: ['WOLSE', 'PUBLIC'],
      neighborhoodId: 'sl_gangdong_cheonho',
      neighborhoodLabel: '선릉 ② 강동 길동',
      name: '길동생활 (A·B동)',
      typeLabel: '2025 신축 청년안심주택',
      address: '강동구 양재대로 1499·1501 (길동 367-1·368-7)',
      exitInfo: '5호선 길동역 1번 3~4분 · 341 선릉 0환승 · 여의도 5호선 0환승',
      builtAndUnits: '2025.02입주 · 567세대(공공 181·민간 386)',
      rentSummary: '일공 40% 6,500/41만 · 30% 4,900/48만 + SH 181세대 [공고확정]',
      optimalTrack: '일공 40% 서울이자 90%(5,850만) / 30% 저보증(4,410만)',
      initCashWon: 6500000,
      monthlyCostWon: 607143,
      rirPct: 18.4,
      verdict: 'A',
      verdictBadge: 'A (25 신축)',
      hugRiskNote: '이랜드건설 전 세대 HUG 전부보증 완료 · 선릉 지하철 2환승→341 버스 병행',
      pinpointCheck: '341번 출근 피크 정체(50~60분) 대비 5→8→2호선 경로 병행 · SH 181세대 청약',
      slotPreset: {
        nickname: '[SL-05] 길동생활 (일공 40% 6,500/41만)',
        neighborhoodId: 'sl_gangdong_cheonho',
        locationMemo: '5호선 길동 1번 3~4분·341 0환승 · 567세대 2025 신축',
        propertyType: 'youth_private',
        officialPrice: 200000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 65000000,
        monthlyRent: 410000,
        maintenanceFee: 85000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: true,
        isCorpLandlord: true,
        redFlags: [],
        qualityChecks: CK_A_21,
      },
      altLabel: '일공30%',
      altSlotPreset: {
        nickname: '[SL-05] 길동생활 (일공 30% 4,900/48만)',
        neighborhoodId: 'sl_gangdong_cheonho',
        locationMemo: '길동 1번 3~4분 · 일공 30% 저보증형',
        propertyType: 'youth_private',
        officialPrice: 200000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 49000000,
        monthlyRent: 480000,
        maintenanceFee: 85000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: true,
        isCorpLandlord: true,
        redFlags: [],
        qualityChecks: CK_A_21,
      },
    },
    {
      id: 'SL-06',
      catalogGroup: 'SEOLLEUNG',
      leaseModes: ['JEONSE', 'WOLSE'],
      neighborhoodId: 'sl_gangdong_cheonho',
      neighborhoodLabel: '선릉 ② 강동 천호',
      name: '천호역 한강푸르지오시티',
      typeLabel: '대단지 주거용 오피스텔',
      address: '강동구 구천면로 192 (천호동 425-3)',
      exitInfo: '5·8호선 천호역 5분 · 341 선릉 0환승 · 여의도 5호선 0환승',
      builtAndUnits: '2015.07 · 총 752실(민간)',
      rentSummary: '전세 1.57억(KB≥1.74억) · 반전 #03 5,000/45만 · 월세 1,000/85만 [참고범위]',
      optimalTrack: '전세 1.57억 버팀목 HUG 80%(1.256억) / 반전 #03(3,500만·1.3%)',
      initCashWon: 31400000,
      monthlyCostWon: 369728,
      rirPct: 11.2,
      verdict: 'A',
      verdictBadge: 'A (천호 전세)',
      hugRiskNote: 'KB하위 90%(≥1.74억) 통과 호실 한정 · 미달 시 #03 반전세 전환 · 전입불가 호실 필터링',
      pinpointCheck: '구천면로·천호대로 야간 동선 점검 · 일반임대사업자 부가세 환급 호실 배제',
      slotPreset: {
        nickname: '[SL-06] 천호 한강푸르지오 (전세 1.57억)',
        neighborhoodId: 'sl_gangdong_cheonho',
        locationMemo: '5·8호선 천호 5분·341 0환승 · 752실 대단지(KB 1.78억 가정)',
        propertyType: 'officetel_kb',
        officialPrice: 178000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 157000000,
        monthlyRent: 0,
        maintenanceFee: 95000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: false,
        isCorpLandlord: false,
        redFlags: [],
        qualityChecks: CK_A_21,
      },
      altLabel: '반전#03',
      altSlotPreset: {
        nickname: '[SL-06] 천호 한강푸르지오 (반전 #03 5,000/45만)',
        neighborhoodId: 'sl_gangdong_cheonho',
        locationMemo: '천호 5분 · 개인임대 #03 보증부월세(3,500만·1.3%)',
        propertyType: 'officetel_kb',
        officialPrice: 178000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 50000000,
        monthlyRent: 450000,
        maintenanceFee: 95000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: false,
        isCorpLandlord: false,
        redFlags: [],
        qualityChecks: CK_A_21,
      },
    },
    {
      id: 'SL-07',
      catalogGroup: 'SEOLLEUNG',
      leaseModes: ['WOLSE', 'PUBLIC'],
      neighborhoodId: 'sl_guui_dongdaemun',
      neighborhoodLabel: '선릉 ③ 광진 구의',
      name: '리마크빌 구의',
      typeLabel: '2026 신축 KT 청년안심',
      address: '광진구 자양로18길 22 (구의동 683)',
      exitInfo: '2호선 구의역 1번 8m 도보 1분 · 선릉 0환승 15~18분!',
      builtAndUnits: '2025.12/26.03 · 439세대(공공 85·민간 354)',
      rentSummary: '특공 40% 6,900/40만 · 20% 3,500/53만 · 일공 8,200/47만 [26.01 공고확정]',
      optimalTrack: '특공 40% 서울이자 90%(6,210만) / 특공 20%(3,150만)',
      initCashWon: 6900000,
      monthlyCostWon: 614873,
      rirPct: 18.6,
      verdict: 'S',
      verdictBadge: 'S (선릉 15분)',
      hugRiskNote: '전 호실 354실 최대보증 HUG 전부보증 완료·KT에스테이트 · 구의동 옥산그린타워와 무관',
      pinpointCheck: '신축 PF 근저당 가심사 · 광진형 청년월세는 일공 8,200만/SH 공공/서울이자 중복 배제',
      slotPreset: {
        nickname: '[SL-07] 리마크빌 구의 (특공 40% 6,900/40만)',
        neighborhoodId: 'sl_guui_dongdaemun',
        locationMemo: '2호선 구의역 1번 8m · 선릉 0환승 15~18분 KT 2026 신축',
        propertyType: 'youth_private',
        officialPrice: 220000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 69000000,
        monthlyRent: 400000,
        maintenanceFee: 95000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: true,
        isCorpLandlord: true,
        redFlags: [],
        qualityChecks: CK_S_23,
      },
      altLabel: '특공20%',
      altSlotPreset: {
        nickname: '[SL-07] 리마크빌 구의 (특공 20% 3,500/53만)',
        neighborhoodId: 'sl_guui_dongdaemun',
        locationMemo: '구의역 1번 8m · 특공 20% 저보증형',
        propertyType: 'youth_private',
        officialPrice: 220000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 35000000,
        monthlyRent: 530000,
        maintenanceFee: 95000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: true,
        isCorpLandlord: true,
        redFlags: [],
        qualityChecks: CK_S_23,
      },
    },
    {
      id: 'SL-08',
      catalogGroup: 'SEOLLEUNG',
      leaseModes: ['PUBLIC', 'WOLSE'],
      neighborhoodId: 'sl_guui_dongdaemun',
      neighborhoodLabel: '선릉 ③ 동대문 장한평',
      name: '장안동 하트리움',
      typeLabel: '2025 신축 청년안심주택',
      address: '동대문구 장한로2길 44 (장안동 465-4)',
      exitInfo: '5호선 장한평역 3·4번 5분 · 여의도 0환승 30~35분 · 선릉 1환승 25~30분',
      builtAndUnits: '2025.03 · 284세대(공공 139·민간 145)',
      rentSummary: 'SH 18B 4,200/18만 · 특공 60% 9,600/27만 · 일공 1.14억/32만 [공고확정]',
      optimalTrack: 'SH 공공 버팀목 HF 80%(3,360만) / 특공 60% 서울이자(8,640만)',
      initCashWon: 8400000,
      monthlyCostWon: 325223,
      rirPct: 9.9,
      verdict: 'S',
      verdictBadge: 'S (공공 49%)',
      hugRiskNote: 'SH 공공 48.9%·민간 최고비율 HUG 보증서 완료 · 주간 선릉 직통버스 부재(5→분당 이용)',
      pinpointCheck: '신축 PF 근저당 가심사 · 242/420번 선릉 미경유 주의 · SH 139세대 청약 최우선',
      slotPreset: {
        nickname: '[SL-08] 장안동 하트리움 (SH 18B 4,200/18만)',
        neighborhoodId: 'sl_guui_dongdaemun',
        locationMemo: '5호선 장한평 3·4번 5분 · 여의도 0환승·공공 48.9%',
        propertyType: 'public_rental',
        officialPrice: 200000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 42000000,
        monthlyRent: 180000,
        maintenanceFee: 85000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: false,
        isCorpLandlord: false,
        redFlags: [],
        qualityChecks: CK_S_23,
      },
      altLabel: '특공60%',
      altSlotPreset: {
        nickname: '[SL-08] 장안동 하트리움 (특공 60% 9,600/27만)',
        neighborhoodId: 'sl_guui_dongdaemun',
        locationMemo: '장한평 5분 · 민간 특공 60%형',
        propertyType: 'youth_private',
        officialPrice: 200000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 96000000,
        monthlyRent: 270000,
        maintenanceFee: 85000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: true,
        isCorpLandlord: true,
        redFlags: [],
        qualityChecks: CK_S_23,
      },
    },
    {
      id: 'SL-09',
      catalogGroup: 'SEOLLEUNG',
      leaseModes: ['WOLSE', 'PUBLIC'],
      neighborhoodId: 'sl_guui_dongdaemun',
      neighborhoodLabel: '선릉 ③ 동대문 청량리',
      name: '퀸즈W 청량리역',
      typeLabel: '2026 신축 리츠 청년안심',
      address: '동대문구 서울시립대로 111 (전농동 127-359)',
      exitInfo: '1·분당·경의 청량리역 5~7분 · 심야 N13 · 선릉 왕십리 1환승 18~23분',
      builtAndUnits: '2026.07입주 · 206세대(공공 100·민간 106)',
      rentSummary: '특공 50% 9,200/38만 · 일공 50% 1.1억/45만 · 40% 8,800/54만 [26.06 공고확정]',
      optimalTrack: '특공 50% 서울이자 90%(8,280만) / 일공 50%(9,900만)',
      initCashWon: 9200000,
      monthlyCostWon: 654321,
      rirPct: 19.8,
      verdict: 'A',
      verdictBadge: 'A (26 리츠)',
      hugRiskNote: '리츠 HUG 전부보증·공공 48.5% · 수인분당선 청량리 직결은 평일 ~9회 제한(왕십리 환승)',
      pinpointCheck: '공고문 PF 근저당 가심사 · 인근 SKY-L65(월 100~110만) 대비 월 35~45만 절감',
      slotPreset: {
        nickname: '[SL-09] 퀸즈W 청량리역 (특공 50% 9,200/38만)',
        neighborhoodId: 'sl_guui_dongdaemun',
        locationMemo: '청량리역 5~7분 · 2026.07 입주 리츠 공공 48.5%',
        propertyType: 'youth_private',
        officialPrice: 220000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 92000000,
        monthlyRent: 380000,
        maintenanceFee: 110000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: true,
        isCorpLandlord: true,
        redFlags: [],
        qualityChecks: CK_A_21,
      },
      altLabel: '일공50%',
      altSlotPreset: {
        nickname: '[SL-09] 퀸즈W 청량리역 (일공 50% 1.1억/45만)',
        neighborhoodId: 'sl_guui_dongdaemun',
        locationMemo: '청량리역 5~7분 · 일반공급 50%형',
        propertyType: 'youth_private',
        officialPrice: 220000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 110000000,
        monthlyRent: 450000,
        maintenanceFee: 110000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: true,
        isCorpLandlord: true,
        redFlags: [],
        qualityChecks: CK_A_21,
      },
    },
    {
      id: 'SL-10',
      catalogGroup: 'SEOLLEUNG',
      leaseModes: ['JEONSE', 'WOLSE'],
      neighborhoodId: 'sl_mapo_seodaemun_ep',
      neighborhoodLabel: '선릉 ④ 마포 공덕',
      name: '공덕 푸르지오시티',
      typeLabel: '대단지 주거용 오피스텔',
      address: '마포구 마포대로 156 (공덕동 475)',
      exitInfo: '5·6·경의·공항 공덕역 5분 · 740 선릉 0환승 · 여의도 5호선 6~7분!',
      builtAndUnits: '2013.05 · 총 468실(민간)',
      rentSummary: '전세 2.3억(KB≥2.56억⚠) · 반전 #03 5,000/70만 · 월세 1,000/105만 [참고범위]',
      optimalTrack: '전세 2.3억 서울이자 2.0억 / 반전 #03(71만↑ 불가!) / 월세 RIR 34.7%',
      initCashWon: 30000000,
      monthlyCostWon: 527000,
      rirPct: 16.0,
      verdict: 'B',
      verdictBadge: 'B (전세가율 92%)',
      hugRiskNote: '전세가율 ~92%·KB하위 90%(≥2.56억) 고위험 경계 · 월세 70만 1원 초과 시 #03 불가',
      pinpointCheck: '740번은 선릉행 전용(여의도·고터 미경유) · HF-HUG 사전심사 필수',
      slotPreset: {
        nickname: '[SL-10] 공덕 푸르지오시티 (전세 2.3억)',
        neighborhoodId: 'sl_mapo_seodaemun_ep',
        commuteOverride: { ybdMin: 7, gbdMin: 34 },
        locationMemo: '공덕역 5분·여의도 6분 · KB 2.56억↑ 통과 조건부(고전세가율 주의)',
        propertyType: 'officetel_kb',
        officialPrice: 260000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 230000000,
        monthlyRent: 0,
        maintenanceFee: 110000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: false,
        isCorpLandlord: false,
        redFlags: [],
        qualityChecks: CK_B_18,
      },
      altLabel: '반전#03',
      altSlotPreset: {
        nickname: '[SL-10] 공덕 푸르지오시티 (반전 #03 5,000/70만)',
        neighborhoodId: 'sl_mapo_seodaemun_ep',
        commuteOverride: { ybdMin: 7, gbdMin: 34 },
        locationMemo: '공덕역 5분 · 월세 70만 1원 경계 #03 보증부월세',
        propertyType: 'officetel_kb',
        officialPrice: 260000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 50000000,
        monthlyRent: 700000,
        maintenanceFee: 110000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: false,
        isCorpLandlord: false,
        redFlags: [],
        qualityChecks: CK_B_18,
      },
    },
    {
      id: 'SL-11',
      catalogGroup: 'SEOLLEUNG',
      leaseModes: ['WOLSE', 'PUBLIC'],
      neighborhoodId: 'sl_mapo_seodaemun_ep',
      neighborhoodLabel: '선릉 ④ 서대문 충정로',
      name: '어바니엘 위드 더 스타일 충정로',
      typeLabel: '서울 1호 롯데 청년안심',
      address: '서대문구 경기대로 22 (충정로3가 480)',
      exitInfo: '2·5호선 충정로역 1~2분 · 472 0환승 · 여의도 10분 & 선릉 0환승!',
      builtAndUnits: '2020.01 · 499세대(공공 48~49·민간 450~451)',
      rentSummary: '17㎡ 상향 5,310/32만 · 저보증 3,990/39만 · 26㎡ 7,886/47만 [공고확정]',
      optimalTrack: '17상향 서울이자 90%(4,779만) / 17저보증(3,591만)',
      initCashWon: 5310000,
      monthlyCostWon: 480145,
      rirPct: 14.5,
      verdict: 'A',
      verdictBadge: 'A (양방향 0환승)',
      hugRiskNote: '롯데 엘리스 대기업 운영·사고 0건 · 단 2028.02 8년 임대의무 만료(4대 법적 귀결) 유의',
      pinpointCheck: '2028.02 8년 만료 4대 귀결(연 5% 상한 해제·보증 75% 분담 소멸 가능·우선분양권 없음·SH 공공분 안전 분리) · 서대문 2027 중개조례(120%↓) 탈락',
      slotPreset: {
        nickname: '[SL-11] 어바니엘 충정로 (17㎡ 5,310/32만)',
        neighborhoodId: 'sl_mapo_seodaemun_ep',
        commuteOverride: { ybdMin: 10, gbdMin: 34 },
        locationMemo: '2·5호선 충정로 1~2분 · 양방향 0환승 롯데 운영(2028.02 만료 유의)',
        propertyType: 'youth_private',
        officialPrice: 200000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 53100000,
        monthlyRent: 320000,
        maintenanceFee: 71000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: true,
        isCorpLandlord: true,
        redFlags: [],
        qualityChecks: CK_A_21,
      },
      altLabel: '저보30%',
      altSlotPreset: {
        nickname: '[SL-11] 어바니엘 충정로 (17㎡ 저보증 3,990/39만)',
        neighborhoodId: 'sl_mapo_seodaemun_ep',
        commuteOverride: { ybdMin: 10, gbdMin: 34 },
        locationMemo: '충정로 1~2분 · 30% 저보증형',
        propertyType: 'youth_private',
        officialPrice: 200000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 39900000,
        monthlyRent: 390000,
        maintenanceFee: 71000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: true,
        isCorpLandlord: true,
        redFlags: [],
        qualityChecks: CK_A_21,
      },
    },
    {
      id: 'SL-12',
      catalogGroup: 'SEOLLEUNG',
      leaseModes: ['WOLSE', 'PUBLIC'],
      neighborhoodId: 'sl_mapo_seodaemun_ep',
      neighborhoodLabel: '선릉 ④ 은평 불광',
      name: '불광역 호반베르디움 스테이원',
      typeLabel: '대단지 아파트형 청년안심',
      address: '은평구 통일로 767 (대조동 2-9)',
      exitInfo: '3·6호선 불광역 3~5분 (선릉 직통버스 X · D2D 50~55분)',
      builtAndUnits: '2022.12 · 977세대(공공 347·민간 630)',
      rentSummary: '특공 17㎡ 7,600/27만 · 일공 24㎡ 9,500/33.9만 + SH 347세대 [공고확정]',
      optimalTrack: '특공 17㎡ 서울이자 90%(6,840만) / 일공 24㎡(8,550만)',
      initCashWon: 7600000,
      monthlyCostWon: 493400,
      rirPct: 15.0,
      verdict: 'B',
      verdictBadge: 'B (선릉 55분)',
      hugRiskNote: '977세대·수영장·HUG 의무가입 우수 · 선릉 D2D 50~55분 & 472/740 미경유 통근 제약',
      pinpointCheck: 'GTX-A 삼성역 미개통(단축효과 없음) · 은평형 월세는 일공 9,500만/SH/서울 중복 배제',
      slotPreset: {
        nickname: '[SL-12] 불광 호반 스테이원 (특공 7,600/27만)',
        neighborhoodId: 'sl_mapo_seodaemun_ep',
        commuteOverride: { ybdMin: 37, gbdMin: 45 },
        locationMemo: '3·6호선 불광 3~5분 · 977세대 대단지(선릉 D2D 50~55분 제약)',
        propertyType: 'youth_private',
        officialPrice: 200000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 76000000,
        monthlyRent: 270000,
        maintenanceFee: 90000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: true,
        isCorpLandlord: true,
        redFlags: [],
        qualityChecks: CK_B_18,
      },
      altLabel: '일공24㎡',
      altSlotPreset: {
        nickname: '[SL-12] 불광 호반 스테이원 (일공 24㎡ 9,500/33.9만)',
        neighborhoodId: 'sl_mapo_seodaemun_ep',
        commuteOverride: { ybdMin: 37, gbdMin: 45 },
        locationMemo: '불광 3~5분 · 일반공급 24㎡형',
        propertyType: 'youth_private',
        officialPrice: 220000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 95000000,
        monthlyRent: 339000,
        maintenanceFee: 100000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: true,
        isCorpLandlord: true,
        redFlags: [],
        qualityChecks: CK_B_18,
      },
    },
    {
      id: 'SL-13',
      catalogGroup: 'SEOLLEUNG',
      leaseModes: ['WOLSE', 'PUBLIC'],
      neighborhoodId: 'sl_yongsan_jung_seongbuk',
      neighborhoodLabel: '선릉 ⑤ 용산 삼각지',
      name: '용산 베르디움 프렌즈',
      typeLabel: '랜드마크 청년안심주택',
      address: '용산구 백범로99길 40 (한강로2가 2-350)',
      exitInfo: '4·6호선 삼각지역 1~3분 · 740 선릉 0환승 · 여의도 16~20분',
      builtAndUnits: '2021.02 · 1,086세대(공공 323·민간 763)',
      rentSummary: '민간 70% 8,316/14.8만 · 30% 3,564/29.8만 · SH 2,600/9만 [공고확정]',
      optimalTrack: '민간 70% 서울이자 90%(7,484.4만) / SH 19㎡ 버팀목(2,080만 · RIR 6.4%)',
      initCashWon: 8316000,
      monthlyCostWon: 385237,
      rirPct: 11.7,
      verdict: 'A',
      verdictBadge: 'A (용산 랜드마크)',
      hugRiskNote: 'HUG 의무가입·사고 0건 · 공실 경쟁률 극심 & 2029.02.14 8년 임대의무 만료 유의',
      pinpointCheck: 'SH 323세대(월 21.2만) 최우선 청약 · 2029.02 8년 만료 4대 귀결(연 5% 상한 해제·보증 75% 분담 소멸 가능·우선분양권 없음·SH 공공분 안전 분리) · 차량 4,542만↓ 유지',
      slotPreset: {
        nickname: '[SL-13] 용산 베르디움 프렌즈 (민간 70% 8,316/14.8만)',
        neighborhoodId: 'sl_yongsan_jung_seongbuk',
        locationMemo: '4·6호선 삼각지 1~3분·740 0환승 · 1,086세대(2029.02 만료 유의)',
        propertyType: 'youth_private',
        officialPrice: 250000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 83160000,
        monthlyRent: 148000,
        maintenanceFee: 90000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: true,
        isCorpLandlord: true,
        redFlags: [],
        qualityChecks: CK_A_21,
      },
      altLabel: 'SH공공',
      altSlotPreset: {
        nickname: '[SL-13] 용산 베르디움 프렌즈 (SH 19㎡ 2,600/9만)',
        neighborhoodId: 'sl_yongsan_jung_seongbuk',
        locationMemo: '삼각지 1~3분 · SH 공공 323세대 최저 RIR 6.4%',
        propertyType: 'public_rental',
        officialPrice: 250000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 26000000,
        monthlyRent: 90000,
        maintenanceFee: 90000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: false,
        isCorpLandlord: false,
        redFlags: [],
        qualityChecks: CK_A_21,
      },
    },
    {
      id: 'SL-14',
      catalogGroup: 'SEOLLEUNG',
      leaseModes: ['JEONSE', 'WOLSE'],
      neighborhoodId: 'sl_yongsan_jung_seongbuk',
      neighborhoodLabel: '선릉 ⑤ 중구 충무로',
      name: '충무로 엘크루 메트로시티 2차',
      typeLabel: '오피스텔·도시형 혼합',
      address: '중구 퇴계로49길 14 (충무로5가 36-2)',
      exitInfo: '2·3·4·5호선 동대문역사·을지로4·충무로 7~9분 (양방향 0환승)',
      builtAndUnits: '2016.06 · 총 209세대(민간)',
      rentSummary: '전세 1.75억 · 반전 #03 5,000/60만 · 월세 1,000/75만 [2026 참고범위]',
      optimalTrack: '전세 1.75억 버팀목 HUG 80%(1.4억) / 서울이자 90%(1.575억) / 반전 #03',
      initCashWon: 35000000,
      monthlyCostWon: 396226,
      rirPct: 12.0,
      verdict: 'A',
      verdictBadge: 'A (도심 전세)',
      hugRiskNote: '전세가율 80~90%·호실별 도생/OT 용도 확인(KB 90%/126%) · 중구 이사비 6억↓ 40만',
      pinpointCheck: '내편청년 중구 이사비(6억↓·서울 40만 중복 불가) · 퇴계로/인쇄골목 야간 조도 점검',
      slotPreset: {
        nickname: '[SL-14] 충무로 엘크루 2차 (전세 1.75억)',
        neighborhoodId: 'sl_yongsan_jung_seongbuk',
        locationMemo: '2·3·4·5호선 쿼드러플 7~9분 · 양방향 0환승 도심 자력 전세',
        propertyType: 'officetel_kb',
        officialPrice: 205000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 175000000,
        monthlyRent: 0,
        maintenanceFee: 90000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: false,
        isCorpLandlord: false,
        redFlags: [],
        qualityChecks: CK_A_21,
      },
      altLabel: '반전#03',
      altSlotPreset: {
        nickname: '[SL-14] 충무로 엘크루 2차 (반전 #03 5,000/60만)',
        neighborhoodId: 'sl_yongsan_jung_seongbuk',
        locationMemo: '충무로/을지로4가 7~9분 · 개인임대 #03 보증부월세(3,500만·1.3%)',
        propertyType: 'officetel_kb',
        officialPrice: 205000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 50000000,
        monthlyRent: 600000,
        maintenanceFee: 90000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: false,
        isCorpLandlord: false,
        redFlags: [],
        qualityChecks: CK_A_21,
      },
    },
    {
      id: 'SL-15',
      catalogGroup: 'SEOLLEUNG',
      leaseModes: ['WOLSE', 'PUBLIC'],
      neighborhoodId: 'sl_yongsan_jung_seongbuk',
      neighborhoodLabel: '선릉 ⑤ 성북 미아사거리',
      name: '미아 헤리츠타워',
      typeLabel: '2026 신축 리츠 청년안심',
      address: '성북구 월계로 38 (하월곡동 80-55)',
      exitInfo: '4호선 미아사거리역 2번 3~5분 (양방향 D2D 42~50분)',
      builtAndUnits: '2026.08 · 254세대(공공 118·민간 136)',
      rentSummary: '일공 70% 1.66억/28만 · 50% 1.19억/47만 + SH 118세대 [26 공고확정]',
      optimalTrack: '일공 70% 서울이자 90%(1.494억) / SH 공공 118세대 선별 청약',
      initCashWon: 16600000,
      monthlyCostWon: 677329,
      rirPct: 20.5,
      verdict: 'B',
      verdictBadge: 'B (통근 45분+)',
      hugRiskNote: '2026 신축·리츠 보증가입 완료 · PF 근저당 가심사 필수 · SL-08/SL-17 대비 통근·단가 열위',
      pinpointCheck: 'SH 공공 118세대 위주 선별 지원 · 4호선 출근 혼잡 체감',
      slotPreset: {
        nickname: '[SL-15] 미아 헤리츠타워 (일공 70% 1.66억/28만)',
        neighborhoodId: 'sl_yongsan_jung_seongbuk',
        commuteOverride: { ybdMin: 40, gbdMin: 42 },
        locationMemo: '4호선 미아사거리 2번 3~5분 · 2026.08 리츠 신축 비교군',
        propertyType: 'youth_private',
        officialPrice: 240000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 166000000,
        monthlyRent: 280000,
        maintenanceFee: 90000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: true,
        isCorpLandlord: true,
        redFlags: [],
        qualityChecks: CK_B_18,
      },
      altLabel: '일공50%',
      altSlotPreset: {
        nickname: '[SL-15] 미아 헤리츠타워 (일공 50% 1.19억/47만)',
        neighborhoodId: 'sl_yongsan_jung_seongbuk',
        commuteOverride: { ybdMin: 40, gbdMin: 42 },
        locationMemo: '미아사거리 2번 3~5분 · 일공 50%형',
        propertyType: 'youth_private',
        officialPrice: 240000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 119000000,
        monthlyRent: 470000,
        maintenanceFee: 90000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: true,
        isCorpLandlord: true,
        redFlags: [],
        qualityChecks: CK_B_18,
      },
    },
    {
      id: 'SL-16',
      catalogGroup: 'SEOLLEUNG',
      leaseModes: ['JEONSE', 'WOLSE'],
      neighborhoodId: 'sl_yangcheon_gudi_seocho',
      neighborhoodLabel: '선릉 ⑥ 양천 오목교',
      name: '목동 현대드림타워',
      typeLabel: '주거·업무 겸용 오피스텔',
      address: '양천구 목동동로 233-1 (목동 923-14)',
      exitInfo: '5호선 오목교역 4~7분 · 여의도 0환승 10분 / 선릉 40~43분',
      builtAndUnits: '2000.12 · 총 266~267실(민간)',
      rentSummary: '순수전세 2.5억(KB≥2.78억) / 월세 1,000/78만 [2026 참고범위]',
      optimalTrack: '전세 2.5억 서울이자 2.0억(자본 5,000만) / 월세 무대출(RIR 26.6%)',
      initCashWon: 50000000,
      monthlyCostWon: 527000,
      rirPct: 16.0,
      verdict: 'B',
      verdictBadge: 'B (여의도 전용)',
      hugRiskNote: '업무·주거 혼재 → 전입 가능 명시 필수 · 2000년식 KB 90%/기준시가 ≥1.98억 · HF-HUG 주의',
      pinpointCheck: '노후 배관·중앙냉난방 점검 · 여의도 출근 비중 70%+ 직장인 한정 추천',
      slotPreset: {
        nickname: '[SL-16] 목동 현대드림타워 (전세 2.5억)',
        neighborhoodId: 'sl_yangcheon_gudi_seocho',
        commuteOverride: { ybdMin: 11, gbdMin: 42 },
        locationMemo: '5호선 오목교 4~7분 · 여의도 10분 직통(2000년식 구축·전입 필수)',
        propertyType: 'officetel_kb',
        officialPrice: 285000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 250000000,
        monthlyRent: 0,
        maintenanceFee: 110000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: false,
        isCorpLandlord: false,
        redFlags: [],
        qualityChecks: CK_B_18,
      },
      altLabel: '일반월세',
      altSlotPreset: {
        nickname: '[SL-16] 목동 현대드림타워 (월세 1,000/78만)',
        neighborhoodId: 'sl_yangcheon_gudi_seocho',
        commuteOverride: { ybdMin: 11, gbdMin: 42 },
        locationMemo: '오목교 4~7분 · 일반월세 비교군',
        propertyType: 'officetel_kb',
        officialPrice: 285000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 10000000,
        monthlyRent: 780000,
        maintenanceFee: 110000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: false,
        isCorpLandlord: false,
        redFlags: [],
        qualityChecks: CK_B_18,
      },
    },
    {
      id: 'SL-17',
      catalogGroup: 'SEOLLEUNG',
      leaseModes: ['WOLSE', 'PUBLIC'],
      neighborhoodId: 'sl_yangcheon_gudi_seocho',
      neighborhoodLabel: '선릉 ⑥ 2호선 구디',
      name: '구로디지털단지역 유벤투스 240',
      typeLabel: '2026 신축 청년안심주택',
      address: '관악구 시흥대로 532 (신림동 1644-3)',
      exitInfo: '2호선 구로디지털단지 6번 2~3분 · 선릉 0환승 24~25분 · 여의도 21~25분',
      builtAndUnits: '2026.06 · 240세대(공공 70·민간 170)',
      rentSummary: '특공 60% 6,100/25만 · 일공 60% 9,500/42만 · 50% 7,100/55만 [26.06 공고확정]',
      optimalTrack: '특공 60% 서울이자 90%(5,490만) / 일공 60%(8,550만) + SH 70세대',
      initCashWon: 6100000,
      monthlyCostWon: 444412,
      rirPct: 13.5,
      verdict: 'S',
      verdictBadge: 'S (2호선 26신축)',
      hugRiskNote: '2026.05~06 전 세대 보증가입 완료 공식 확인 · 공고문 PF 근저당 가심사 · 차량 4,542만↓ 허용',
      pinpointCheck: '행정구역 관악구(주거개선 20만 #92 자부담 10%·안심장비 #98) · 시흥대로 저층 소음',
      slotPreset: {
        nickname: '[SL-17] 구디 유벤투스 240 (특공 60% 6,100/25만)',
        neighborhoodId: 'sl_yangcheon_gudi_seocho',
        locationMemo: '2호선 구디 6번 2~3분 · 선릉 0환승 24분·여의도 21분 2026 신축',
        propertyType: 'youth_private',
        officialPrice: 210000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 61000000,
        monthlyRent: 250000,
        maintenanceFee: 90000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: true,
        isCorpLandlord: true,
        redFlags: [],
        qualityChecks: CK_S_23,
      },
      altLabel: '일공60%',
      altSlotPreset: {
        nickname: '[SL-17] 구디 유벤투스 240 (일공 60% 9,500/42만)',
        neighborhoodId: 'sl_yangcheon_gudi_seocho',
        locationMemo: '구디 6번 2~3분 · 일반공급 60%형',
        propertyType: 'youth_private',
        officialPrice: 210000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 95000000,
        monthlyRent: 420000,
        maintenanceFee: 90000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: true,
        isCorpLandlord: true,
        redFlags: [],
        qualityChecks: CK_S_23,
      },
    },
    {
      id: 'SL-18',
      catalogGroup: 'SEOLLEUNG',
      leaseModes: ['WOLSE', 'PUBLIC'],
      neighborhoodId: 'sl_yangcheon_gudi_seocho',
      neighborhoodLabel: '선릉 ⑥ 서초 서초역',
      name: '서초역 서초꽃마을',
      typeLabel: '서초 2호선 청년안심주택',
      address: '서초구 반포대로27길 13 (서초동 1502-12)',
      exitInfo: '2호선 서초역 3·4번 2~4분 · 740 0환승 · 선릉 0환승 7~8분!',
      builtAndUnits: '2021.04 · 280세대(공공 68·민간 212)',
      rentSummary: '민간 16㎡ 6,300/49만 · SH 2,500/8만 · 30㎡ 1.15억/75만 [공고확정]',
      optimalTrack: '민간 16㎡ 서울이자 90%(5,670만) / SH 공공 버팀목 2,000만(RIR 7.0%)',
      initCashWon: 6300000,
      monthlyCostWon: 718277,
      rirPct: 21.8,
      verdict: 'A',
      verdictBadge: 'A (선릉 7분)',
      hugRiskNote: '전 호실 전부보증 정상 · 단 2029.04 8년 임대의무 만료(4대 귀결) 유의 · 서초 #88 불가',
      pinpointCheck: 'SH 공공 68세대(월 23.0만) 최우선 청약 · 2029.04 8년 만료 4대 귀결(연 5% 상한 해제·보증 75% 분담 소멸 가능·우선분양권 없음·SH 공공분 안전 분리) · 관리비 12만+ 점검',
      slotPreset: {
        nickname: '[SL-18] 서초역 서초꽃마을 (민간 16㎡ 6,300/49만)',
        neighborhoodId: 'sl_yangcheon_gudi_seocho',
        commuteOverride: { ybdMin: 30, gbdMin: 8 },
        locationMemo: '2호선 서초역 3·4번 2~4분 · 선릉 0환승 7~8분(2029.04 만료 유의)',
        propertyType: 'youth_private',
        officialPrice: 230000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 63000000,
        monthlyRent: 490000,
        maintenanceFee: 120000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: true,
        isCorpLandlord: true,
        redFlags: [],
        qualityChecks: CK_A_21,
      },
      altLabel: 'SH공공',
      altSlotPreset: {
        nickname: '[SL-18] 서초역 서초꽃마을 (SH 공공 2,500/8만)',
        neighborhoodId: 'sl_yangcheon_gudi_seocho',
        commuteOverride: { ybdMin: 30, gbdMin: 8 },
        locationMemo: '서초역 3·4번 · SH 공공 68세대 RIR 7.0%',
        propertyType: 'public_rental',
        officialPrice: 230000000,
        seniorMortgage: 0,
        otherSeniorDeposits: 0,
        vacantOrJuniorUnits: 0,
        deposit: 25000000,
        monthlyRent: 80000,
        maintenanceFee: 120000,
        isTrust: false,
        isIllegal: false,
        isGeunSaeng: false,
        isRegisteredLandlord: false,
        isCorpLandlord: false,
        redFlags: [],
        qualityChecks: CK_A_21,
      },
    },
  ];

  const ALL_COMPLEX_IMJANG_CATALOG = REAL_COMPLEX_IMJANG_CATALOG.map((item) =>
    Object.assign({ catalogGroup: 'CORE21' }, item)
  ).concat(LINE7_COMPLEX_IMJANG_CATALOG, SEOLLEUNG_COMPLEX_IMJANG_CATALOG);

  function inferComplexLeaseModes(item) {
    if (Array.isArray(item.leaseModes) && item.leaseModes.length > 0) {
      return item.leaseModes;
    }
    const modes = [];
    const preset = item.slotPreset || {};
    const summary = String(item.rentSummary || '');
    const built = String(item.builtAndUnits || '');
    const typeLabel = String(item.typeLabel || '');
    if (
      preset.propertyType === 'public_rental' ||
      summary.includes('SH ') ||
      summary.includes('LH ') ||
      built.includes('공공') ||
      built.includes('SH') ||
      built.includes('LH') ||
      typeLabel.includes('공공 ') ||
      typeLabel.includes('SH') ||
      typeLabel.includes('LH')
    ) {
      modes.push('PUBLIC');
    }
    if (preset.monthlyRent === 0 || summary.includes('전세')) {
      modes.push('JEONSE');
    }
    if (preset.monthlyRent > 0 || summary.includes('월세') || summary.includes('/')) {
      modes.push('WOLSE');
    }
    return modes;
  }

  function filterRealComplexCatalog(opts) {
    opts = opts || {};
    const scope = opts.catalogScope || 'CORE21';
    const leaseFilter = opts.leaseFilter || 'ALL';
    const nb = opts.neighborhood || 'ALL';
    const verdict = opts.verdict || 'ALL';
    const q = String(opts.query || '').trim().toLowerCase();

    let source;
    if (scope === 'ALL') source = ALL_COMPLEX_IMJANG_CATALOG;
    else if (scope === 'LINE7') source = LINE7_COMPLEX_IMJANG_CATALOG;
    else if (scope === 'SEOLLEUNG') source = SEOLLEUNG_COMPLEX_IMJANG_CATALOG;
    else source = REAL_COMPLEX_IMJANG_CATALOG;

    const items = source.filter((item) => {
      if (nb !== 'ALL' && item.neighborhoodId !== nb) return false;
      if (leaseFilter !== 'ALL') {
        const modes = inferComplexLeaseModes(item);
        if (!modes.includes(leaseFilter)) return false;
      }
      if (verdict === 'SA') {
        if (item.verdict !== 'S' && item.verdict !== 'A') return false;
      } else if (verdict !== 'ALL' && item.verdict !== verdict) {
        return false;
      }
      if (q) {
        const hay = [
          item.id,
          item.neighborhoodLabel,
          item.name,
          item.typeLabel,
          item.address,
          item.exitInfo,
          item.rentSummary,
          item.optimalTrack,
          item.hugRiskNote,
          item.verdictBadge,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const counts = { total: items.length, S: 0, A: 0, B: 0, X: 0 };
    items.forEach((it) => {
      if (counts[it.verdict] !== undefined) counts[it.verdict] += 1;
    });
    return { items, counts };
  }

  return {
    CONSTANTS,
    PERSONA_FILES,
    COVERAGE_PROOF_META,
    POLICY_UNIVERSE_LEDGER,
    IMJANG_RED_FLAGS,
    IMJANG_QUALITY_CHECKS,
    IMJANG_NEIGHBORHOOD_META,
    IMJANG_SAMPLE_PRESETS,
    SEOUL_25_GU_AUDIT,
    NON_SEOUL_BORDER_TRAPS,
    LINE7_CORRIDORS,
    SEOLLEUNG_EXT_CORRIDORS,
    SEOLLEUNG_DIRECT_BUSES,
    SEOLLEUNG_NON_STOPPING_BUSES,
    PUBLIC_HOUSING_BIG3_COMPARISON,
    REAL_COMPLEX_IMJANG_CATALOG,
    LINE7_COMPLEX_IMJANG_CATALOG,
    SEOLLEUNG_COMPLEX_IMJANG_CATALOG,
    ALL_COMPLEX_IMJANG_CATALOG,
    safeNum,
    floor10,
    calculatePayrollAndTax,
    evaluateEligibility,
    analyzePropertySafety,
    compareHousingTracks,
    recommendNeighborhoodsAndPersonas,
    summarizePolicyLedger,
    filterPolicyLedger,
    evaluateImjangProperty,
    compareImjangProperties,
    buildBrowserImjangPrompt,
    filterRealComplexCatalog,
  };
});
