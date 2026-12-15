/* QuoteCraft — 계산 · 포맷 엔진 (순수 함수, DOM 의존 없음) */
(function (global) {
  'use strict';

  var CURRENCIES = {
    KRW: { symbol: '₩', decimals: 0, ko: '원', en: 'KRW', enMajor: 'won', enMinor: null },
    USD: { symbol: '$', decimals: 2, ko: '달러', en: 'USD', enMajor: 'dollar', enMinor: 'cent' },
    EUR: { symbol: '€', decimals: 2, ko: '유로', en: 'EUR', enMajor: 'euro', enMinor: 'cent' },
    JPY: { symbol: '¥', decimals: 0, ko: '엔', en: 'JPY', enMajor: 'yen', enMinor: null }
  };

  var TAX_MODES = ['exclusive', 'inclusive', 'none'];
  var DISCOUNT_TYPES = ['none', 'percent', 'amount'];

  function toNumber(value) {
    if (typeof value === 'number') {
      return isFinite(value) ? value : 0;
    }
    if (value === null || value === undefined) return 0;
    var cleaned = String(value).replace(/[\s,₩$€¥]/g, '');
    if (cleaned === '' || cleaned === '-' || cleaned === '.') return 0;
    var n = Number(cleaned);
    return isFinite(n) ? n : 0;
  }

  function nonNegative(value) {
    var n = toNumber(value);
    return n < 0 ? 0 : n;
  }

  function roundTo(value, decimals) {
    if (!isFinite(value)) return 0;
    var places = decimals || 0;
    var factor = Math.pow(10, places);
    var sign = value < 0 ? -1 : 1;
    var scaled = Math.abs(value) * factor;
    // 부동소수점 오차 보정 (예: 1.005 -> 1.01)
    var rounded = Math.round(scaled + 1e-9);
    return (sign * rounded) / factor;
  }

  function decimalsFor(currency) {
    var meta = CURRENCIES[currency];
    return meta ? meta.decimals : 2;
  }

  function isZeroDecimal(currency) {
    return decimalsFor(currency) === 0;
  }

  function clamp(value, min, max) {
    var n = toNumber(value);
    if (n < min) return min;
    if (n > max) return max;
    return n;
  }

  /**
   * 견적서/인보이스 합계 계산.
   * @param {Array} items [{qty, unitPrice}]
   * @param {Object} options {taxMode, taxRate, discountType, discountValue, currency}
   */
  function computeTotals(items, options) {
    var opts = options || {};
    var currency = CURRENCIES[opts.currency] ? opts.currency : 'KRW';
    var decimals = decimalsFor(currency);
    var taxMode = TAX_MODES.indexOf(opts.taxMode) >= 0 ? opts.taxMode : 'exclusive';
    var taxRate = clamp(opts.taxRate === undefined ? 10 : opts.taxRate, 0, 100);
    var discountType = DISCOUNT_TYPES.indexOf(opts.discountType) >= 0 ? opts.discountType : 'none';
    var discountValue = nonNegative(opts.discountValue);

    var list = Array.isArray(items) ? items : [];
    var lines = [];
    var subtotalRaw = 0;

    for (var i = 0; i < list.length; i++) {
      var item = list[i] || {};
      var qty = nonNegative(item.qty);
      var unitPrice = nonNegative(item.unitPrice);
      var amount = roundTo(qty * unitPrice, decimals);
      lines.push({
        index: i,
        name: item.name || '',
        spec: item.spec || '',
        qty: qty,
        unitPrice: unitPrice,
        amount: amount
      });
      subtotalRaw += amount;
    }

    var subtotal = roundTo(subtotalRaw, decimals);

    var discountAmount = 0;
    if (discountType === 'percent') {
      discountAmount = roundTo(subtotal * clamp(discountValue, 0, 100) / 100, decimals);
    } else if (discountType === 'amount') {
      discountAmount = roundTo(discountValue, decimals);
    }
    if (discountAmount > subtotal) discountAmount = subtotal;
    if (discountAmount < 0) discountAmount = 0;

    var base = roundTo(subtotal - discountAmount, decimals);
    var taxAmount = 0;
    var supplyAmount = base;
    var total = base;
    var effectiveRate = 0;

    if (taxMode === 'exclusive') {
      taxAmount = roundTo(base * taxRate / 100, decimals);
      supplyAmount = base;
      total = roundTo(base + taxAmount, decimals);
      effectiveRate = taxRate;
    } else if (taxMode === 'inclusive') {
      total = base;
      supplyAmount = roundTo(base * 100 / (100 + taxRate), decimals);
      taxAmount = roundTo(total - supplyAmount, decimals);
      effectiveRate = taxRate;
    } else {
      taxAmount = 0;
      supplyAmount = base;
      total = base;
      effectiveRate = 0;
    }

    return {
      currency: currency,
      decimals: decimals,
      lines: lines,
      subtotal: subtotal,
      discountType: discountType,
      discountValue: discountValue,
      discountAmount: discountAmount,
      taxableBase: base,
      supplyAmount: supplyAmount,
      taxMode: taxMode,
      taxRate: taxRate,
      effectiveRate: effectiveRate,
      taxAmount: taxAmount,
      total: total
    };
  }

  function groupDigits(text) {
    var parts = text.split('.');
    var whole = parts[0];
    var out = '';
    var count = 0;
    for (var i = whole.length - 1; i >= 0; i--) {
      out = whole.charAt(i) + out;
      count++;
      if (count % 3 === 0 && i > 0) out = ',' + out;
    }
    if (parts.length > 1) out += '.' + parts[1];
    return out;
  }

  /** 숫자 포맷: formatNumber(1234.5, 2) -> "1,234.50" */
  function formatNumber(value, decimals) {
    var places = decimals === undefined ? 0 : decimals;
    var n = toNumber(value);
    var rounded = roundTo(n, places);
    var negative = rounded < 0;
    var fixed = Math.abs(rounded).toFixed(places);
    return (negative ? '-' : '') + groupDigits(fixed);
  }

  /** 통화 포맷: formatMoney(1234.5, 'USD') -> "$1,234.50" */
  function formatMoney(value, currency, options) {
    var opts = options || {};
    var code = CURRENCIES[currency] ? currency : 'KRW';
    var meta = CURRENCIES[code];
    var n = toNumber(value);
    var body = formatNumber(n, meta.decimals);
    if (opts.symbol === false) return body;
    if (n < 0) return '-' + meta.symbol + body.replace('-', '');
    return meta.symbol + body;
  }

  function currencySymbol(currency) {
    return (CURRENCIES[currency] || CURRENCIES.KRW).symbol;
  }

  function currencyLabel(currency) {
    return (CURRENCIES[currency] || CURRENCIES.KRW).en;
  }

  /* ---------- 한글 금액 표기 ---------- */

  var DIGITS = ['영', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'];
  var SMALL_UNITS = ['', '십', '백', '천'];
  var BIG_UNITS = ['', '만', '억', '조'];

  function readGroup4(n) {
    var digits = [n % 10, Math.floor(n / 10) % 10, Math.floor(n / 100) % 10, Math.floor(n / 1000) % 10];
    var text = '';
    for (var i = 3; i >= 0; i--) {
      var digit = digits[i];
      if (!digit) continue;
      // 십/백/천 앞의 '일'은 생략 (일십 -> 십)
      text += (digit === 1 && i > 0 ? '' : DIGITS[digit]) + SMALL_UNITS[i];
    }
    return text;
  }

  /** 1234567 -> "일백이십삼만사천오백육십칠" */
  function readKoreanNumber(value) {
    var n = Math.floor(Math.abs(toNumber(value)));
    if (n === 0) return DIGITS[0];
    var groups = [];
    var rest = n;
    while (rest > 0) {
      groups.push(rest % 10000);
      rest = Math.floor(rest / 10000);
    }
    if (groups.length > BIG_UNITS.length) return formatNumber(n, 0);
    var text = '';
    for (var i = groups.length - 1; i >= 0; i--) {
      var group = groups[i];
      if (!group) continue;
      if (i === 0) {
        text += readGroup4(group);
      } else {
        text += (group === 1 ? DIGITS[1] : readGroup4(group)) + BIG_UNITS[i];
      }
    }
    return text;
  }

  /** 1234567 -> "일금 일백이십삼만사천오백육십칠원정" */
  function koreanAmountWords(value) {
    var n = Math.floor(Math.abs(toNumber(value)));
    return '일금 ' + readKoreanNumber(n) + '원정';
  }

  /* ---------- 영문 금액 표기 ---------- */

  var EN_ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine',
    'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
  var EN_TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  var EN_SCALES = ['', ' thousand', ' million', ' billion', ' trillion'];

  function readBelowThousand(n) {
    var parts = [];
    var hundreds = Math.floor(n / 100);
    var rest = n % 100;
    if (hundreds) parts.push(EN_ONES[hundreds] + ' hundred');
    if (rest) {
      if (rest < 20) {
        parts.push(EN_ONES[rest]);
      } else {
        var ten = Math.floor(rest / 10);
        var one = rest % 10;
        parts.push(EN_TENS[ten] + (one ? '-' + EN_ONES[one] : ''));
      }
    }
    return parts.join(' ');
  }

  function readEnglishNumber(value) {
    var n = Math.floor(Math.abs(toNumber(value)));
    if (n === 0) return 'zero';
    var scaleIndex = 0;
    var rest = n;
    var chunks = [];
    while (rest > 0) {
      var chunk = rest % 1000;
      if (chunk) chunks.push(readBelowThousand(chunk) + EN_SCALES[scaleIndex]);
      rest = Math.floor(rest / 1000);
      scaleIndex++;
    }
    return chunks.reverse().join(' ');
  }

  function capitalize(text) {
    if (!text) return text;
    return text.charAt(0).toUpperCase() + text.slice(1);
  }

  var INVARIANT_UNITS = { won: true, yen: true, JPY: true, KRW: true };

  function plural(word, count) {
    if (count === 1 || INVARIANT_UNITS[word]) return word;
    return word + 's';
  }

  /**
   * 1234.56 + USD -> "One thousand two hundred thirty-four dollars and fifty-six cents"
   * KRW/JPY(0자리) -> "One million two hundred thousand won"
   */
  function englishAmountWords(value, currency) {
    var code = CURRENCIES[currency] ? currency : 'KRW';
    var meta = CURRENCIES[code];
    var n = Math.abs(toNumber(value));
    var decimals = meta.decimals;
    var factor = Math.pow(10, decimals);
    var scaled = Math.round(n * factor);
    var major = decimals === 0 ? scaled : Math.floor(scaled / factor);
    var minor = decimals === 0 ? 0 : scaled % factor;

    var majorWord = readEnglishNumber(major) + ' ' + plural(meta.enMajor, major);
    var text = majorWord;
    if (minor > 0 && meta.enMinor) {
      text += ' and ' + readEnglishNumber(minor) + ' ' + plural(meta.enMinor, minor);
    }
    return capitalize(text);
  }

  /* ---------- 날짜 표기 ---------- */

  function parseISODate(text) {
    if (!text || !/^\d{4}-\d{2}-\d{2}$/.test(String(text))) return null;
    var parts = String(text).split('-');
    var year = Number(parts[0]);
    var month = Number(parts[1]);
    var day = Number(parts[2]);
    var date = new Date(Date.UTC(year, month - 1, day));
    if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
      return null;
    }
    return date;
  }

  /** "2026-12-15" -> "2026년 12월 15일" (형식이 틀리면 원문 유지) */
  function formatKoreanDate(value) {
    var date = parseISODate(value);
    if (!date) return value || '';
    return date.getUTCFullYear() + '년 ' + (date.getUTCMonth() + 1) + '월 ' + date.getUTCDate() + '일';
  }

  function daysBetween(fromISO, toISO) {
    var from = parseISODate(fromISO);
    var to = parseISODate(toISO);
    if (!from || !to) return null;
    return Math.round((to.getTime() - from.getTime()) / 86400000);
  }

  function addDaysISO(isoDate, days) {
    var date = parseISODate(isoDate);
    if (!date) return isoDate;
    date.setUTCDate(date.getUTCDate() + days);
    var year = date.getUTCFullYear();
    var month = ('0' + (date.getUTCMonth() + 1)).slice(-2);
    var day = ('0' + date.getUTCDate()).slice(-2);
    return year + '-' + month + '-' + day;
  }

  global.QC = global.QC || {};
  global.QC.calc = {
    CURRENCIES: CURRENCIES,
    TAX_MODES: TAX_MODES,
    DISCOUNT_TYPES: DISCOUNT_TYPES,
    toNumber: toNumber,
    nonNegative: nonNegative,
    roundTo: roundTo,
    clamp: clamp,
    decimalsFor: decimalsFor,
    isZeroDecimal: isZeroDecimal,
    computeTotals: computeTotals,
    formatNumber: formatNumber,
    formatMoney: formatMoney,
    currencySymbol: currencySymbol,
    currencyLabel: currencyLabel,
    readKoreanNumber: readKoreanNumber,
    koreanAmountWords: koreanAmountWords,
    readEnglishNumber: readEnglishNumber,
    englishAmountWords: englishAmountWords,
    parseISODate: parseISODate,
    formatKoreanDate: formatKoreanDate,
    daysBetween: daysBetween,
    addDaysISO: addDaysISO
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
