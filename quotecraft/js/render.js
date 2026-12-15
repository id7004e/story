/* QuoteCraft — A4 문서 렌더러 (문자열 반환, DOM 의존 없음) */
(function (global) {
  'use strict';

  function esc(value) {
    return String(value === null || value === undefined ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function text(value, fallback) {
    var v = String(value === null || value === undefined ? '' : value).trim();
    return v ? esc(v) : (fallback || '');
  }

  function row(label, value) {
    var v = String(value === null || value === undefined ? '' : value).trim();
    if (!v) return '';
    return '<div class="kv"><dt>' + esc(label) + '</dt><dd>' + esc(v) + '</dd></div>';
  }

  function money(value, currency) {
    return global.QC.calc.formatMoney(value, currency);
  }

  function partyBlock(title, party, extra) {
    var rows = row('상호', party.name) +
      row('사업자등록번호', party.bizNo) +
      row('대표자', party.ceo) +
      row('주소', party.address) +
      row('연락처', party.contact) +
      row('이메일', party.email);
    if (extra) rows += extra;
    if (!rows) rows = '<div class="kv"><dt>상호</dt><dd class="muted">—</dd></div>';
    return '<div class="party"><h2 class="party__title">' + esc(title) + '</h2><dl class="party__list">' + rows + '</dl></div>';
  }

  function partyBlockEn(title, party, extraRows) {
    var rows = '';
    var lines = [];
    if (party.address.trim()) lines.push(esc(party.address).replace(/\n/g, '<br>'));
    if (party.contact.trim()) lines.push(esc(party.contact));
    if (party.email.trim()) lines.push(esc(party.email));
    rows = lines.join('<br>');
    var metaBits = [];
    if (party.bizNo.trim()) metaBits.push('VAT/Tax ID: ' + esc(party.bizNo.trim()));
    if (extraRows) metaBits.push(extraRows);
    var body = '<p class="party__name">' + text(party.name, '—') + '</p>';
    if (party.ceo.trim()) body += '<p class="party__line">' + esc(party.ceo.trim()) + '</p>';
    if (rows) body += '<p class="party__line">' + rows + '</p>';
    if (metaBits.length) body += '<p class="party__line party__meta">' + metaBits.join('<br>') + '</p>';
    return '<div class="party party--en"><h2 class="party__title">' + esc(title) + '</h2>' + body + '</div>';
  }

  function hasContent(lines) {
    return Array.isArray(lines) && lines.some(function (line) {
      return String(line.name || '').trim() !== '' || Number(line.amount) > 0;
    });
  }

  function itemRowsQuote(lines, currency) {
    if (!hasContent(lines)) {
      return '<tr><td colspan="6" class="items__empty">품목을 입력하면 이곳에 표시됩니다.</td></tr>';
    }
    return lines.map(function (line, index) {
      return '<tr>' +
        '<td class="c">' + (index + 1) + '</td>' +
        '<td>' + text(line.name, '—') + '</td>' +
        '<td>' + text(line.spec, '—') + '</td>' +
        '<td class="r">' + global.QC.calc.formatNumber(line.qty, 0) + '</td>' +
        '<td class="r">' + money(line.unitPrice, currency) + '</td>' +
        '<td class="r">' + money(line.amount, currency) + '</td>' +
        '</tr>';
    }).join('');
  }

  function itemRowsInvoice(lines, currency) {
    if (!hasContent(lines)) {
      return '<tr><td colspan="5" class="items__empty">Add line items to see them here.</td></tr>';
    }
    return lines.map(function (line, index) {
      var description = text(line.name, '—');
      if (line.spec.trim()) description += '<span class="items__spec">' + esc(line.spec.trim()) + '</span>';
      return '<tr>' +
        '<td class="c">' + (index + 1) + '</td>' +
        '<td>' + description + '</td>' +
        '<td class="r">' + global.QC.calc.formatNumber(line.qty, 0) + '</td>' +
        '<td class="r">' + money(line.unitPrice, currency) + '</td>' +
        '<td class="r">' + money(line.amount, currency) + '</td>' +
        '</tr>';
    }).join('');
  }

  function discountLabel(totals) {
    if (totals.discountType === 'percent') {
      return '할인 (' + global.QC.calc.formatNumber(totals.discountValue, 0) + '%)';
    }
    return '할인';
  }

  function wordsLine(doc, totals) {
    var parts = [];
    if (doc.options.koreanWords) {
      parts.push(global.QC.calc.koreanAmountWords(totals.total));
    }
    if (doc.options.englishWords) {
      parts.push(global.QC.calc.englishAmountWords(totals.total, totals.currency));
    }
    if (!parts.length) return '';
    return '<p class="summary__words">' + parts.map(esc).join(' · ') + '</p>';
  }

  function renderQuote(doc, totals) {
    var currency = totals.currency;
    var accountRow = row('입금계좌', doc.supplierAccount);
    var notes = doc.notes.trim();
    var validDays = global.QC.calc.daysBetween(doc.meta.issueDate, doc.meta.dueDate);
    var validNote = validDays !== null && validDays >= 0
      ? '<span class="doc__hint">(견적일로부터 ' + validDays + '일)</span>'
      : '';
    var taxLabel = doc.tax.mode === 'none' ? '부가세 (면세)' : '부가세 (' + global.QC.calc.formatNumber(doc.tax.rate, 0) + '%)';
    var discountRow = totals.discountAmount > 0
      ? '<tr><th>' + esc(discountLabel(totals)) + '</th><td class="r">-' + money(totals.discountAmount, currency) + '</td></tr>'
      : '';

    return '<article class="doc doc--quote" data-doc="quote">' +
      '<header class="doc__head">' +
        '<div class="doc__brand">' +
          '<p class="doc__kicker">QUOTATION</p>' +
          '<h1 class="doc__title">견 적 서</h1>' +
        '</div>' +
        '<table class="doc__meta">' +
          '<tr><th>견적번호</th><td>' + text(global.QC.model.displayDocNo(doc)) + '</td></tr>' +
          '<tr><th>견적일자</th><td>' + text(global.QC.calc.formatKoreanDate(doc.meta.issueDate)) + '</td></tr>' +
          '<tr><th>유효기간</th><td>' + text(global.QC.calc.formatKoreanDate(doc.meta.dueDate)) + ' ' + validNote + '</td></tr>' +
        '</table>' +
      '</header>' +
      '<section class="parties">' +
        partyBlock('공급자', doc.supplier, accountRow) +
        partyBlock('공급받는자', doc.client) +
      '</section>' +
      '<table class="items items--quote">' +
        '<thead><tr>' +
          '<th class="c" style="width:6%">No</th>' +
          '<th style="width:30%">품목</th>' +
          '<th style="width:18%">규격</th>' +
          '<th class="r" style="width:9%">수량</th>' +
          '<th class="r" style="width:18%">단가</th>' +
          '<th class="r" style="width:19%">공급가액</th>' +
        '</tr></thead>' +
        '<tbody>' + itemRowsQuote(totals.lines, currency) + '</tbody>' +
      '</table>' +
      '<div class="summary-wrap">' +
        wordsLine(doc, totals) +
        '<table class="summary">' +
          '<tr><th>공급가액 합계</th><td class="r">' + money(totals.supplyAmount, currency) + '</td></tr>' +
          discountRow +
          '<tr><th>' + esc(taxLabel) + '</th><td class="r">' + (doc.tax.mode === 'none' ? '면세' : money(totals.taxAmount, currency)) + '</td></tr>' +
          '<tr class="summary__total"><th>총 합계</th><td class="r">' + money(totals.total, currency) + '</td></tr>' +
        '</table>' +
      '</div>' +
      (notes ? '<section class="doc__section"><h2 class="doc__section-title">비고</h2><p class="doc__notes">' + esc(notes).replace(/\n/g, '<br>') + '</p></section>' : '') +
      '<footer class="doc__sign">' +
        '<p>위와 같이 견적합니다.</p>' +
        '<p class="doc__sign-date">' + text(global.QC.calc.formatKoreanDate(doc.meta.issueDate)) + '</p>' +
        '<p class="doc__sign-party">' + text(doc.supplier.name, '공급자') + ' <span class="doc__seal">(인)</span></p>' +
      '</footer>' +
      brandFooter(doc) +
    '</article>';
  }

  var PAYMENT_LABELS = {
    bank: '계좌이체 / Bank Transfer',
    paypal: 'PayPal',
    wise: 'Wise',
    other: '기타 / Other'
  };

  function paymentBlock(doc) {
    var lines = [];
    var details = doc.payment.details.trim();
    if (details) lines.push(esc(details).replace(/\n/g, '<br>'));
    var account = doc.supplierAccount.trim();
    var email = doc.supplier.email.trim();
    var auto = '';
    if (doc.payment.method === 'bank' && account) {
      auto = account;
    } else if (doc.payment.method === 'paypal' && email) {
      auto = 'PayPal: ' + email;
    } else if (doc.payment.method === 'wise' && email) {
      auto = 'Wise: ' + email;
    }
    // 결제 안내 문구에 이미 같은 계좌/이메일이 적혀 있으면 중복 표시하지 않음
    if (auto && details && details.toLowerCase().indexOf(email ? email.toLowerCase() : account.toLowerCase()) >= 0) {
      auto = '';
    }
    var body = '';
    if (auto) body += '<p>' + esc(auto).replace(/\n/g, '<br>') + '</p>';
    if (lines.length) body += '<p>' + lines.join('<br>') + '</p>';
    if (!body) body = '<p class="muted">Payment details will appear here.</p>';
    return '<section class="doc__section payment">' +
      '<h2 class="doc__section-title">Payment Instructions</h2>' +
      '<p class="payment__method">' + esc(PAYMENT_LABELS[doc.payment.method] || PAYMENT_LABELS.other) + '</p>' +
      body +
      '</section>';
  }

  function renderInvoice(doc, totals) {
    var currency = totals.currency;
    var notes = doc.notes.trim();
    var discountRow = totals.discountAmount > 0
      ? '<tr><th>Discount' + (totals.discountType === 'percent' ? ' (' + global.QC.calc.formatNumber(totals.discountValue, 0) + '%)' : '') + '</th><td class="r">-' + money(totals.discountAmount, currency) + '</td></tr>'
      : '';
    var taxRow = totals.taxAmount > 0
      ? '<tr><th>Tax (' + global.QC.calc.formatNumber(totals.taxRate, 0) + '%)</th><td class="r">' + money(totals.taxAmount, currency) + '</td></tr>'
      : '';
    var dueDays = global.QC.calc.daysBetween(doc.meta.issueDate, doc.meta.dueDate);
    var dueNote = dueDays !== null && dueDays >= 0 && doc.meta.dueDate
      ? '<span class="doc__hint">(Net ' + dueDays + ')</span>'
      : '';

    return '<article class="doc doc--invoice" data-doc="invoice">' +
      '<header class="doc__head">' +
        '<div class="doc__brand">' +
          '<p class="doc__kicker">QUOTECRAFT</p>' +
          '<h1 class="doc__title">INVOICE</h1>' +
        '</div>' +
        '<table class="doc__meta">' +
          '<tr><th>Invoice No.</th><td>' + text(global.QC.model.displayDocNo(doc)) + '</td></tr>' +
          '<tr><th>Issue Date</th><td>' + text(doc.meta.issueDate) + '</td></tr>' +
          '<tr><th>Due Date</th><td>' + text(doc.meta.dueDate) + ' ' + dueNote + '</td></tr>' +
          '<tr><th>Currency</th><td>' + esc(global.QC.calc.currencyLabel(currency)) + '</td></tr>' +
        '</table>' +
      '</header>' +
      '<section class="parties">' +
        partyBlockEn('Bill From', doc.supplier) +
        partyBlockEn('Bill To', doc.client) +
      '</section>' +
      '<table class="items items--invoice">' +
        '<thead><tr>' +
          '<th class="c" style="width:6%">#</th>' +
          '<th style="width:48%">Description</th>' +
          '<th class="r" style="width:10%">Qty</th>' +
          '<th class="r" style="width:18%">Unit Price</th>' +
          '<th class="r" style="width:18%">Amount</th>' +
        '</tr></thead>' +
        '<tbody>' + itemRowsInvoice(totals.lines, currency) + '</tbody>' +
      '</table>' +
      '<div class="summary-wrap">' +
        wordsLine(doc, totals) +
        '<table class="summary">' +
          '<tr><th>Subtotal</th><td class="r">' + money(totals.subtotal, currency) + '</td></tr>' +
          discountRow +
          taxRow +
          '<tr class="summary__total"><th>Total</th><td class="r">' + money(totals.total, currency) + '</td></tr>' +
        '</table>' +
      '</div>' +
      paymentBlock(doc) +
      (notes ? '<section class="doc__section"><h2 class="doc__section-title">Notes</h2><p class="doc__notes">' + esc(notes).replace(/\n/g, '<br>') + '</p></section>' : '') +
      '<footer class="doc__sign doc__sign--en"><p>Thank you for your business.</p></footer>' +
      brandFooter(doc) +
    '</article>';
  }

  function brandFooter(doc) {
    if (!doc.options.brandFooter) return '';
    return '<footer class="doc__foot">Created with <strong>QuoteCraft</strong> — free quotation &amp; invoice generator</footer>';
  }

  function renderDocument(doc) {
    var totals = global.QC.model.totalsOf(doc);
    return doc.mode === 'invoice' ? renderInvoice(doc, totals) : renderQuote(doc, totals);
  }

  global.QC = global.QC || {};
  global.QC.render = {
    esc: esc,
    renderDocument: renderDocument
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
