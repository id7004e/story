/* MarginCraft 계산 엔진
   - DOM·브라우저 API를 쓰지 않는 순수 함수 모음 (단위 테스트 대상)
   - 모든 금액 계산은 "부가세 제외(공급가액) 기준"으로 하고, 부가세는 납부액으로 따로 보여 줍니다.
   - 국내(KR) / 해외(INTL) 두 모드를 각각 calcKR, calcIntl 이 담당합니다. */
var MC = (function () {
  'use strict';

  var VAT_RATE = 0.1; // 한국 부가세율 10%

  var DEFAULT_FX = { USD: 1450, EUR: 1560, GBP: 1830, JPY: 9.4, CNY: 200, AUD: 950 };
  var CURRENCY_SYMBOL = { USD: '$', EUR: '€', GBP: '£', JPY: '¥', CNY: '¥', AUD: 'A$' };

  function num(value) {
    if (value === null || value === undefined || value === '') return 0;
    if (typeof value === 'number') return isFinite(value) ? value : 0;
    var cleaned = String(value).replace(/,/g, '').replace(/[₩$€£¥원%\s]/g, '');
    var n = parseFloat(cleaned);
    return isFinite(n) ? n : 0;
  }

  function pct(value) { return num(value) / 100; }

  function round(n, digits) {
    var d = digits === undefined ? 0 : digits;
    var f = Math.pow(10, d);
    if (!isFinite(n)) return 0;
    return Math.round((n + (n >= 0 ? 1 : -1) * 1e-9) * f) / f;
  }

  function clamp(v, min, max) { return Math.min(max, Math.max(min, v)); }

  function isFalse(value) { return value === false || value === 'false' || value === 0 || value === '0'; }

  /* ---------------- 국내(KR) ---------------- */
  function calcKR(raw) {
    var r = raw || {};

    var salePrice = Math.max(0, num(r.salePrice));
    var costPrice = Math.max(0, num(r.costPrice));
    var costVatIncluded = !isFalse(r.costVatIncluded);
    var sellerShipping = Math.max(0, num(r.sellerShipping));
    var channelFeePct = clamp(pct(r.channelFeePct), 0, 100);
    var paymentFeePct = clamp(pct(r.paymentFeePct), 0, 100);
    var feePct = channelFeePct + paymentFeePct;
    var adMode = r.adMode === 'percent' ? 'percent' : 'fixed';
    var adInput = Math.max(0, num(r.adCost));
    var returnRate = clamp(pct(r.returnRatePct), 0, 100);
    var returnShipping = Math.max(0, num(r.returnShipping));
    var nonResellablePct = clamp(pct(r.nonResellablePct), 0, 100);
    var targetMarginPct = clamp(pct(r.targetMarginPct), 0, 100);

    // 매출 (부가세 포함 판매가 → 공급가액 + 부가세)
    var supplyRevenue = salePrice / (1 + VAT_RATE);
    var outputVat = salePrice - supplyRevenue;

    // 채널·결제 수수료 (판매가 기준, 부가세 포함 청구서 가정)
    var feeGross = salePrice * feePct;
    var feeBase = feeGross / (1 + VAT_RATE);

    // 광고비 (건당 고정 또는 매출 대비 %)
    var adGross = adMode === 'percent' ? salePrice * clamp(pct(adInput), 0, 100) : adInput;
    var adBase = adGross / (1 + VAT_RATE);

    // 매입 원가
    var costBase = costVatIncluded ? costPrice / (1 + VAT_RATE) : costPrice;
    var costVat = costVatIncluded ? costPrice - costBase : costPrice * VAT_RATE;

    // 셀러 부담 배송비
    var shipBase = sellerShipping / (1 + VAT_RATE);
    var shipVat = sellerShipping - shipBase;

    // 부가세: 매출세액 - 매입세액(원가·배송비·수수료·광고비)
    var inputVat = costVat + shipVat + (feeGross - feeBase) + (adGross - adBase);
    var vatPayable = outputVat - inputVat;

    // 개당 순이익 (부가세 제외 기준)
    var profit = supplyRevenue - feeBase - costBase - shipBase - adBase;
    var marginPct = supplyRevenue > 0 ? (profit / supplyRevenue) * 100 : 0;

    // 채널 정산 예정액과 현금 검산(순이익과 같아야 함)
    var settlement = salePrice - feeGross;
    var cashCheck = settlement - costPrice - sellerShipping - adGross - vatPayable;

    // 반품 1건당 손실: 회수 배송비 + 재판매 불가 재고 손실
    var returnLoss = returnShipping / (1 + VAT_RATE) + nonResellablePct * costBase;
    var expectedProfit = (1 - returnRate) * profit - returnRate * returnLoss;
    var expectedMarginPct = supplyRevenue > 0 ? (expectedProfit / supplyRevenue) * 100 : 0;

    // 손익분기·목표 마진 판매가
    var adPct = adMode === 'percent' ? clamp(pct(adInput), 0, 100) : 0;
    var adFixedBase = adMode === 'fixed' ? adBase : 0;
    var fixedCost = costBase + shipBase + adFixedBase;      // 가격과 무관한 고정비(부가세 제외)
    var marginFactor = 1 - feePct - adPct;                  // 판매가 1원당 부가세 제외 공헌

    var bepPrice = marginFactor > 0 ? (fixedCost * (1 + VAT_RATE)) / marginFactor : null;
    var bepReturnPrice = (returnRate < 1 && marginFactor > 0)
      ? ((fixedCost * (1 - returnRate) + returnRate * returnLoss) * (1 + VAT_RATE)) / ((1 - returnRate) * marginFactor)
      : null;
    var targetPrice = marginFactor - targetMarginPct > 0
      ? (fixedCost * (1 + VAT_RATE)) / (marginFactor - targetMarginPct)
      : null;

    // 광고 손익분기 ROAS (부가세 제외 매출 ÷ 허용 광고비)
    var contributionBeforeAds = supplyRevenue - feeBase - costBase - shipBase;
    var maxAdSpend = contributionBeforeAds > 0 ? contributionBeforeAds : 0;
    var bepRoas = maxAdSpend > 0 ? supplyRevenue / maxAdSpend : null;
    var currentRoas = adBase > 0 ? supplyRevenue / adBase : null;

    var warnings = [];
    if (salePrice <= 0) {
      warnings.push({ code: 'no-price', level: 'info', text: '판매가를 입력하면 마진이 계산됩니다.' });
    } else if (profit < 0) {
      warnings.push({ code: 'loss', level: 'danger', text: '개당 순이익이 마이너스입니다. 판매가·매입가·수수료를 다시 확인하세요.' });
    }
    if (feePct + adPct >= 1) {
      warnings.push({ code: 'fee-over', level: 'danger', text: '수수료와 광고비 비율의 합이 100%를 넘어 손익분기 판매가를 계산할 수 없습니다.' });
    }
    if (targetMarginPct > 0 && marginFactor - targetMarginPct <= 0) {
      warnings.push({ code: 'target-over', level: 'warn', text: '목표 마진율이 수수료·광고비 합계보다 커서 목표 판매가를 계산할 수 없습니다.' });
    }
    if (returnRate > 0.5) {
      warnings.push({ code: 'return-high', level: 'warn', text: '반품률이 50%를 넘습니다. 입력값이 맞는지 확인하세요.' });
    }

    return {
      mode: 'kr',
      currency: 'KRW',
      inputs: {
        salePrice: salePrice, costPrice: costPrice, costVatIncluded: costVatIncluded,
        sellerShipping: sellerShipping, channelFeePct: channelFeePct * 100, paymentFeePct: paymentFeePct * 100,
        adMode: adMode, adCost: adInput, returnRatePct: returnRate * 100,
        returnShipping: returnShipping, nonResellablePct: nonResellablePct * 100,
        targetMarginPct: targetMarginPct * 100
      },
      supplyRevenue: round(supplyRevenue, 4),
      outputVat: round(outputVat, 4),
      inputVat: round(inputVat, 4),
      vatPayable: round(vatPayable, 4),
      feeGross: round(feeGross, 4),
      feeBase: round(feeBase, 4),
      adGross: round(adGross, 4),
      adBase: round(adBase, 4),
      costGross: round(costPrice, 4),
      costBase: round(costBase, 4),
      shippingGross: round(sellerShipping, 4),
      shippingBase: round(shipBase, 4),
      settlement: round(settlement, 4),
      cashCheck: round(cashCheck, 4),
      profit: round(profit, 4),
      marginPct: round(marginPct, 4),
      returnLoss: round(returnLoss, 4),
      expectedProfit: round(expectedProfit, 4),
      expectedMarginPct: round(expectedMarginPct, 4),
      bepPrice: bepPrice === null ? null : round(bepPrice, 2),
      bepReturnPrice: bepReturnPrice === null ? null : round(bepReturnPrice, 2),
      targetPrice: targetPrice === null ? null : round(targetPrice, 2),
      maxAdSpend: round(maxAdSpend, 4),
      bepRoas: bepRoas === null ? null : round(bepRoas, 2),
      currentRoas: currentRoas === null ? null : round(currentRoas, 2),
      warnings: warnings
    };
  }

  /* ---------------- 해외(INTL) ---------------- */
  function calcIntl(raw) {
    var r = raw || {};
    var currency = String(r.currency || 'USD').toUpperCase();
    if (!DEFAULT_FX[currency]) currency = 'USD';

    var price = Math.max(0, num(r.price));
    var costMode = r.costMode === 'fx' ? 'fx' : 'krw';
    var fxRate = Math.max(0.0001, num(r.fxRate) || DEFAULT_FX[currency]);
    var costKRW = Math.max(0, num(r.costKRW));
    var costFxInput = Math.max(0, num(r.costFx));
    var goodsCost = costMode === 'fx' ? costFxInput : costKRW / fxRate;
    var intlShipping = Math.max(0, num(r.intlShipping));
    var dutyRate = clamp(pct(r.dutyRatePct), 0, 100);
    var importVatRate = clamp(pct(r.importVatRatePct), 0, 100);
    var importVatRefundable = !isFalse(r.importVatRefundable);
    var referralFeePct = clamp(pct(r.referralFeePct), 0, 100);
    var paymentFeePct = clamp(pct(r.paymentFeePct), 0, 100);
    var paymentFixedFee = Math.max(0, num(r.paymentFixedFee));
    var fulfillmentFee = Math.max(0, num(r.fulfillmentFee));
    var adMode = r.adMode === 'percent' ? 'percent' : 'fixed';
    var adInput = Math.max(0, num(r.adCost));
    var returnRate = clamp(pct(r.returnRatePct), 0, 100);
    var returnLoss = Math.max(0, num(r.returnLoss));
    var targetMarginPct = clamp(pct(r.targetMarginPct), 0, 100);

    // Landed cost: 상품 + 국제 배송 + 관세 + (환급 불가한) 수입 부가세
    var dutiableValue = goodsCost + intlShipping;
    var duty = dutiableValue * dutyRate;
    var importVat = (dutiableValue + duty) * importVatRate;
    var importVatCost = importVatRefundable ? 0 : importVat;
    var landedCost = dutiableValue + duty + importVatCost;

    // 플랫폼·결제 수수료
    var referralFee = price * referralFeePct;
    var paymentFee = price * paymentFeePct + paymentFixedFee;

    // 광고비
    var adCost = adMode === 'percent' ? price * clamp(pct(adInput), 0, 100) : adInput;
    var adPct = adMode === 'percent' ? clamp(pct(adInput), 0, 100) : 0;

    var totalFees = referralFee + paymentFee;
    var profit = price - totalFees - fulfillmentFee - adCost - landedCost;
    var marginPct = price > 0 ? (profit / price) * 100 : 0;

    var expectedProfit = (1 - returnRate) * profit - returnRate * returnLoss;

    var marginFactor = 1 - referralFeePct - paymentFeePct - adPct;
    var fixedCost = landedCost + fulfillmentFee + paymentFixedFee + (adMode === 'fixed' ? adInput : 0);
    var bepPrice = marginFactor > 0 ? fixedCost / marginFactor : null;
    var bepReturnPrice = (returnRate < 1 && marginFactor > 0)
      ? ((fixedCost * (1 - returnRate) + returnRate * returnLoss) / ((1 - returnRate) * marginFactor))
      : null;
    var targetPrice = marginFactor - targetMarginPct > 0
      ? fixedCost / (marginFactor - targetMarginPct)
      : null;

    var contributionBeforeAds = price * (1 - referralFeePct - paymentFeePct) - paymentFixedFee - fulfillmentFee - landedCost;
    var bepRoas = contributionBeforeAds > 0 ? price / contributionBeforeAds : null;

    var warnings = [];
    if (price <= 0) {
      warnings.push({ code: 'no-price', level: 'info', text: '판매가를 입력하면 마진이 계산됩니다.' });
    } else if (profit < 0) {
      warnings.push({ code: 'loss', level: 'danger', text: '개당 순이익이 마이너스입니다. 판매가·원가·수수료를 다시 확인하세요.' });
    }
    if (marginFactor <= 0) {
      warnings.push({ code: 'fee-over', level: 'danger', text: '수수료와 광고비 비율의 합이 100%를 넘어 손익분기 판매가를 계산할 수 없습니다.' });
    }
    if (targetMarginPct > 0 && marginFactor - targetMarginPct <= 0) {
      warnings.push({ code: 'target-over', level: 'warn', text: '목표 마진율이 수수료·광고비 합계보다 커서 목표 판매가를 계산할 수 없습니다.' });
    }
    if (!importVatRefundable && importVatRate > 0) {
      warnings.push({ code: 'import-vat', level: 'info', text: '수입 부가세를 환급받지 못하는 조건으로 계산했습니다(원가에 포함).' });
    }

    return {
      mode: 'intl',
      currency: currency,
      fxRate: round(fxRate, 4),
      inputs: {
        price: price, costMode: costMode, costKRW: costKRW, costFx: costFxInput,
        intlShipping: intlShipping, dutyRatePct: dutyRate * 100, importVatRatePct: importVatRate * 100,
        importVatRefundable: importVatRefundable, referralFeePct: referralFeePct * 100,
        paymentFeePct: paymentFeePct * 100, paymentFixedFee: paymentFixedFee,
        fulfillmentFee: fulfillmentFee, adMode: adMode, adCost: adInput,
        returnRatePct: returnRate * 100, returnLoss: returnLoss, targetMarginPct: targetMarginPct * 100
      },
      goodsCost: round(goodsCost, 4),
      intlShipping: round(intlShipping, 4),
      duty: round(duty, 4),
      importVat: round(importVat, 4),
      importVatCost: round(importVatCost, 4),
      landedCost: round(landedCost, 4),
      landedCostKRW: round(landedCost * fxRate, 2),
      referralFee: round(referralFee, 4),
      paymentFee: round(paymentFee, 4),
      totalFees: round(totalFees, 4),
      fulfillmentFee: round(fulfillmentFee, 4),
      adCost: round(adCost, 4),
      profit: round(profit, 4),
      profitKRW: round(profit * fxRate, 2),
      revenueKRW: round(price * fxRate, 2),
      marginPct: round(marginPct, 4),
      expectedProfit: round(expectedProfit, 4),
      expectedProfitKRW: round(expectedProfit * fxRate, 2),
      expectedMarginPct: round(price > 0 ? (expectedProfit / price) * 100 : 0, 4),
      bepPrice: bepPrice === null ? null : round(bepPrice, 4),
      bepReturnPrice: bepReturnPrice === null ? null : round(bepReturnPrice, 4),
      targetPrice: targetPrice === null ? null : round(targetPrice, 4),
      bepRoas: bepRoas === null ? null : round(bepRoas, 2),
      warnings: warnings
    };
  }

  /* ---------------- 표시용 포맷 --------------
     Intl(로캘 API) 없이도 같은 결과가 나오도록 천 단위 구분을 직접 처리합니다. */
  function groupNumber(n, digits) {
    var d = digits === undefined ? 0 : digits;
    var neg = n < 0;
    var fixed = Math.abs(round(n, d)).toFixed(d);
    var parts = fixed.split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (neg ? '-' : '') + parts.join('.');
  }

  function fmtKRW(n, digits) {
    if (n === null || n === undefined || !isFinite(n)) return '—';
    return groupNumber(n, digits === undefined ? 0 : digits) + '원';
  }

  function fmtMoney(n, currency) {
    if (n === null || n === undefined || !isFinite(n)) return '—';
    var c = String(currency || 'USD').toUpperCase();
    var symbol = CURRENCY_SYMBOL[c] || '';
    var digits = c === 'JPY' ? 0 : 2;
    return symbol + groupNumber(n, digits);
  }

  function fmtPct(n, digits) {
    if (n === null || n === undefined || !isFinite(n)) return '—';
    var d = digits === undefined ? 1 : digits;
    return round(n, d).toFixed(d) + '%';
  }

  function fmtNum(n, digits) {
    if (n === null || n === undefined || !isFinite(n)) return '—';
    return groupNumber(n, digits === undefined ? 0 : digits);
  }

  /* ---------------- CSV ---------------- */
  function csvEscape(v) {
    var s = String(v === null || v === undefined ? '' : v);
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }

  function toCSV(rows) {
    return rows.map(function (row) { return row.map(csvEscape).join(','); }).join('\r\n') + '\r\n';
  }

  return {
    VAT_RATE: VAT_RATE,
    DEFAULT_FX: DEFAULT_FX,
    CURRENCY_SYMBOL: CURRENCY_SYMBOL,
    num: num, pct: pct, round: round, clamp: clamp,
    calcKR: calcKR, calcIntl: calcIntl,
    fmtKRW: fmtKRW, fmtMoney: fmtMoney, fmtPct: fmtPct, fmtNum: fmtNum,
    toCSV: toCSV
  };
})();

if (typeof module !== 'undefined' && module.exports) { module.exports = MC; }
