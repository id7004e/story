/* QuoteCraft — 문서 모델 (기본값 · 정규화 · 검증) */
(function (global) {
  'use strict';

  var SCHEMA_VERSION = 1;

  function todayISO(now) {
    var date = now ? new Date(now) : new Date();
    var year = date.getFullYear();
    var month = ('0' + (date.getMonth() + 1)).slice(-2);
    var day = ('0' + date.getDate()).slice(-2);
    return year + '-' + month + '-' + day;
  }

  function emptyParty() {
    return { name: '', bizNo: '', ceo: '', address: '', contact: '', email: '' };
  }

  function defaultDoc(mode, today) {
    var isInvoice = mode === 'invoice';
    var issue = today || todayISO();
    return {
      schemaVersion: SCHEMA_VERSION,
      mode: isInvoice ? 'invoice' : 'quote',
      meta: {
        docNo: isInvoice ? 'INV-' + issue.replace(/-/g, '') : 'Q-' + issue.replace(/-/g, ''),
        issueDate: issue,
        dueDate: global.QC.calc.addDaysISO(issue, isInvoice ? 14 : 30),
        currency: isInvoice ? 'USD' : 'KRW'
      },
      supplier: emptyParty(),
      supplierAccount: '',
      client: emptyParty(),
      items: [{ name: '', spec: '', qty: 1, unitPrice: 0 }],
      tax: { mode: isInvoice ? 'none' : 'exclusive', rate: isInvoice ? 0 : 10 },
      discount: { type: 'none', value: 0 },
      payment: { method: isInvoice ? 'wise' : 'bank', details: '' },
      options: { koreanWords: !isInvoice, englishWords: isInvoice, brandFooter: true },
      notes: ''
    };
  }

  function str(value) {
    if (value === null || value === undefined) return '';
    return String(value);
  }

  function party(raw) {
    var src = raw && typeof raw === 'object' ? raw : {};
    return {
      name: str(src.name),
      bizNo: str(src.bizNo),
      ceo: str(src.ceo),
      address: str(src.address),
      contact: str(src.contact),
      email: str(src.email)
    };
  }

  function choice(value, allowed, fallback) {
    return allowed.indexOf(value) >= 0 ? value : fallback;
  }

  /** 어떤 입력이 들어와도 렌더링 가능한 안전한 문서로 변환 */
  function normalizeDoc(raw) {
    var src = raw && typeof raw === 'object' ? raw : {};
    var base = defaultDoc(src.mode === 'invoice' ? 'invoice' : 'quote', str(src.meta && src.meta.issueDate) || undefined);
    var meta = src.meta && typeof src.meta === 'object' ? src.meta : {};
    var tax = src.tax && typeof src.tax === 'object' ? src.tax : {};
    var discount = src.discount && typeof src.discount === 'object' ? src.discount : {};
    var payment = src.payment && typeof src.payment === 'object' ? src.payment : {};
    var options = src.options && typeof src.options === 'object' ? src.options : {};
    var items = Array.isArray(src.items) ? src.items : base.items;

    var doc = {
      schemaVersion: SCHEMA_VERSION,
      mode: src.mode === 'invoice' ? 'invoice' : 'quote',
      meta: {
        docNo: str(meta.docNo) || base.meta.docNo,
        issueDate: str(meta.issueDate) || base.meta.issueDate,
        dueDate: str(meta.dueDate) || base.meta.dueDate,
        currency: choice(str(meta.currency), ['KRW', 'USD', 'EUR', 'JPY'], base.meta.currency)
      },
      supplier: party(src.supplier),
      supplierAccount: str(src.supplierAccount),
      client: party(src.client),
      items: items.slice(0, 100).map(function (item) {
        var src2 = item && typeof item === 'object' ? item : {};
        return {
          name: str(src2.name),
          spec: str(src2.spec),
          qty: global.QC.calc.nonNegative(src2.qty === '' ? 0 : src2.qty),
          unitPrice: global.QC.calc.nonNegative(src2.unitPrice === '' ? 0 : src2.unitPrice)
        };
      }),
      tax: {
        mode: choice(str(tax.mode), ['exclusive', 'inclusive', 'none'], base.tax.mode),
        rate: global.QC.calc.clamp(tax.rate === undefined ? base.tax.rate : tax.rate, 0, 100)
      },
      discount: {
        type: choice(str(discount.type), ['none', 'percent', 'amount'], 'none'),
        value: global.QC.calc.nonNegative(discount.value)
      },
      payment: {
        method: choice(str(payment.method), ['bank', 'paypal', 'wise', 'other'], base.payment.method),
        details: str(payment.details)
      },
      options: {
        koreanWords: options.koreanWords === undefined ? base.options.koreanWords : !!options.koreanWords,
        englishWords: options.englishWords === undefined ? base.options.englishWords : !!options.englishWords,
        brandFooter: options.brandFooter === undefined ? true : !!options.brandFooter
      },
      notes: str(src.notes)
    };

    if (!doc.items.length) doc.items = [{ name: '', spec: '', qty: 1, unitPrice: 0 }];
    return doc;
  }

  function totalsOf(doc) {
    return global.QC.calc.computeTotals(doc.items, {
      taxMode: doc.tax.mode,
      taxRate: doc.tax.rate,
      discountType: doc.discount.type,
      discountValue: doc.discount.value,
      currency: doc.meta.currency
    });
  }

  /** 저장·인쇄 전 확인용 경고 목록 (생성은 막지 않음) */
  function validateDoc(doc) {
    var warnings = [];
    if (!doc.supplier.name.trim()) warnings.push('공급자(내 사업자) 상호가 비어 있습니다.');
    if (!doc.client.name.trim()) warnings.push('공급받는자(고객) 상호가 비어 있습니다.');
    var hasItem = doc.items.some(function (item) {
      return item.name.trim() && global.QC.calc.nonNegative(item.qty) * global.QC.calc.nonNegative(item.unitPrice) > 0;
    });
    if (!hasItem) warnings.push('금액이 있는 품목이 하나도 없습니다.');
    var issue = global.QC.calc.parseISODate(doc.meta.issueDate);
    if (!issue) warnings.push('발행일 형식이 올바르지 않습니다. (YYYY-MM-DD)');
    var due = global.QC.calc.parseISODate(doc.meta.dueDate);
    if (!due) {
      warnings.push(doc.mode === 'invoice' ? '납기일 형식이 올바르지 않습니다.' : '유효기간 날짜 형식이 올바르지 않습니다.');
    } else if (issue) {
      var diff = global.QC.calc.daysBetween(doc.meta.issueDate, doc.meta.dueDate);
      if (diff !== null && diff < 0) {
        warnings.push(doc.mode === 'invoice' ? '납기일이 발행일보다 빠릅니다.' : '유효기간이 견적일보다 빠릅니다.');
      }
    }
    if (doc.tax.mode !== 'none' && (doc.tax.rate <= 0 || doc.tax.rate > 100)) {
      warnings.push('세율은 0보다 크고 100 이하여야 합니다.');
    }
    if (doc.discount.type === 'percent' && doc.discount.value > 100) {
      warnings.push('할인율은 100% 이하여야 합니다.');
    }
    return warnings;
  }

  function displayDocNo(doc) {
    return (doc.meta.docNo || '').trim() || (doc.mode === 'invoice' ? 'INVOICE' : 'QUOTATION');
  }

  function safeFileName(doc) {
    var base = displayDocNo(doc).replace(/[\\/:*?"<>|\s]+/g, '-');
    return 'quotecraft-' + base;
  }

  global.QC = global.QC || {};
  global.QC.model = {
    SCHEMA_VERSION: SCHEMA_VERSION,
    todayISO: todayISO,
    defaultDoc: defaultDoc,
    normalizeDoc: normalizeDoc,
    totalsOf: totalsOf,
    validateDoc: validateDoc,
    displayDocNo: displayDocNo,
    safeFileName: safeFileName
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
