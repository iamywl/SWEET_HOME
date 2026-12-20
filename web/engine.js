/**
 * SWEET_HOME 청년 주거 자격 · 권리분석 · 세후 실부담 보정 정밀 연산 엔진
 * 기준일: 2026-12-19 (2026년 확정 기준 및 2027년 적용 기준 동시 지원)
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
    P1: '../personas/P1_최저주거비_공공임대_중기전용주택형.md',
    P2: '../personas/P2_자력전세독립_청년버팀목_중기우대형.md',
    P3: '../personas/P3_초역세권신축_청년안심주택_서울시이자지원형.md',
    P4: '../personas/P4_입사전후타이밍_전세임대_월세현금지원형.md',
    P5: '../personas/P5_중소기업풀패키지_절세_5년내집마련형.md',
    P6: '../personas/P6_여의도_선릉_양방향출퇴근_골든입지형.md',
    P7: '../personas/P7_입사초기공백기_단기브릿지_사택코리빙형.md',
    P8: '../personas/P8_전세사기방어_권리분석_보증법률실전형.md',
    P9: '../personas/P9_연봉인상_이직퇴사_결혼미리내집_생애변수형.md',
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

    // 4. 공공임대 100% 엄격 트랙 (매입·전세임대 3순위 미가산 · 안심 무이자 4,500만 · 민간특공 1순위)
    const p100AgeOk = age >= 19 && age <= 39;
    const p100Margin = c.urban100 - effectiveMonthlyIncome;
    const p100Ok =
      p100AgeOk && p100Margin >= 0 && netAsset <= c.assetYouthPublic && carValue <= c.assetCar;
    const p100Status = !p100Ok ? 'FAIL' : p100Margin < 300000 ? 'WARN' : 'PASS';
    const p100AnnualBonusRoom = Math.max(0, p100Margin * 12);

    results.push({
      id: 'public_100',
      name: '공공임대 100% 엄격 (전세임대 3순위·안심 무이자·민간특공 1순위)',
      category: '공공임대/무이자',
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
          ? '건강보험 보수월액/건보료가 중위 150% 초과(비과세 식대 미분리 또는 상여 합산 주의)'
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
        '⚠️ 입사 전 피부양자 상태에서는 부양자(부모) 건보료가 심사됨 → 입사 후 직장가입자 전환·고지 후 신청 정석(2027 공고 대기).';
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
          ? `중위 150% 월 ${c.median150.toLocaleString()}원 (건보료 ≤ ${c.seoulMonthlyHealthCap.toLocaleString()}원 · 단순계산 보수 기준 138,277원) · 일반재산 ≤ 1.3억 · 차량 < 2,500만`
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
      cutoffText: '만 19~34세 · 연 7,000만 이하 (2026.11.30 상향 시행) · 분양가 6억/85㎡ 이하',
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
        ? '⚠️ 직전년도 신고소득(근로·사업·기타소득)이 없는 입사 전 무소득자는 신규 가입 제한 가능 → 입사 후 소득 발생 확인 시 즉시 가입 권장. 가입 1년+·납입 1,000만 원+ 충족 시 당첨 후 드림대출(미혼 최대 3억, 신혼 4억) 연계.'
        : '월 25만 원(연 300만 → 120만 소득공제) 납입 권장. 가입 1년+·납입 1,000만 원+ 충족 시 당첨 후 드림대출(미혼 최대 3억, 신혼 4억) 연계.',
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
    const propertyType = input.propertyType || 'villa'; // apartment | villa | officetel_kb | officetel_base | dagagu | youth_private
    const officialPrice = Math.max(0, safeNum(input.officialPrice, 150000000));
    const seniorMortgage = Math.max(0, safeNum(input.seniorMortgage, 0));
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
    const isRegisteredLandlord = Boolean(input.isRegisteredLandlord);
    const isCorpLandlord = Boolean(input.isCorpLandlord);

    const effectiveCorpLandlord = isCorpLandlord || propertyType === 'youth_private';
    const effectiveRegisteredLandlord = isRegisteredLandlord || propertyType === 'youth_private';

    const hugDiscountEligible =
      input.hugDiscountEligible !== undefined
        ? Boolean(input.hugDiscountEligible)
        : input.youthEligible50M !== false;
    const seoulRefundEligible =
      input.seoulRefundEligible !== undefined
        ? Boolean(input.seoulRefundEligible)
        : input.youthEligible50M !== false;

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

    // 반전세 + 안심대출 한도 경고 및 일반 과다대출 경고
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
        '등록임대사업자/민간 청년안심주택: 임대사업자 의무 임대보증금보증(임대인 75%·임차인 25%) 가입 여부를 렌트홈·HUG 보증서 번호로 직접 조회 필수. 민특법 제45조 제2항·시행령 제35조 제2항 제5호에 따라 보증 미가입 시 계약 해제·해지권 행사 및 구청 과태료 신고 가능하며, 일부보증 동의서(민특법 제49조 제3항) 서명 절대 금지. 서울시 40만 원 보증료 환급 대상에서 제외됨.'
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

    // 안심대출 결합 시 대출특약보증료 (60% 할인·40만 환급 미적용, 수도권 보증비율 80%, 법인·민간안심 결합 불가)
    const loanSpecialFee =
      !effectiveCorpLandlord && loanAmount > 0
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
      effectiveCorpLandlord,
      effectiveRegisteredLandlord,
      hugDiscountEligible,
      seoulRefundEligible,
      verdict: blockers.length === 0 ? (warnings.length > 0 ? 'CAUTION_PASS' : 'SAFE_PASS') : 'REJECT',
      blockers,
      warnings,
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

    // 4) 청년안심주택 특공 + 무이자 4,500만 (P3)
    const yEligible = byId.public_100 ? byId.public_100.status !== 'FAIL' : true;
    const yDeposit = 80000000;
    const yFreeLoan = yEligible ? 40000000 : 0; // 1억 이하 50% 무이자 (100% 기준 통과 시)
    const yEquity = yDeposit - yFreeLoan;
    const yInitCash = yEquity + 500000;
    const yMonthlyCash = 450000 + 120000;
    tracks.push({
      id: 'youth_safe',
      name: '④ 청년안심주택 + 무이자 지원 (P3)',
      persona: 'P3',
      eligible: yEligible,
      deposit: yDeposit,
      loan: yFreeLoan,
      initCash: yInitCash,
      cashShortfall: Math.max(0, yInitCash - usableSeed),
      monthlyCash: yMonthlyCash,
      monthlyNetWithOpp: yMonthlyCash + Math.round((yEquity * oppRate) / 12),
      twoYearCost: Math.round(yMonthlyCash * 24 + 500000),
      note: yEligible
        ? '예시 8,000만/45만(가정) · 무이자 4,000만 적용(100% 월 381.3만 이하) · 초역세권 신축'
        : '자격 미충족(공공임대 100% 소득·연령·자산 기준 초과 → 무이자 지원 0원, 일반공급/민간임대 별도 확인)',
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
      name: '노량진 · 동작 · 흑석 (동작구)',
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
      ybdMin: 26,
      gbdMin: 12,
      ybdTransfers: 0,
      gbdTransfers: 0,
      ybdCongestion: 1.8,
      gbdCongestion: 1.2,
      congestionScore: 1.5,
      costScore: 3.5,
      transfers:
        '왕십리역 기준 양방향 무환승(여의도 5호선 26~29분 / 선릉 수인분당선 12분 · 행당역은 선릉 1환승 16~19분)',
      marketRent: '월 55~120만 / 전세 1.8~3.0억',
      caution:
        '9호선 지옥철 완전 회피 + 수인분당선 대부분 왕십리 시발. 청년안심 청아진·라봄성동 공고 모니터링.',
      bestPersonas: ['P5', 'P6', 'P3', 'P9'],
    },
    {
      id: 'sillim',
      name: '신림 · 봉천 · 낙성대 (관악구)',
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
        '샛강역 9호선 급행 미정차(일반 전용) · 봉천·낙성대 신림선 미정차 주의. 서울 최상위 가성비·매입임대·월세지원(2~3구간)·원룸텔 브릿지 유리(다가구·빌라 P8 126% 점검 필수).',
      bestPersonas: ['P1', 'P4', 'P7', 'P8'],
    },
    {
      id: 'seonjeongneung',
      name: '선정릉 · 언주 (강남구)',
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
        '일반 시세는 예산 초과 · 9호선 하선 개편 전 192.5% → 2026.11.16 개편 후 4일 실측 156%(잠정) 주의. 삼성동 마에스트로 등 공공임대(월 30.9만)와 강남 민간 특공(월 70~110만 추정·소득 100% 경계)은 부담 격차가 크므로 공고별 구분 필수.',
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
          `청년안심주택 무이자(4,500만) 또는 서울시 이자지원(최대 2억·90%·추정 연 ${seoulRateDynamic.toFixed(2)}%, COFIX ${cofix.toFixed(2)}%)으로 버팀목 한도(1.5억) 초과 신축 역세권 진입 최적.`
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
          `청년안심주택 무이자(4,500만) 또는 서울시 이자지원(최대 2억·90%·추정 연 ${seoulRateDynamic.toFixed(2)}%, COFIX ${cofix.toFixed(2)}%)으로 신축 역세권 진입 최적.`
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
          `청년안심주택 무이자(4,500만) 또는 서울시 이자지원(최대 2억·90%·추정 연 ${seoulRateDynamic.toFixed(2)}%, COFIX ${cofix.toFixed(2)}%) 비교 선택.`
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

  return {
    CONSTANTS,
    PERSONA_FILES,
    safeNum,
    floor10,
    calculatePayrollAndTax,
    evaluateEligibility,
    analyzePropertySafety,
    compareHousingTracks,
    recommendNeighborhoodsAndPersonas,
  };
});
