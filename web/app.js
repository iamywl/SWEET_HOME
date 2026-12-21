(function () {
  'use strict';

  const E = window.SweetHomeEngine;
  const PERSONA_FILES = E.PERSONA_FILES;
  const STORAGE_KEY = 'sweet_home_checklist_v1';
  const IMJANG_STORAGE_KEY = 'sweet_home_imjang_v1';
  let activeImjangSlot = 0;
  let imjangHugTransferNotice = '';
  let checklistCache = null;
  let imjangSlotsCache = null;

  const PRESETS = {
    default: {
      baseYear: '2026',
      age: 29,
      annualSalary: 4500,
      annualBonus: 0,
      mealNonTaxMonthly: 200000,
      subscriptionAnnual: 300,
      joinTiming: '2026_hired_full',
      companyType: 'sme_eligible',
      chkAssume2027Ext: true,
      seedMoney: 3000,
      emergencyReserve: 200,
      netAsset: 3000,
      carValue: 0,
      targetDeposit: 18000,
      targetRent: 0,
      cofix: 3.02,
      isHouseholder: 'true',
      ybdWeightPct: 50,
      commutePriority: 'balanced',
      propType: 'villa',
      propOfficialPrice: 15000,
      propSeniorMortgage: 0,
      propOtherSenior: 0,
      propVacantUnits: 0,
      propDeposit: 18000,
      propLoanAmount: 14400,
      propDays: 730,
      propMonthlyRent: 0,
      chkTrust: false,
      chkIllegal: false,
      chkGeunSaeng: false,
      chkRegLandlord: false,
      chkCorpLandlord: false,
      chkHugCombined: true,
    },
    low_seed_prehire: {
      baseYear: '2026',
      age: 29,
      annualSalary: 4500,
      annualBonus: 0,
      mealNonTaxMonthly: 200000,
      subscriptionAnnual: 300,
      joinTiming: 'pre_hire',
      companyType: 'sme_eligible',
      chkAssume2027Ext: true,
      seedMoney: 1000,
      emergencyReserve: 200,
      netAsset: 1000,
      carValue: 0,
      targetDeposit: 1000,
      targetRent: 55,
      cofix: 3.02,
      isHouseholder: 'true',
      ybdWeightPct: 50,
      commutePriority: 'low_cost',
      propType: 'villa',
      propOfficialPrice: 12000,
      propSeniorMortgage: 0,
      propOtherSenior: 0,
      propVacantUnits: 0,
      propDeposit: 1000,
      propLoanAmount: 0,
      propDays: 730,
      propMonthlyRent: 55,
      chkTrust: false,
      chkIllegal: false,
      chkGeunSaeng: false,
      chkRegLandlord: false,
      chkCorpLandlord: false,
      chkHugCombined: true,
    },
    jeonse_independent: {
      baseYear: '2026',
      age: 29,
      annualSalary: 4500,
      annualBonus: 0,
      mealNonTaxMonthly: 200000,
      subscriptionAnnual: 300,
      joinTiming: '2026_hired_full',
      companyType: 'sme_eligible',
      chkAssume2027Ext: true,
      seedMoney: 5000,
      emergencyReserve: 300,
      netAsset: 5000,
      carValue: 0,
      targetDeposit: 18000,
      targetRent: 0,
      cofix: 3.02,
      isHouseholder: 'true',
      ybdWeightPct: 60,
      commutePriority: 'balanced',
      propType: 'villa',
      propOfficialPrice: 15000,
      propSeniorMortgage: 0,
      propOtherSenior: 0,
      propVacantUnits: 0,
      propDeposit: 18000,
      propLoanAmount: 14400,
      propDays: 730,
      propMonthlyRent: 0,
      chkTrust: false,
      chkIllegal: false,
      chkGeunSaeng: false,
      chkRegLandlord: false,
      chkCorpLandlord: false,
      chkHugCombined: true,
    },
    seoul_safe_new: {
      baseYear: '2026',
      age: 29,
      annualSalary: 4500,
      annualBonus: 0,
      mealNonTaxMonthly: 200000,
      subscriptionAnnual: 300,
      joinTiming: '2026_hired_full',
      companyType: 'sme_eligible',
      chkAssume2027Ext: true,
      seedMoney: 4500,
      emergencyReserve: 200,
      netAsset: 4500,
      carValue: 0,
      targetDeposit: 24000,
      targetRent: 0,
      cofix: 3.02,
      isHouseholder: 'true',
      ybdWeightPct: 40,
      commutePriority: 'no_congestion',
      propType: 'officetel_kb',
      propOfficialPrice: 28000,
      propSeniorMortgage: 0,
      propOtherSenior: 0,
      propVacantUnits: 0,
      propDeposit: 24000,
      propLoanAmount: 20000,
      propDays: 730,
      propMonthlyRent: 0,
      chkTrust: false,
      chkIllegal: false,
      chkGeunSaeng: false,
      chkRegLandlord: false,
      chkCorpLandlord: false,
      chkHugCombined: false,
    },
    career_raise: {
      baseYear: '2027',
      age: 31,
      annualSalary: 5200,
      annualBonus: 200,
      mealNonTaxMonthly: 200000,
      subscriptionAnnual: 300,
      joinTiming: 'over_1y',
      companyType: 'sme_eligible',
      chkAssume2027Ext: true,
      seedMoney: 8500,
      emergencyReserve: 500,
      netAsset: 8500,
      carValue: 1500,
      targetDeposit: 22000,
      targetRent: 0,
      cofix: 3.02,
      isHouseholder: 'true',
      ybdWeightPct: 50,
      commutePriority: 'no_congestion',
      propType: 'officetel_kb',
      propOfficialPrice: 26000,
      propSeniorMortgage: 0,
      propOtherSenior: 0,
      propVacantUnits: 0,
      propDeposit: 22000,
      propLoanAmount: 15000,
      propDays: 730,
      propMonthlyRent: 0,
      chkTrust: false,
      chkIllegal: false,
      chkGeunSaeng: false,
      chkRegLandlord: false,
      chkCorpLandlord: false,
      chkHugCombined: true,
    },
  };

  function $(id) {
    return document.getElementById(id);
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function resolveDocUrl(href) {
    if (!href || typeof href !== 'string') return '#';
    return href;
  }

  function fmtManInput(val) {
    return String(Number((E.safeNum(val, 0) / 10000).toFixed(2)));
  }

  function fmtWon(val) {
    return `${Math.round(E.safeNum(val, 0)).toLocaleString('ko-KR')}원`;
  }

  function fmtMan(val) {
    return `${(E.safeNum(val, 0) / 10000).toLocaleString('ko-KR', { maximumFractionDigits: 1 })}만 원`;
  }

  function badgeHtml(status) {
    if (status === 'PASS' || status === 'SAFE_PASS') {
      return '<span class="badge badge-pass">통과</span>';
    }
    if (status === 'WARN' || status === 'CAUTION_PASS') {
      return '<span class="badge badge-warn">조건부·보정필수</span>';
    }
    return '<span class="badge badge-fail">불가·제외</span>';
  }

  function readProfileInput() {
    const targetRentWon = Math.max(0, E.safeNum($('targetRent').value, 0)) * 10000;
    return {
      baseYear: E.safeNum($('baseYear').value, 2026),
      age: E.safeNum($('age').value, 29),
      annualSalary: Math.max(0, E.safeNum($('annualSalary').value, 0)) * 10000,
      annualBonus: Math.max(0, E.safeNum($('annualBonus').value, 0)) * 10000,
      mealNonTaxMonthly: Math.max(0, E.safeNum($('mealNonTaxMonthly').value, 0)),
      subscriptionAnnual: Math.max(0, E.safeNum($('subscriptionAnnual').value, 0)) * 10000,
      joinTiming: $('joinTiming').value,
      companyType: $('companyType').value,
      assume2027Extension: $('chkAssume2027Ext').checked,
      seedMoney: Math.max(0, E.safeNum($('seedMoney').value, 0)) * 10000,
      emergencyReserve: Math.max(0, E.safeNum($('emergencyReserve').value, 0)) * 10000,
      netAsset: Math.max(0, E.safeNum($('netAsset').value, 0)) * 10000,
      carValue: Math.max(0, E.safeNum($('carValue').value, 0)) * 10000,
      targetDeposit: Math.max(0, E.safeNum($('targetDeposit').value, 0)) * 10000,
      targetRent: targetRentWon,
      monthlyRent: targetRentWon,
      cofix: Math.max(0, E.safeNum($('cofix').value, 3.02)),
      isHouseholder: $('isHouseholder').value === 'true',
      ybdWeightPct: E.safeNum($('ybdWeightPct').value, 50),
      commutePriority: $('commutePriority').value,
    };
  }

  function readPropertyInput(profile, eligibility) {
    const hugDiscountEligible =
      profile.isHouseholder && eligibility.effectiveAnnualIncome <= 50000000;
    const seoulRefundEligible =
      hugDiscountEligible && profile.age >= 19 && profile.age <= 39;

    return {
      baseYear: profile.baseYear,
      propertyType: $('propType').value,
      officialPrice: Math.round(Math.max(0, E.safeNum($('propOfficialPrice').value, 0)) * 10000),
      seniorMortgage: Math.round(Math.max(0, E.safeNum($('propSeniorMortgage').value, 0)) * 10000),
      otherSeniorDeposits: Math.round(Math.max(0, E.safeNum($('propOtherSenior').value, 0)) * 10000),
      vacantOrJuniorUnits: Math.max(0, Math.floor(E.safeNum($('propVacantUnits').value, 0))),
      deposit: Math.round(Math.max(0, E.safeNum($('propDeposit').value, 0)) * 10000),
      loanAmount: Math.round(Math.max(0, E.safeNum($('propLoanAmount').value, 0)) * 10000),
      days: Math.max(365, Math.floor(E.safeNum($('propDays').value, 730))),
      monthlyRent: Math.round(Math.max(0, E.safeNum($('propMonthlyRent').value, 0)) * 10000),
      isTrust: $('chkTrust').checked,
      isIllegal: $('chkIllegal').checked,
      isGeunSaeng: $('chkGeunSaeng').checked,
      isRegisteredLandlord: $('chkRegLandlord').checked,
      isCorpLandlord: $('chkCorpLandlord').checked,
      isHugCombinedLoan: $('chkHugCombined') ? $('chkHugCombined').checked : true,
      hugDiscountEligible,
      seoulRefundEligible,
      youthEligible50M: seoulRefundEligible,
    };
  }

  function loadChecklistState() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
        checklistCache = Object.assign({}, raw);
        return checklistCache;
      }
    } catch (_) {
      // file://·사파리 개인정보 보호 모드 등 storage 차단 시 메모리 캐시 폴백
    }
    return checklistCache ? Object.assign({}, checklistCache) : {};
  }

  function saveChecklistState(state) {
    checklistCache = Object.assign({}, state || {});
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(checklistCache));
    } catch (_) {
      // storage 차단 시 메모리 캐시(checklistCache) 유지
    }
  }

  function updateChecklistProgress(items, state) {
    const total = items.length;
    const done = items.filter((it) => Boolean(state[it.id])).length;
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    const el = $('checklistProgress');
    el.innerHTML = `
      <div class="progress-meta">
        <span>체크리스트 진행률</span>
        <span>${done} / ${total} 완료 (${pct}%)</span>
      </div>
      <div class="progress-track">
        <div class="progress-fill" style="width: ${pct}%;"></div>
      </div>`;
  }

  function renderChecklist(profile, payroll, eligibility, propInput, safety) {
    const bankPrescreenText =
      eligibility.beotimmokStatus === 'FAIL'
        ? `[수탁은행 가심사] 현재 스펙은 청년전용 버팀목 자격 미충족 상태 → 일반 시중은행 전세대출·서울시 이자지원(해당 시) 또는 P9 전략 기준 한도·금리 사전 상담 진행.`
        : `[수탁은행 가심사] 계약 전 근로계약서·첫 만근 급여명세서(직인)·등기부를 들고 방문해 청년버팀목(예상 연 ${eligibility.beotimmokRate.toFixed(2)}%, 최대 ${fmtMan(eligibility.beotimmokLimit)}) 및 HUG/HF 한도 사전 확인.`;

    const propVerdictText =
      safety.verdict === 'SAFE_PASS'
        ? 'HUG 기준 통과 (SAFE_PASS)'
        : safety.verdict === 'CAUTION_PASS'
        ? '조건부 통과 — 임대인·매물 주의사항 필수 검증 (CAUTION_PASS)'
        : '거절/고위험 — 보증금 조정 또는 계약 포기 필수 (REJECT)';

    const items = [
      {
        id: 'hr_industry',
        text: `[인사팀] 회사 주업종코드가 조특법 제30조 중소기업 소득세 90% 감면 대상인지 확인 (여의도 금융·보험·전문서비스업 제외 여부).`,
      },
      {
        id: 'hr_meal',
        text: `[인사팀] 연봉 내 비과세 식대(월 ${fmtWon(profile.mealNonTaxMonthly)}) 분리 책정 여부 확인 → 현재 과세 보수월액 ${fmtWon(payroll.taxableMonthly)}.`,
      },
      {
        id: 'hr_date',
        text: `[인사팀] 4대보험 취득일 확인: 2026.12.31 이전 취득 시 5년 감면 확실 (2027년 입사 시 연장법 최종 관보 공포 조문 확인).`,
      },
      {
        id: 'bank_prescreen',
        text: bankPrescreenText,
      },
      {
        id: 'public_pdf',
        text: `[공고문 원문] SH·LH·청년안심주택·서울주거포털 신청 당일 해당 회차 PDF의 1인가구 100%(381.3만) vs 120%(457.6만) 적용 여부 대조.`,
      },
      {
        id: 'prop_registry',
        text: `[매물 장부] 인터넷등기소(등기부·신탁원부)·세움터(위반/근생)·공시가격 알리미 조회 — 현재 매물 판정: ${propVerdictText}.`,
      },
      {
        id: 'tax_arrears_account',
        text: `[체납·계좌 검증] 임대차 개시일 전 전국 세무서·지자체 방문을 통한 임대인 미납국세·지방세 단독 열람 + 계약금·잔금 송금 계좌의 등기부상 소유자 본인 명의 일치 확인.`,
      },
      {
        id: 'prop_clauses',
        text: `[본계약 필수 보호 특약 5종] ① 대출·HUG 반환보증 거절 시 계약 무효·계약금 전액 반환, ② 잔금 익일 24시 권리변동 금지(+채권적 한계 보완: 잔금 직전·익일 등기부+접수현황 0건 재열람), ③ 미납국세·지방세(법인 4대보험) 체납 시 해제(보증 1천 초과 단독 열람), ④ 임대기간 중 매매 14일 전 서면통지·바지임대인 승계 거부, ⑤ 반환채권 양도금지 특약 배제.`,
      },
      {
        id: 'seoul_free_expert',
        text: `[무료 전문가 보정] 서울주거포털 전세가격 상담센터(감정평가사) 및 서울시 1인가구 안심계약 도움서비스(야간·토요 동행) 예약 활용.`,
      },
      {
        id: 'movein_day',
        text: `[잔금 당일·익일] 잔금 송금 직전 등기부 재열람 → 당일 전입신고+확정일자(대항력 익일 0시) → 익일 등기부 최종 확인.`,
      },
      {
        id: 'post_movein_30d',
        text: `[입주 후 30일 이내] 부동산거래관리시스템(RTMS) 주택 임대차 계약신고(30일 이내) · HUG 반환보증 가입 및 서울시 보증료 최대 40만 환급 신청 · 회사에 중소기업 취업자 소득세 감면 신청서 제출.`,
      },
      {
        id: 'lifetime_once',
        text: `[생애 1회 보존] 브릿지 단기거주(고시원·원룸텔) 단계에서 서울시 청년월세지원(최대 240만)·이사비 지원(최대 40만)을 조기 소진하지 않도록 계획 점검.`,
      },
    ];

    if (profile.joinTiming === 'pre_hire' || profile.joinTiming === '2026_under_1m') {
      items.push({
        id: 'cond_p7_bridge',
        text: `[조건부 · P7 브릿지] 입사 전~재직 1개월 미만 공백기 단기거주(원룸텔·코리빙·법인사택) 시 전입신고 가능 여부 및 첫 1개월 만근 직인 급여명세서 발급 일정 확인.`,
      });
    }
    if (propInput.propertyType === 'dagagu') {
      items.push({
        id: 'cond_dagagu_docs',
        text: `[조건부 · 다가구 3종 장부] 전입세대확인서(도로명+지번 이중 열람)·확정일자 부여현황·타전세계약확인서로 선순위 보증금과 공실·후순위 호실(호실당 최우선변제금 5,500만) 일치 검증.`,
      });
    }
    if (safety.effectiveRegisteredLandlord) {
      items.push({
        id: 'cond_reg_landlord',
        text: `[조건부 · 등록임대/안심주택] 렌트홈·HUG(1566-9009) 보증서 번호로 의무 임대보증금보증(임대인 75%·임차인 25%) 가입 여부 및 1년 단위 보증 만료 30일 전 갱신 재확인(CX-06 교훈 · 2026.7.1 부채비율 90% 전환·신축 PF 근저당 확인). 미가입·미갱신 시 민특법 제45조 제2항 해지권 행사 및 일부보증·미가입 동의서(제49조 제3항·제7항) 서명 절대 금지.`,
      });
    }

    const saved = loadChecklistState();
    updateChecklistProgress(items, saved);

    const wrap = $('dynamicChecklist');
    wrap.innerHTML = '';

    items.forEach((item) => {
      const checked = Boolean(saved[item.id]);
      const label = document.createElement('label');
      label.className = 'checklist-item' + (checked ? ' checked' : '');
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = checked;
      cb.addEventListener('change', () => {
        const next = loadChecklistState();
        next[item.id] = cb.checked;
        saveChecklistState(next);
        label.classList.toggle('checked', cb.checked);
        updateChecklistProgress(items, next);
      });
      const span = document.createElement('span');
      span.textContent = item.text;
      label.appendChild(cb);
      label.appendChild(span);
      wrap.appendChild(label);
    });
  }

  function renderAll() {
    const profile = readProfileInput();
    const payroll = E.calculatePayrollAndTax(profile);
    const eligibility = E.evaluateEligibility(profile, payroll);
    const propInput = readPropertyInput(profile, eligibility);
    const safety = E.analyzePropertySafety(propInput);
    const tracksRes = E.compareHousingTracks(profile, payroll, eligibility);
    const commuteRes = E.recommendNeighborhoodsAndPersonas(profile, eligibility);
    const c = E.CONSTANTS[profile.baseYear === 2027 ? 2027 : 2026];

    // Update official price label dynamically
    if (propInput.propertyType === 'public_rental') {
      $('propOfficialLabel').textContent = 'SH/LH 공공임대 공고 참고가액 (만 원 · 보증리스크 0원)';
    } else if (propInput.propertyType === 'apartment') {
      $('propOfficialLabel').textContent = '아파트 KB시세 하위평균가 (만 원 · 90% 룰 · 아파트 전용 요율)';
    } else if (propInput.propertyType === 'officetel_kb') {
      $('propOfficialLabel').textContent = '오피스텔 KB시세 하위평균가 (만 원 · 90% 룰 직접 적용)';
    } else if (propInput.propertyType === 'youth_private') {
      $('propOfficialLabel').textContent = '청년안심주택 공시가격 / 평가액 기준 (만 원 · 126% 참고)';
    } else {
      $('propOfficialLabel').textContent = '공동주택 공시가격 / 국세청 기준시가 (만 원 · 126% 룰)';
    }

    // Update slider labels
    $('ybdWeightLabel').textContent = `${profile.ybdWeightPct}%`;
    $('gbdWeightLabel').textContent = `${100 - profile.ybdWeightPct}%`;

    // KPI strip
    $('kpiTaxableMonthly').textContent = fmtWon(payroll.taxableMonthly);
    $('kpiTaxableAnnual').textContent = `연 과세 ${fmtMan(payroll.taxableAnnual)} (세전 ${fmtMan(payroll.grossAnnual)})`;

    $('kpiHealthFee').textContent = fmtWon(payroll.healthMonthly);
    const healthDiff = c.seoulMonthlyHealthCap - payroll.healthMonthly;
    $('kpiHealthMargin').textContent =
      healthDiff >= 0
        ? `${c.year} 중위 150% 상한(${fmtWon(c.seoulMonthlyHealthCap)}) 대비 +${fmtWon(healthDiff)} 여유`
        : `${c.year} 중위 150% 상한 대비 ${fmtWon(Math.abs(healthDiff))} 초과`;

    $('kpiNetMonthly').textContent = fmtWon(payroll.netMonthlyIncome);
    const taxSubBase = payroll.smeTaxCutActive
      ? `중기 90% 감면 적용 (미적용 시 ${fmtWon(payroll.normalNetMonthly)})`
      : `감면 미적용 · 월 4대보험 ${fmtWon(payroll.insuranceMonthly)}`;
    $('kpiTaxSummary').textContent = payroll.isPreHireEstimate
      ? `${taxSubBase} · 입사 후 예상치(자격심사 무소득 0원)`
      : taxSubBase;

    $('kpiUsableSeed').textContent = fmtMan(tracksRes.usableSeed);
    $('kpiLoanHighlight').textContent =
      eligibility.beotimmokStatus === 'FAIL'
        ? '버팀목 자격 미충족 (일반 대출·P9 전략 전환)'
        : `버팀목 예상 연 ${eligibility.beotimmokRate.toFixed(2)}% (최대 ${fmtMan(eligibility.beotimmokLimit)})`;

    // Tab 1: Alerts & 10 programs
    const alerts = [];
    if (!profile.isHouseholder) {
      alerts.push(
        '<div class="alert alert-fail">🚨 <strong>부모 세대원 합가 상태:</strong> 무주택 단독세대주(전입 예정) 요건이 필수인 청년버팀목·서울시 이자지원·월세지원·이사비·HUG 보증료 지원 5개 제도가 불가 처리됩니다. 독립 전입 예정이라면 &ldquo;예&rdquo;로 설정하세요.</div>'
      );
    }
    if (profile.joinTiming === '2027_hired' && profile.baseYear === 2026) {
      alerts.push(
        '<div class="alert alert-warn">⚠️ <strong>적용 기준 연도 불일치:</strong> 입사 시점을 &ldquo;2027년 이후 입사&rdquo;로 선택했으나 적용 기준 연도가 2026년입니다. 2027년 4대보험 요율(국민연금 5.0%·장기요양 13.90%)과 월세공제 1,400만 한도를 반영하려면 기준 연도를 <strong>2027년 기준</strong>으로 변경하세요.</div>'
      );
    }
    if (profile.joinTiming === '2027_hired' && profile.companyType === 'sme_eligible') {
      alerts.push(
        '<div class="alert alert-warn">⚠️ <strong>2027년 이후 입사자 주의:</strong> 중소기업 취업자 소득세 감면 90% 연장(2029.12.31)은 최종 관보 공포 조문 확인이 필요합니다. 보수적 시뮬레이션은 좌측 &ldquo;2027년 입사자 감면 연장 가정&rdquo; 체크를 해제해 비교하세요.</div>'
      );
    }
    if (profile.joinTiming === 'pre_hire') {
      alerts.push(
        '<div class="alert alert-warn">⚠️ <strong>입사 예정(무소득 과도기) 안내:</strong> 상단 세후 월 실수령액은 <strong>입사 후 계약 연봉 기준 예상치</strong>이며, 아래 10대 프로그램 자격 판정은 <strong>현재 무소득(0원) 기준</strong>으로 심사됩니다. 만근 급여명세서 확보 전까지는 <strong>P7(원룸텔·법인사택 브릿지)</strong>로 생애 1회 지원을 보존하세요.</div>'
      );
    } else if (profile.joinTiming === '2026_under_1m') {
      alerts.push(
        '<div class="alert alert-warn">⚠️ <strong>재직 1개월 미만 공백기 감지:</strong> 청년버팀목(중기 우대)은 1개월 만근 직인 급여명세서 확보 전 접수 불가하므로, 먼저 <strong>P7(원룸텔·법인사택 브릿지)</strong>로 2~3개월 버티며 생애 1회 지원금을 보존하세요.</div>'
      );
    }
    if (payroll.wastedRentCredit > 0 && profile.targetRent > 0) {
      alerts.push(
        `<div class="alert alert-warn">💡 <strong>세제 보정 핵심:</strong> 중기 소득세 90% 감면으로 월세공제 전 잔여 결정세액이 <strong>연 ${escapeHtml(fmtWon(payroll.totalTaxBeforeRent))}</strong>뿐이어서, 월세 세액공제(${Math.round(payroll.rentCreditRate * 100)}%) 명목 환급액(${escapeHtml(fmtWon(payroll.nominalRentTotalCredit))}) 중 <strong>${escapeHtml(fmtWon(payroll.wastedRentCredit))}</strong>이 미환급 소멸합니다. 월세 현금영수증 소득공제와 비교하세요.</div>`
      );
    }
    $('eligibilityAlerts').innerHTML = alerts.join('');

    $('eligibilityTableBody').innerHTML = eligibility.items
      .map(
        (item) => `
      <tr>
        <td><strong>${escapeHtml(item.name)}</strong><br><span class="badge badge-info">${escapeHtml(item.category)}</span></td>
        <td>${badgeHtml(item.status)}</td>
        <td>${escapeHtml(item.cutoffText)}</td>
        <td><strong>${escapeHtml(item.marginText)}</strong><br>${escapeHtml(item.detail)}</td>
        <td><a href="${escapeHtml(resolveDocUrl(PERSONA_FILES[item.personaLink] || '../personas/README.md'))}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.personaLink)}</a></td>
      </tr>`
      )
      .join('');

    // Tab 2: HUG Safety
    const bannerClass =
      safety.verdict === 'SAFE_PASS'
        ? 'alert-pass'
        : safety.verdict === 'CAUTION_PASS'
        ? 'alert-warn'
        : 'alert-fail';
    const bannerTitle =
      safety.isPublicRental && safety.verdict === 'SAFE_PASS'
        ? '✅ SH/LH 공공임대주택 — 공공임대인 직접 임대 (민간 보증리스크 0원 · 반환보증료 0원)'
        : safety.verdict === 'SAFE_PASS'
        ? '✅ HUG 반환보증 · 권리분석 통과 (계약 전 등기부·건축물대장 실물 재확인 필수)'
        : safety.verdict === 'CAUTION_PASS'
        ? '⚠️ 조건부 통과 — 아래 임대인·매물 유형 주의사항을 반드시 확인하세요'
        : '🚨 HUG 보증 거절 또는 고위험 물건 — 구조적 결함 확인 또는 계약 포기 권고';
    const transferNoticeHtml = imjangHugTransferNotice
      ? `<div class="alert alert-warn"><strong>${escapeHtml(imjangHugTransferNotice)}</strong></div>`
      : '';
    const infoNotesListHtml =
      Array.isArray(safety.infoNotes) && safety.infoNotes.length
        ? '<ul>' + safety.infoNotes.map((n) => `<li>ℹ️ ${escapeHtml(n)}</li>`).join('') + '</ul>'
        : '';
    $('hugVerdictBanner').innerHTML = `${transferNoticeHtml}
      <div class="alert ${bannerClass}">
        <strong>${escapeHtml(bannerTitle)}</strong>
        ${safety.blockers.length ? '<ul>' + safety.blockers.map((b) => `<li>${escapeHtml(b)}</li>`).join('') + '</ul>' : ''}
        ${safety.warnings.length ? '<ul>' + safety.warnings.map((w) => `<li>${escapeHtml(w)}</li>`).join('') + '</ul>' : ''}
        ${infoNotesListHtml}
      </div>`;

    const seniorSubText =
      propInput.propertyType === 'dagagu'
        ? `다가구 선순위 합계 비율: ${safety.dagaguSeniorRatioPct.toFixed(2)}% (한도 80%${safety.vacantOrJuniorUnits > 0 ? ` · 공실 ${safety.vacantOrJuniorUnits}호실 반영` : ''})`
        : `선순위 근저당 비율: ${safety.seniorRatioPct.toFixed(2)}% (한도 60%)`;

    const maxSafeSubText = safety.hasStructuralBlocker
      ? '구조적 거절 사유 존재 (감액 불가)'
      : safety.excessDeposit > 0
      ? `현재 ${fmtMan(safety.excessDeposit)} 초과`
      : '현재 보증금 한도 이내';

    $('hugMetricsGrid').innerHTML = `
      <div class="kpi-card">
        <div class="kpi-label">HUG 인정 주택가격</div>
        <div class="kpi-value">${escapeHtml(fmtMan(safety.housePrice))}</div>
        <div class="kpi-sub">담보인정 상한(90%): ${escapeHtml(fmtMan(safety.maxTotalCap90))}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">부채비율 (분모=주택가×90%)</div>
        <div class="kpi-value">${safety.debtRatioPct.toFixed(2)}%</div>
        <div class="kpi-sub">${escapeHtml(seniorSubText)}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">HUG 통과 최대 보증금</div>
        <div class="kpi-value">${escapeHtml(fmtMan(safety.maxSafeDeposit))}</div>
        <div class="kpi-sub">${escapeHtml(maxSafeSubText)}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">임차인 최종 실부담 보증료</div>
        <div class="kpi-value">${escapeHtml(fmtWon(safety.totalOutOfPocketFee))}</div>
        <div class="kpi-sub">반환보증 ${escapeHtml(fmtWon(safety.netReturnFee))} + 특약 ${escapeHtml(fmtWon(safety.loanSpecialFee))}</div>
      </div>`;

    if (safety.isPublicRental && safety.verdict === 'SAFE_PASS') {
      $('hugAdviceBox').innerHTML = `
        <div class="alert alert-pass">
          <strong>SH 서울주택도시개발공사·LH 공공임대주택 안내:</strong> 공공주택사업자가 임대인이므로 민간 HUG 반환보증 가입 및 서울시 40만 원 환급 대상이 아니며(실부담 0원), 전세대출은 <strong>청년전용 버팀목(HF 보증 80%)</strong> 경로만 이용 가능합니다(서울시 이자지원·#03 보증부월세대출 취급 불가).
        </div>`;
    } else if (safety.hasStructuralBlocker) {
      $('hugAdviceBox').innerHTML = `
        <div class="alert alert-fail">
          <strong>🚨 구조적 거절 사유 존재 — 보증금 감액만으로 HUG 가입 해결 불가 (계약 포기 필수)</strong><br>
          위반건축물·근린생활시설·신탁등기·주택가격 0원·선순위 근저당 60% 초과·다가구 선순위 합계 80% 초과 등 원천 결격 사유는 반전세 전환(보증금 감액)으로 치유되지 않습니다.
        </div>`;
    } else if (safety.convertedDepositHug > 700000000) {
      $('hugAdviceBox').innerHTML = `
        <div class="alert alert-fail">
          <strong>🚨 수도권 HUG 보증대상 상한(7억 원) 초과 — 보증금·월세 동시 조정 필요</strong><br>
          ${c.year}년 HUG 전월세전환율(${(c.hugConversionRate * 100).toFixed(1)}%) 기준 환산보증금이 <strong>${escapeHtml(fmtMan(safety.convertedDepositHug))}</strong>으로 수도권 상한(7억 원)을 초과합니다. 보증금 또는 월세를 낮춰 환산보증금을 7억 원 이하로 조정해야 가입 가능합니다.
        </div>`;
    } else if (safety.excessDeposit > 0) {
      $('hugAdviceBox').innerHTML = `
        <div class="alert alert-warn">
          <strong>반전세 전환 협상 역산 가이드:</strong> 보증금을 <strong>${escapeHtml(fmtMan(safety.maxSafeDeposit))}</strong>으로 낮추고 초과분(${escapeHtml(fmtMan(safety.excessDeposit))})을 월세로 전환하면 HUG 담보한도 충족이 가능합니다.<br>
          • 법정 전월세전환율 상한(연 ${(c.legalConversionRate * 100).toFixed(2)}%) 기준 적정 월세: <strong>약 ${escapeHtml(fmtWon(safety.suggestedRentLegal))}/월</strong><br>
          • HUG 보증 판정 전환율(${c.year}년 연 ${(c.hugConversionRate * 100).toFixed(1)}%) 기준 환산 월세: <strong>약 ${escapeHtml(fmtWon(safety.suggestedRentHug))}/월</strong> (반전세 환산보증금 7억 이하 조건 동시 충족 필요)
        </div>`;
    } else {
      $('hugAdviceBox').innerHTML = `
        <div class="alert alert-pass">
          서울 소액임차인 최우선변제금 해당 여부: <strong>${
            safety.priorityEligible
              ? `해당 (보증금 1억 6,500만 이하 → 최우선변제 최대 ${escapeHtml(fmtMan(safety.priorityAmount))})`
              : '미해당 (1억 6,500만 초과 또는 보증금 0원 → HUG 반환보증 가입 절대 필수)'
          }</strong><br>
          <small>※ 최선순위 근저당권 설정일 기준 법령이 적용되며, 경매 시 낙찰가액의 1/2 한도 내 타 소액임차인과 안분 배당됩니다.</small>
        </div>`;
    }

    const rateTypeDesc = safety.isPublicRental
      ? 'SH/LH 공공임대주택 — 민간 HUG 반환보증 불필요 (0%)'
      : propInput.propertyType === 'apartment'
      ? '2025.03.31 개편 아파트 전용 요율 · 10원 미만 절사'
      : propInput.propertyType === 'youth_private'
      ? '민간임대 법인(BBB- 90%↓) 대표 예시 요율 · 10원 미만 절사'
      : '2025.03.31 개편 기타주택 요율 · 10원 미만 절사';

    const rawFeeDesc = safety.isPublicRental
      ? '공공임대주택은 민간 반환보증 가입 불필요 (0원)'
      : propInput.propertyType === 'youth_private'
      ? '민간 청년안심주택 법인 의무보증 총액 기준'
      : propInput.propertyType === 'apartment'
      ? '아파트 보증금 구간·부채비율 기준'
      : safety.effectiveRegisteredLandlord
      ? '등록임대사업자 의무보증 총액 기준 (선순위 개인 할증 미적용)'
      : '기타주택 보증금 구간·부채비율 기준';

    const tenantShareDesc = safety.isPublicRental
      ? '공공임대인 직접 임대 — 임차인 반환보증료 부담 0원'
      : safety.effectiveRegisteredLandlord
      ? `등록임대 의무보증 법정 분담: 임차인 25% (${fmtWon(safety.tenantFeeBeforeSupport)}) · 임대인 75% (${fmtWon(safety.landlordFeeShare)})`
      : safety.hugDiscountEligible
      ? '무주택·연소득 5,000만 이하 HUG 60% 할인 적용 (청약홈 무주택 확인서 필수 · 연령 무관)'
      : 'HUG 60% 할인 미적용 (연소득 5,000만 초과 또는 무주택 세대주 요건 미충족 → 기본 보증료 전액 부담)';

    const refundDesc = safety.isPublicRental
      ? 'SH/LH 공공임대주택은 민간 반환보증료가 없어 서울시 40만 원 환급 대상 제외 (0원)'
      : safety.effectiveRegisteredLandlord
      ? '⚠️ 등록임대사업자·민간 청년안심주택 매물은 서울시·국토부 보증료 환급 원천 제외'
      : !safety.seoulRefundEligible
      ? '만 19~39세·무주택 세대주·연소득 5,000만 이하 요건 미충족으로 환급 제외'
      : propInput.deposit > 300000000 || safety.blockers.length > 0
      ? '보증금 3억 원 초과 또는 HUG 보증 거절 상태로 환급 불가'
      : '만 19~39세·보증금 3억·연소득 5,000만 이하 일반 임대인 대상 (동일구 2년 내 이전 재지원 제한)';

    const specialFeeDesc = safety.isPublicRental
      ? 'SH/LH 공공임대주택은 HUG 안심결합 미적용 — 특약보증료 0원 (버팀목 HF 보증 경로)'
      : !propInput.isHugCombinedLoan
      ? 'HF 전세대출보증·서울시 이자지원 등 HUG 안심결합 미적용 — 특약보증료 0원'
      : safety.effectiveCorpLandlord
      ? '법인 임대인·민간 청년안심주택은 HUG 안심대출 결합 불가 (대출특약보증료 0원 → HF 전세대출보증 경로)'
      : '대출금 × 수도권 보증비율 80% × 연 0.031% (60% 할인·40만 환급 미적용)';

    $('hugFeeTableBody').innerHTML = `
      <tr>
        <td>적용 HUG 연간 보증료율 (${safety.days}일 기준)</td>
        <td class="num">${safety.annualRatePct.toFixed(3)}% ${safety.seniorSurcharge ? '(선순위 10% 할증)' : ''}</td>
        <td>${escapeHtml(rateTypeDesc)}</td>
      </tr>
      <tr>
        <td>할인 전 기본 보증료</td>
        <td class="num">${escapeHtml(fmtWon(safety.rawFee))}</td>
        <td>${escapeHtml(rawFeeDesc)}</td>
      </tr>
      <tr>
        <td>할인(60%) / 임차인 부담분(25%) 적용 후</td>
        <td class="num">${escapeHtml(fmtWon(safety.tenantFeeBeforeSupport))}</td>
        <td>${escapeHtml(tenantShareDesc)}</td>
      </tr>
      <tr>
        <td>서울시·국토부 보증료 지원 환급 (최대 40만)</td>
        <td class="num">-${escapeHtml(fmtWon(safety.seoulSupportRefund))}</td>
        <td>${escapeHtml(refundDesc)}</td>
      </tr>
      <tr>
        <td>안심대출 결합 시 전세대출특약보증료</td>
        <td class="num">${escapeHtml(fmtWon(safety.loanSpecialFee))}</td>
        <td>${escapeHtml(specialFeeDesc)}</td>
      </tr>`;

    // Tab 3: Compare & Tax
    const corpTrack = tracksRes.tracks.find((t) => t.id === 'corp_housing');
    $('taxTrapNotice').innerHTML = `
      <div class="alert alert-pass">
        <strong>법인 사택 비과세 Win-Win (P7 · 기존 연봉 외 추가 복지 전제):</strong> 월 60만 원(연 720만 원)을 현금 대신 회사 명의 무상사택으로 지원받으면
        근로자 4대보험·세금 <strong>연 ${escapeHtml(fmtWon(corpTrack.corpWinWin.employeeSavedAnnual))}</strong> + 회사 4대보험(산재 0.65% 예시)·퇴직충당금 <strong>연 ${escapeHtml(fmtWon(corpTrack.corpWinWin.employerSavedAnnual))}</strong> =
        <strong>노사 합산 연 ${escapeHtml(fmtWon(corpTrack.corpWinWin.combinedSavedAnnual))}</strong>을 절감하며, 보수월액 상승에 따른 공공지원 탈락도 막을 수 있습니다.
      </div>`;

    $('compareTableBody').innerHTML = tracksRes.tracks
      .map(
        (t) => `
      <tr class="${t.eligible === false ? 'tr-disabled' : ''}">
        <td><strong>${escapeHtml(t.name)}</strong>${t.eligible === false ? ' <span class="badge badge-fail">자격 미충족</span>' : ''}</td>
        <td class="num">${escapeHtml(fmtMan(t.initCash))}</td>
        <td class="num">${
          t.cashShortfall > 0
            ? `<span class="badge badge-fail">-${escapeHtml(fmtMan(t.cashShortfall))} 부족</span>`
            : '<span class="badge badge-pass">충족</span>'
        }</td>
        <td class="num">${escapeHtml(fmtWon(t.monthlyCash))}</td>
        <td class="num"><strong>${escapeHtml(fmtWon(t.monthlyNetWithOpp))}</strong></td>
        <td class="num">${escapeHtml(fmtMan(t.twoYearCost))}</td>
        <td>${escapeHtml(t.note)}</td>
      </tr>`
      )
      .join('');

    const rentRateDesc = payroll.isYouth2027RentSpecial
      ? `2027년 청년(만 15~34세·총급여 5,500만~8,000만) 17% 특례 적용 · 한도 ${fmtMan(payroll.rentCreditCap)} 중 잔여 결정세액 한도까지만 환급`
      : `명목 ${Math.round(payroll.rentCreditRate * 100)}%(한도 ${fmtMan(payroll.rentCreditCap)}) 중 잔여 결정세액 한도까지만 환급`;

    $('taxDetailTableBody').innerHTML = `
      <tr>
        <td>과세 총급여 / 근로소득금액</td>
        <td class="num">${escapeHtml(fmtWon(payroll.taxableAnnual))} / ${escapeHtml(fmtWon(payroll.earnedIncome))}</td>
        <td>비과세 식대 연 ${escapeHtml(fmtWon(payroll.mealNonTaxMonthly * 12))} 제외 · 근로소득공제 ${escapeHtml(fmtWon(payroll.earnedDeduction))}${payroll.isPreHireEstimate ? ' (입사 후 계약 연봉 기준 예상치)' : ''}</td>
      </tr>
      <tr>
        <td>연간 4대보험 근로자 부담분 (${payroll.baseYear}년 요율)</td>
        <td class="num">${escapeHtml(fmtWon(payroll.insuranceAnnual))} (월 ${escapeHtml(fmtWon(payroll.insuranceMonthly))})</td>
        <td>연금 ${escapeHtml(fmtWon(payroll.pensionMonthly))} + 건보 ${escapeHtml(fmtWon(payroll.healthMonthly))} + 요양 ${escapeHtml(fmtWon(payroll.careMonthly))} + 고용 ${escapeHtml(fmtWon(payroll.empMonthly))}</td>
      </tr>
      <tr>
        <td>과세표준 / 산출세액</td>
        <td class="num">${escapeHtml(fmtWon(payroll.taxBase))} / ${escapeHtml(fmtWon(payroll.calculatedTax))}</td>
        <td>인적 150만 + 4대보험 전액 + 청약소득공제 ${escapeHtml(fmtWon(payroll.subscriptionDeduction))} 차감</td>
      </tr>
      <tr>
        <td>중소기업 취업자 소득세 감면 (90%, 한도 200만)</td>
        <td class="num">-${escapeHtml(fmtWon(payroll.smeTaxReduction))}</td>
        <td>조특법 제30조 · 적용 시 근로소득세액공제 안분 축소(${escapeHtml(fmtWon(payroll.normalEarnedCredit))} → ${escapeHtml(fmtWon(payroll.adjustedEarnedCredit))})</td>
      </tr>
      <tr>
        <td>표준세액공제 (소득세법 제59조의4 제9항)</td>
        <td class="num">${escapeHtml(fmtWon(payroll.standardCredit))}</td>
        <td>4대보험(건보·장기요양·고용) 특별소득공제 적용자는 표준세액공제 13만 원 중복 공제 불가</td>
      </tr>
      <tr>
        <td>월세공제 전 연간 총 결정세액 (지방세 10% 포함)</td>
        <td class="num"><strong>${escapeHtml(fmtWon(payroll.totalTaxBeforeRent))}</strong></td>
        <td>국세 ${escapeHtml(fmtWon(payroll.nationalTaxBeforeRent))} + 지방소득세 ${escapeHtml(fmtWon(payroll.localTaxBeforeRent))} (감면 미적용 시 ${escapeHtml(fmtWon(payroll.normalTotalTax))})</td>
      </tr>
      <tr>
        <td>월세 세액공제 실환급액 vs 미환급 소멸액</td>
        <td class="num">${escapeHtml(fmtWon(payroll.actualRentTotalRefund))} / 소멸 ${escapeHtml(fmtWon(payroll.wastedRentCredit))}</td>
        <td>${escapeHtml(rentRateDesc)}</td>
      </tr>`;

    // Tab 4: Commute & Persona recommendations
    $('personaRecList').innerHTML = commuteRes.personaRecs
      .map(
        (p) => `
      <div class="alert alert-pass" style="margin-bottom:8px;">
        <span class="badge badge-info">${escapeHtml(p.badge)}</span> <strong><a href="${escapeHtml(resolveDocUrl(p.file))}" target="_blank" rel="noopener noreferrer">${escapeHtml(p.id)} 상세 가이드 열기</a></strong><br>
        <span>${escapeHtml(p.reason)}</span>
      </div>`
      )
      .join('');

    $('commuteTableBody').innerHTML = commuteRes.neighborhoods
      .map(
        (n, idx) => `
      <tr>
        <td><strong>#${idx + 1}</strong><br><span class="badge badge-info">${n.score}점</span></td>
        <td><strong>${escapeHtml(n.name)}</strong><br><small>${escapeHtml(n.lines)}</small></td>
        <td class="num"><strong>${n.weightedMin}분</strong><br><small>여 ${n.ybdMin} / 선 ${n.gbdMin}</small></td>
        <td>${escapeHtml(n.transfers)}</td>
        <td><strong>${escapeHtml(n.marketRent)}</strong><br>${escapeHtml(n.caution)}<br><small>추천: ${n.bestPersonas
          .map(
            (pid) =>
              `<a href="${escapeHtml(resolveDocUrl(PERSONA_FILES[pid]))}" target="_blank" rel="noopener noreferrer">${escapeHtml(pid)}</a>`
          )
          .join(' · ')}</small></td>
      </tr>`
      )
      .join('');

    // Tab 5: Dynamic checklist
    renderChecklist(profile, payroll, eligibility, propInput, safety);

    // Tab 7: Imjang scorecard & A/B/C comparison (live sync with profile/commute changes)
    renderImjangTab(profile);
  }

  function cloneSampleImjangSlots() {
    return E.IMJANG_SAMPLE_PRESETS.map((p) =>
      Object.assign({}, p, {
        redFlags: p.redFlags.slice(),
        qualityChecks: p.qualityChecks.slice(),
      })
    );
  }

  function loadImjangSlots() {
    const defaults = cloneSampleImjangSlots();
    try {
      const raw = JSON.parse(localStorage.getItem(IMJANG_STORAGE_KEY) || 'null');
      if (
        Array.isArray(raw) &&
        raw.length === 3 &&
        raw.every((s) => s && typeof s === 'object' && !Array.isArray(s))
      ) {
        const normalized = raw.map((s, idx) =>
          Object.assign({}, defaults[idx], s, {
            slotId: ['A', 'B', 'C'][idx],
            isTrust: Boolean(s.isTrust),
            isIllegal: Boolean(s.isIllegal),
            isGeunSaeng: Boolean(s.isGeunSaeng),
            isRegisteredLandlord: Boolean(s.isRegisteredLandlord),
            isCorpLandlord: Boolean(s.isCorpLandlord),
            redFlags: Array.isArray(s.redFlags)
              ? s.redFlags.filter((x) => typeof x === 'string')
              : [],
            qualityChecks: Array.isArray(s.qualityChecks)
              ? s.qualityChecks.filter((x) => typeof x === 'string')
              : [],
          })
        );
        imjangSlotsCache = normalized.map((s) =>
          Object.assign({}, s, {
            redFlags: s.redFlags.slice(),
            qualityChecks: s.qualityChecks.slice(),
          })
        );
        return normalized;
      }
    } catch (_) {
      // storage 차단 환경(iOS 사파리 개인정보 보호·인앱 웹뷰 등)은 메모리 캐시 폴백
    }
    if (Array.isArray(imjangSlotsCache) && imjangSlotsCache.length === 3) {
      return imjangSlotsCache.map((s) =>
        Object.assign({}, s, {
          redFlags: (s.redFlags || []).slice(),
          qualityChecks: (s.qualityChecks || []).slice(),
        })
      );
    }
    return defaults;
  }

  function saveImjangSlots(slots) {
    imjangSlotsCache = Array.isArray(slots)
      ? slots.map((s) =>
          Object.assign({}, s, {
            redFlags: Array.isArray(s.redFlags) ? s.redFlags.slice() : [],
            qualityChecks: Array.isArray(s.qualityChecks) ? s.qualityChecks.slice() : [],
          })
        )
      : null;
    try {
      localStorage.setItem(IMJANG_STORAGE_KEY, JSON.stringify(slots));
    } catch (_) {
      // storage 차단 시 메모리 캐시(imjangSlotsCache) 유지
    }
  }

  function updateImjangOfficialLabel() {
    const typeEl = $('imjPropType');
    const labelEl = $('imjOfficialLabel');
    if (!typeEl || !labelEl) return;
    const t = typeEl.value;
    if (t === 'public_rental') {
      labelEl.textContent = 'SH/LH 공공임대 공고 참고가액 (만 원 · 보증리스크 0원)';
    } else if (t === 'apartment') {
      labelEl.textContent = '아파트 KB시세 하위평균가 (만 원 · 90% 룰)';
    } else if (t === 'officetel_kb') {
      labelEl.textContent = '오피스텔 KB시세 하위평균가 (만 원 · 90% 룰)';
    } else if (t === 'officetel_base') {
      labelEl.textContent = '오피스텔 국세청 기준시가 (만 원 · 126% 룰)';
    } else if (t === 'youth_private') {
      labelEl.textContent = '청년안심주택 공시가격 / 평가액 기준 (만 원)';
    } else {
      labelEl.textContent = '공동·단독주택 공시가격 (만 원 · 126% 룰)';
    }
  }

  function syncImjangFormFromSlot(slot) {
    $('imjNickname').value = slot.nickname || '';
    $('imjNeighborhood').value = slot.neighborhoodId || 'yeomchang';
    $('imjLocationMemo').value = slot.locationMemo || '';
    $('imjPropType').value = slot.propertyType || 'officetel_kb';
    $('imjOfficialPrice').value = fmtManInput(slot.officialPrice);
    $('imjSeniorMortgage').value = fmtManInput(slot.seniorMortgage);
    $('imjOtherSenior').value = fmtManInput(slot.otherSeniorDeposits);
    $('imjVacantUnits').value = String(Math.max(0, Math.floor(E.safeNum(slot.vacantOrJuniorUnits, 0))));
    $('imjDeposit').value = fmtManInput(slot.deposit);
    $('imjMonthlyRent').value = fmtManInput(slot.monthlyRent);
    $('imjMaintenanceFee').value = fmtManInput(slot.maintenanceFee);
    $('imjChkRegLandlord').checked = Boolean(slot.isRegisteredLandlord);
    $('imjChkCorpLandlord').checked = Boolean(slot.isCorpLandlord);
    $('imjChkTrust').checked = Boolean(slot.isTrust);
    $('imjChkIllegal').checked = Boolean(slot.isIllegal);
    $('imjChkGeunSaeng').checked = Boolean(slot.isGeunSaeng);
    updateImjangOfficialLabel();
  }

  function readImjangFormIntoActiveSlot() {
    const slots = loadImjangSlots();
    const cur = slots[activeImjangSlot] || cloneSampleImjangSlots()[activeImjangSlot];
    slots[activeImjangSlot] = Object.assign({}, cur, {
      slotId: ['A', 'B', 'C'][activeImjangSlot],
      nickname: $('imjNickname').value.trim() || `후보 매물 ${['A', 'B', 'C'][activeImjangSlot]}`,
      neighborhoodId: $('imjNeighborhood').value,
      locationMemo: $('imjLocationMemo').value.trim(),
      propertyType: $('imjPropType').value,
      officialPrice: Math.round(Math.max(0, E.safeNum($('imjOfficialPrice').value, 0)) * 10000),
      seniorMortgage: Math.round(Math.max(0, E.safeNum($('imjSeniorMortgage').value, 0)) * 10000),
      otherSeniorDeposits: Math.round(Math.max(0, E.safeNum($('imjOtherSenior').value, 0)) * 10000),
      vacantOrJuniorUnits: Math.max(0, Math.floor(E.safeNum($('imjVacantUnits').value, 0))),
      deposit: Math.round(Math.max(0, E.safeNum($('imjDeposit').value, 0)) * 10000),
      monthlyRent: Math.round(Math.max(0, E.safeNum($('imjMonthlyRent').value, 0)) * 10000),
      maintenanceFee: Math.round(Math.max(0, E.safeNum($('imjMaintenanceFee').value, 0)) * 10000),
      isTrust: $('imjChkTrust').checked,
      isIllegal: $('imjChkIllegal').checked,
      isGeunSaeng: $('imjChkGeunSaeng').checked,
      isRegisteredLandlord: $('imjChkRegLandlord').checked,
      isCorpLandlord: $('imjChkCorpLandlord').checked,
    });
    saveImjangSlots(slots);
    return slots;
  }

  function renderImjangTab(profileOverride) {
    updateImjangOfficialLabel();
    const profile = profileOverride || readProfileInput();
    const slots = loadImjangSlots();
    const activeSlot = slots[activeImjangSlot] || slots[0];
    const ranked = E.compareImjangProperties(slots, profile);
    const activeEval =
      ranked.find((r) => r.slotId === activeSlot.slotId) ||
      E.evaluateImjangProperty(activeSlot, profile);

    document.querySelectorAll('.imjang-slot-btn').forEach((btn) => {
      const idx = Number(btn.dataset.slot);
      const isCur = idx === activeImjangSlot;
      btn.classList.toggle('active', isCur);
      btn.classList.toggle('btn-primary', isCur);
    });

    // Verdict banner
    const vClass = activeEval.isDisqualified
      ? 'alert-fail'
      : activeEval.finalGrade === 'S_RECOMMEND' || activeEval.finalGrade === 'A_GOOD'
      ? 'alert-pass'
      : 'alert-warn';
    const vIcon = activeEval.isDisqualified
      ? '🚨'
      : activeEval.finalGrade === 'S_RECOMMEND'
      ? '🏆'
      : activeEval.finalGrade === 'A_GOOD'
      ? '✅'
      : '⚠️';
    const reasonParts = [];
    if (activeEval.redFlagCount > 0) {
      reasonParts.push(`즉시 탈락 레드플래그 ${activeEval.redFlagCount}건(${activeEval.redFlags.join(', ')})`);
    }
    if (activeEval.wastedRentCreditAnnual > 0 && activeEval.monthlyRent > 0) {
      reasonParts.push(
        `중기 90% 감면으로 월세 세액공제 연 ${fmtWon(activeEval.wastedRentCreditAnnual)} 소멸 반영`
      );
    }

    const bannerListItems = []
      .concat(
        (activeEval.safety.blockers || []).map((b) => `<li>🚨 [HUG 차단] ${escapeHtml(b)}</li>`),
        (activeEval.safety.warnings || []).map((w) => `<li>⚠️ [권리·보증 주의] ${escapeHtml(w)}</li>`),
        (activeEval.safety.infoNotes || []).map((n) => `<li>ℹ️ [실무 확인] ${escapeHtml(n)}</li>`),
        (activeEval.loanWarnings || []).map((lw) => `<li>💡 [금융·자금 안내] ${escapeHtml(lw)}</li>`)
      );

    $('imjangVerdictBanner').innerHTML = `
      <div class="alert ${vClass}">
        <strong>${vIcon} [${escapeHtml(activeEval.slotId)}] ${escapeHtml(activeEval.nickname)} — ${escapeHtml(activeEval.finalGradeLabel)} (종합 ${escapeHtml(activeEval.totalImjangScore)}점 / 100점)</strong><br>
        <span>${escapeHtml(activeEval.neighborhoodMeta.name)} (${escapeHtml(activeEval.neighborhoodMeta.exits)}) · 자치구 혜택: ${escapeHtml(activeEval.neighborhoodMeta.bonus)}</span>
        ${reasonParts.length ? '<br><small>핵심 판정 근거: ' + escapeHtml(reasonParts.join(' · ')) + '</small>' : ''}
        ${bannerListItems.length ? '<ul style="margin:8px 0 0;padding-left:20px;">' + bannerListItems.join('') + '</ul>' : ''}
      </div>`;

    const kpiHugValue =
      activeEval.safety.verdict === 'REJECT'
        ? `거절 · ${fmtMan(activeEval.safety.maxSafeDeposit)}`
        : activeEval.hasRightRedFlag
        ? '권리·계약 결격'
        : `${activeEval.safety.verdict === 'SAFE_PASS' ? '통과' : '조건부'} · ${fmtMan(activeEval.safety.maxSafeDeposit)}`;

    const kpiHugSub =
      activeEval.hasRightRedFlag && activeEval.safety.verdict !== 'REJECT'
        ? `RF-01/RF-02 결격(안전 0/35) · 126% 참고 ${fmtMan(activeEval.safety.maxSafeDeposit)}`
        : `부채비율 ${activeEval.safety.debtRatioPct.toFixed(1)}% · 실부담 보증료 ${fmtWon(activeEval.safety.totalOutOfPocketFee)}`;

    const kpiSeedSub =
      activeEval.cashShortfall > 0
        ? `가용 종잣돈 대비 ${fmtMan(activeEval.cashShortfall)} 부족`
        : `가용 종잣돈(${fmtMan(activeEval.usableSeed)}) 이내 충족`;

    $('imjangKpiStrip').innerHTML = `
      <div class="kpi-card">
        <div class="kpi-label">HUG 권리 판정 · 최대 안전 보증금</div>
        <div class="kpi-value">${escapeHtml(kpiHugValue)}</div>
        <div class="kpi-sub">${escapeHtml(kpiHugSub)}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">월 실질 총 주거비 (이자·월세·관리비+보증료/24−세액환급)</div>
        <div class="kpi-value">${escapeHtml(fmtWon(activeEval.netMonthlyHousingCost))}</div>
        <div class="kpi-sub">${escapeHtml(activeEval.loanTrackName)} (${escapeHtml(activeEval.loanRatePct.toFixed(2))}% · ${escapeHtml(fmtMan(activeEval.estimatedLoan))})</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">초기 필요 현금 (자기자본+보증료+이사 60만)</div>
        <div class="kpi-value">${escapeHtml(fmtMan(activeEval.requiredInitCash))}</div>
        <div class="kpi-sub">${escapeHtml(kpiSeedSub)}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">P10 현장 품질 (CK-01~25)</div>
        <div class="kpi-value">${escapeHtml(activeEval.physicalScore100)}점 (${escapeHtml(activeEval.physicalGrade)})</div>
        <div class="kpi-sub">${escapeHtml(activeEval.physicalCheckedCount)} / 25항목 충족 · 여의도 ${escapeHtml(activeEval.commuteYbdMin)}분 / 선릉 ${escapeHtml(activeEval.commuteGbdMin)}분</div>
      </div>`;

    $('imjangBreakdownBox').innerHTML = `
      <div class="score-pills">
        <span class="badge badge-info">권리안전 ${escapeHtml(activeEval.scores.safetyScore)}/35</span>
        <span class="badge badge-info">가성비·실부담 ${escapeHtml(activeEval.scores.costScore)}/25</span>
        <span class="badge badge-info">현장품질 ${escapeHtml(activeEval.scores.physicalScore)}/25</span>
        <span class="badge badge-info">여의도×선릉 통근 ${escapeHtml(activeEval.scores.commuteScore)}/15</span>
        <span class="badge badge-tier">월 현금지출 ${escapeHtml(fmtWon(activeEval.grossMonthlyCashOut))} · 보증료/24 +${escapeHtml(fmtWon(activeEval.monthlyFeeAmortized))} · 월세환급 -${escapeHtml(fmtWon(activeEval.monthlyTaxRefund))}</span>
      </div>`;

    // Red Flags checkboxes
    const rfWrap = $('imjangRedFlagsList');
    rfWrap.innerHTML = '';
    const rfSet = new Set(activeSlot.redFlags || []);
    E.IMJANG_RED_FLAGS.forEach((rf) => {
      const checked = rfSet.has(rf.code);
      const label = document.createElement('label');
      label.className = 'redflag-item' + (checked ? ' triggered' : '');
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = checked;
      cb.addEventListener('change', () => {
        const latest = loadImjangSlots();
        const cur = latest[activeImjangSlot];
        const set = new Set(cur.redFlags || []);
        if (cb.checked) set.add(rf.code);
        else set.delete(rf.code);
        cur.redFlags = Array.from(set);
        saveImjangSlots(latest);
        renderImjangTab();
      });
      const span = document.createElement('span');
      span.innerHTML = `<strong>${escapeHtml(rf.code)} [${escapeHtml(rf.tag)}]</strong> ${escapeHtml(rf.label)}`;
      label.appendChild(cb);
      label.appendChild(span);
      rfWrap.appendChild(label);
    });

    // 25 Quality checks grouped by 10 P10 domains
    const qWrap = $('imjangQualityChecksList');
    qWrap.innerHTML = '';
    const qSet = new Set(activeSlot.qualityChecks || []);
    let lastGroup = '';
    E.IMJANG_QUALITY_CHECKS.forEach((qc) => {
      if (qc.group !== lastGroup) {
        lastGroup = qc.group;
        const h = document.createElement('div');
        h.className = 'imjang-group-title';
        h.textContent = `■ ${qc.group}`;
        qWrap.appendChild(h);
      }
      const checked = qSet.has(qc.code);
      const label = document.createElement('label');
      label.className = 'quality-item' + (checked ? ' checked' : '');
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = checked;
      cb.addEventListener('change', () => {
        const latest = loadImjangSlots();
        const cur = latest[activeImjangSlot];
        const set = new Set(cur.qualityChecks || []);
        if (cb.checked) set.add(qc.code);
        else set.delete(qc.code);
        cur.qualityChecks = Array.from(set);
        saveImjangSlots(latest);
        renderImjangTab();
      });
      const span = document.createElement('span');
      span.innerHTML = `<strong>${escapeHtml(qc.code)}</strong> (+4점) ${escapeHtml(qc.label)}`;
      label.appendChild(cb);
      label.appendChild(span);
      qWrap.appendChild(label);
    });

    // Comparison ranking table A vs B vs C
    $('imjangCompareTableBody').innerHTML = ranked
      .map((r) => {
        const gradeBadge = r.isDisqualified
          ? '<span class="badge badge-fail">계약 금지</span>'
          : r.finalGrade === 'S_RECOMMEND'
          ? '<span class="badge badge-pass">S · 강력 추천</span>'
          : r.finalGrade === 'A_GOOD'
          ? '<span class="badge badge-pass">A · 유력 후보</span>'
          : r.finalGrade === 'B_HOLD'
          ? '<span class="badge badge-warn">B · 조건부 협상</span>'
          : '<span class="badge badge-fail">C · 비추천</span>';
        const hugBadge =
          r.safety.verdict === 'REJECT'
            ? '<span class="badge badge-fail">HUG 거절</span>'
            : r.hasRightRedFlag
            ? '<span class="badge badge-fail">권리·계약 결격</span>'
            : r.safety.verdict === 'SAFE_PASS'
            ? '<span class="badge badge-pass">HUG 통과</span>'
            : '<span class="badge badge-warn">HUG 조건부</span>';
        const rfText =
          r.redFlagCount > 0
            ? `<br><span class="badge badge-fail">RF ${escapeHtml(r.redFlagCount)}건 (${escapeHtml(r.redFlags.join(','))})</span>`
            : '<br><small>RF 0건</small>';
        return `
      <tr class="${r.isDisqualified ? 'tr-disabled' : ''}">
        <td><strong>#${escapeHtml(r.rank)}</strong> (${escapeHtml(r.slotId)})</td>
        <td><strong>${escapeHtml(r.nickname)}</strong><br><small>${escapeHtml(r.neighborhoodMeta.name)} · 보증금 ${escapeHtml(fmtMan(r.deposit))}${r.monthlyRent > 0 ? ' / 월세 ' + escapeHtml(fmtMan(r.monthlyRent)) : ''}</small></td>
        <td>${gradeBadge}<br><strong>${escapeHtml(r.totalImjangScore)}점</strong> / 100</td>
        <td>${hugBadge}${rfText}</td>
        <td class="num"><strong>${escapeHtml(fmtWon(r.netMonthlyHousingCost))}</strong><br><small>이자 ${escapeHtml(fmtWon(r.monthlyInterest))} · 관리비 ${escapeHtml(fmtWon(r.maintenanceFee))}</small></td>
        <td class="num">${r.cashShortfall > 0 ? `<span class="badge badge-fail">-${escapeHtml(fmtMan(r.cashShortfall))}</span>` : '<span class="badge badge-pass">충족</span>'}<br><small>필요 ${escapeHtml(fmtMan(r.requiredInitCash))}</small></td>
        <td><strong>${escapeHtml(r.physicalScore100)}점 (${escapeHtml(r.physicalGrade)})</strong><br><small>가중 ${escapeHtml(r.commuteWeightedMin)}분 (여 ${escapeHtml(r.commuteYbdMin)}/선 ${escapeHtml(r.commuteGbdMin)})</small></td>
      </tr>`;
      })
      .join('');

    // /browser prompt & quick links
    $('imjangBrowserPrompt').value = E.buildBrowserImjangPrompt(activeSlot);
    const portals = [
      { title: '카카오맵 (로드뷰·경사·거리)', url: 'https://map.kakao.com', sub: `${activeEval.neighborhoodMeta.exits} 로드뷰 점검` },
      { title: '네이버지도 (거리뷰·편의시설)', url: 'https://map.naver.com', sub: '야간 귀갓길·상권·CCTV 확인' },
      { title: '국토부 실거래가 공개시스템', url: 'https://rt.molit.go.kr', sub: '최근 6개월 전월세 실거래가 대조' },
      { title: '부동산공시가격 알리미', url: 'https://www.realtyprice.kr', sub: '126% 룰 공시가격 원문 조회' },
      { title: '국세청 홈택스', url: 'https://www.hometax.go.kr', sub: '오피스텔 기준시가 126% 조회·소득금액증명원' },
      { title: '세움터 건축물대장', url: 'https://www.eais.go.kr', sub: '위반건축물·근생·호수 현황도 확인' },
      { title: '대법원 인터넷등기소', url: 'https://www.iros.go.kr', sub: '말소사항 포함 등기부·신탁원부' },
      { title: 'HUG 안심전세포털', url: 'https://www.khug.or.kr/jeonse/', sub: '반환보증·안심대출 한도 및 보증서 진위 조회' },
      { title: '국토부 렌트홈', url: 'https://www.renthome.go.kr', sub: '등록임대사업자·의무보증 가입 여부 조회 (☎ 1670-8004)' },
      { title: '서울시 1인가구 안심계약', url: 'https://1in.seoul.go.kr', sub: `${activeEval.neighborhoodMeta.district} 주거안심매니저 무료 동행 예약` },
      { title: '서울주거포털 전세가격 상담', url: 'https://housing.seoul.go.kr', sub: '감정평가사 무료 시세 검증 (2영업일)' },
    ];
    if (activeSlot.propertyType === 'public_rental' || activeSlot.propertyType === 'youth_private') {
      portals.unshift(
        { title: 'SH 서울주택도시개발공사', url: 'https://www.i-sh.co.kr', sub: '공공임대·행복주택·안심주택 공식 모집공고 원문 확인' },
        { title: '서울시 청년안심주택 SOCO', url: 'https://soco.seoul.go.kr/youth/main/main.do', sub: '단지별 공공/민간 구분·임대료 공고확정표 조회' }
      );
    }
    $('imjangPortalLinks').innerHTML = portals
      .map(
        (p) =>
          `<a class="portal-card" href="${escapeHtml(p.url)}" target="_blank" rel="noopener noreferrer"><strong>${escapeHtml(p.title)} ↗</strong><span>${escapeHtml(p.sub)}</span></a>`
      )
      .join('');
  }

  function renderLedgerTable() {
    const layer = $('ledgerLayer').value;
    const instrument = $('ledgerInstrument').value;
    const status = $('ledgerStatus').value;
    const tier = $('ledgerTier').value;
    const query = $('ledgerSearch').value;

    const filtered = E.filterPolicyLedger({ layer, instrument, status, tier, query });
    const t = filtered.summary.totals;

    $('ledgerResultMeta').innerHTML = `
      <span>표시 중: <strong>${t.total} / ${E.COVERAGE_PROOF_META.totalPolicies}건</strong></span>
      <span class="badge badge-pass">[S] 기수록 ${t.S}건</span>
      <span class="badge badge-delta">[Δ-신규] ${t.DELTA_NEW}건</span>
      <span class="badge badge-delta-up">[Δ-보강] ${t.DELTA_UP}건</span>
      <span class="badge badge-fail">[E] 명시적 소거 ${t.E}건</span>`;

    if (filtered.items.length === 0) {
      $('ledgerTableBody').innerHTML =
        '<tr><td colspan="6" style="text-align:center;color:#64748b;padding:24px;">조건에 일치하는 정책이 없습니다. 필터를 초기화하거나 다른 검색어를 입력하세요.</td></tr>';
      return;
    }

    $('ledgerTableBody').innerHTML = filtered.items
      .map((item) => {
        let statusBadge;
        if (item.status === 'S') {
          statusBadge = '<span class="badge badge-pass">[S] 적격 기수록</span>';
        } else if (item.status === 'DELTA_NEW') {
          statusBadge = '<span class="badge badge-delta">[Δ-신규] 최초 발굴</span>';
        } else if (item.status === 'DELTA_UP') {
          statusBadge = '<span class="badge badge-delta-up">[Δ-보강] P1~P9 편입</span>';
        } else {
          statusBadge = '<span class="badge badge-fail">[E] 명시적 소거</span>';
        }

        const tierHtml = item.tier
          ? `<br><span class="badge badge-tier">${escapeHtml(item.tier)}</span>`
          : '';

        const portalLink = `<a href="${escapeHtml(item.portalUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.portalLabel)} ↗</a>`;
        const docLinksHtml = (item.docLinks || [])
          .map(
            (d) =>
              `<a href="${escapeHtml(resolveDocUrl(d.href))}" target="_blank" rel="noopener noreferrer">${escapeHtml(d.label)}</a>`
          )
          .join('');

        return `
      <tr class="${item.status === 'E' ? 'tr-disabled' : ''}">
        <td class="num"><strong>${escapeHtml(item.id)}</strong></td>
        <td><span class="badge badge-info">${escapeHtml(item.layer)} · ${escapeHtml(item.instrument)}</span></td>
        <td><strong>${escapeHtml(item.name)}</strong></td>
        <td>${statusBadge}${tierHtml}</td>
        <td>${escapeHtml(item.detail)}</td>
        <td><div class="ledger-links">${portalLink}${docLinksHtml}</div></td>
      </tr>`;
      })
      .join('');
  }

  function renderCoverageTab() {
    const meta = E.COVERAGE_PROOF_META;
    const summary = E.summarizePolicyLedger();
    const layers = ['L1', 'L2', 'L3', 'L4', 'L5'];
    const insts = ['I1', 'I2', 'I3', 'I4', 'I5', 'I6'];

    $('coverageKpiStrip').innerHTML = `
      <div class="kpi-card">
        <div class="kpi-label">2차 확정 공식 원장 모수 (Ω<sub>pub</sub><sup>(2)</sup>)</div>
        <div class="kpi-value">${meta.totalPolicies}건 (1차 ${meta.pass1Total} → +${meta.totalPolicies - meta.pass1Total})</div>
        <div class="kpi-sub">5대 계층 × 6대 수단 = 30셀 · 구조적 공셀 ${meta.structuralZeroCount}개</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">적격·잠재 정책 전체 ([S] + [Δ])</div>
        <div class="kpi-value">${meta.counts.eligiblePool}건</div>
        <div class="kpi-sub">[S] 기수록 ${meta.counts.S} + [Δ-신규] ${meta.counts.DELTA_NEW} + [Δ-보강] ${meta.counts.DELTA_UP}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">법정 자격미달 명시적 소거 ([E])</div>
        <div class="kpi-value">${meta.counts.E}건</div>
        <div class="kpi-sub">소득 14 · 생애 8 · 특수/실효 5 · 신분 4 · 폐지 4 · 비상 3 · 기한 2 · 지역 2</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">2차 고정 원장 적격 재현율</div>
        <div class="kpi-value">${meta.recall.pass2ClosedPct.toFixed(2)}% (${meta.counts.eligiblePool}/${meta.counts.eligiblePool})</div>
        <div class="kpi-sub">P1~P9 ${meta.recall.personasP1P9Pct}% → 저장소 ${meta.recall.repoBeforePct}% → 1차 ${meta.recall.pass1SoloPct}%</div>
      </div>`;

    const matrixRowsHtml = layers
      .map((l) => {
        const rowSum = summary.byLayer[l];
        const cells = insts
          .map((i) => {
            const cell = summary.matrix[l][i];
            if (cell.total === 0) {
              const reason = meta.structuralZeroReasons[`${l}:${i}`] || '구조적 공셀';
              return `<td><span class="matrix-zero" title="${escapeHtml(reason)}">0 (공셀)</span></td>`;
            }
            return `<td><button type="button" class="matrix-cell-btn" data-layer="${escapeHtml(l)}" data-inst="${escapeHtml(i)}" title="${escapeHtml(meta.layers[l])} × ${escapeHtml(meta.instruments[i])} 필터"><strong>${cell.total}건</strong><span>${cell.S} / ${cell.DELTA} / ${cell.E}</span></button></td>`;
          })
          .join('');
        return `
      <tr>
        <td><button type="button" class="matrix-layer-btn" data-layer="${escapeHtml(l)}">${escapeHtml(meta.layers[l])}</button></td>
        ${cells}
        <td class="num"><strong>${rowSum.total}</strong><br><small>${rowSum.S} / ${rowSum.DELTA} / ${rowSum.E}</small></td>
      </tr>`;
      })
      .join('');

    const totalCells = insts
      .map((i) => {
        const s = summary.byInstrument[i];
        return `<td><strong>${s.total}</strong><br><small>${s.S} / ${s.DELTA} / ${s.E}</small></td>`;
      })
      .join('');

    $('coverageMatrixBody').innerHTML =
      matrixRowsHtml +
      `<tr style="background:#f8fafc;">
        <td><strong>수단 합계 (S / Δ / E)</strong></td>
        ${totalCells}
        <td class="num"><strong>${summary.totals.total}</strong><br><small>${summary.totals.S} / ${summary.totals.DELTA} / ${summary.totals.E}</small></td>
      </tr>`;

    $('coverageBoundariesGrid').innerHTML = meta.residualBoundaries
      .map(
        (b) => `
      <div class="boundary-card">
        <h4><span class="badge badge-warn">${escapeHtml(b.code)}</span> ${escapeHtml(b.title)}</h4>
        <p><strong>불가시성 원인:</strong> ${escapeHtml(b.cause)}</p>
        <p><strong>폐쇄 프로토콜:</strong> ${escapeHtml(b.protocol)}</p>
      </div>`
      )
      .join('');

    renderLedgerTable();
  }

  function applyPreset(name) {
    const p = PRESETS[name];
    if (!p) return;
    imjangHugTransferNotice = '';
    Object.keys(p).forEach((key) => {
      const el = $(key);
      if (!el) return;
      if (el.type === 'checkbox') {
        el.checked = Boolean(p[key]);
      } else {
        el.value = String(p[key]);
      }
    });

    document.querySelectorAll('.preset-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.preset === name);
    });
    renderAll();
  }

  function renderExtendedReferenceTables() {
    const big3Body = $('big3PublicHousingTableBody');
    if (big3Body && Array.isArray(E.PUBLIC_HOUSING_BIG3_COMPARISON)) {
      big3Body.innerHTML = E.PUBLIC_HOUSING_BIG3_COMPARISON.map(
        (t) => `
      <tr>
        <td><strong>${escapeHtml(t.name)}</strong><br><small>${escapeHtml(t.agency)}</small></td>
        <td>${escapeHtml(t.incomeAssetRule)}</td>
        <td>${escapeHtml(t.rentLevel)}<br><small>최장: ${escapeHtml(t.maxStay)}</small></td>
        <td>${escapeHtml(t.keyCheatCode)}</td>
        <td>${escapeHtml(t.carRule)}</td>
      </tr>`
      ).join('');
    }

    const trapBox = $('borderTrapsBox');
    if (trapBox && Array.isArray(E.NON_SEOUL_BORDER_TRAPS)) {
      trapBox.innerHTML = E.NON_SEOUL_BORDER_TRAPS.map(
        (tr) => `
      <div class="alert alert-fail" style="margin-bottom:8px;">
        <strong>🚨 비서울 경계 함정 — ${escapeHtml(tr.area)}:</strong> ${escapeHtml(tr.excludedBenefits)}<br>
        <small>${escapeHtml(tr.annualLossSummary)}</small>
      </div>`
      ).join('');
    }

    const guBody = $('seoul25GuTableBody');
    if (guBody && Array.isArray(E.SEOUL_25_GU_AUDIT)) {
      guBody.innerHTML = E.SEOUL_25_GU_AUDIT.map((g) => {
        const tierCls =
          g.tier === 'Tier S'
            ? 'badge-pass'
            : g.tier === 'Tier A'
            ? 'badge-info'
            : g.tier === 'Tier B'
            ? 'badge-warn'
            : 'badge-fail';
        return `
      <tr>
        <td><strong>${escapeHtml(g.name)}</strong><br><small>${escapeHtml(g.region)}</small></td>
        <td>${g.hasLine7 ? '<span class="badge badge-pass">O</span>' : '<span class="badge">X</span>'}</td>
        <td>${escapeHtml(g.keyRoute)}</td>
        <td>여 ${escapeHtml(g.ybdMinRange)}<br>선 ${escapeHtml(g.gbdMinRange)}</td>
        <td>월: ${escapeHtml(g.marketWolse)}<br>전: ${escapeHtml(g.marketJeonse)}</td>
        <td>${escapeHtml(g.districtPolicy)}</td>
        <td><span class="badge ${tierCls}">${escapeHtml(g.tier)}</span></td>
      </tr>`;
      }).join('');
    }

    const nonBusBox = $('nonStoppingBusNotice');
    if (nonBusBox && Array.isArray(E.SEOLLEUNG_NON_STOPPING_BUSES)) {
      nonBusBox.innerHTML = `
        <div class="alert alert-warn" style="margin-bottom:10px;">
          <strong>❌ 선릉역 미경유 오해 노선 주의:</strong> <code>${escapeHtml(E.SEOLLEUNG_NON_STOPPING_BUSES.join(' · '))}</code>번은 선릉역에 정차하지 않습니다! (강동 직통은 <strong>341번</strong> · 여의도↔선릉 직통은 <strong>360번</strong> · 동대문 주간 직통버스 없음, 심야 <strong>N13</strong>만 직통)
        </div>`;
    }

    const busBody = $('seolleungBusTableBody');
    if (busBody && Array.isArray(E.SEOLLEUNG_DIRECT_BUSES)) {
      busBody.innerHTML = E.SEOLLEUNG_DIRECT_BUSES.map(
        (b) => `
      <tr>
        <td><strong>${escapeHtml(b.route)}</strong></td>
        <td>${escapeHtml(b.type)}<br><small>${escapeHtml(b.axis)}</small></td>
        <td>${
          b.bidirectional
            ? '<span class="badge badge-pass">양방향</span>'
            : String(b.axis || '').includes('회차') || String(b.note || '').includes('회차')
            ? '<span class="badge badge-warn">회차(단방향)</span>'
            : '<span class="badge badge-warn">출근 편도</span>'
        }</td>
        <td>${escapeHtml(b.corridor)}</td>
        <td>${escapeHtml(b.interval)} · ${escapeHtml(b.note)}</td>
      </tr>`
      ).join('');
    }
  }

  function renderRealComplexTable() {
    const scopeEl = $('cxCatalogScope');
    const leaseEl = $('cxLeaseFilter');
    const nbEl = $('cxNeighborhood');
    const vEl = $('cxVerdict');
    const qEl = $('cxSearch');
    const metaEl = $('cxResultMeta');
    const bodyEl = $('realComplexTableBody');
    if (!nbEl || !vEl || !qEl || !metaEl || !bodyEl) return;

    const scopeVal = scopeEl ? scopeEl.value : 'ALL';
    const leaseVal = leaseEl ? leaseEl.value : 'ALL';
    const filtered = E.filterRealComplexCatalog({
      catalogScope: scopeVal,
      leaseFilter: leaseVal,
      neighborhood: nbEl.value,
      verdict: vEl.value,
      query: qEl.value,
    });
    const c = filtered.counts;
    const poolTotal =
      scopeVal === 'ALL'
        ? E.ALL_COMPLEX_IMJANG_CATALOG.length
        : scopeVal === 'LINE7'
        ? E.LINE7_COMPLEX_IMJANG_CATALOG.length
        : scopeVal === 'SEOLLEUNG'
        ? E.SEOLLEUNG_COMPLEX_IMJANG_CATALOG.length
        : E.REAL_COMPLEX_IMJANG_CATALOG.length;

    metaEl.innerHTML = `
      <span>표시 중: <strong>${c.total} / ${poolTotal}곳</strong></span>
      <span class="badge badge-pass">S 최우선 ${c.S}곳</span>
      <span class="badge badge-info">A 우수 ${c.A}곳</span>
      <span class="badge badge-warn">B 조건부 ${c.B}곳</span>
      <span class="badge badge-fail">X 경보 ${c.X}곳</span>`;

    if (filtered.items.length === 0) {
      bodyEl.innerHTML =
        '<tr><td colspan="7" style="text-align:center;color:#64748b;padding:20px;">조건에 맞는 실제 단지가 없습니다. 필터를 초기화하거나 다른 검색어를 입력하세요.</td></tr>';
      return;
    }

    bodyEl.innerHTML = filtered.items
      .map((item) => {
        const vBadgeClass =
          item.verdict === 'S'
            ? 'badge-pass'
            : item.verdict === 'A'
            ? 'badge-info'
            : item.verdict === 'B'
            ? 'badge-warn'
            : 'badge-fail';
        const costCell =
          item.verdict === 'X'
            ? '<span class="badge badge-fail">민간 진입 금지(X)</span><br><small>SH 공공분 별도 분리</small>'
            : `<strong>${escapeHtml(fmtWon(item.monthlyCostWon))}</strong><br><small>RIR ${escapeHtml(item.rirPct.toFixed(1))}% · 초기 ${escapeHtml(fmtMan(item.initCashWon))}</small>`;
        const altBtnsHtml = item.altSlotPreset
          ? `<div class="cx-slot-btns cx-alt-btns" style="margin-top:4px;">
               <span class="cx-alt-tag">${escapeHtml(item.altLabel || '대안')}</span>
               <button type="button" class="cx-load-btn cx-load-alt" data-cx-id="${escapeHtml(item.id)}" data-target-slot="0" data-use-alt="1" title="대안 조건을 매물 A 슬롯에 대입">A</button>
               <button type="button" class="cx-load-btn cx-load-alt" data-cx-id="${escapeHtml(item.id)}" data-target-slot="1" data-use-alt="1" title="대안 조건을 매물 B 슬롯에 대입">B</button>
               <button type="button" class="cx-load-btn cx-load-alt" data-cx-id="${escapeHtml(item.id)}" data-target-slot="2" data-use-alt="1" title="대안 조건을 매물 C 슬롯에 대입">C</button>
             </div>`
          : '';

        return `
      <tr class="${item.verdict === 'X' ? 'tr-danger' : ''}">
        <td><strong>${escapeHtml(item.id)}</strong><br><span class="badge ${vBadgeClass}">${escapeHtml(item.verdictBadge)}</span></td>
        <td><small>${escapeHtml(item.neighborhoodLabel)}</small><br><strong>${escapeHtml(item.name)}</strong><br><small>${escapeHtml(item.typeLabel)}</small></td>
        <td>${escapeHtml(item.exitInfo)}<br><small>${escapeHtml(item.builtAndUnits)}</small></td>
        <td>${escapeHtml(item.rentSummary)}<br><small>${escapeHtml(item.optimalTrack)}</small></td>
        <td class="num">${costCell}</td>
        <td>${escapeHtml(item.hugRiskNote)}<br><small>체크: ${escapeHtml(item.pinpointCheck)}</small></td>
        <td>
          <div class="cx-slot-btns">
            <button type="button" class="cx-load-btn" data-cx-id="${escapeHtml(item.id)}" data-target-slot="0" title="매물 A 슬롯에 대입">A</button>
            <button type="button" class="cx-load-btn" data-cx-id="${escapeHtml(item.id)}" data-target-slot="1" title="매물 B 슬롯에 대입">B</button>
            <button type="button" class="cx-load-btn" data-cx-id="${escapeHtml(item.id)}" data-target-slot="2" title="매물 C 슬롯에 대입">C</button>
          </div>
          ${altBtnsHtml}
        </td>
      </tr>`;
      })
      .join('');
  }

  function loadComplexIntoSlot(cxId, slotIdx, useAlt) {
    const item = E.ALL_COMPLEX_IMJANG_CATALOG.find((x) => x.id === cxId);
    const preset = useAlt && item && item.altSlotPreset ? item.altSlotPreset : item && item.slotPreset;
    if (!item || !preset) return;
    const idx = Math.max(0, Math.min(2, Number(slotIdx) || 0));
    const slots = loadImjangSlots();
    slots[idx] = Object.assign({}, preset, {
      slotId: ['A', 'B', 'C'][idx],
      redFlags: (preset.redFlags || []).slice(),
      qualityChecks: (preset.qualityChecks || []).slice(),
    });
    saveImjangSlots(slots);
    activeImjangSlot = idx;
    syncImjangFormFromSlot(slots[idx]);
    renderImjangTab();
    const banner = $('imjangVerdictBanner');
    if (banner && banner.scrollIntoView) {
      banner.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  function init() {
    // Tabs with WAI-ARIA aria-selected sync
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach((b) => {
          b.classList.remove('active');
          b.setAttribute('aria-selected', 'false');
        });
        document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');
        const target = $(btn.dataset.tab);
        if (target) target.classList.add('active');
      });
    });

    // Presets
    document.querySelectorAll('.preset-btn').forEach((btn) => {
      btn.addEventListener('click', () => applyPreset(btn.dataset.preset));
    });

    // Live inputs (Tab 1~4 only; exclude checklist, Tab 6 ledger filters, Tab 7 imjang inputs)
    document.querySelectorAll('input, select').forEach((el) => {
      if (
        el.closest('#dynamicChecklist') ||
        el.closest('#tab-coverage') ||
        el.closest('#tab-imjang')
      ) {
        return;
      }
      const onEdit = () => {
        if (el.closest('#tab-hug')) {
          imjangHugTransferNotice = '';
        }
        renderAll();
      };
      el.addEventListener('input', onEdit);
      el.addEventListener('change', onEdit);
    });

    // Tab 7 Imjang slot switching & live edits
    const initialSlots = loadImjangSlots();
    syncImjangFormFromSlot(initialSlots[activeImjangSlot]);

    document.querySelectorAll('.imjang-slot-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeImjangSlot = Number(btn.dataset.slot) || 0;
        const slots = loadImjangSlots();
        syncImjangFormFromSlot(slots[activeImjangSlot]);
        renderImjangTab();
      });
    });

    [
      'imjNickname',
      'imjNeighborhood',
      'imjLocationMemo',
      'imjPropType',
      'imjOfficialPrice',
      'imjSeniorMortgage',
      'imjOtherSenior',
      'imjVacantUnits',
      'imjDeposit',
      'imjMonthlyRent',
      'imjMaintenanceFee',
      'imjChkRegLandlord',
      'imjChkCorpLandlord',
      'imjChkTrust',
      'imjChkIllegal',
      'imjChkGeunSaeng',
    ].forEach((id) => {
      const el = $(id);
      if (!el) return;
      el.addEventListener('input', () => {
        readImjangFormIntoActiveSlot();
        renderImjangTab();
      });
      el.addEventListener('change', () => {
        readImjangFormIntoActiveSlot();
        renderImjangTab();
      });
    });

    $('btnImjangLoadSamples').addEventListener('click', () => {
      if (!window.confirm('매물 A·B·C 입력값을 검증 예시 3종(염창·영등포구청·신림)으로 덮어쓸까요?')) {
        return;
      }
      const fresh = cloneSampleImjangSlots();
      saveImjangSlots(fresh);
      syncImjangFormFromSlot(fresh[activeImjangSlot]);
      renderImjangTab();
    });

    $('btnImjangResetSlot').addEventListener('click', () => {
      const letter = ['A', 'B', 'C'][activeImjangSlot];
      if (!window.confirm(`현재 편집 중인 매물 ${letter}의 입력값과 체크항목을 초기화할까요?`)) {
        return;
      }
      const slots = loadImjangSlots();
      slots[activeImjangSlot] = {
        slotId: letter,
        nickname: `후보 매물 ${letter}`,
        neighborhoodId: 'dangsan',
        locationMemo: '',
        propertyType: 'villa',
        officialPrice: 150000000,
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
        qualityChecks: [],
      };
      saveImjangSlots(slots);
      syncImjangFormFromSlot(slots[activeImjangSlot]);
      renderImjangTab();
    });

    $('btnImjangPrint').addEventListener('click', () => window.print());

    $('btnImjangSendToHug').addEventListener('click', () => {
      const slots = readImjangFormIntoActiveSlot();
      const cur = slots[activeImjangSlot];
      const profile = readProfileInput();
      const evalRes = E.evaluateImjangProperty(cur, profile);
      $('propType').value = cur.propertyType;
      $('propOfficialPrice').value = fmtManInput(cur.officialPrice);
      $('propSeniorMortgage').value = fmtManInput(cur.seniorMortgage);
      $('propOtherSenior').value = fmtManInput(cur.otherSeniorDeposits);
      $('propVacantUnits').value = String(cur.vacantOrJuniorUnits);
      $('propDeposit').value = fmtManInput(cur.deposit);
      $('propLoanAmount').value = fmtManInput(evalRes.estimatedLoan);
      $('propMonthlyRent').value = fmtManInput(cur.monthlyRent);
      $('propDays').value = '730';
      $('chkTrust').checked = Boolean(cur.isTrust);
      $('chkIllegal').checked = Boolean(cur.isIllegal);
      $('chkGeunSaeng').checked = Boolean(cur.isGeunSaeng);
      $('chkRegLandlord').checked = Boolean(cur.isRegisteredLandlord);
      $('chkCorpLandlord').checked = Boolean(cur.isCorpLandlord);
      if ($('chkHugCombined')) {
        $('chkHugCombined').checked = Boolean(evalRes.isHugCombinedLoan);
      }

      const curRedFlags = Array.isArray(cur.redFlags) ? cur.redFlags : [];
      const hasRf0102 = curRedFlags.includes('RF-01') || curRedFlags.includes('RF-02');
      const hasExplicitHazard = Boolean(cur.isTrust || cur.isIllegal || cur.isGeunSaeng);
      imjangHugTransferNotice =
        hasRf0102 && !hasExplicitHazard
          ? '⚠️ 탭 7에서 권리·용도 레드플래그(RF-01/RF-02)가 체크된 매물입니다. 등기부·건축물대장 실물을 확인해 신탁·위반·근생 항목을 직접 점검하세요.'
          : '';

      renderAll();
      const hugTabBtn = $('tab-btn-hug');
      if (hugTabBtn) hugTabBtn.click();
    });

    const ORIG_COPY_LABEL = '/browser 명령어 복사';
    let copyPromptTimer = null;
    $('btnCopyBrowserPrompt').addEventListener('click', () => {
      const promptEl = $('imjangBrowserPrompt');
      const txt = promptEl.value;
      const btn = $('btnCopyBrowserPrompt');
      const showFeedback = (msg) => {
        if (copyPromptTimer) clearTimeout(copyPromptTimer);
        btn.textContent = msg;
        copyPromptTimer = setTimeout(() => {
          btn.textContent = ORIG_COPY_LABEL;
          copyPromptTimer = null;
        }, 1800);
      };
      const fallbackCopy = () => {
        try {
          promptEl.focus();
          promptEl.select();
          promptEl.setSelectionRange(0, txt.length);
          const ok = document.execCommand('copy');
          showFeedback(ok ? '복사 완료! 채팅창에 붙여넣으세요' : '복사 실패 — 텍스트를 직접 복사하세요');
        } catch (_) {
          showFeedback('복사 실패 — 텍스트를 직접 복사하세요');
        }
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard
          .writeText(txt)
          .then(() => showFeedback('복사 완료! 채팅창에 붙여넣으세요'))
          .catch(fallbackCopy);
      } else {
        fallbackCopy();
      }
    });

    // Tab 6 ledger filters (fast isolated re-render)
    ['ledgerLayer', 'ledgerInstrument', 'ledgerStatus', 'ledgerTier'].forEach((id) => {
      $(id).addEventListener('change', renderLedgerTable);
    });
    $('ledgerSearch').addEventListener('input', renderLedgerTable);
    $('btnResetLedgerFilter').addEventListener('click', () => {
      $('ledgerLayer').value = 'ALL';
      $('ledgerInstrument').value = 'ALL';
      $('ledgerStatus').value = 'ALL';
      $('ledgerTier').value = 'ALL';
      $('ledgerSearch').value = '';
      renderLedgerTable();
    });
    $('coverageMatrixBody').addEventListener('click', (ev) => {
      const cellBtn = ev.target.closest('.matrix-cell-btn');
      const layerBtn = ev.target.closest('.matrix-layer-btn');
      if (cellBtn) {
        $('ledgerLayer').value = cellBtn.dataset.layer;
        $('ledgerInstrument').value = cellBtn.dataset.inst;
        $('ledgerStatus').value = 'ALL';
        $('ledgerTier').value = 'ALL';
        renderLedgerTable();
        $('ledgerResultMeta').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      } else if (layerBtn) {
        $('ledgerLayer').value = layerBtn.dataset.layer;
        $('ledgerInstrument').value = 'ALL';
        $('ledgerStatus').value = 'ALL';
        $('ledgerTier').value = 'ALL';
        renderLedgerTable();
        $('ledgerResultMeta').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    });

    // Tab 7: 57 Real Complexes Catalog filters & 1-click A/B/C loader
    if ($('cxCatalogScope')) {
      $('cxCatalogScope').addEventListener('change', renderRealComplexTable);
    }
    if ($('cxLeaseFilter')) {
      $('cxLeaseFilter').addEventListener('change', renderRealComplexTable);
    }
    if ($('cxNeighborhood')) {
      $('cxNeighborhood').addEventListener('change', renderRealComplexTable);
    }
    if ($('cxVerdict')) {
      $('cxVerdict').addEventListener('change', renderRealComplexTable);
    }
    if ($('cxSearch')) {
      $('cxSearch').addEventListener('input', renderRealComplexTable);
    }
    if ($('btnResetCxFilter')) {
      $('btnResetCxFilter').addEventListener('click', () => {
        if ($('cxCatalogScope')) $('cxCatalogScope').value = 'ALL';
        if ($('cxLeaseFilter')) $('cxLeaseFilter').value = 'ALL';
        $('cxNeighborhood').value = 'ALL';
        $('cxVerdict').value = 'ALL';
        $('cxSearch').value = '';
        renderRealComplexTable();
      });
    }
    if ($('realComplexTableBody')) {
      $('realComplexTableBody').addEventListener('click', (ev) => {
        const btn = ev.target.closest('.cx-load-btn');
        if (!btn) return;
        loadComplexIntoSlot(
          btn.dataset.cxId,
          Number(btn.dataset.targetSlot),
          btn.dataset.useAlt === '1'
        );
      });
    }

    // Buttons
    $('btnPrint').addEventListener('click', () => window.print());
    $('btnResetChecklist').addEventListener('click', () => {
      saveChecklistState({});
      renderAll();
    });

    renderAll();
    renderCoverageTab();
    renderExtendedReferenceTables();
    renderRealComplexTable();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
